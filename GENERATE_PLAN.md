# Monorepo Codegen Architecture Plan: Direct Library Invocations & DAG Untangling

## 1. Executive Summary & Core Objectives

### Current Problems
1. **84 Scattered `//go:generate` Directives**: 78 leaf API packages each run `go run -C ../../mold . schemagen`. Directives rely on brittle relative paths (`../../mold`, `../../../../../mold`).
2. **Extreme Codegen Overhead**: `./build.sh codegen` compiles and runs `mold` 78 separate times via subprocesses, consuming ~80 seconds of CPU time.
3. **Module Dependency Cycle**: `mold` contains `moldsdk`, which imports `sdkspecz`. Because `sdkspecz` requires all API components, API components cannot import `mold` as a Go library without causing a cyclic dependency (`apidatasetz -> mold -> sdkspecz -> apidatasetz`).

### Objectives
1. **Move Job B (`moldsdk`, `moldsdkfunc`, `verify`, `sdkmodel`) from `mold` to `forgez`**.
2. **Strip `mold` of high-level dependencies**: `mold` becomes a foundational AST generator library (`schemagen`, `apisgen`) with zero internal monorepo dependencies other than `versionz`.
3. **Update Topological Registry in `_build`**: Move `mold` to Level 2 (before `sdkcorez` and `sdkspecz`).
4. **Implement In-Memory Batch Tree Scanning**: Add `schemagen.GenerateTree(root)` so an entire component generates in a single in-process pass (< 50ms).
5. **Convert All Components to Root `//go:generate go run . generate`**:
   - API components (`sdkcorez`, `apidatasetz`, `apiuserz`, `apiingestz`, `apipipez`, `apitfz`) import `mold/schemagen` directly.
   - `sdkspecz` imports `mold/apisgen` directly.
   - `sdkdocs` imports `forgez/forgedoc/forgedocbundle` directly (matching `sdkweb` and `sdkpy`).
6. **Purge all 78 scattered leaf `//go:generate` directives**.

---

## 2. Monorepo Dependency DAG: Before vs After

### Before (Cyclic Lock Workaround)
```
Level 1: versionz
Level 2: sdkcorez
Level 3: apiuserz, apidatasetz, apiingestz, apipipez, apitfz
Level 4: sdkspecz       (requires Level 3 APIs)
Level 5: mold           (requires sdkspecz! -> cannot be imported by Levels 2-4)
Level 6: forgez         (requires mold, sdkspecz, APIs)
Level 7: sdkgo, sdkweb, sdkpy, sdkdocs, i6cli
```
*Because Level 3 could not import Level 5, 78 leaf files used `go:generate go run -C ../../mold` out-of-process.*

### After (Pure Unidirectional Hierarchy)
```
Level 1: versionz
Level 2: mold           (Zero internal deps! Pure AST code generator: schemagen, apisgen)
Level 3: sdkcorez       (requires mold, versionz -> imports mold/schemagen directly)
Level 4: apiuserz, apidatasetz, apiingestz, apipipez, apitfz
                        (require mold, sdkcorez, versionz -> import mold/schemagen directly)
Level 5: sdkspecz       (requires Level 4 APIs, mold -> imports mold/apisgen directly)
Level 6: forgez         (requires sdkspecz, Level 4 APIs, Level 3 core -> holds SdkModel, verify, forgejs/py/doc)
Level 7: sdkgo, sdkweb, sdkpy, sdkdocs, i6cli
                        (require forgez directly as Go library)
```

---

## 3. Detailed Step-by-Step Implementation Plan

### Phase 1: Migrate Job B (`moldsdk`, `moldsdkfunc`, `verify`, `sdkmodel`) to `forgez`

1. **Move packages into `forgez`**:
   - `mold/moldsdk` $\rightarrow$ `forgez/forgesdk` (or `forgez/forgemodel`)
   - `mold/moldsdkfunc` $\rightarrow$ `forgez/forgesdkfunc`
2. **Migrate verification logic**:
   - Move `moldsdk.Verify` logic to `forgez/forgeverify` (or `forgesdk.Verify`).
   - Add `verify` command to `forgez/cmdforgez/cmdforgez.go`.
3. **Update imports across workspace**:
   - Update `forgez/forgejs/...`, `forgez/forgepy/...`, `forgez/forgedoc/...`, `forgez/forgesample/...`.
   - Update `i6cli/internal/cmd/cmdfuncs/cmddescribe/cmddescribe.go` to import from `forgez`.
   - Update `sdkweb/cmdsdkweb/cmdgenerate.go` and `sdkpy/cmdsdkpy/cmdgenerate.go`.
4. **Wire `sdkdocs` to direct library call**:
   - Add `github.com/infinity6-ai/i6sdk/forgez` to `sdkdocs/go.mod`.
   - Add `generate` command in `sdkdocs/cmdsdkdocs/cmdgenerate.go` calling `forgedocbundle.WriteDir`.
   - Update `sdkdocs/main.go` from `go run -C ../forgez . doc` to `go run . generate`.

### Phase 2: Refactor `mold` into a Lean Foundational Library

