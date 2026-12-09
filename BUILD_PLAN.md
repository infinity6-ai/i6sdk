# Monorepo Build System v2 Plan (`_build` & `buildv2.sh`)

## 1. Executive Summary

This document specifies the architectural plan to modernize the `i6sdk` monorepo build, test, and release orchestration. Following the proven design established in `../gox/build.sh` and `../gox/_build`, this plan defines a compiled, type-safe, DAG-driven Go CLI tool (`_build/`) paired with a lightweight shell wrapper (`buildv2.sh`).

### Core Objectives
1. **Type-Safe DAG Pipeline**: Replace fragile, monolithic bash loops (`build.sh`, `comp.sh`) with a declarative pipeline graph using `github.com/infinity6-ai/execllel` (`execllel`, `pipellel`, `pipellelcmd`, `shs`).
2. **Parallelism & Concurrency**: Execute independent component operations (`tidy`, `lint`, `fmt`, `codegen`, `test`) in parallel, while respecting inter-module dependencies during `update` and `local-release`.
3. **Atomic Monorepo Releases**: Implement 100% local, offline release commits and tags using Git URL redirection (`LocalGitEnv`), concluding with a single, atomic network push of branch `HEAD` and all 16 tags (15 components + 1 root).
4. **Strict Test Isolation**: Enforce clean separation between fast standard tests (`test-unit`, `test-web`, `test-script`) and expensive external tests (`test-remote`), preventing flaky network tests from polluting standard builds.
5. **Zero-Downtime Transition**: Introduce `buildv2.sh` side-by-side with the existing `build.sh` and `comp.sh`. Ensure 100% functional parity before retiring legacy scripts.

---

## 2. Architecture Comparison: `i6sdk` vs. `gox`

While `_build` in `i6sdk` directly adopts the structural patterns of `gox/_build`, `i6sdk` possesses unique architectural characteristics, specialized build hooks, and additional language targets.

| Dimension | `gox` Monorepo | `i6sdk` Monorepo |
| :--- | :--- | :--- |
| **Component Count** | 12 Go modules | 15 components (Go, Python, TypeScript/Web, Docs) |
| **Internal Dep Base** | `github.com/infinity6-ai/gox/` | `github.com/infinity6-ai/i6sdk/` |
| **External Monorepos**| None (foundation layer) | Depends directly on `github.com/infinity6-ai/gox/*` |
| **Multi-Language SDKs** | Go only (`brwjsz` has minimal JS) | Go (`sdkgo`), Python (`sdkpy`), Web/JS (`sdkweb`) |
| **Code Generation** | `go generate ./...` | `mold` (schema & APIs), `forgez` (Python & Web SDKs, HTML docs) |
| **Conformance Verification** | None | `mold verify` (validates Go, Python, and Web SDK API conformance) |
| **Distribution Bundling** | None | `sdkweb` (`tsc`, DTS merge, `esbuild`), `i6cli` (cross-platform static binaries) |
| **Pre-Release Channels** | None | `edge-release` (fast-forwards `next` branch, validates remote version manifest) |
| **Documentation Service** | None | `sdkdocs` (serves generated HTML reference docs via `brwjsz` / `httpz`) |

---

## 3. Dependency Graph & Component Topology

The 15 components in `i6sdk` form a strict Directed Acyclic Graph (DAG) with zero cycles. The `_build` system will register them in exact topological order:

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
                   │
                   ▼
               [sdkdocs]
