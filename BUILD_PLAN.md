# Monorepo Build System v2 Plan (`_build` & `buildv2.sh`)

## 1. Executive Summary

This document specifies the architectural plan to modernize the `i6sdk` monorepo build, test, packaging, and release orchestration. Following the proven design established in `../gox/build.sh` and `../gox/_build`, paired with the GitHub Pages automation from `../execllel/_build/internal/ghpages`, this plan defines a compiled, type-safe, DAG-driven Go CLI tool (`_build/`) controlled via a lightweight shell wrapper (`buildv2.sh`).

### Core Objectives
1. **Complete Retirement of GitHub Actions**: Eliminate all remote GitHub Actions workflows (`.github/workflows/release.yml`). The entire release lifecycle—multi-language packaging (`sdkpy`, `sdkweb`, `i6cli`), GitHub Pages static CDN deployment (`gh-pages`), and atomic tag pushes—is executed 100% locally and deterministically from the developer's workstation CLI.
2. **Retirement of GitHub Releases Asset Downloads**: Retire uploading release assets / distribution binaries to GitHub Releases (`gh release create ... dist/*`). **GitHub Pages (`sdk.lp.infinity6.ai` on the `gh-pages` branch) is the single, authoritative distribution host and CDN** for all downloadable artifacts across all languages (`sdkpy` wheels/tarballs, `sdkweb` bundles/tarballs, `i6cli` cross-compiled binaries, checksums, `version.json`, and `install.sh`). Git tags remain strictly for Go module resolution and source-level traceability.
3. **Type-Safe DAG Pipeline**: Replace fragile, monolithic bash loops (`build.sh`, `comp.sh`) with a declarative pipeline graph using `github.com/infinity6-ai/execllel` (`execllel`, `pipellel`, `pipellelcmd`, `shs`, `shsgit`, `shsos`).
4. **Topological Concurrency Without Races**: Execute independent component operations (`tidy`, `lint`, `fmt`) in parallel. Enforce strict topological ordering for code generation (`codegen`), synchronization (`update`), and local releases (`local-release`) so downstream components never encounter stale or half-generated schemas.
5. **Atomic Monorepo Releases**: Implement 100% local, offline release commits and tags using Git URL redirection (`LocalGitEnv`), concluding with a single, atomic network push of branch `HEAD` and all 16 tags (15 components + 1 root), followed by artifact publishing to `gh-pages`.
6. **Strict Test Isolation**: Enforce clean separation between fast standard tests (`test-unit`, `test-web`, `test-script`) and expensive external tests (`test-remote`), preventing flaky network tests from polluting standard builds.
7. **Zero-Downtime Transition**: Introduce `buildv2.sh` side-by-side with the existing `build.sh` and `comp.sh`. Ensure 100% functional parity before retiring legacy scripts and removing `.github/workflows/release.yml`.

### Sibling Repositories Governance Policy (`../gox` & `../execllel`)
The developer workspace includes sibling repositories `/home/hex/proj/i6/gox` and `/home/hex/proj/i6/execllel`. While the engineering agent has technical access to modify files across all three directories:
- **Mandatory User Confirmation**: If a bug, missing feature, or required change is identified within `../gox` or `../execllel`, the agent **must not** modify any files in those repositories directly without prior approval.
- **Protocol**: The agent must provide a clear technical explanation of **why** the change is needed, describe the exact proposed diff or patch, and explicitly request user confirmation before applying any edits to `../gox` or `../execllel`.

---

## 2. Architecture Comparison: `i6sdk` vs. `gox` vs. `execllel`

The `i6sdk` v2 build system synthesizes the component DAG architecture of `gox/_build` with the self-contained GitHub Pages publishing engine from `execllel/_build`.

| Dimension | `gox` Monorepo | `execllel` Repository | `i6sdk` Monorepo (v2) |
| :--- | :--- | :--- | :--- |
| **Component Count** | 12 Go modules | 1 Go module | 15 components (Go, Python, TypeScript/Web, Docs) |
| **Internal Dep Base** | `github.com/infinity6-ai/gox/` | None | `github.com/infinity6-ai/i6sdk/` |
| **External Monorepos**| None (foundation layer) | None | Depends directly on `github.com/infinity6-ai/gox/*` |
| **Multi-Language SDKs** | Go only (`brwjsz` has minimal JS) | Go only | Go (`sdkgo`), Python (`sdkpy`), Web/JS (`sdkweb`) |
| **Code Generation** | `go generate ./...` | None | `mold` (schema & APIs), `forgez` (Python & Web SDKs, HTML docs) |
| **Conformance Verification** | None | None | `mold verify` (validates Go, Python, and Web SDK API conformance) |
| **Distribution Bundling** | None | Cross-platform binaries | `sdkpy` (wheel + tarball), `sdkweb` (`esbuild` + tarball), `i6cli` (cross-platform static binaries) |
| **Artifact Distribution Host** | Git tags only | GitHub Releases + `gh-pages` | **GitHub Pages only (`sdk.lp.infinity6.ai`)** (GitHub Releases downloads retired) |
| **Pre-Release Channel** | None | `edge` channel via `ghpages` | `edge` channel via `release edge` on `gh-pages` (`release/{i6,sdkweb,sdkpy}/edge/`) |
| **CI / CD Infrastructure**| None (local atomic release) | None (local release) | **Zero GitHub Actions** (100% local CLI orchestration) |

