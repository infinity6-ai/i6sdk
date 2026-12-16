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

## 2. Status & Completed Work (Phase 0)

- [x] **v2 Contract Definitions (`sdkcorez/inferspeczv2`):**
  - `InferSpec`: `{ ModelId string, Version string, EventTable laketbnamez.TableName }`
  - `InferDataRefs`: `{ Partitions, Params, PreSelect, PostSelect }`
  - `InferFunc` interface (`InferSpecV2()`, `InferDataRefsV2()`)
- [x] **Dedicated Lake Table (`sdkcorez/tabledataz/relevancefashiondataz`):**
  - Implemented `InferEventFbt` in `relevancefashiondataz_infereventfbt.go` conforming to `tabledataz.TableData`.
  - Added unit tests and verified code-generated schemas via `schemagen`.
- [x] **Model Compatibility:**
  - Implemented dual v1 and v2 support on `relevancefashioninferfbt.Func`.
- [x] **Ingestion Service Integration (`i6ingestz`):**
  - Verified `ingestzstreamentityservice.New[*relevancefashiondataz.InferEventFbt]()` binds `POST /api/ingest/dataset/{dataset}/stream/relevance-fashion-infer-event-fbt` and publishes to Pub/Sub with matching table attribute.

---

## 3. Implementation Roadmap

### Step 1: `schemagen` Automation
Automate v2 schema and spec generation so developers do not need to implement boilerplate manually.
* Update `sdkcorez/schemagen/schema_func.go` to generate:
  - `InferDataRefsV2() *inferspeczv2.InferDataRefs`: Automatically extract `Partitions`, `Params` (from `Req.Input.Params` or `Req.Params`), `PreSelect`, and `PostSelect`.
  - `InferSpecV2() inferspeczv2.InferSpec`: Automatically generate the spec containing `EventTable` derived from conventions or struct tags.
* Ensure unit tests verify generated `.donotedit.go` files for v2.

### Step 2: Client Telemetry & Execution Pipeline (`sdkgo`)
Update the Go SDK runtime to adopt the v2 single-event stream pipeline.
1. **Telemetry Emitter (`sdkgo/internal/eventz` & `sdkgo/infer`):**
   - Create single-event dispatch function: `dispatchTelemetryV2(ctx, sink, eventTable, evt)`.
   - Update `eventz.Emitter` to target `/api/ingest/dataset/{dataset}/stream/{event_table}` with `[]InferEvent*` payloads.
2. **Inference Pipeline Engine (`sdkgo/infer`):**
   - Extend `infer.Client.Execute` to accept `inferspeczv2.InferFunc`.
   - Streamline input parameter extraction from `refs.Params` directly (eliminating legacy `refs.Input` unwrapping).
   - Package and dispatch the single unified `InferEvent*` record on execution completion.
   - Maintain backwards compatibility for legacy v1 `inferfuncz.InferFunc`.

### Step 3: Spec Registry & Codegen Engine (`sdkspecz` & `forgez`)
Update the SDK code generator and runtime function registry.
1. **Registry (`sdkspecz`):**
   - Support `inferspeczv2.InferFunc` in `sdkspecz/sample.go` and registry lookup helpers.
2. **Forge Engine (`forgez`):**
   - Update `forgesdkfunc/forgesdkfunc.go` to parse `inferspeczv2.InferFunc`, capturing `EventTable` instead of `EventApi`.
   - Update `forgeinfer` templates to reference table-based stream endpoints for multi-language SDKs.

### Step 4: Python & Web SDKs (`sdkpy` & `sdkweb`) *(Final Step)*
Bring the Python and JavaScript/TypeScript SDKs to full v2 parity.
1. **Python SDK (`sdkpy`):**
   - Update `sdkpy/src/i6sdkpy/internal/eventz.py` to support single-event streaming via `event_table`.
   - Update `sdkpy/src/i6sdkpy/infer/infer.py` to assemble and emit the unified telemetry record.
   - Update test suites in `sdkpy/tests/test_infer.py` and `sdkpy/tests/test_eventz.py`.
2. **Web / JS SDK (`sdkweb`):**
   - Update `sdkweb/src/main/internal/eventz/eventz.js` to dispatch to `/api/ingest/dataset/${dataset}/stream/${eventTable}`.
   - Update `sdkweb/src/main/infer/infer.js` to build the unified event payload.
   - Update test suites in `sdkweb/src/test/infer-test.js` and `sdkweb/src/test/eventz-test.js`.
