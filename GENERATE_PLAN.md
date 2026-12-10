# Architecture Plan: Complete Retirement of `mold` & In-Memory Monorepo Codegen

## 1. Executive Summary & Core Objectives

### Current Bottlenecks
1. **84 Scattered `//go:generate` Directives**: 78 leaf endpoint files execute `go run -C ../../mold . schemagen`. Directives rely on brittle relative paths (`../../mold`, `../../../../../mold`).
2. **Extreme Codegen Overhead**: `./build.sh codegen` compiles and runs `mold` 78 separate times in subprocesses, taking ~8.5s real time and burning **~80 seconds of CPU time**.
3. **Module Dependency Lock**: `mold` contains `moldsdk`, which imports `sdkspecz`. Because `sdkspecz` imports all API components, API components cannot import `mold` as a Go library without causing a cyclic dependency (`apidatasetz -> mold -> sdkspecz -> apidatasetz`).
4. **Architectural Redundancy**: `mold` is a grab-bag component containing two unrelated concerns:
   - Low-level AST code generators (`schemagen`, `apisgen`).
   - High-level multi-language SDK modeling and conformance verification (`moldsdk`, `verify`).

### Objectives
1. **Completely Retire and Delete `mold`**: Shrink the monorepo from 15 to 14 components.
2. **Relocate All Capabilities to Their Natural Architectural Homes**:
   - `moldsdk`, `moldsdkfunc`, and `verify` $\longrightarrow$ **`forgez`** (the multi-language SDK generator & verifier).
   - `apisgen` $\longrightarrow$ **`sdkspecz/internal/apisgen`** (private generator for `sdkspecz` stubs).
   - `schemagen` $\longrightarrow$ **`sdkcorez/schemagen`** (foundational schema generator used by all API packages).
3. **Pure In-Memory Execution**: Implement `schemagen.GenerateTree(root)` so each component generates in a single in-process pass (< 50ms).
4. **Replace 84 Scattered Leaf Directives with Single Root Directives**:
   - Each component has exactly one `//go:generate go run . generate` in its root `main.go`.
   - Every generator runs via direct Go library imports—zero CLI subprocesses, zero relative path navigation.
5. **Continuous Production Readiness**: Every milestone must satisfy the strict **Universal Verification Gate** before proceeding.

---

## 2. Package Relocation Matrix

| Current Location in `mold` | New Architectural Home | Rationale & Consumers |
| :--- | :--- | :--- |
| `mold/moldsdk` | **`forgez/forgesdk`** | Extracts `SdkModel` from `sdkspecz`. Consumed by `forgejs`, `forgepy`, `forgedoc`, and `sdkmodel` export. |
| `mold/moldsdkfunc` | **`forgez/forgesdkfunc`** | SDK function parser. Consumed by `forgesdk`, `forgedoc`, and `i6cli`. |
| `mold` `verify` command | **`forgez` `verify` command** | Conformance testing Go/Python/Web SDKs against `SdkModel`. Consumed by `./build.sh verify`. |
| `mold/apisgen` | **`sdkspecz/internal/apisgen`** | Generates `apis.donotedit.go` and `sdkfuncs.donotedit.go`. Used exclusively by `sdkspecz`. |
| `mold/schemagen` | **`sdkcorez/schemagen`** | Generates `.donotedit.go` schema references for all Go API structs. Consumed by `sdkcorez` and all API components. |
| **`mold` component** | **DELETED** | Monorepo is streamlined from 15 to 14 components. |

---

## 3. Monorepo Dependency DAG: Before vs After

### Before (15 Components, Cyclic Lock)
```
Level 1: versionz
Level 2: sdkcorez
Level 3: apiuserz, apidatasetz, apiingestz, apipipez, apitfz
Level 4: sdkspecz       (requires Level 3 APIs)
Level 5: mold           (requires sdkspecz! -> cannot be imported by Levels 2-4)
Level 6: forgez         (requires mold, sdkspecz, APIs)
Level 7: sdkgo, sdkweb, sdkpy, sdkdocs, i6cli
```