```

### Component Registry Definition (`comps.Comp`)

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
    {Name: "sdkdocs", Deps: []string{"versionz"}},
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
        │   ├── comps.go          # 15-component registry, DAG validation, path checks
        │   └── comps_unit_test.go
        ├── modedit/
        │   ├── modedit.go        # Type-safe go.mod parser/rewriter for dependency versions
        │   └── modedit_unit_test.go
        ├── versioninc/
        │   ├── versioninc.go     # Semantic version reader/incrementer for versionz
        │   └── versioninc_unit_test.go
        └── tasks/
            ├── tasks_check.go    # Test runners: unit, web, script, remote, conformance
            ├── tasks_code.go     # Code operations: tidy, lint, fmt, codegen
            ├── tasks_bundle.go   # Artifact bundlers: sdkweb (esbuild), i6cli (cross-compile)
            ├── tasks_release.go  # Atomic release: LocalReleaseComp, LocalReleaseRoot, push
            ├── tasks_edge.go     # Edge release pre-flight & fast-forward push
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
  - `HasTestScript(repoDir, comp)`: Returns true if `comp/cmd_unit_test.sh` exists (present in `sdkpy` and `sdkweb`).
  - `HasBundle(comp)`: Returns true for `sdkweb` and `i6cli`.
  - `HasWebTest(comp)`: Returns true for `sdkweb` and `sdkdocs`.

### 5.5 Module Dependency Editor (`_build/internal/modedit/`)
Replaces fragile `sed -i` expressions from `comp.sh` with a pure Go, tested utility:
- `SetDependencyVersion(goModPath string, modulePrefix string, newVersion string) error`:
  Updates direct requirements matching `modulePrefix` (e.g. `github.com/infinity6-ai/i6sdk/` or `github.com/infinity6-ai/gox/`) to `newVersion`.
- Preserves module structure and comments.

### 5.6 Version Manager (`_build/internal/versioninc/`)
- Reads canonical version from `versionz/version/version.go` (`return "v0.0.X"`).
- `Next(currentVersion string)`: Computes next patch version (`v0.0.49` -> `v0.0.50`).
- `IncrementFile(filePath string)`: Atomically rewrites `version.go` and returns the new version string.

### 5.7 Task Implementations (`_build/internal/tasks/`)

#### A. Code Maintenance (`tasks_code.go`)
- `Tidy(r, comp)`: Runs `go -C <comp> mod tidy` (or with `LocalGitEnv` for root).
- `Lint(r, comp)`: Runs `go -C <comp> vet ./...` (or `_build` internal packages for root).
- `Fmt(r, comp)`: Runs `go -C <comp> fmt ./...`.
- `Codegen(r, comp)`: Runs `go -C <comp> generate ./...`.

#### B. Verification & Testing (`tasks_check.go`)
- `CheckUnit(r, comp)`: `go -C <comp> test -run '^TestUnit.*$' ./...`.
- `CheckWeb(r, comp)`: `go -C <comp> test -v -count=1 -timeout=90s -run '^TestWeb.*$' ./...` (with automatic retry for browser disconnects in `sdkweb` and `sdkdocs`).
- `CheckScript(r, comp)`: Executes `./cmd_unit_test.sh all` inside components with test scripts (`sdkpy`, `sdkweb`).
- `CheckConformance(r, repoDir)`: Runs `go -C mold run . verify` across Go, Python, and Web SDKs.
- `CheckRemote(r, comp)`: Runs `go -C <comp> test -run '^TestRemote.*$' ./...` (STRICTLY isolated from standard test targets).
- `CheckRoot(r, repoDir)`: Runs unit tests for `_build/internal/...`.

#### C. Specialized Bundlers (`tasks_bundle.go`)
- `BundleSdkWeb(r, repoDir)`:
  1. `npm install` inside `sdkweb`
  2. `npx tsc` (generates `.d.ts` into `dist/types`)
  3. Stitches `.d.ts` into `dist/bundle/i6sdkweb.d.ts`
  4. `npx esbuild` builds `i6sdkweb.js`, `i6sdkweb.min.js`, and module outputs
- `BundleCli(r, repoDir)`:
  1. Multi-platform parallel cross-compilation for `linux/amd64`, `linux/arm64`, `darwin/arm64`, `darwin/amd64`, `windows/amd64`
  2. Packaging into `.tar.gz` and `.zip` archives inside `i6cli/dist`
  3. Generating base64 bypass files (`*.base64.txt`)
  4. Generating SHA256 checksums and `dist/version.json` manifest

#### D. Atomic Monorepo Release (`tasks_release.go`)
Following the proven architecture from `../gox/ATOMIC_RELEASE.md`:
1. **Pre-flight Check (`release check`)**:
   - Verify working tree is clean via `shsgit.PorcelainCheck`
   - Verify synced with upstream via `shsgit.UpstreamCheck`
   - Verify tag does not already exist via `shsgit.TagExists --not <version>`
   - Verify no private repository imports (`go.code.infinity6.ai`)
2. **Topological Local Release (`LocalReleaseComp`)**:
   For each of the 15 components in DAG order:
   - Update sibling dependency versions using `modedit`
   - `go mod tidy` executed under `LocalGitEnv`
   - Run unit, web, and script tests under `LocalGitEnv`
   - If `go.mod` or `go.sum` changed, create local git commit: `release: <comp>/<version>`
   - Create local git tag: `<comp>/<version>` (NO network push)
   - Warm Go module cache locally: `go mod download github.com/infinity6-ai/i6sdk/<comp>@<version>`
3. **Root Local Release (`LocalReleaseRoot`)**:
   - Update root `go.mod`, tidy under `LocalGitEnv`, commit locally if changed, tag root `<version>`.
4. **Conformance Gate**:
   - Run `mold verify`.
5. **Atomic Push (`ReleasePush`)**:
   - Single push of branch `HEAD`: `git push origin HEAD`
   - Single push of all 16 tags: `git push origin <tag1> ... <tag15> <root-tag>`
6. **Safety & Rollback**:
   - If any step fails during the local loop, remote origin has zero changes. Local tags can be wiped cleanly.

#### E. Edge Release Channel (`tasks_edge.go`)
- Verifies execution is strictly on the `main` branch.
- Verifies no private dependencies (`go.code.infinity6.ai`).
- Verifies working tree is clean and synced with upstream.
- Queries remote edge version manifest (`https://sdk.lp.infinity6.ai/release/i6/edge/version.json`) to guarantee current version has not already been deployed to edge.
- Fast-forwards `next` branch to match `main` and pushes `main:next` to origin without `--force`.

