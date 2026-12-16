# Inference Architecture v2: Dedicated Lake Table Telemetry

This document outlines the architecture, rationale, current status, and implementation roadmap for **Inference v2** across the Infinity6 SDK stack and Ingest services.

---

## 1. Architectural Overview & Motivation

### The v1 Pattern (Legacy)
In v1, inference execution telemetry was tightly coupled to a generic polymorphic event table (`relevance-fashion-event`) via an API endpoint string identifier (`EventApi: "ingest-stream-relevance-fashion-event"`):
* **Fragmented Payloads:** Emitted two separate HTTP requests per inference run: `InferPreSelect` (raw candidate predictions) and `InferPostSelect` (surviving items post-business rules).
* **Bloated Polymorphic Lake Table:** Interaction events (clicks, add-to-cart, search) and ML inference events were mixed into the same BigQuery table with dozens of nullable columns.
* **Complex Reconstruction:** Reconstructing a single inference request downstream required joining or aggregating disjoint rows by `rec_id`.

### The v2 Pattern (Dedicated Lake Tables)
In v2, each model emits a **single, unified telemetry record** directly into a dedicated lake table:
* **Table-Targeted Telemetry (`EventTable`):** The model specification defines `EventTable laketbnamez.TableName` (e.g. `relevance-fashion-infer-event-fbt`). The ingestion stream endpoint is deterministically derived:
  ```
  POST /api/ingest/dataset/{dataset}/stream/{event_table}
  ```
* **Single Lifecycle Record (`InferEvent*`):** A single row captures the complete inference context:
  * Identifiers: `id`, `rec_id`, `dataset`, `store_id`, `model_id`, `model_version`, `created_at`, `ingested_at`
  * Partition keys: `partitions` (`store_id`, `version`)
  * Request inputs: `params` (`session_id`, `user_id`, `skus`, `limit`)
  * Model scoring: `pre_select` (`rec_id`, raw candidate ratings)
  * Display & filtering: `post_select` (`rec_id`, displayed `selected_sku_ids`, filtered `unavailable_sku_ids`)
* **1:1 Structural Symmetry:** The 4 pipeline schema nodes in `inferspeczv2.InferDataRefs` (`Partitions`, `Params`, `PreSelect`, `PostSelect`) map directly to the corresponding structs in the lake table.

---

## 2. Status & Completed Work (Phase 0 & Step 1)

- [x] **v2 Contract Definitions (`sdkcorez/inferspeczv2`):**
  - `InferSpec`: `{ ModelId string, Version string, EventTable laketbnamez.TableName }`
  - `InferDataRefs`: `{ Partitions, Params, PreSelect, PostSelect }`
  - `InferFunc` interface (`InferSpecV2()`, `InferDataRefsV2()`)
- [x] **Dedicated Lake Table (`sdkcorez/tabledataz/relevancefashiondataz`):**
  - Implemented `InferEventFbt` in `relevancefashiondataz_infereventfbt.go` conforming to `tabledataz.TableData`.
  - Added unit tests and verified code-generated schemas via `schemagen`.
- [x] **Ingestion Service Integration (`i6ingestz`):**
  - Verified `ingestzstreamentityservice.New[*relevancefashiondataz.InferEventFbt]()` binds `POST /api/ingest/dataset/{dataset}/stream/relevance-fashion-infer-event-fbt` and publishes to Pub/Sub with matching table attribute.
- [x] **`schemagen` Automation for `InferDataRefsV2` (Step 1):**
  - Updated `sdkcorez/schemagen/schema_slots.go` with intermediate pointer chaining for nested `Req.Input.Params` or direct `Req.Params`.
  - Automatically generates `InferDataRefsV2() *inferspeczv2.InferDataRefs` in `.donotedit.go` files.
  - Models explicitly specify `InferSpecV2()` with `EventTable` (no need to auto-generate `InferSpecV2` since legacy v1 `InferSpec` will be deprecated and removed).
  - Cleaned up model boilerplate in `relevancefashioninferfbt`.
