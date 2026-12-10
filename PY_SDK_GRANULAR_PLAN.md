# Python SDK: Granular Per-Endpoint Generated Files Plan

## 1. Objective

Refactor the generated Python SDK package (`sdkpy/src/i6sdkpy/sdkapis/`) from monolithic single-file aggregators into true granular per-endpoint and per-workflow modules, establishing complete architectural parity with the Web SDK (`sdkweb/src/main/sdkapis/`).

### Target Layout
```text
sdkpy/src/i6sdkpy/sdkapis/
  __init__.py               # Data-driven root aggregator: config, types, apis, sdkfuncs, sdk
  config.py                 # SdkConfig presets and engine option TypedDicts
  sdk.py                    # Re-export of Sdk container
  types/
    __init__.py             # Canonical request & response TypedDict definitions
  apis/
    __init__.py             # Aggregator: Apis, ApiSamples, and flat backward-compatible methods
    <group>/
      __init__.py           # <Group>Apis, <Group>ApiSamples delegating to endpoint modules
      <method>.py           # def call(services, req=None, opts=None) -> Resp[T], def sample()
  sdkfuncs/
    __init__.py             # Aggregator: SdkFuncs, FuncSamples, and flat versioned methods
    <group>/
      __init__.py           # <Group>Funcs, <Group>FuncSamples delegating to workflow modules
      <method>.py           # def call(services, req=None, opts=None) -> T, def sample()
```

### Invariants & Non-Goals
- **Zero Breaking Changes**: Public surfaces (`Apis`, `ApiSamples`, `SdkFuncs`, `FuncSamples`, group classes, method names, signatures, docstrings, flat convenience methods) remain 100% backward-compatible.
- **Identical Wire Requests**: URLs, query parameters, header casing, JSON payloads, service URL selection, and token attenuation labels match existing behavior identically.
- **Handwritten Config**: `sdkpy/src/i6sdkpy/config.py` remains untouched and separate from generated `sdkapis/config.py`.

---

## 2. Current State & Root Causes

Today, `sdkpy generate` and `forgez py` invoke `forgepybundle.WriteDir` → `forgepygranular.Generate`.

| Generated File | Current Status | Issues to Fix |
|---|---|---|
| `apis/__init__.py` (~3600 lines) | **Monolithic Live** | Monolithic output of `forgepyapi.Write`. Embeds all group classes and flat methods. |
| `sdkfuncs/__init__.py` (~1200 lines) | **Monolithic Live** | Monolithic output of `forgepysdkfunc.Write`. Embeds all workflow functions. |
| `apis/<group>/<method>.py` | **Dead & Divergent** | Never imported. Passes `servname` instead of URL from config; uses `options=` instead of `opts=`; omits `labels`; omits `quote(..., safe='/')`; incomplete docstrings. |
| `sdkfuncs/<group>/<method>.py` | **Dead & Divergent** | Never imported. Wraps return in `Resp[T]` instead of raw returns; duplicate hand-coded dispatch logic. |
| `apis/<group>/__init__.py` | **Dead** | Never imported by root `apis/__init__.py`. |
| `sdkfuncs/<group>/__init__.py` | **Dead** | Never imported by root `sdkfuncs/__init__.py`. |
| `types/base.py`, `types.py` | **Dead Redundant** | Exact byte duplicates of `types/__init__.py`. |
| `apis.py`, `sdkfuncs.py` | **Dead Shadowed** | Shadowed by the directories of the same name. |
| Output Directory | **Dirty** | `WriteDir` never purges obsolete or renamed files; writes `os.ModePerm` (0777). |

---

## 3. Architectural Decisions

1. **Surface Snapshot Verification**: Maintain `sdkpy/tests/surface_snapshot.py` and a golden snapshot `sdkpy/tests/surface_baseline.json` permanently in the repository. Run snapshot validation as part of CI to guarantee that generator changes never alter public API surfaces.
2. **`dummy` Group Exports**: Include `DummyApis` and `DummyApiSamples` in `sdkapis.__all__` and `apis.__all__`, achieving parity with `sdkweb`.
3. **Endpoint Module Signature**:
   ```python
   def call(
       services: Any,
       req: Optional[Union[ReqType, Dict[str, Any]]] = None,
       opts: Optional[Union[ServiceOptions, Dict[str, Any]]] = None,
   ) -> Resp[RespPayloadType]: ...
   def sample() -> Dict[str, Any]: ...
   ```
   Taking `services` allows direct resolution of `services.config().serv_urls` and `services.invoker()`, perfectly matching `sdkweb`.