### After (14 Components, Clean Acyclic Hierarchy)
```
Level 1: versionz
Level 2: sdkcorez       (holds sdkcorez/schemagen; self-generating via direct import)
Level 3: apiuserz, apidatasetz, apiingestz, apipipez, apitfz
                        (already depend on sdkcorez; import sdkcorez/schemagen directly)
Level 4: sdkspecz       (holds sdkspecz/internal/apisgen; self-generating via direct import)
Level 5: forgez         (holds forgesdk, forgesdkfunc, verify, and all SDK generators)
Level 6: sdkgo, sdkweb, sdkpy, sdkdocs, i6cli
                        (import forgez directly as a Go library)
```

---

## 4. Universal Verification Gate (Mandatory at Every Milestone)

To guarantee that the repo remains **100% production-ready and releasable** throughout the migration, the following automated gate must pass at the completion of each milestone:

1. `go work sync` succeeds with zero errors.
2. `./build.sh test` passes across all components and root unit tests.
3. `./build.sh codegen` runs cleanly.
4. `git status` confirms **ZERO uncommitted diffs** in generated code (bit-for-bit parity).
5. `./build.sh verify` passes (SDK API schema conformance).
6. `./build.sh bundle` completes successfully.

---

## 5. Implementation Milestones

### Milestone 1: Relocate `moldsdk`, `moldsdkfunc`, and `verify` to `forgez` [DONE]

*Goal: Move all high-level modeling and verification out of `mold` into `forgez`.*

1. **Move packages into `forgez`**:
   - Copy `mold/moldsdk` $\rightarrow$ `forgez/forgesdk`.
   - Copy `mold/moldsdkfunc` $\rightarrow$ `forgez/forgesdkfunc`.
2. **Move verification and SDK model commands to `forgez`**:
   - Migrate `moldsdk.Verify` logic to `forgez/forgesdk`.
   - Add `verify` and `sdkmodel` commands to `forgez/cmdforgez/cmdforgez.go`.
3. **Update workspace imports**:
   - Update `forgez/forgejs/...`, `forgez/forgepy/...`, `forgez/forgedoc/...`, `forgez/forgesample/...`.
   - Update `i6cli/internal/cmd/cmdfuncs/cmddescribe/cmddescribe.go` to import `forgez/forgesdkfunc`.
   - Update `sdkweb/cmdsdkweb/cmdgenerate.go` and `sdkpy/cmdsdkpy/cmdgenerate.go`.
4. **Update `sdkdocs` to direct library execution**:
   - Add `github.com/infinity6-ai/i6sdk/forgez` to `sdkdocs/go.mod`.
   - Add `generate` command in `sdkdocs/cmdsdkdocs/cmdgenerate.go` calling `forgedocbundle.WriteDir`.
   - Update `sdkdocs/main.go` from `go run -C ../forgez . doc` to `go run . generate`.
5. **Update Build Tool**:
   - In `_build/internal/tasks/tasks_check.go`, update `CheckConformance` to run `forgez verify` instead of `mold verify`.
6. **Execute Universal Verification Gate (Milestone 1)**.

---

### Milestone 2: Relocate `apisgen` to `sdkspecz` & `schemagen` to `sdkcorez` [DONE]

*Goal: Move the low-level code generators into their foundational host components.*

1. **Move `apisgen` to `sdkspecz`**:
   - Copy `mold/apisgen` $\rightarrow$ `sdkspecz/internal/apisgen`.
   - Add `generate` Cobra command to `sdkspecz/cmdsdkspecz/cmdgenerate.go` calling `apisgen.GenerateDir("sdkspecz")`.
   - Update `sdkspecz/main.go` to include `//go:generate go run . generate`.
   - Remove `//go:generate go run -C ../../mold . apisgen` from `sdkspecz/sdkspecz/apis.go`.