- [x] **Client Telemetry & Execution Pipeline in `sdkgo` (Step 2):**
  - Updated `sdkgo/infer/infer_client.go` to support `inferspeczv2.InferFunc` with direct `Params` and single-event v2 execution.
  - Updated `sdkgo/infer/infer_telemetry.go` and `infer_options.go` with `EmitTableEvent` / `dispatchTelemetryV2`.
  - Implemented `TableStreamApi` with `ApiDataRefs()` in `sdkgo/internal/eventz` to dispatch directly through `c.Do(ctx, api)` using the standard client.
  - Verified tests in `sdkgo` and `i6cli`.
- [x] **Spec Registry & Codegen Engine in `sdkspecz` & `forgez` (Step 3):**
  - Added `FindInferFuncV2` and `InferFuncV2` to `sdkspecz`.
  - Added support for `inferspeczv2.InferFunc` in `sdkspecz.Sample()`.
  - Updated `forgesdkfunc.Parser.ParseInferFunc` to detect `inferspeczv2.InferFunc` and populate `ret.Spec.Table` and `ret.Spec.EventTable` with `specV2.EventTable`.
  - Added unit test coverage in `sdkspecz` and `forgesdkfunc`.
- [x] **Wire `i6cli` to v2 & End-to-End Verification (Step 4):**
  - Added `--params` flag to `i6 product <group> <func> call` to accept request params directly without nesting inside `input`.
  - Added tensor data normalization in `executeV2` to match model prediction requirements.
  - Verified live execution against sandbox with `I6_CLI_CONFIG_PROFILE=sandbox go run ./i6cli product relevance fashion-fbt call` using dataset `dectest`, `store_id="1"`, `version="v1"`, and `--params`.
  - Confirmed single-event telemetry emission to `/api/ingest/dataset/dectest/stream/relevance-fashion-infer-event-fbt`.
  - Added automated unit tests in `cmdcall_unit_test.go` and ran all `i6cli` unit tests.

---

## 3. Implementation Roadmap

### Step 5: Drop v1 and Promote v2 to Standard
Once verified end-to-end via `i6cli`, clean up legacy v1 code and promote v2 to standard:
1. **Remove legacy v1 artifacts:**
   - Remove legacy polymorphic telemetry payloads (`InferPreSelectPayload`, `InferPostSelectPayload` from `Event`).
   - Remove legacy 5-node `inferfuncz.InferDataRefs` with `Input`.
2. **Promote v2 to standard:**
   - Promote `inferspeczv2` back to `inferfuncz`.
   - Rename `InferSpecV2()` -> `InferSpec()` (with `EventTable`).
   - Rename `InferDataRefsV2()` -> `InferDataRefs()` (with `{Partitions, Params, PreSelect, PostSelect}`).
   - Update `schemagen` to generate standard `InferDataRefs()`.
   - Update model implementations (`Func`), `sdkgo`, and `i6cli` to the promoted standard names.
3. Run full Go workspace tests (`sdkcorez`, `sdkgo`, `i6cli`, `sdkspecz`, `forgez`).

### Step 6: Python SDK (`sdkpy`)
Update `sdkpy` to match the clean standard contracts:
1. Update `sdkpy/src/i6sdkpy/internal/eventz.py` to support single-event streaming via `event_table`.
2. Update `sdkpy/src/i6sdkpy/infer/infer.py` to assemble and emit the unified telemetry record.
3. Update test suites in `sdkpy/tests/test_infer.py` and `sdkpy/tests/test_eventz.py`.

### Step 7: Web / JS SDK (`sdkweb`) *(Final Step)*
Update `sdkweb` to match the clean standard contracts:
1. Update `sdkweb/src/main/internal/eventz/eventz.js` to dispatch to `/api/ingest/dataset/${dataset}/stream/${eventTable}`.
2. Update `sdkweb/src/main/infer/infer.js` to build the unified event payload.
3. Update test suites in `sdkweb/src/test/infer-test.js` and `sdkweb/src/test/eventz-test.js`.