4. **Shared Body Generators**: Extract shared body-writing logic inside `forgepyapi` (`writeApiCallBody`) and `forgepysdkfunc` (`writeFuncCallBody`). Group class methods and standalone endpoint files must both call the same underlying Go writer to guarantee zero divergence.
5. **Output Directory Cleaning**: In `forgepybundle.WriteDir`, clean known generated targets (`apis/`, `sdkfuncs/`, `types/`, `config.py`, `sdk.py`, `__init__.py`, `types.py`, `apis.py`, `sdkfuncs.py`) before writing new files.

---

## 4. Verification Gate (Mandatory After Every Step)

Every step must pass the complete verification gate (**GATE**) before moving to the next:

1. **Go Unit Tests**:
   ```bash
   go test ./forgez/forgepy/... ./sdkpy/...
   ```
2. **Dual-Generator Parity**:
   ```bash
   rm -rf sdkpy/src/i6sdkpy/sdkapis
   (cd sdkpy && go run . generate)
   (cd forgez && go run . py --out /tmp/forgez-py)
   diff -r -x "__pycache__" sdkpy/src/i6sdkpy/sdkapis /tmp/forgez-py
   ```
3. **Bytecode Compilation**:
   ```bash
   python3 -m compileall -q sdkpy/src/i6sdkpy/sdkapis
   ```
4. **Python Unit Tests**:
   ```bash
   cd sdkpy && PYTHONPATH=src python3 -m unittest discover -s tests
   ```
   (Must pass all 71 baseline tests).
5. **Surface Snapshot Parity**:
   ```bash
   cd sdkpy && PYTHONPATH=src python3 tests/surface_snapshot.py check
   ```
   (Must match `surface_baseline.json` with 0 unexpected diffs).
6. **SDK Model Conformance**:
   ```bash
   cd mold && go run . verify ..
   ```

---

## 5. Detailed Execution Checklist

### Phase 1: Foundation & Baseline Safety Net

- [x] **Step 0: Surface Snapshot Harness**
  - Implement `sdkpy/tests/surface_snapshot.py`:
    - Record `sdkapis.__all__` and exported symbols.
    - Record signatures (`inspect.signature`) and docstrings for all classes and methods in `Apis`, `ApiSamples`, `SdkFuncs`, `FuncSamples`, and group classes.
    - Execute every API sample against a mock `services` instance recording `invoker.invoke_result` arguments (`method`, `url`, `json`, `opts`, `labels`).
    - Execute every SDKFunc sample against a mock `services` instance recording mock engine calls and return values.
  - Generate baseline: `PYTHONPATH=src python3 sdkpy/tests/surface_snapshot.py generate` -> `sdkpy/tests/surface_baseline.json`.
  - Add automated test `sdkpy/tests/test_surface_snapshot.py` to test runner.
  - Run **GATE**.

- [x] **Step 1: Output Directory Cleanup & Permissions**
  - In `forgez/forgepy/forgepybundle/forgepybundle.go`:
    - Clean known generated targets (`apis`, `sdkfuncs`, `types`, `config.py`, `sdk.py`, `__init__.py`, `types.py`, `apis.py`, `sdkfuncs.py`) in `outDir` prior to writing.
    - Write files with `0o644` and directories with `0o755`.
  - Add unit test in `forgepybundle_unit_test.go` verifying that pre-existing stale files are evicted.
  - Run **GATE**.

- [x] **Step 2: Eliminate Dead Duplicate Files**
  - In `forgez/forgepy/forgepygranular/forgepygranular.go`:
    - Stop emitting `types/base.py`, `types.py`, `apis.py`, and `sdkfuncs.py`.
    - Keep only `types/__init__.py`.
  - Verify no references exist: `git grep "sdkapis\.types\.base"`, `git grep "sdkapis\.apis\b"`.
  - Run **GATE**.

- [ ] **Step 3: Canonical Single Source for Method & File Names**
  - Replace internal casing and naming duplicates (`cleanApiMethodName`, `cleanFuncMethodName`, `toSnakeCase`) in `forgepygranular` with canonical `forgepyapi.MethodName` and `forgepysdkfunc.MethodName`.
  - Add unit test verifying that every endpoint file path matches `<group>/<MethodName>.py`.
  - Run **GATE**.

---

### Phase 2: Granular API Endpoints (`apis/`)

