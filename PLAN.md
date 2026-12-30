# Refactoring Plan: InferSpec.EventTable Enforcement & Legacy Selected Results Removal

This document outlines the architectural review and step-by-step implementation plan to:
1. Strictly enforce `InferSpec.EventTable` across all SDKs (`sdkgo`, `sdkpy`, `sdkweb`) and eliminate fallback defaults violating monorepo conventions.
2. Completely remove legacy generator code that constructs `<CamelId>Selected` / `<CamelId>...Enriched` types for machine learning inference pipelines (breaking changes are explicitly accepted for this version).

---

## 1. Issue 1: `InferSpec.EventTable` Enforcement & Fallback Removal

### Problem Statement & Policy Violation

`GEMINI.md` establishes a strict mandate regarding configuration and default values:
> **Configuration and Default Values**
> Do not provide or assume default fallback values for critical identifiers and configuration settings:
> - Table names
> - Function / API IDs
> - API groups
> - Model name or version
>
> If any of these required values are missing or not explicitly provided, do not fall back to defaults—fail immediately with a descriptive error.

Currently, the SDKs and CLI violate this rule or handle `EventTable` inconsistently:
- **`sdkpy` (`src/i6sdkpy/infer/infer.py`)**:
  - `run()` and `select_results()` fall back to `f"{model_name}-infer-event"` if `event_table` is missing.
  - `run()` accepts `event_table` but only uses it within an exception block; it never emits telemetry during successful runs.
- **`sdkweb` (`src/main/infer/infer.js`)**:
  - `selectResults()` falls back to `eventTable || (opts?.modelName ? `${opts.modelName}-infer-event` : "")`.
  - JSDoc explicitly advertises this fallback: `default: "{modelName}-infer-event"`.
  - `run()` accepts `eventTable` in options but ignores it completely.
- **`sdkgo` (`sdkgo/infer/infer_client.go`)**:
  - `Execute()` extracts `spec := fn.InferSpec()`, but does not validate `spec.EventTable`. If `EventTable` is empty, `dispatchTelemetry()` silently no-ops, masking configuration omissions.
- **`i6cli` (`internal/cmd/cmdinfer/cmdrun/cmdrun.go`)**:
  - Falls back to `fmt.Sprintf("%s-infer-event", modelName)` if neither the flag nor `fn.InferSpec().EventTable` is present.

### Target Architecture

1. **Mandatory Explicit Configuration**: `EventTable` must be explicitly provided via `InferSpec` (for typed product functions) or via execution options (for dynamic `run` / `selectResults`).
2. **Immediate Error on Missing Value**: If `event_table` / `eventTable` is missing or empty, execution must fail immediately with a descriptive validation error (e.g. `I6ValidationError("infer: event_table is required")` or `fmt.Errorf("infer: event_table is required in InferSpec")`).
3. **Explicit Opt-Out**: Telemetry may only be skipped when explicitly opted out using `"none"`.
4. **No Synthetic Fallbacks**: Completely remove all `${modelName}-infer-event` string interpolations from runtime code.

---

## 2. Issue 2: Legacy "Selected" Inference Results Removal

### Problem Statement & Legacy Code Artifacts

The modern Infinity6 inference architecture models recommendation pipelines using a dual envelope:
- `PreSelect`: Raw candidate items and ratings from the ML model prior to business logic selection.
- `PostSelect`: Surviving display SKUs (`selected_sku_ids`), filtered stockouts (`unavailable_sku_ids`), and showcase enrichment metadata (`enrich`).
- `Output`: Envelope containing both `pre_select` and `post_select`.

At runtime in `sdkweb` (`infer.js`) and `sdkpy` (`infer.py`), `selectResults` / `select_results` returns `{ pre_select, post_select, rec_id }`, which conforms to `%sOutput`. In `sdkgo`, `Execute()` populates `fn.Resp.Output`.

However, `forgez` contains legacy code generating an obsolete intermediate wrapper:
- `forgez/forgeinfer/forgeinfer.go`:
  - `BuildSelectedTypedefs()` defines `<CamelId>OutputResultsElementSkusElementEnriched` (documenting the deprecated `recshow` telemetry event) and `<CamelId>Selected`.
  - `ExtractTypedefs()` appends these legacy typedefs to AST typedefs.