#### F. Release Cleanup (`ReleaseDrop`)
- Drops release tags across all 15 components and root locally in a single command (`git tag -d ...`).
- Queries remote tags via `git ls-remote --tags origin` and deletes matching tags in a single push (`git push origin --delete ...`).
- Optional flags to delete GitHub Release via `gh release delete` and purge local Go module cache (`$GOPATH/pkg/mod/...`).

#### G. Workspace Initialization (`tasks_work.go`)
- Removes existing `go.work` and `go.work.sum`.
- Runs `go work init . ./versionz ./sdkcorez ...` for all 15 components.

#### H. Topological Command Dispatch (`tasks_dispatch.go`)
- Executes arbitrary commands (`./buildv2.sh dispatch -- <cmd> [args...]`) across all 15 component directories respecting DAG prerequisites.

---

## 6. CLI Command Surface & Mapping

`buildv2.sh` will expose an intuitive, Cobra-backed CLI command hierarchy that directly supersedes `build.sh` and `comp.sh`:

### Root-Level Commands
| Legacy Command (`build.sh`) | New Command (`buildv2.sh`) | Description |
| :--- | :--- | :--- |
| `./build.sh clean` | `./buildv2.sh clean` | Recursively cleans `target` and `dist` across all components |
| `./build.sh tidy` | `./buildv2.sh tidy` | Runs `go mod tidy` across root and all components in parallel |
| `./build.sh lint` | `./buildv2.sh lint` | Runs `go vet` across root and all components in parallel |
| `./build.sh fmt` | `./buildv2.sh fmt` | Runs `go fmt` across root and all components in parallel |
| `./build.sh codegen` | `./buildv2.sh codegen` | Runs `go generate` across all components in parallel |
| `./build.sh update` | `./buildv2.sh update` | Tidies and generates code respecting the topological DAG |
| `./build.sh work_init` | `./buildv2.sh work-init` | Generates a clean `go.work` for root and all 15 components |
| `./build.sh test_unit` | `./buildv2.sh test-unit` | Runs pure unit tests across all components in parallel |
| `./build.sh test_web` | `./buildv2.sh test-web` | Runs browser web tests (`sdkweb`, `sdkdocs`) |
| `./build.sh test` | `./buildv2.sh test` | Runs standard tests across all components + root + `verify` |
| `N/A` | `./buildv2.sh test-remote`| Runs isolated remote tests across components (explicit only) |
| `./build.sh verify` | `./buildv2.sh verify` | Runs `mold verify` (Go, Python, Web conformance) |
| `./comp.sh sdkweb bundle`<br>`./comp.sh i6cli bundle` | `./buildv2.sh bundle` | Builds distribution artifacts for `sdkweb` and `i6cli` |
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
- `./buildv2.sh comp <name> bundle` (`sdkweb` and `i6cli` only)
- `./buildv2.sh comp <name> version`
- `./buildv2.sh comp <name> local-release [version]`

### Release Management Commands (`./buildv2.sh release <cmd>`)
- `./buildv2.sh release check`: Pre-flight release verification (clean tree, synced upstream, tag check, no private deps).
- `./buildv2.sh release exists [version]`: Validates that tag exists locally or remotely.
- `./buildv2.sh release not-exists [version]`: Validates that tag does NOT exist.
- `./buildv2.sh release local [version]`: Performs full monorepo release locally without pushing.
- `./buildv2.sh release push [version]`: Pushes branch HEAD and all 16 tags to origin in one command.
- `./buildv2.sh release do [version]`: Full end-to-end atomic release (check -> local-release -> push).
- `./buildv2.sh release drop <version>...`: Drops all release tags locally and remotely for target versions.
- `./buildv2.sh release edge`: Runs safety checks and fast-forwards `next` branch to trigger edge CI.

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
2. **`modedit_unit_test.go`**:
   - Correctly updates `require` lines matching given prefix.
   - Preserves indirect requirements, comments, and Go version header.
   - Handles multi-line require blocks and single-line requires.