- [ ] **Step 4: Shared API Request Writer & Granular Endpoint Modules**
  - In `forgez/forgepy/forgepyapi/forgepyapi.go`:
    - Extract `writeApiCallBody(api, servicesVar, optsVar)` helper containing URL formatting (`quote(..., safe='/')`), base URL resolution (`config().serv_urls`), auth labels, and kwargs.
    - Add `WriteEndpointFile(ctx, api)` producing `call(services, req=None, opts=None)` and `sample()`.
  - Update `forgepygranular.go` to use `WriteEndpointFile`.
  - Add Go unit tests in `forgepyapi_unit_test.go`.
  - Run **GATE**.

- [ ] **Step 5: API Group Packages Delegating to Endpoint Modules**
  - In `forgez/forgepy/forgepyapi/forgepyapi.go`:
    - Add `WriteGroupPackage(ctx, groupName, apis)` emitting `<Group>Apis` and `<Group>ApiSamples`.
    - Each method delegates directly to `<method>.call(self._services, req=req, opts=opts)` and `<method>.sample()`.
    - Preserves typed request/response signatures and docstrings.
  - Update `forgepygranular.go` to emit `apis/<group>/__init__.py` using `WriteGroupPackage`.
  - Add Go unit tests in `forgepyapi_unit_test.go`.
  - Run **GATE**.

- [ ] **Step 6: Thin API Root Aggregator (`apis/__init__.py`)**
  - In `forgez/forgepy/forgepyapi/forgepyapi.go`:
    - Add `WriteRootAggregator(ctx, apis)` generating thin `apis/__init__.py`:
      - Imports group packages dynamically.
      - Implements `ApiSamples` and `Apis` containers.
      - Implements flat backward-compatible methods delegating to group instances.
  - In `forgepygranular.go`:
    - Replace monolithic `forgepyapi.Write` call with `WriteRootAggregator`.
  - Run **GATE**.

---

### Phase 3: Granular SDK Workflows (`sdkfuncs/`)

- [ ] **Step 7: Shared SDKFunc Body Writer & Granular Workflow Modules**
  - In `forgez/forgepy/forgepysdkfunc/forgepysdkfunc.go`:
    - Extract `writeFuncCallBody(fn, servicesVar, optsVar)` containing engine dispatch (`services.infer().run`, `services.tokens().access`, etc.).
    - Add `WriteFuncFile(ctx, fn)` producing `call(services, req=None, opts=None)` and `sample()` returning raw values (not `Resp`).
  - Update `forgepygranular.go` to use `WriteFuncFile`.
  - Add Go unit tests in `forgepysdkfunc_unit_test.go`.
  - Run **GATE**.

- [ ] **Step 8: SDKFunc Group Packages Delegating to Workflow Modules**
  - In `forgez/forgepy/forgepysdkfunc/forgepysdkfunc.go`:
    - Add `WriteGroupPackage(ctx, groupName, funcs)` emitting `<Group>Funcs` and `<Group>FuncSamples`.
    - Each method delegates directly to `<method>.call(self._services, req=req, opts=opts)`.
  - Update `forgepygranular.go` to emit `sdkfuncs/<group>/__init__.py`.
  - Add Go unit tests in `forgepysdkfunc_unit_test.go`.
  - Run **GATE**.

- [ ] **Step 9: Thin SDKFunc Root Aggregator (`sdkfuncs/__init__.py`)**
  - In `forgez/forgepy/forgepysdkfunc/forgepysdkfunc.go`:
    - Add `WriteRootAggregator(ctx, funcs)` generating thin `sdkfuncs/__init__.py`.
  - In `forgepygranular.go`:
    - Replace monolithic `forgepysdkfunc.Write` call with `WriteRootAggregator`.
  - Run **GATE**.

---

### Phase 4: Root Integration, Cleanup & Conformance

- [ ] **Step 10: Data-Driven Root Aggregator (`sdkapis/__init__.py`)**
  - In `forgepygranular.go`:
    - Derive imports and `__all__` dynamically from parsed API and SDKFunc group names.
    - Export `DummyApis` and `DummyApiSamples` for full parity with `sdkweb`.
  - Run **GATE**.

- [ ] **Step 11: Cleanup Dead Code & Update Documentation**
  - Remove deprecated single-file generator functions (`forgepyapi.Write`, `forgepysdkfunc.Write`) and dead helper functions in `forgepygranular.go`.
  - Update all `forgez/forgepy` unit tests to target the new modular generator functions.
  - Update `sdkpy/README.md` Architecture section with the new per-endpoint file structure.
  - Run **GATE**.

- [ ] **Step 12: Final Monorepo Conformance Audit**
  - Run full monorepo validation:
    ```bash
    ./build.sh test
    ./build.sh verify
    ./build.sh bundle
    ```
  - Verify that wheel packaging (`sdkpy/dist/`) builds cleanly with the granular file structure.