- `forgez/forgeinfer/forgeinfer_jsgen.go`:
  - Imports `%sSelected` from `./types.js`.
  - Types `selectResults` parameter as unioning with `%sSelected`: `Promise<%sPostSelect | %sSelected> | %sPostSelect | %sSelected`.
- `forgez/forgeinfer/forgeinfer_pygen.go`:
  - Imports `%sSelected` from `.types`.
  - Types `select_results` parameter as unioning with `%sSelected`: `Union[%sPostSelect, %sSelected]`.
- `forgez/forgejs/forgejssdkfunc/forgejssdkfunc.go`:
  - Registers `BuildSelectedTypedefs()` in the JS SDK bundle AST.
  - JSDoc comments specify `selectedTyp`.
- `forgez/forgepy/forgepysdkfunc/forgepysdkfunc.go`:
  - Registers `BuildSelectedTypedefs()` in the Python SDK bundle AST.
  - Generates inaccurate method signatures: `-> %sSelected:` and `:return: %sSelected with recommendation results.`

### Target Architecture

1. **Delete Legacy Types**: Remove `BuildSelectedTypedefs()`, `<CamelId>Selected`, and `<CamelId>OutputResultsElementSkusElementEnriched`.
2. **Canonical Typedefs**:
   - The inference function returns `%sOutput` across all languages.
   - The user callback (`selectResults` / `select_results`) accepts `(req, pre_select)` and returns `%sPostSelect` (or `Promise<%sPostSelect>`).

---

## 3. Implementation Plan

### Phase 1: Generator Cleanup (`forgez`)

- [x] **`forgez/forgeinfer/forgeinfer.go`**:
  - Delete `BuildSelectedTypedefs(fn *forgesdkfunc.SdkFunc) (typeastz.Typedef, typeastz.Typedef)`.
  - In `ExtractTypedefs()`, remove calls to `BuildSelectedTypedefs(fn)` and the additions of `enriched` and `selected` to `tdfs`.
- [x] **`forgez/forgeinfer/forgeinfer_jsgen.go`**:
  - Remove `%sSelected` from `./types.js` import.
  - Update `call()` and `WriteInferClassJs` signature:
    - Change `selectResults?: (req: %sReq, output: %sPreSelect) => Promise<%sPostSelect> | %sPostSelect`.
    - Function return type remains `Promise<%sOutput>`.
- [x] **`forgez/forgeinfer/forgeinfer_pygen.go`**:
  - Remove `%sSelected` from `.types` import.
  - Update `call()` and `WriteInferClassPy` signature:
    - Change `select_results: Optional[Callable[[%sReq, %sPreSelect], %sPostSelect]] = None`.
    - Function return type remains `%sOutput`.
- [x] **`forgez/forgejs/forgejssdkfunc/forgejssdkfunc.go`**:
  - Remove `forgeinfer.BuildSelectedTypedefs(fn)` call and `tdfs.Add(&enriched, &selected)`.
  - Update JSDoc generation in `writeFuncDocstring` and class method generation:
    - Replace union references of `selectedTyp` with `postSelectTyp`.
    - Confirm `@returns {Promise<%s>}` points to `outputTyp`.
- [x] **`forgez/forgepy/forgepysdkfunc/forgepysdkfunc.go`**:
  - Remove `forgeinfer.BuildSelectedTypedefs(fn)` call and `tdfs.Add(&selected)`.
  - Update docstring: `:return: %sOutput with dual envelope recommendation results.`.
  - Update `call()` signature: `select_results: Optional[Callable[[%sReq, %sPreSelect], %sPostSelect]] = None` and return annotation `-> %sOutput:`.
  - Update class method signature: return annotation `-> %sOutput:`.
- [x] **`forgez` Unit Tests**:
  - `forgeinfer/forgeinfer_unit_test.go`: Remove assertions expecting `hasSelected` / `hasEnriched`.
  - `forgeinfer/forgeinfer_jsgen_unit_test.go`: Update expected callback signature to exclude `%sSelected`.
  - `forgeinfer/forgeinfer_pygen_unit_test.go`: Update expected callback signature to exclude `%sSelected`.
  - `forgejs/forgejssdkfunc/forgejssdkfunc_unit_test.go`: Assert JSDoc references `%sPostSelect` and `%sOutput`.
  - `forgepy/forgepysdkfunc/forgepysdkfunc_unit_test.go`: Assert signatures return `%sOutput`.