1. **Purge `mold` of high-level dependencies**:
   - Delete `mold/moldsdk` and `mold/moldsdkfunc` from `mold/`.
   - Remove `sdkspecz` and `sdkcorez` from `mold/go.mod`.
   - Retain only `schemagen` and `apisgen` in `mold/`.
2. **Update `mold/cmdmold`**:
   - Retain CLI commands `schemagen` and `apisgen` for backwards compatibility.
   - Remove `sdkmodel` and `verify` (now residing in `forgez`).
3. **Enhance `mold/schemagen` for In-Memory Batch Tree Scanning**:
   - Add `schemagen.GenerateTree(compDir string) ([]string, error)`:
     - Recursively walks `compDir`.
     - Skips hidden folders, `internal/codegen`, `cmd*`, `dist`, `node_modules`, `vendor`, etc.
     - Detects packages with `Api`, `Func`, or `TableData` structs.
     - Invokes AST generation in-memory and writes `<pkg>.donotedit.go`.
     - Ensures idempotent, deterministic output matching current files exactly.

### Phase 3: Update Monorepo Registry & Build Tool (`_build`)

1. **Update `_build/internal/comps/comps.go`**:
   - Reorder `mold` to Level 2:
     ```go
     {Name: "versionz"},
     {Name: "mold", Deps: []string{"versionz"}},
     {Name: "sdkcorez", Deps: []string{"mold", "versionz"}},
     {Name: "apiuserz", Deps: []string{"mold", "sdkcorez", "versionz"}},
     {Name: "apidatasetz", Deps: []string{"mold", "sdkcorez", "versionz"}},
     {Name: "apiingestz", Deps: []string{"mold", "sdkcorez", "versionz"}},
     {Name: "apipipez", Deps: []string{"mold", "sdkcorez", "versionz"}},
     {Name: "apitfz", Deps: []string{"mold", "sdkcorez", "versionz"}},
     {Name: "sdkspecz", Deps: []string{"mold", "apidatasetz", "apiingestz", "apipipez", "apitfz", "apiuserz", "sdkcorez", "versionz"}},
     {Name: "forgez", Deps: []string{"mold", "sdkspecz", "apidatasetz", "apiuserz", "sdkcorez", "versionz"}},
     ...
     ```
2. **Update `_build/internal/tasks/tasks_check.go`**:
   - In `CheckConformance`, update directory from `mold` to `forgez` (`go run . verify`).
3. **Run `./build.sh work-init` and `go work sync`**.

### Phase 4: Implement In-Memory Component Codegen & Root Commands

1. **Add `generate` Cobra command to each API component**:
   - `sdkcorez/cmdsdkcorez/cmdgenerate.go`
   - `apiuserz/cmdapiuserz/cmdgenerate.go`
   - `apidatasetz/cmdapidatasetz/cmdgenerate.go`
   - `apiingestz/cmdapiingestz/cmdgenerate.go`
   - `apipipez/cmdapipipez/cmdgenerate.go`
   - `apitfz/cmdapitfz/cmdgenerate.go`
   - In each, run `schemagen.GenerateTree(".")`.
2. **Add `generate` Cobra command to `sdkspecz`**:
   - `sdkspecz/cmdsdkspecz/cmdgenerate.go` calling `apisgen.GenerateDir("sdkspecz")`.
3. **Ensure `go.mod` files require `mold`**:
   - Add `require github.com/infinity6-ai/i6sdk/mold` to `sdkcorez`, `api*`, `sdkspecz`.

### Phase 5: Purge All 84 Scattered Leaf `//go:generate` Directives

1. **Remove 78 leaf directives**:
   - Remove `//go:generate go run -C ../../mold . schemagen` from all 78 files in `apidatasetz`, `apiuserz`, `sdkcorez`, `apipipez`, `apiingestz`, `apitfz`.
2. **Remove 1 spec directive**:
   - Remove `//go:generate go run -C ../../mold . apisgen` from `sdkspecz/sdkspecz/apis.go`.
3. **Update component roots**:
   - Add `//go:generate go run . generate` to `main.go` of:
     - `sdkcorez/main.go`
     - `apiuserz/main.go`
     - `apidatasetz/main.go`
     - `apiingestz/main.go`
     - `apipipez/main.go`
     - `apitfz/main.go`
     - `sdkspecz/main.go`
     - `sdkdocs/main.go`
   - (`sdkweb/main.go` and `sdkpy/main.go` already have `//go:generate go run . generate`).

### Phase 6: Validation, Conformance & Bundle Gate

1. **Codegen Parity Test**:
   - Run `./build.sh codegen`.
   - Run `git status` to ensure **ZERO uncommitted diffs** in generated code. All `.donotedit.go`, `apis.gen.go`, and SDK files must match bit-for-bit.
2. **Performance Benchmark**:
   - Verify codegen time drops from ~8.5s (80s CPU) to < 1.5s (< 3s CPU).
3. **Full Monorepo Test Suite**:
   - `./build.sh test` (all 15 components + root unit tests).
   - `./build.sh verify` (conformance test).
   - `./build.sh bundle` (bundling verification).