3. **`versioninc_unit_test.go`**:
   - `Next`: Correctly increments patch numbers (`v0.0.49` -> `v0.0.50`, `v0.0.9` -> `v0.0.10`).
   - `IncrementFile`: Accurately parses and rewrites `version.go` in a temporary test directory.
4. **`builder_unit_test.go`**:
   - Root target presence: Ensures all root commands (`clean`, `tidy`, `update`, `test`, `verify`, `bundle`, etc.) are registered on Hub.
   - Component pipe registration: Ensures all 15 components have their respective pipes.
   - DAG dependency verification: Verifies `update` and `local-release` pipes follow topological dependencies.
   - Strict remote test isolation: Guarantees `test` does NOT depend on `test-remote` for root or any component.
   - Cobra CLI tree mounting: Verifies all subcommands (`comp`, `release`, `code`, `dep`) are mounted.
5. **`tasks_unit_test.go`**:
   - Fast runs: Verifies `Fmt`, `Lint`, and `CheckUnit` succeed on `versionz`.
   - `WorkInit`: Validates generation of valid `go.work` in a temporary directory.
   - Git operations: Tests `CodeIsClean`, `ReleaseExists`, and `ReleasePush` against temporary mock Git repositories.
   - Error handling: Ensures command failures panic cleanly with actionable errors via `execllel`.

---

## 8. Implementation Roadmap

### Phase 1: Environment & Module Setup
- [ ] Add `tools.go` to monorepo root.
- [ ] Add dependencies (`execllel`, `cobra`, `pflag`, `testify`) to root `go.mod`.
- [ ] Run `go mod tidy` in root.
- [ ] Create executable wrapper `buildv2.sh`.

### Phase 2: Core Data Structures & Helpers
- [ ] Implement `_build/internal/comps/comps.go` (15 components DAG).
- [ ] Implement `_build/internal/comps/comps_unit_test.go`.
- [ ] Implement `_build/internal/versioninc/versioninc.go` & unit tests.
- [ ] Implement `_build/internal/modedit/modedit.go` & unit tests.

### Phase 3: Task Implementations
- [ ] Implement `tasks_code.go` (`Tidy`, `Lint`, `Fmt`, `Codegen`).
- [ ] Implement `tasks_check.go` (`CheckUnit`, `CheckWeb`, `CheckScript`, `CheckConformance`, `CheckRemote`).
- [ ] Implement `tasks_bundle.go` (`BundleSdkWeb`, `BundleCli`).
- [ ] Implement `tasks_git.go` (`LocalGitEnv`, `CodeIsClean`).
- [ ] Implement `tasks_work.go` (`WorkInit`).
- [ ] Implement `tasks_version.go` (`VersionInc`, `CurrentVersion`).
- [ ] Implement `tasks_release.go` (`LocalReleaseComp`, `LocalReleaseRoot`, `ReleaseDrop`, `ReleasePush`, `ReleaseExists`).
- [ ] Implement `tasks_edge.go` (`EdgeRelease`).
- [ ] Implement `tasks_dispatch.go` (`Dispatch`).
- [ ] Implement `tasks_demo.go` (`InferDemo`).
- [ ] Implement `tasks_unit_test.go`.

### Phase 4: Builder Assembly & Entrypoint
- [ ] Implement `_build/internal/builder/builder.go` (Hub pipes & DAG wiring).
- [ ] Implement `_build/internal/builder/builder_unit_test.go`.
- [ ] Implement `_build/main.go` (anti-recursion, Cobra CLI, error formatting).

### Phase 5: Verification & Parity Testing
- [ ] Run `./buildv2.sh test-root` to ensure all internal `_build` unit tests pass.
- [ ] Run `./buildv2.sh fmt` and `./buildv2.sh lint`.
- [ ] Run `./buildv2.sh work-init` and verify generated `go.work`.
- [ ] Run `./buildv2.sh codegen` and verify outputs match legacy `./build.sh codegen`.
- [ ] Run `./buildv2.sh verify` and verify SDK conformance passes.
- [ ] Run `./buildv2.sh test-unit` and verify all component tests pass.
- [ ] Compare execution speed and output clarity between `build.sh` and `buildv2.sh`.

### Phase 6: Migration & Transition
- [ ] Update documentation references (`README.md`, `GEMINI.md`).
- [ ] Update CI workflow (`.github/workflows/release.yml`) to invoke `./buildv2.sh`.
- [ ] Deprecate `build.sh` (or replace it with `exec ./buildv2.sh "$@"`).