---

## 3. Dependency Graph & Component Topology

The 15 components in `i6sdk` form a strict Directed Acyclic Graph (DAG) with zero cycles. The `_build` system registers them in exact topological order:

```
[versionz]
    │
    ▼
[sdkcorez]
    │
    ├──────────────────┬──────────────────┬──────────────────┬──────────────────┐
    ▼                  ▼                  ▼                  ▼                  ▼
[apiuserz]        [apidatasetz]      [apiingestz]       [apipipez]          [apitfz]
    │                  │                  │                  │                  │
    └──────────────────┴──────────┬───────┴──────────────────┴──────────────────┘
                                  ▼
                             [sdkspecz]
                                  │
                                  ├──────────────────────────────┐
                                  ▼                              │
                               [mold]                            │
                                  │                              │
                                  ├────────────────────────┐     │
                                  ▼                        ▼     ▼
                               [forgez] ───────────────► [sdkgo] │
                                  │                        │     │
                   ┌──────────────┼──────────────┐         │     │
                   ▼              ▼              ▼         │     │
                [sdkweb]       [sdkpy]        [i6cli] ◄────┘─────┘
                   │              │
                   └──────────────┼──────────────┐
                                  ▼              ▼
                              [sdkdocs]      [gh-pages (sdk.lp.infinity6.ai)]
```

### Component Registry Definition (`comps.Comp`)

Notice that `sdkdocs` explicitly declares a dependency on `forgez` because `sdkdocs/main.go` executes `go run -C ../forgez . doc` during code generation:

```go
var registry = []Comp{
    {Name: "versionz"},
    {Name: "sdkcorez", Deps: []string{"versionz"}},
    {Name: "apiuserz", Deps: []string{"sdkcorez", "versionz"}},
    {Name: "apidatasetz", Deps: []string{"sdkcorez", "versionz"}},
    {Name: "apiingestz", Deps: []string{"sdkcorez", "versionz"}},
    {Name: "apipipez", Deps: []string{"sdkcorez", "versionz"}},
    {Name: "apitfz", Deps: []string{"sdkcorez", "versionz"}},
    {Name: "sdkspecz", Deps: []string{"apidatasetz", "apiingestz", "apipipez", "apitfz", "apiuserz", "sdkcorez", "versionz"}},
    {Name: "mold", Deps: []string{"sdkspecz", "sdkcorez", "versionz"}},
    {Name: "forgez", Deps: []string{"mold", "sdkspecz", "apidatasetz", "apiuserz", "sdkcorez", "versionz"}},
    {Name: "sdkgo", Deps: []string{"sdkspecz", "sdkcorez", "apidatasetz", "apiingestz", "apitfz", "apiuserz", "versionz"}},
    {Name: "i6cli", Deps: []string{"sdkgo", "forgez", "mold", "sdkspecz", "sdkcorez", "apidatasetz", "apiingestz", "apipipez", "apitfz", "apiuserz", "versionz"}},
    {Name: "sdkweb", Deps: []string{"forgez", "mold", "sdkspecz", "versionz"}},
    {Name: "sdkpy", Deps: []string{"forgez", "mold", "sdkspecz", "versionz"}},
    {Name: "sdkdocs", Deps: []string{"forgez", "versionz"}},
}
```

---

## 4. File Layout of the Proposed System

The new build system will reside in `_build/` at repository root, controlled via `buildv2.sh`:

```
/home/hex/proj/i6/i6sdk/
├── build.sh                      # Existing build script (untouched during transition)
├── comp.sh                       # Existing comp script (untouched during transition)
├── buildv2.sh                    # New bootstrap entrypoint
├── tools.go                      # Build tool dependency declaration
├── go.mod                        # Root Go module (pins execllel, cobra, testify)
├── go.sum
└── _build/
    ├── main.go                   # CLI entrypoint, shs guard, Cobra execution
    └── internal/
        ├── builder/
        │   ├── builder.go        # Pipeline assembly, Hub registration, Cobra routing
        │   └── builder_unit_test.go
        ├── comps/
        │   ├── comps.go          # 15-component registry, DAG validation, capability probes
        │   └── comps_unit_test.go
        ├── versioninc/
        │   ├── versioninc.go     # Semantic version reader/incrementer for versionz
        │   └── versioninc_unit_test.go
        ├── ghpages/
        │   ├── ghpages.go        # GitHub Pages publisher (staging, CNAME, nojekyll, commit, push)
        │   ├── ghpages_index.go  # Static directory listing and breadcrumb index generator
        │   └── ghpages_unit_test.go
        └── tasks/
            ├── tasks_check.go         # Test runners: unit, web (with retry), script, remote, conformance
            ├── tasks_code.go          # Code operations: tidy, lint, fmt, topological codegen
            ├── tasks_bundle_cli.go    # CLI multi-platform cross-compilation & packaging
            ├── tasks_bundle_py.go     # Python SDK wheel & sdist packaging
            ├── tasks_bundle_web.go    # Web SDK esbuild & declaration packaging
            ├── tasks_bundle_common.go # Shared archiving, checksums, and staging helpers
            ├── tasks_release.go       # Atomic release: LocalReleaseComp, LocalReleaseRoot, tag push, gh-pages deploy
            ├── tasks_edge.go     # Local edge release: pre-flight, edge packaging, gh-pages edge deploy, push next
            ├── tasks_git.go      # LocalGitEnv redirection & porcelain checks
            ├── tasks_work.go     # go.work generator across all 15 components + root
            ├── tasks_version.go  # Version query & patch increment
            ├── tasks_dispatch.go # DAG-aware command dispatch across components
            ├── tasks_demo.go     # Python infer-demo launcher
            └── tasks_unit_test.go
```

---

## 5. Detailed Component Specifications

### 5.1 Bootstrap Script (`buildv2.sh`)
Mirrors `../gox/build.sh`:
```bash
#!/bin/bash -e

cd "$(dirname "$0")"
exec go run ./_build "$@"
```

### 5.2 Dependency Anchors (`tools.go` & Root `go.mod`)
In `tools.go`:
```go
//go:build tools

package main

import (
	_ "github.com/infinity6-ai/execllel/execllel"
	_ "github.com/spf13/cobra"
	_ "github.com/spf13/pflag"
	_ "github.com/stretchr/testify"
)
```
In root `go.mod`: Add requirements for `github.com/infinity6-ai/execllel v0.0.17`, `github.com/spf13/cobra v1.10.2`, `github.com/spf13/pflag v1.0.9`, and `github.com/stretchr/testify v1.12.1`.

### 5.3 CLI & Pipeline Main (`_build/main.go`)
- **Anti-Recursion Guard**: Call `if shs.Init() { return }` as the first statement to allow `execllel/shs` virtual commands.
- **Panic Guard**: `defer execllel.CatchAndExit()` to ensure structured error unwinding and exit codes.
- **Pipeline Hub**: Instantiate `pipellel.NewHub()`, call `builder.Register(hub)`.
- **Cobra Generation**: Instantiate `pipellelcmd.New(hub, pipellelcmd.Options{ Use: "buildv2", Short: "Infinity6 SDK monorepo build tool and task orchestrator" })`.
- **Error Formatting**: De-duplicate nested `command [...] failed` stack traces for concise terminal output.

### 5.4 Topology & Graph Engine (`_build/internal/comps/`)
- **15-Component Registry**: Complete topological slice of `Comp{Name, Deps}`.
- **Graph Validation (`ValidateGraph`)**: Cycle detection using 3-state DFS recursion (unvisited, visiting, visited). Duplicate detection and unknown dependency detection.
- **Filesystem Validation (`ValidateDirs`)**: Verifies that every component directory exists and contains a valid `go.mod`.
- **Capability Probing**:
  - `HasTestScript(repoDir, comp)`: Returns true if `comp/cmd_unit_test.sh` exists (`sdkpy`, `sdkweb`).
  - `HasBundle(comp)`: Returns true for distributable SDKs (`sdkpy`, `sdkweb`, `i6cli`).
  - `HasWebTest(comp)`: Returns true for browser tests (`sdkweb`, `sdkdocs`).

