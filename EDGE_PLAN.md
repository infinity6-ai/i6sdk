# Architecture & Implementation Plan: Continuous Commit-Driven Edge Releases

**Status:** Complete & Verified  
**Last Updated:** 2026-12-11

## 1. Executive Summary & Problem Statement

Currently, executing `./build.sh release edge` requires developers to manually increment the monorepo base version (`./build.sh version-inc`) whenever an edge release has already been made for that version:

```text
Error: pipeline "release-edge" failed: version v0.0.55 has already been released to the edge channel! Please increment version first
```

### The Friction
The **Edge** channel is intended to be a continuous preview / rolling development channel from the `main` branch. Requiring manual version bumps on `main` for every interim edge build contradicts continuous integration principles, causes version bloat (burning through semver numbers before official stable releases), and creates unnecessary friction for rapid development and testing.

### The Objective
Eliminate the requirement to bump the base version for edge releases by transitioning the edge channel to **continuous commit-driven versioning and deployment**. 
- Edge releases can be triggered as often as needed on `main` without editing `versionz/version/version.go`.
- Idempotency is preserved by verifying git commit hashes instead of version numbers.
- CLI self-updater (`i6 update`), Python package manager (`pip`), and Web/Docs CDNs remain functional and reliably detect updates.

---

## 2. Root Cause & Impact Analysis

### 2.1 Why the Version Check Exists Today
In `_build/internal/tasks/tasks_edge.go`:
```go
func checkRemoteEdgeVersion(currentVersion string) error {
    resp, err := client.Get("https://github.com/infinity6-ai/i6sdk/releases/download/edge/version.json")
    ...
    if manifest.Version == currentVersion && currentVersion != "" {
        return fmt.Errorf("version %s has already been released to the edge channel! Please increment version first", currentVersion)
    }
    return nil
}
```
This check was implemented as a guard to ensure that two edge releases do not publish identical version numbers to GitHub Releases.

### 2.2 Why Simply Deleting the Check Breaks Downstream Consumers
If `checkRemoteEdgeVersion` were removed without other architectural changes:
1. **`i6 update` fails to update edge users**:
   In `i6cli/internal/cmd/cmdupdate/cmddo/cmddo.go`:
   ```go
   currentVersion := version.Version()
   if manifest.Version == currentVersion && !forceFlag {
       cmd.Printf("i6 CLI is already up to date (%s on channel %s).\n", currentVersion, channel)
       return nil
   }
   ```
   If both local and remote report `v0.0.55`, `i6 update` thinks the binary is already up to date and refuses to download the new build unless passed `--force`.
2. **Pip (`sdkpy`) Cache Skips**:
   `sdkpy` hardcodes `0.0.0.dev0` for edge builds. If already installed, `pip install --upgrade ...` skips installation because the local and remote versions match.
3. **Ambiguity & Triage Issues**:
   Developers and telemetry cannot differentiate which commit of `v0.0.55` is running in user environments.

---

## 3. Architecture Specification

### 3.1 Dynamic Edge Versioning Schema

Rather than using the static base version (e.g. `v0.0.55`), all edge artifacts will receive a derived **continuous edge version** combining the current base version and git short commit SHA:

$$\text{EdgeVersion} = \text{BaseVersion} + \text{"-edge."} + \text{CommitSHA}$$

*Example:* `v0.0.55-edge.cc3cd2a`

#### Per-Component Format Mapping
| Component | Channel Target | Format / Pattern | Example |
| :--- | :--- | :--- | :--- |
| **`i6cli` (Binary & Manifest)** | `edge` | `v<base>-edge.<short-sha>` | `v0.0.55-edge.cc3cd2a` |
| **`sdkpy` (Wheel & Sdist)** | `edge` | `<base>.dev<git-rev-count>+<short-sha>` *(PEP 440)* | `0.0.55.dev42+cc3cd2a` |
| **`sdkweb` (ESM/Bundle)** | `edge` | `<base>-dev.<short-sha>` | `0.0.55-dev.cc3cd2a` |
| **`sdkdocs` (Site/Tarball)** | `edge` | `<base>-dev.<short-sha>` | `0.0.55-dev.cc3cd2a` |

*Note on static aliases*: Static alias filenames (`i6sdkpy-edge-py3-none-any.whl`, `i6sdkweb-edge.tar.gz`, `i6sdkdocs-edge.tar.gz`) continue to be generated alongside the versioned files for permanent unpinned URLs.

---

### 3.2 Pre-Flight Idempotency: Commit-Based Guard