2. **Move `schemagen` to `sdkcorez`**:
   - Copy `mold/schemagen` $\rightarrow$ `sdkcorez/schemagen`.
   - Add `schemagen.GenerateTree(root string) ([]string, error)` to recursively scan a component tree in-process.
   - Add comprehensive unit tests for `schemagen.GenerateTree` in `sdkcorez/schemagen/`.
3. **Add `generate` Cobra command to `sdkcorez`**:
   - Add `sdkcorez/cmdsdkcorez/cmdgenerate.go` calling `schemagen.GenerateTree(".")`.
   - Update `sdkcorez/main.go` to include `//go:generate go run . generate`.
4. **Execute Universal Verification Gate (Milestone 2)**.

---

### Milestone 3: Add Component-Root Codegen & Purge 78 Leaf Directives [DONE]

*Goal: Switch all API components to direct library calls and delete all scattered leaf directives.*

1. **Add `generate` command to all API components**:
   - `apiuserz/cmdapiuserz/cmdgenerate.go` calling `schemagen.GenerateTree(".")`
   - `apidatasetz/cmdapidatasetz/cmdgenerate.go` calling `schemagen.GenerateTree(".")`
   - `apiingestz/cmdapiingestz/cmdgenerate.go` calling `schemagen.GenerateTree(".")`
   - `apipipez/cmdapipipez/cmdgenerate.go` calling `schemagen.GenerateTree(".")`
   - `apitfz/cmdapitfz/cmdgenerate.go` calling `schemagen.GenerateTree(".")`
2. **Update component roots**:
   - Add `//go:generate go run . generate` to root `main.go` of `apiuserz`, `apidatasetz`, `apiingestz`, `apipipez`, `apitfz`.
3. **Delete all 78 scattered leaf `//go:generate` directives**:
   - Remove from all 20 packages in `apidatasetz`.
   - Remove from all 18 packages in `apiuserz`.
   - Remove from all 27 packages in `sdkcorez`.
   - Remove from all 7 packages in `apipipez`.
   - Remove from all 4 packages in `apiingestz`.
   - Remove from all 2 packages in `apitfz`.
4. **Benchmark Codegen Speed**:
   - Confirm `./build.sh codegen` drops from ~8.5s (80s CPU) to **< 1.5s real time (< 3s CPU)**.
5. **Execute Universal Verification Gate (Milestone 3)**.

---

### Milestone 4: Retire `mold` & Update Monorepo Registry to 14 Components [DONE]

*Goal: Completely delete the `mold` directory and update all monorepo tooling.*

1. **Remove `mold` from `_build`**:
   - In `_build/internal/comps/comps.go`, remove `mold` from the registry (reducing from 15 to 14 components):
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
         {Name: "forgez", Deps: []string{"sdkspecz", "apidatasetz", "apiuserz", "sdkcorez", "versionz"}},
         {Name: "sdkgo", Deps: []string{"sdkspecz", "sdkcorez", "apidatasetz", "apiingestz", "apitfz", "apiuserz", "versionz"}},
         {Name: "i6cli", Deps: []string{"sdkgo", "forgez", "sdkspecz", "sdkcorez", "apidatasetz", "apiingestz", "apipipez", "apitfz", "apiuserz", "versionz"}},
         {Name: "sdkweb", Deps: []string{"forgez", "sdkspecz", "versionz"}},
         {Name: "sdkpy", Deps: []string{"forgez", "sdkspecz", "versionz"}},
         {Name: "sdkdocs", Deps: []string{"forgez", "versionz"}},
     }
     ```
2. **Remove `mold` references from downstream `go.mod` files**:
   - Remove `mold` from `forgez/go.mod`, `i6cli/go.mod`, `sdkweb/go.mod`, `sdkpy/go.mod`.
3. **Delete `mold/` directory**:
   - Remove `/home/hex/proj/i6/i6sdk/mold`.
4. **Rebuild workspace**:
   - Run `./build.sh work-init` and `go work sync`.
5. **Update documentation**:
   - Update `README.md` and `GEMINI.md` to reflect the 14-component architecture.
6. **Execute Universal Verification Gate (Final Milestone 4)**.