### 5.5 Module & Work Dependency Management via `gox/godev/shgodev`
Replaces fragile `sed -i` expressions from `comp.sh` and custom parsers by importing `github.com/infinity6-ai/gox/godev/shgodev` as an `execllel` virtual proc:
- `shgodev.Godev.Cmd(r, "gomod", "dep", "set-version", "--prefix", prefix, "--target-version", version, "-i", goModPath)`:
  Updates all direct and indirect requirements matching prefix to target version with zero subprocess overhead.
- Preserves formatting, comments, and indirect flags.
- Also powers automated integrity checks (`gomod check cyclic-imports`, `gomod check no-replaces`, `gowork check cyclic`, `gowork check gomod-no-replaces`).

### 5.6 Version Manager (`_build/internal/versioninc/`)
- Reads canonical version from `versionz/version/version.go` (`return "v0.0.X"`).
- `Next(currentVersion string)`: Computes next patch version (`v0.0.49` -> `v0.0.50`).
- `IncrementFile(filePath string)`: Atomically rewrites `version.go` and returns the new version string.

### 5.7 Task Implementations

#### A. Code Maintenance & Topological Codegen (`tasks_code.go`)
- `Tidy(r, comp)`: Runs `go -C <comp> mod tidy` (or with `LocalGitEnv` for root).
- `Lint(r, comp)`: Runs `go -C <comp> vet ./...` (or `_build` internal packages for root).
- `Fmt(r, comp)`: Runs `go -C <comp> fmt ./...`.
- `Codegen(r, comp)`: Runs `go -C <comp> generate ./...`.
- **Topological Wiring**: In `builder.go`, individual `codegen` and `update` pipes depend on their upstream dependency pipes. Siblings (e.g., all 5 API modules) generate code concurrently, but `sdkspecz` waits for APIs to finish, and `sdkpy`/`sdkweb`/`sdkdocs` wait for `forgez`/`sdkspecz`. This completely eliminates code generation race conditions.

#### B. Verification & Testing (`tasks_check.go`)
- `CheckUnit(r, comp)`: `go -C <comp> test -run '^TestUnit.*$' ./...`.
- `CheckWeb(r, comp)`: `go -C <comp> test -v -count=1 -timeout=90s -run '^TestWeb.*$' ./...` with automatic retry on browser disconnects for `sdkweb` and `sdkdocs`.
- `CheckScript(r, comp)`: Executes `./cmd_unit_test.sh all` inside components with test scripts (`sdkpy`, `sdkweb`).
- `CheckConformance(r, repoDir)`: Runs `go -C mold run . verify` across Go, Python, and Web SDKs.
- `CheckRemote(r, comp)`: Runs `go -C <comp> test -run '^TestRemote.*$' ./...` (strictly isolated from standard test targets).
- `CheckRoot(r, repoDir)`: Runs unit tests for `_build/internal/...`.

#### C. Local Multi-Language Distribution Bundlers (`tasks_bundle.go`)
Builds all distribution artifacts for hosting on GitHub Pages:
- **`BundleSdkPy(r, repoDir, version, isEdge)`**:
  1. Sets version in `sdkpy/pyproject.toml` (`0.0.0.dev0` for edge, or `${version#v}` for tagged).
  2. Executes `python3 -m build sdkpy -o dist/`.
  3. Outputs distribution wheels and tarballs into `dist/sdkpy/`:
     - Edge: `dist/sdkpy/edge/i6sdkpy-edge-py3-none-any.whl`, `dist/sdkpy/edge/i6sdkpy-edge.tar.gz`
     - Tagged: `dist/sdkpy/${version}/i6sdkpy-${VERSION}-py3-none-any.whl`, `dist/sdkpy/${version}/i6sdkpy-${VERSION}.tar.gz`, mirrored to `dist/sdkpy/latest/`
- **`BundleSdkWeb(r, repoDir, version, isEdge)`**:
  1. Ensures `codegen` has completed for `sdkweb` (so `src/main/sdkapis/sdkapis.js` is present).
  2. Sets version in `sdkweb/package.json` (`0.0.0-dev` for edge, or `${version#v}` for tagged).
  3. Runs `npm install` inside `sdkweb`.
  4. Runs `npx tsc` to emit `.d.ts` definitions and stitches into `dist/bundle/i6sdkweb.d.ts`.
  5. Runs `npx esbuild` to build bundles and modules.
  6. Archives outputs into `dist/sdkweb/`:
     - Edge: `dist/sdkweb/edge/i6sdkweb-edge.tar.gz` and unpacked bundle assets
     - Tagged: `dist/sdkweb/${version}/i6sdkweb-${VERSION}.tar.gz`, mirrored to `dist/sdkweb/latest/`