Replace `checkRemoteEdgeVersion` with `checkRemoteEdgeCommit`:
1. Fetch `https://github.com/infinity6-ai/i6sdk/releases/download/edge/version.json`.
2. Compare `manifest.Commit` with local `git rev-parse --short HEAD`.
3. If `manifest.Commit == currentCommit`:
   - Halt with an informative message:
     ```text
     Commit cc3cd2a is already published to the edge channel (no new commits on main).
     Use --force or release after committing changes.
     ```
4. If `manifest.Commit != currentCommit`:
   - Proceed with build and release immediately, regardless of what `manifest.Version` was.

---

### 3.3 Dynamic Build Injection for `i6cli`

Currently, `i6cli` calls `version.Version()`, which statically returns the string in `versionz/version/version.go`.

#### 1. Enable ldflags override in `versionz/version/version.go`:
```go
package version

var customVersion string

// Version returns the monorepo version, or custom injected version if set at build time.
func Version() string {
    if customVersion != "" {
        return customVersion
    }
    return "v0.0.55"
}
```
*(Preserves full regex compatibility with `_build/internal/versioninc/versioninc.go` for standard `release do` tags).*

#### 2. Pass ldflags in `_build/internal/tasks/tasks_bundle_cli.go`:
```go
ldflags := fmt.Sprintf("-s -w -extldflags '-static' -X github.com/infinity6-ai/i6sdk/versionz/version.customVersion=%s", version)
```
When `ReleaseEdge` invokes `BundleDist(r, repoDir, edgeVersion, true)`, the edge CLI binary will automatically report its exact edge tag:
```bash
$ i6 --version
v0.0.55-edge.cc3cd2a
```

---

### 3.4 CLI Update Engine Improvements

Update `i6cli/internal/cmd/cmdupdate`:
1. **`cmdcheck` & `cmddo`**:
   When evaluating whether an update is available:
   ```go
   isUpdateAvailable := manifest.Version != currentVersion
   if channel == updateengine.ChannelEdge && manifest.Commit != "" {
       // Also detect commit differences if user is running an edge build
       if currentCommit != "" && manifest.Commit != currentCommit {
           isUpdateAvailable = true
       }
   }
   ```
2. When an edge user runs `i6 update`, since `manifest.Version` (`v0.0.55-edge.f5e89a1`) differs from their installed `v0.0.55-edge.cc3cd2a`, the update succeeds seamlessly.

---

### 3.5 Python SDK (`sdkpy`) PEP 440 Compliance

In `_build/internal/tasks/tasks_bundle_py.go`:
- In `isEdge` mode, compute a PEP 440 compliant dev version:
  ```go
  // e.g. "0.0.55.dev" + commitCount or timestamp
  pyVer = fmt.Sprintf("%s.dev%s", strings.TrimPrefix(baseVersion, "v"), gitRevCount)
  ```
- Pip will recognise every new edge wheel as higher than the previous one, resolving upgrade cache problems while preserving the unpinned alias `i6sdkpy-edge-py3-none-any.whl`.

---

## 4. Implementation Plan & Task Breakdown

### Phase 1: Core Versioning & Build Injection [COMPLETED]
- [x] **Task 1.1: `versionz/version/version.go`**
  - Added package variable `var customVersion string`.
  - Updated `Version()` to return `customVersion` if non-empty, preserving regex compatibility for `versioninc.IncrementFile`.
  - Added `SetCustomVersion(v string)` helper.
  - Verified `versionz/version/version_unit_test.go` and `_build/internal/versioninc/versioninc_unit_test.go`.
- [x] **Task 1.2: `_build/internal/tasks/tasks_bundle_cli.go` & `i6cli/build.sh`**
  - Updated `go build` command in `BundleCli` to inject `-X github.com/infinity6-ai/i6sdk/versionz/version.customVersion=<version>`.
  - Added `TestUnitTasksBundleCliLdflagsInjection` in `_build/internal/tasks/tasks_bundle_cli_unit_test.go` confirming binary runtime reports the injected edge version.

### Phase 2: Refactoring Edge Tasks [COMPLETED]
- [x] **Task 2.1: `_build/internal/tasks/tasks_edge.go`**
  - Replaced `checkRemoteEdgeVersion(currentVersion)` with `checkRemoteEdgeCommit(currentCommit)` / `checkRemoteEdgeCommitWithURL(manifestURL, currentCommit)`.
  - Derived `edgeVersion := fmt.Sprintf("%s-edge.%s", currentVersion, currentCommit)`.
  - Passed `edgeVersion` to `BundleDist(r, repoDir, edgeVersion, true)` and `ghpages.Publish(opts)`.
  - Updated `ReleaseDo` in `_build/internal/tasks/tasks_release_publish.go` to construct and pass `edgeVersion` during its edge packaging step.