### Phase 2: Strict `EventTable` Enforcement & Fallback Removal

- [ ] **`sdkgo` (`sdkgo/infer/infer_client.go` & `infer_run.go`)**:
  - In `infer_client.go` (`Execute`):
    - Validate `spec.EventTable`:
      ```go
      if spec.EventTable.Optional().Or("") == "" {
          return 400, fmt.Errorf("infer: event_table is required in InferSpec")
      }
      ```
  - In `infer_run.go` (`Run`):
    - When `c.eventSink != nil`, validate `opts.EventTable`:
      ```go
      if opts.EventTable.Optional().Or("") == "" {
          return nil, fmt.Errorf("infer: event_table is required for telemetry")
      }
      ```
- [ ] **`sdkpy` (`src/i6sdkpy/infer/infer.py`)**:
  - In `run()`:
    - Remove fallback `f"{model_name}-infer-event"`.
    - If `opts.get("event_table")` is empty and telemetry is configured, require `event_table` or fail with `I6ValidationError("infer: event_table is required")`.
  - In `select_results()`:
    - Remove fallback `f"{model_name_hint}-infer-event"`.
    - Validate `event_table = opts.get("event_table")`. If missing or empty (and not `"none"`), raise `I6ValidationError("infer: event_table is required")`.
- [ ] **`sdkweb` (`src/main/infer/infer.js`)**:
  - In `selectResults()`:
    - Remove fallback `const table = eventTable || (opts?.modelName ? `${opts.modelName}-infer-event` : "")`.
    - Validate `eventTable`: if not provided or empty string (and not `"none"`), throw `new TypeError("infer: opts.eventTable is required")`.
    - Clean JSDoc: remove `default: "{modelName}-infer-event"`.
- [ ] **`i6cli` (`internal/cmd/cmdinfer/cmdrun/cmdrun.go`)**:
  - In `cmdrun.go`: If neither `eventTableFlag` nor `fn.InferSpec().EventTable` is populated, fail immediately with an error rather than generating a fallback name.

### Phase 3: Code Regeneration & Downstream Test Updates

- [ ] **Regenerate SDK packages**:
  - Execute `./build.sh codegen` to regenerate `sdkpy/src/i6sdkpy/sdkapis` and `sdkweb/src/main/sdkapis`.
- [ ] **`sdkpy` Baselines & Tests**:
  - In `sdkpy/tests/surface_baseline.json`:
    - Remove `sdkFuncRelevanceFashionFbtSelected`.
    - Update `fashion_fbt_v1` method signature to return `'sdkFuncRelevanceFashionFbtOutput'`.
  - In `sdkpy/tests/test_infer.py`:
    - Add tests verifying that `select_results` raises `I6ValidationError` when `event_table` is missing.
    - Verify opt-out behavior with `event_table: "none"`.
- [ ] **`sdkweb` Tests**:
  - In `sdkweb/src/test/apis-test.js`:
    - Update mocked responses in `fashionFbtV1` test to return canonical `{ pre_select: ..., post_select: ... }` rather than `{ enriched: [], selected: [] }`.
  - In `sdkweb/src/test/infer-test.js`:
    - Add tests verifying that `selectResults` throws `TypeError("infer: opts.eventTable is required")` when `eventTable` is omitted.
    - Verify opt-out behavior with `eventTable: "none"`.
- [ ] **`sdkgo` Tests**:
  - In `sdkgo/infer/infer_client_unit_test.go`:
    - Add explicit test case: `Execute()` returns status 400 with descriptive error when `spec.EventTable` is empty.

### Phase 4: Monorepo Validation & Conformance Verification

Execute all verification steps in order:
1. `./build.sh fmt` (Format all components)
2. `./build.sh lint` (Go vet across monorepo)
3. `./build.sh test-unit` (Parallel Go unit tests across all 14 components)
4. `./build.sh test-web` (Headless browser test suite)
5. `cd sdkpy && ./cmd_unit_test.sh` (Python unit tests)
6. `./build.sh verify` (Forge SDK schema & surface conformance freeze)
