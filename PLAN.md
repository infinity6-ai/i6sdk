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

Currently, the SDKs and CLI violate this rule by fabricating synthetic table names instead of honoring `EventTable`'s optionality:
- **`sdkpy` (`src/i6sdkpy/infer/infer.py`)**:
  - `run()` and `select_results()` fell back to `f"{model_name}-infer-event"` if `event_table` was missing, rather than cleanly omitting events.
  - `run()` accepted `event_table` but only used it within an exception block; it never emitted telemetry during successful runs.
- **`sdkweb` (`src/main/infer/infer.js`)**:
  - `selectResults()` fell back to `eventTable || (opts?.modelName ? `${opts.modelName}-infer-event` : "")`.
  - JSDoc explicitly advertised this fallback: `default: "{modelName}-infer-event"`.
  - `run()` accepted `eventTable` in options but ignored it completely.
- **`i6cli` (`internal/cmd/cmdinfer/cmdrun/cmdrun.go`)**:
  - Fell back to `fmt.Sprintf("%s-infer-event", modelName)` if neither the flag nor `fn.InferSpec().EventTable` was present.

### Target Architecture

1. **Optional Telemetry Ingestion**: `EventTable` on `InferSpec` and in client options is **optional**. When defined (and not `"none"`), telemetry events are emitted to that table.
2. **Clean No-Op When Omitted**: When `EventTable` is omitted, empty, or `"none"`, inference execution succeeds normally and cleanly skips emitting telemetry events (no error).
3. **No Synthetic Fallbacks**: Completely remove all `${modelName}-infer-event` string interpolations from runtime code. Never invent fallback table names.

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

### Phase 2: Optional `EventTable` without Fallbacks

- [x] **`sdkgo` (`sdkgo/infer/infer_client.go` & `infer_run.go`)**:
  - In `infer_client.go` (`Execute`):
    - `EventTable` remains optional; when omitted, `dispatchTelemetry` cleanly returns `nil` without emitting events or throwing errors.
  - In `infer_run.go` (`Run`):
    - When `c.eventSink != nil`, telemetry is only dispatched if `opts.EventTable` is non-empty. No error is thrown and no synthetic fallback is used.
- [x] **`sdkpy` (`src/i6sdkpy/infer/infer.py`)**:
  - In `run()`:
    - Removed synthetic fallback `f"{model_name}-infer-event"`.
  - In `select_results()`:
    - Removed synthetic fallback `f"{model_name_hint}-infer-event"`.
    - Telemetry is dispatched if and only if `event_table` is present and not `"none"`. If omitted or empty, execution succeeds without emitting events.
- [x] **`sdkweb` (`src/main/infer/infer.js`)**:
  - In `selectResults()`:
    - Removed synthetic fallback `const table = eventTable || (opts?.modelName ? `${opts.modelName}-infer-event` : "")`.
    - Telemetry is dispatched if and only if `eventTable` is present and not `"none"`. If omitted or empty, execution succeeds without emitting events.
    - Cleaned JSDoc to document `eventTable` as optional without default table names.
- [x] **`i6cli` (`internal/cmd/cmdinfer/cmdrun/cmdrun.go`)**:
  - In `cmdrun.go`: Removed fallback `fmt.Sprintf("%s-infer-event", modelName)`. When neither `--event-table` nor `fn.InferSpec().EventTable` is present, `eventTable` remains empty and no events are sent.

### Phase 3: Code Regeneration & Downstream Test Updates

- [x] **Regenerate SDK packages**:
  - Execute `./build.sh codegen` to regenerate `sdkpy/src/i6sdkpy/sdkapis` and `sdkweb/src/main/sdkapis`.
- [x] **`sdkpy` Baselines & Tests**:
  - In `sdkpy/tests/surface_baseline.json`:
    - Remove `sdkFuncRelevanceFashionFbtSelected`.
    - Update `fashion_fbt_v1` method signature to return `'sdkFuncRelevanceFashionFbtOutput'`.
  - In `sdkpy/tests/test_infer.py`:
    - Verify that omitting `event_table` or setting it to `"none"` cleanly skips telemetry.
- [x] **`sdkweb` Tests**:
  - In `sdkweb/src/test/apis-test.js`:
    - Update mocked responses in `fashionFbtV1` test to return canonical `{ pre_select: ..., post_select: ... }` rather than `{ enriched: [], selected: [] }`.
  - In `sdkweb/src/test/infer-test.js`:
    - Verify that omitting `eventTable` or setting it to `"none"` cleanly skips telemetry.
- [x] **`sdkgo` Tests**:
  - In `sdkgo/infer/infer_client_unit_test.go`:
    - Verify `Execute()` succeeds with clean telemetry skip when `spec.EventTable` is empty.

### Phase 4: Monorepo Validation & Conformance Verification

All verification steps executed and passed:
- [x] `./build.sh fmt` (Format all components)
- [x] `./build.sh lint` (Go vet across monorepo)
- [x] `./build.sh test-unit` (Parallel Go unit tests across all 14 components)
- [x] `./build.sh test-web` (Headless browser test suite)
- [x] `cd sdkpy && ./cmd_unit_test.sh` (Python unit tests)
- [x] `./build.sh verify` (Forge SDK schema & surface conformance freeze)