- [x] **Task 2.2: `_build/internal/tasks/tasks_bundle_py.go`**
  - Implemented `getGitRevCount(repoDir)` and updated edge versioning to output PEP 440-compliant tags (`<base>.dev<revCount>`).
- [x] **Task 2.3: `_build/internal/tasks/tasks_bundle_web.go` & `tasks_bundle_docs.go`**
  - Updated edge bundle version resolution to derive `<base>-dev.<commit>` when passed an edge version string, retaining CDN output at `dist/sdkweb/edge` and `dist/sdkdocs/edge`.

### Phase 3: CLI Updater & Channel Resolution [COMPLETED]
- [x] **Task 3.1: `i6cli/internal/cmd/cmdupdate/updateengine/updateengine.go`**
  - Implemented `ExtractCommit(versionString)` to parse short git commit hashes from continuous edge tags (`v<base>-edge.<commit>`) and build metadata.
  - Implemented `IsUpdateAvailable(currentVersion, manifest, channel)` to centralize version and commit comparison logic.
  - Added unit tests for `ExtractCommit` and `IsUpdateAvailable` in `updateengine_unit_test.go`.
- [x] **Task 3.2: `i6cli/internal/cmd/cmdupdate/cmdcheck/` and `cmddo/`**
  - Updated `cmdcheck` and `cmddo` to use `updateengine.IsUpdateAvailable` to ensure consistent upgrade detection between stable, edge, and pinned channels.

### Phase 4: Verification & Automated Tests [COMPLETED]
- [x] **Task 4.1: Unit Tests in `_build`**
  - Added `TestUnitTasksCheckRemoteEdgeCommit` in `tasks_edge_unit_test.go` covering:
    - Scenario A: Same commit already released -> returns error indicating commit is up to date.
    - Scenario B: New commit on main -> returns nil (allowed).
    - Scenario C: Remote manifest 404 / network failure -> returns nil (allowed).
    - Scenario D: Unknown or empty commit -> returns nil (allowed).
- [x] **Task 4.2: Unit Tests in `i6cli`**
  - Added tests in `cmdcheck_unit_test.go` and `updateengine_unit_test.go` verifying edge-to-edge updates (older edge commit -> newer edge commit reports update available, identical edge commit reports up to date).
- [x] **Task 4.3: End-to-End Build Verification**
  - Verified `./build.sh test-unit` across all 14 monorepo components.
  - Verified `./build.sh test-root` across all build tools.
  - Verified `./build.sh bundle` multi-language packaging (CLI cross-compiles, Python wheel/sdist, Web ESM/bundle, and Docs).
  - Verified binary runtime version reporting (`v0.0.55-edge.<commit>`).
  - Added defer restoration of `pyproject.toml` and `package.json` in `tasks_bundle_py.go` and `tasks_bundle_web.go` to ensure working tree cleanliness during edge releases.

---

## 5. Security, Risk & Rollback Considerations

| Risk | Mitigation |
| :--- | :--- |
| **Accidental re-release without changes** | `checkRemoteEdgeCommit` stops releases if HEAD commit matches remote edge manifest commit. |
| **Breaking Semver compatibility in `release do`** | Regular tagged releases (`release do`) continue to use standard clean tags (`v0.0.55`). `customVersion` is only injected during edge builds. |
| **GitHub Release asset upload race/conflict** | `tasks_release_publish.go` already uses `--clobber` for the `edge` tag. |
| **Offline local development** | If `version.json` cannot be reached over the network, `checkRemoteEdgeCommit` safely returns `nil`, allowing offline builds to proceed. |

---

## 6. Verification Checklist

1. `./build.sh test-unit` passes across all components.
2. Building an edge release without bumping `version.go`:
   ```bash
   git commit -m "feat: new feature"
   ./build.sh release edge
   ```
   *Expected:* Succeeds and publishes `v0.0.55-edge.<commit>`.
3. Running `./build.sh release edge` immediately again without new commits:
   *Expected:* Safely stops with message that commit `<commit>` is already released on `edge`.
4. Running `i6 update --target-version edge`:
   *Expected:* Successfully detects and installs the latest edge commit.