- **`BundleCli(r, repoDir, version, isEdge)`**:
  1. Multi-platform parallel cross-compilation for `linux/amd64`, `linux/arm64`, `darwin/arm64`, `darwin/amd64`, `windows/amd64`.
  2. Packages into `.tar.gz` and `.zip` archives inside `i6cli/dist/`.
  3. Generates base64 bypass files (`*.base64.txt`).
  4. Generates SHA256 checksums (`SHA256SUMS`) and `version.json` manifest.
  5. Copies archives and manifests into `dist/i6/` (for edge or tagged/latest channels).
- **`BundleDist(r, repoDir, version, isEdge)`**:
  Runs `BundleSdkPy`, `BundleSdkWeb`, and `BundleCli` together, staging all distribution assets ready for GitHub Pages synchronization.

#### D. Atomic Monorepo Release (`tasks_release.go`)
Replaces legacy release and GitHub Actions with a complete local workflow:
1. **Pre-flight Check (`release check`)**:
   - Verify working tree is clean via `shsgit.PorcelainCheck`.
   - Verify synced with upstream via `shsgit.UpstreamCheck`.
   - Verify tag does not already exist via `shsgit.TagExists --not <version>`.
   - Verify no private repository imports (`go.code.infinity6.ai`).
2. **Topological Local Release (`LocalReleaseComp`)**:
   For each of the 15 components in DAG order:
   - Update sibling dependency versions using `shgodev.Godev.Cmd(...)`.
   - `go mod tidy` executed under `LocalGitEnv`.
   - Run unit, web, and script tests under `LocalGitEnv`.
   - If `go.mod` or `go.sum` changed, create local git commit: `release: <comp>/<version>`.
   - Create local git tag: `<comp>/<version>` (no network push).
   - Warm Go module cache locally: `go mod download github.com/infinity6-ai/i6sdk/<comp>@<version>`.
3. **Root Local Release (`LocalReleaseRoot`)**:
   - Update root `go.mod`, tidy under `LocalGitEnv`, commit locally if changed, tag root `<version>`.
4. **Conformance Gate**:
   - Run `mold verify`.
5. **Atomic Git Push (`ReleasePush`)**:
   - Single push of branch `HEAD`: `git push origin HEAD`.
   - Single push of all 16 tags: `git push origin <tag1> ... <tag15> <root-tag>`.
6. **Artifact Packaging (`BundleDist`)**:
   - Builds Python wheels/tarballs, Web SDK bundles/tarballs, and CLI cross-compiled binaries into `dist/`.
7. **Deploy to GitHub Pages (`ghpages.Publish`)**:
   - Deploys Python, Web SDK, and CLI distribution assets to `gh-pages` branch for `${version}` and `latest` channels with CNAME `sdk.lp.infinity6.ai`. (No GitHub Releases binary uploads).

#### E. Edge Release Workflow (`tasks_edge.go`)
Replaces GitHub Actions edge publishing with a complete local workflow:
1. **Pre-flight Checks**:
   - Verifies execution is strictly on the `main` branch.
   - Verifies no private dependencies (`go.code.infinity6.ai`).
   - Verifies working tree is clean and synced with upstream.
   - Queries remote edge version manifest (`https://sdk.lp.infinity6.ai/release/i6/edge/version.json`) to guarantee current version has not already been deployed to edge.
2. **Build Edge Distributions**:
   - Executes `BundleDist(r, repoDir, currentVersion, isEdge=true)`.
3. **Publish to GitHub Pages Edge Channel**:
   - Stages `dist/sdkweb/edge/*` to `release/sdkweb/edge/`.
   - Stages `dist/sdkpy/edge/*` to `release/sdkpy/edge/`.
   - Stages `dist/i6/edge/*` to `release/i6/edge/` and copies `i6cli/install.sh` to root `install.sh`.
   - Re-generates static directory indexes and landing page.
   - Pushes commit to `origin gh-pages`.
4. **Fast-Forward `next` Branch**:
   - Fast-forwards local `next` branch to match `main`.
   - Pushes `main:next` to origin without `--force`.

#### F. Release Cleanup & Drop (`ReleaseDrop`)
Achieves 100% parity with legacy `cmd_drop_version`:
1. **Clean `gh-pages` Branch**:
   - Clones `gh-pages` branch into isolated temp directory.
   - Removes tagged version directories (`release/sdkweb/$version`, `release/sdkpy/$version`, `release/i6/$version`).
   - Re-runs directory index generation.
   - Commits and pushes changes to `origin gh-pages`.
2. **Delete Local Tags**: Runs `git tag -d <comp>/<version>` for all 15 components and root tag `<version>`.
3. **Delete Remote Tags**: Queries `git ls-remote --tags origin "*$version"` and deletes all matching remote tags in a single push (`git push origin --delete <tag1> <tag2>...`).
4. **Purge Go Module Cache**: Deletes `$GOPATH/pkg/mod/cache/download/github.com/infinity6-ai/i6sdk/*<version>*` and `$GOPATH/pkg/mod/github.com/infinity6-ai/i6sdk/*@<version>*`.

#### G. GitHub Pages Publishing Engine (`_build/internal/ghpages/`)
Adapts `../execllel/_build/internal/ghpages/`:
- **`ghpages.Publish(opts Options)`**:
  1. Initializes clean temporary Git repository.
  2. Fetches existing `gh-pages` branch (or creates orphan branch if missing).
  3. Writes `CNAME` (`sdk.lp.infinity6.ai`) and `.nojekyll`.
  4. Copies `.github/landing.html` to root `index.html`.
  5. Copies `i6cli/install.sh` to root `install.sh`.
  6. Stages channel files:
     - Tagged: `release/sdkweb/${version}/`, `release/sdkweb/latest/`, `release/sdkpy/${version}/`, `release/sdkpy/latest/`, `release/i6/${version}/`, `release/i6/latest/`
     - Edge: `release/sdkweb/edge/`, `release/sdkpy/edge/`, `release/i6/edge/`
  7. Runs static directory index generator (`ghpages_index.go`) across `release/`.
  8. Commits as a clean update and pushes to `origin gh-pages`.

#### H. Workspace Initialization (`tasks_work.go`)
- Removes existing `go.work` and `go.work.sum`.
- Runs `go work init . ./versionz ./sdkcorez ...` for all 15 components.

#### I. Topological Command Dispatch (`tasks_dispatch.go`)
- Executes arbitrary commands (`./buildv2.sh dispatch -- <cmd> [args...]`) across all 15 component directories respecting DAG prerequisites.

---

## 6. CLI Command Surface & Mapping

`buildv2.sh` exposes a clean, Cobra-backed CLI command hierarchy that directly supersedes `build.sh`, `comp.sh`, and `.github/workflows/release.yml`:

### Root-Level Commands
| Legacy Command (`build.sh` / Actions) | New Command (`buildv2.sh`) | Description |
| :--- | :--- | :--- |
| `./build.sh clean` | `./buildv2.sh clean` | Recursively cleans `target` and `dist` across all components |
| `./build.sh tidy` | `./buildv2.sh tidy` | Runs `go mod tidy` across root and all components in parallel |
| `./build.sh lint` | `./buildv2.sh lint` | Runs `go vet` across root and all components in parallel |
| `./build.sh fmt` | `./buildv2.sh fmt` | Runs `go fmt` across root and all components in parallel |
| `./build.sh codegen` | `./buildv2.sh codegen` | Runs `go generate` respecting topological DAG |
| `./build.sh update` | `./buildv2.sh update` | Tidies and generates code respecting topological DAG |
| `./build.sh work_init` | `./buildv2.sh work-init` | Generates a clean `go.work` for root and all 15 components |
| `./build.sh test_unit` | `./buildv2.sh test-unit` | Runs pure unit tests across all components in parallel |
| `./build.sh test_web` | `./buildv2.sh test-web` | Runs browser web tests (`sdkweb`, `sdkdocs`) |
| `./build.sh test` | `./buildv2.sh test` | Runs standard tests across all components + root + `verify` |
| `N/A` | `./buildv2.sh test-remote`| Runs isolated remote tests across components (explicit only) |
| `./build.sh verify` | `./buildv2.sh verify` | Runs `mold verify` (Go, Python, Web conformance) |
| GitHub Actions `build-sdks` | `./buildv2.sh bundle` | Builds distribution artifacts for `sdkpy`, `sdkweb`, and `i6cli` into `dist/` |
| `./build.sh version` | `./buildv2.sh version` | Prints current monorepo version |
| `./build.sh version-inc`| `./buildv2.sh version-inc`| Increments patch version in `versionz/version/version.go` |
| `./build.sh infer-demo` | `./buildv2.sh infer-demo` | Launches Python inference demo server |
| `./build.sh comps_exec ...` | `./buildv2.sh dispatch -- ...` | Runs command across all components in DAG order |

### Component-Level Commands (`./buildv2.sh comp <name> <cmd>`)
Replaces `./comp.sh <comp> <cmd>`:
- `./buildv2.sh comp <name> clean`
- `./buildv2.sh comp <name> tidy`
- `./buildv2.sh comp <name> lint`
- `./buildv2.sh comp <name> fmt`
- `./buildv2.sh comp <name> codegen`
- `./buildv2.sh comp <name> update` (tidy + codegen)
- `./buildv2.sh comp <name> test-unit`
- `./buildv2.sh comp <name> test-web` (where applicable)
- `./buildv2.sh comp <name> test-script` (where `cmd_unit_test.sh` exists)
- `./buildv2.sh comp <name> test-remote`
- `./buildv2.sh comp <name> test` (standard test bundle for component)
- `./buildv2.sh comp <name> bundle` (`sdkpy`, `sdkweb`, and `i6cli` only)
- `./buildv2.sh comp <name> version`
- `./buildv2.sh comp <name> local-release [version]`

### Complete Local Release Management (`./buildv2.sh release <cmd>`)
Replaces both `build.sh release` and `.github/workflows/release.yml`:
- `./buildv2.sh release check`: Pre-flight verification (clean tree, synced upstream, tag check, no private deps).
- `./buildv2.sh release exists [version]`: Validates that tag exists locally or remotely.
- `./buildv2.sh release not-exists [version]`: Validates that tag does NOT exist.
- `./buildv2.sh release local [version]`: Performs full monorepo release locally without pushing.
- `./buildv2.sh release push [version]`: Pushes branch `HEAD` and all 16 tags to origin in one atomic push.
- `./buildv2.sh release do [version]`: **Full end-to-end atomic release**:
  1. Check pre-flight conditions.
  2. Perform topological local release & tagging for all 15 components + root.
  3. Atomic push of branch `HEAD` and all 16 tags to `origin`.
  4. Bundle multi-language distributions (`dist/*`).
  5. Deploy Python, Web SDK, and CLI distributions to `gh-pages` with index generation (no GitHub Releases downloads).
- `./buildv2.sh release edge`: **Full local edge release channel**:
  1. Check pre-flight conditions and query remote edge manifest.
  2. Bundle edge distributions (`dist/*`).
  3. Deploy edge artifacts to `gh-pages` (`release/sdkweb/edge`, `release/sdkpy/edge`, `release/i6/edge`, root `install.sh`).
  4. Fast-forward and push `main:next` to `origin`.
- `./buildv2.sh release drop <version>...`: Drops all release tags locally and remotely, removes version directory from `gh-pages` with re-indexing, and purges local Go module cache.

### Dependency Synchronization Commands (`./buildv2.sh dep <cmd>`)
Replaces `cmd_i6gox_set_version` and `cmd_i6sdk_set_version`:
- `./buildv2.sh dep set-gox <version>`: Updates all `github.com/infinity6-ai/gox/*` references across all 15 `go.mod` files.
- `./buildv2.sh dep set-sdk <version>`: Updates all internal `github.com/infinity6-ai/i6sdk/*` references across all 15 `go.mod` files.

---

## 7. Testing & Quality Assurance Plan for `_build`

In accordance with workspace conventions (`GEMINI.md`), testing for the `_build` system will follow the **Explicit Scenario Sub-Test** pattern using `github.com/stretchr/testify/require`.

### Unit Test Suites in `_build/internal/...`
1. **`comps_unit_test.go`**:
   - Registry verification: Exactly 15 components registered in correct DAG order.
   - Graph validation: No cycles, no duplicate names, all dependency names exist in registry.
   - Filesystem verification: All 15 directories exist on disk with valid `go.mod` files.
   - Capability flags: Accurate detection of `HasTestScript`, `HasBundle`, and `HasWebTest`.
2. **`versioninc_unit_test.go`**:
   - `Next`: Correctly increments patch numbers (`v0.0.49` -> `v0.0.50`, `v0.0.9` -> `v0.0.10`).
   - `IncrementFile`: Accurately parses and rewrites `version.go` in a temporary test directory.
3. **`ghpages_unit_test.go`**:
   - Directory index generation: Validates breadcrumbs, file size formatting, and escaping.
   - Landing page integration: Verifies `index.html` matches `.github/landing.html`.
4. **`builder_unit_test.go`**:
   - Root target presence: Ensures all root commands (`clean`, `tidy`, `update`, `test`, `verify`, `bundle`, etc.) are registered on Hub.
   - Component pipe registration: Ensures all 15 components have their respective pipes.
   - DAG dependency verification: Verifies `codegen`, `update`, and `local-release` pipes follow topological dependencies.
   - Strict remote test isolation: Guarantees `test` does NOT depend on `test-remote` for root or any component.
   - Cobra CLI tree mounting: Verifies all subcommands (`comp`, `release`, `code`, `dep`) are mounted.
5. **`tasks_unit_test.go`**:
   - Fast runs: Verifies `Fmt`, `Lint`, and `CheckUnit` succeed on `versionz`.
   - `shgodev`: Verifies `gomod dep set-version` and `gomod check no-replaces` execute via virtual proc.
   - `WorkInit`: Validates generation of valid `go.work` in a temporary directory.
   - Git operations: Tests `CodeIsClean`, `ReleaseExists`, and `ReleasePush` against temporary mock Git repositories.
   - Error handling: Ensures command failures panic cleanly with actionable errors via `execllel`.

---

## 8. Implementation Roadmap

### Phase 1: Environment & Module Setup
- [x] Add `tools.go` to monorepo root.
- [x] Add dependencies (`execllel`, `cobra`, `pflag`, `testify`, `shgodev`) to root `go.mod`.
- [x] Run `go mod tidy` in root.
- [x] Create executable wrapper `buildv2.sh`.

### Phase 2: Core Data Structures & Helpers
- [x] Implement `_build/internal/comps/comps.go` (15 components DAG, `sdkdocs` -> `forgez`).
- [x] Implement `_build/internal/comps/comps_unit_test.go`.
- [x] Implement `_build/internal/versioninc/versioninc.go` & unit tests.
- [x] Integrate `github.com/infinity6-ai/gox/godev/shgodev` virtual proc (superseding `modedit`).
- [x] Implement `_build/internal/ghpages/` (`ghpages.go`, `ghpages_index.go`, and unit tests).

### Phase 3: Task Implementations
- [x] Implement `tasks_code.go` (`Tidy`, `Lint`, `Fmt`, `Codegen`).
- [x] Implement `tasks_check.go` (`CheckUnit`, `CheckWeb`, `CheckScript`, `CheckConformance`, `CheckRemote`).
- [x] Implement `tasks_bundle_cli.go` (`BundleCli`).
- [x] Implement `tasks_bundle_py.go` (`BundleSdkPy`).
- [x] Implement `tasks_bundle_web.go` (`BundleSdkWeb`).
- [x] Implement `tasks_bundle_common.go` (shared archiving, checksums, copying).
- [x] Implement `tasks_bundle_dist.go` (`BundleDist`).
- [x] Implement `tasks_git.go` (`LocalGitEnv`, `CodeIsClean`).
- [x] Implement `tasks_work.go` (`WorkInit`).
- [x] Implement `tasks_version.go` (`VersionInc`, `CurrentVersion`).
- [x] Implement `tasks_release.go` (`LocalReleaseComp`, `LocalReleaseRoot`, `ReleaseDrop`, `ReleasePush`, `ReleaseDo`, `ReleaseExists`).
- [x] Implement `tasks_edge.go` (`ReleaseEdge`).
- [x] Implement `tasks_dispatch.go` (`Dispatch`).
- [x] Implement `tasks_demo.go` (`InferDemo`).
- [x] Implement `tasks_unit_test.go`.

### Phase 4: Builder Assembly & Entrypoint
- [x] Implement `_build/internal/builder/builder.go` (Hub pipes & DAG wiring).
- [x] Implement `_build/internal/builder/builder_unit_test.go`.
- [x] Implement `_build/main.go` (anti-recursion, Cobra CLI, error formatting).

### Phase 5: Verification & Parity Testing
- [ ] Run `./buildv2.sh test-root` to ensure all internal `_build` unit tests pass.
- [ ] Run `./buildv2.sh fmt` and `./buildv2.sh lint`.
- [ ] Run `./buildv2.sh work-init` and verify generated `go.work`.
- [ ] Run `./buildv2.sh codegen` and verify outputs match legacy `./build.sh codegen`.
- [ ] Run `./buildv2.sh verify` and verify SDK conformance passes.
- [ ] Run `./buildv2.sh test-unit` and verify all component tests pass.
- [ ] Run `./buildv2.sh bundle` and verify all 3 SDK targets (`sdkpy`, `sdkweb`, `i6cli`) build cleanly into `dist/`.
- [ ] Compare execution speed and output clarity between `build.sh` and `buildv2.sh`.

### Phase 6: Migration & GitHub Actions Retirement
- [ ] Update documentation references (`README.md`, `GEMINI.md`).
- [ ] Remove GitHub Actions release workflow: `rm .github/workflows/release.yml`.
- [ ] Retire legacy scripts `build.sh` and `comp.sh` (or replace with wrappers delegating to `./buildv2.sh`).
