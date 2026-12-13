# Architecture & Plan: Next-Gen Model Inference (`sdkgov2/infer`)

> **Status:** Prerequisite `FUNC_REFACT.md` Phase 1 and Phase 2 are complete.
> The dedicated `inferfuncz.InferFunc` and `inferfuncz.InferDataRefs` contracts exist in `sdkcorez/sdkfunc/inferfuncz`, and `schemagen` automatically generates `InferDataRefs()`.
> The modern case-study target implementation is `sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt`.

## 1. Overview & Motivation

In `sdkgo` (v1), the machine learning inference engine suffered from severe architectural coupling:
- **The Reflection & JSON Trampoline**: Typed Go structs were serialized to JSON, parsed into `map[string]any`, manipulated through loose reflection and `if` checks, and serialized back to JSON.
- **Domain Pollution**: Web session tracking fields (`UserId`, `SessionId`, `StoreId`, and `EventApi`) were forced into pure ML model options.
- **Conflated Telemetry**: `recraw` (what the model predicted) and `recshow` (what the user actually saw) sent identical duplicate payloads containing stringified JSON, making lost-demand and out-of-stock analysis impossible.
- **Rigid Output Schemas**: Frontend and e-commerce applications could not attach product titles, live prices, images, or promotional badges without breaking SDK schemas.

In `sdkgov2`, we introduce a clean **Retrieve $\to$ Score $\to$ Hydrate $\to$ Business Logic** pipeline with strongly-typed `InferDataRefs` separation (`Input`, `Partitions`, `PreSelect`, `PostSelect`, `Output`), an open-once SQLite lifecycle for both local queries, and an opaque **`enrich`** passthrough.

---

## 2. The 5-Stage Inference Pipeline

```
┌────────────────────────────────────────────────────────┐
│ 1. Input: Dataset, Params (user_id, session_id, skus)  │
│    Partitions: (store_id, version, etc.)               │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
              [ Resolve Model SQLite DB ]       (via DBProvider, pool owned by provider)
                            │
                            ▼
              [ Stage 1: First SQLite Query ]   ('{model}-input' feature generation)
                            │
                            ▼
              [ Stage 2: ML Model Predict ]     (TfModelPredict or local engine)
                            │
                            ▼
              [ Stage 3: Second SQLite Query ]  ('{model}-output' candidate lookup)
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│ 2. PreSelect: Pure ML candidate IDs, scores, rec_id    │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
              [ Stage 4: Callback / Logic ]     (receives Params + PreSelect)
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│ 3. PostSelect: Filtered & hydrated showcase items      │
│    (selected_skus, unavailable_sku_ids, enrich)        │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
              [ Stage 5: Telemetry & Output ]   (emits InferPreSelect / InferPostSelect, fills Output)
```

### Pipeline Breakdown
1. **Input & Partitions**: Provides the request parameters (`user_id`, `session_id`, target items, filters) and partition filters (`store_id`, `version`) extracted cleanly via `infernav`.
2. **Resolve Model SQLite DB (`DBProvider`)**:
   - In `sdkgov2/dash`, analytical queries run against Lake tables (`Table`, e.g. `results.relevance-fashion-store-dash`).
   - In `sdkgov2/infer`, the SQLite bundle is an ML model artifact (`sqlite.bin`) generated during training and registered under `ModelId` (e.g. `relevance-fashion-fbt`). Thus, `infer` is keyed by `ModelId` rather than `Table`.
   - The database is resolved via `c.dbProvider.GetDB(ctx, dataset, spec.ModelId, partitions)` (matching `sdkgov2/dash`).
   - *Resource Lifecycle Note*: In Go's `database/sql`, `*sql.DB` represents a connection pool, not a single connection. The lifecycle and caching of `*sql.DB` handles is managed entirely by `DBProvider` (which can pool or cache database handles across concurrent requests or in-memory tests). `infer.Client` does **NOT** call `db.Close()`. Both Stage 1 and Stage 3 queries execute against the resolved `*sql.DB`.
3. **Stage 1 SQLite Query (`{modelId}-input`)**: Extracts query parameters safely via `infernav.GetParamsJSON(refs)` and executes via `sqliteExec(ctx, db, spec.ModelId+"-input", paramsJSON)`. Following the exact same mechanism as `sdkgov2/dash`:
   - Looks up the SQL query in `namedqueries`: `SELECT query FROM namedqueries WHERE name = ?`
   - Binds dynamic parameters as a JSON string.
   - Scans the `ret` JSON column to retrieve tensor input features (e.g. `{"input_1": [...]}`).
   - *Safety Note (Gap F)*: Unlike `dash` where params were flat primitive strings, `infer` parameters contain nested structs and slices (e.g. `Skus []*Sku`). To prevent nil pointer dereferences on array fields where `child.Field == nil`, `infernav` does not manually reflect on child fields—it uses `jsonz.FormatBytes(navz.Nav(refs.Input, "params"))` to serialize the schema node directly.
4. **Stage 2 Model Predict**: Invokes the prediction model via `c.predictor.Predict(ctx, dataset, spec.ModelId, spec.Version, partitions, string(inputTensorsJSON))` (remote TensorFlow service via `apitfz` or local engine) using the tensor inputs.
5. **Stage 3 SQLite Query (`{modelId}-output`) & `rec_id` Generation**:
   - Resolves the candidate limit (from `opts.Limit` or `infernav.GetLimit(refs)`, defaulting to 20 if `<= 0`), and executes on the same open database connection via `sqliteExec(ctx, db, spec.ModelId+"-output", outputsJSON, limit)`.
   - *Positional Parameter Binding*: In SQLite model bundles, `{modelId}-output` queries use positional placeholders (`WHERE ?1 IS NOT NULL AND ?2 > 0`), where `?1` binds to the model outputs JSON string, and `?2` binds to `limit`.
   - Looks up the named query in `namedqueries` and scans candidate IDs and association scores from the `ret` JSON column (capped by `limit`).
   - *Generating `rec_id`*: Immediately upon candidate retrieval, `infer.Client` generates a unique recommendation batch ID (`recId := uuid.NewString()`). This `recId` serves as the universal correlation key across all subsequent stages.
   - Populates `refs.PreSelect` (including `rec_id`) directly with zero reflection via `jsonz.Parse(candidatesJSON, refs.PreSelect)`.
6. **Stage 4 Callback (Client Business Rules)**: A user-defined or default post-processing function that receives `(Input.Params, PreSelect)` and returns **`PostSelect`**:
   - Checks real-time inventory and marks missing items as `unavailable_sku_ids`.
   - Filters out items already present in the shopper's active cart.
   - Attaches item-level and showcase-level presentation metadata (`enrich`).
   - Attaches the batch `rec_id` to `PostSelect`.
7. **Stage 5 Telemetry & Output Packaging**:
   - Emits an `InferPreSelect` telemetry event containing `rec_id` and `PreSelect` candidate scores.
   - Emits an `InferPostSelect` telemetry event containing the same `rec_id` and `PostSelect` displayed items.
   - Populates the canonical response envelope in `fn.Resp.Output` containing `rec_id` and `post_select` via `jsonz.Parse`.

---

## 3. InferDataRefs Schema Structure (Defined in `FUNC_REFACT.md`)

To support typed inference without reflection or polluting other domains, `inferfuncz.InferDataRefs` (in `sdkcorez/sdkfunc/inferfuncz`) exposes 5 distinct schema nodes:

```go
type InferDataRefs struct {
    Input      *schemaz.Schema
    Partitions *schemaz.Schema
    PreSelect  *schemaz.Schema
    PostSelect *schemaz.Schema
    Output     *schemaz.Schema
}
```

| Schema Node | Purpose | Contents |
| :--- | :--- | :--- |
| **`Input`** | Request Arguments | `dataset`, `params` (`user_id`, `session_id`, `skus`, filters, `limit`) |
| **`Partitions`** | Partition Keys | Key-value partition filters (`store_id`, `version`, etc.) |
| **`PreSelect`** | Pure ML Candidate Scores | Model candidate IDs, association scores, confidence ratings, and `rec_id` |
| **`PostSelect`** | Client Presentation Data | `selected_skus`, `unavailable_sku_ids`, and presentation `enrich` metadata |
| **`Output`** | Final Canonical API Envelope | Wrapped `PostSelect` showcase payload and execution `rec_id` |

### Go Struct Layout for Generated ML Functions

In code generated by `schemagen` (e.g. `sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt` implementing `inferfuncz.InferFunc`):

```go
type Req struct {
    Input      *ReqInput      `json:"input,omitempty"`
    Partitions *ReqPartitions `json:"partitions,omitempty"`
}

type RespOutput struct {
    RecId      string      `json:"rec_id"`
    PostSelect *PostSelect `json:"post_select,omitempty"`
}

type Resp struct {
    PreSelect  *PreSelect  `json:"pre_select,omitempty"`
    PostSelect *PostSelect `json:"post_select,omitempty"`
    Output     *RespOutput `json:"output,omitempty"`
}

type Func struct {
    inferfuncz.UnimplementedInferFunc `json:"-"`
    Req                               *Req  `json:"req,omitempty"`
    Resp                              *Resp `json:"resp,omitempty"`
}
```

### The Hydration Sequence in `infer.Client.Execute`

During pipeline execution, `infer.Client` populates all three response artifacts using `jsonz.Parse` with zero reflection:

```go
// 1. Stage 3 (After {model}-output SQLite query):
// Populates PreSelect with pure ML candidates and association scores
_, err = jsonz.Parse(candidatesJSON, refs.PreSelect)

// 2. Stage 4 (After client business callback):
// Populates PostSelect with selected items, stockouts, and attached enrich
_, err = jsonz.Parse(postSelectJSON, refs.PostSelect)

// 3. Stage 5 (Output packaging):
// Packages the canonical response envelope containing rec_id and post_select into Output
outputJSON, _ := json.Marshal(map[string]any{
    "rec_id":      recId,
    "post_select": postSelect,
})
_, err = jsonz.Parse(outputJSON, refs.Output)
```

#### Why this dual structure exists:
- **`fn.Resp.Output`**: Canonical result inspected by standard SDK tools, CLI (`i6cli call ...`), and multi-language client return values (`res = client.infer.relevance_fashion_fbt(...)`).
- **`fn.Resp.PreSelect` & `fn.Resp.PostSelect`**: Intermediate artifacts exposed for debugging, unit test assertions, and telemetry dispatching without requiring deep envelope unwrapping.

---

## 4. The Opaque `enrich` Passthrough Pattern

The core ML engine only knows about **SKU IDs, numerical scores, and catalog features**. Real-world applications require live inventory, promotional tags, high-resolution image URLs, and sale pricing.

The SDK treats `enrich` as an **opaque passthrough** (`any` or generic `TEnrich`) that the core pipeline **ignores and bypasses**:

### Item-Level `enrich` (`selected_skus[i].enrich`)
Attaches item-specific presentation or external catalog data:
```json
{
  "sku_id": "JEANS_SLIM_32",
  "score": 0.96,
  "enrich": {
    "title": "Slim Fit Denim Jeans - Dark Wash",
    "price": 49.99,
    "sale_price": 39.99,
    "image_url": "https://cdn.store.com/products/jeans-dark.webp",
    "badge": "15% Off",
    "inventory_count": 8
  }
}
```

### Showcase-Level `enrich` (`post_select.enrich`)
Attaches carousel or campaign-level display metadata:
```json
{
  "selected_skus": [...],
  "unavailable_sku_ids": [...],
  "enrich": {
    "headline": "Frequently Bought Together",
    "campaign_id": "summer_clearance_2026",
    "layout": "horizontal_carousel"
  }
}
```

### Benefits of the Passthrough Pattern:
1. **Zero SDK Schema Churn**: Store engineering teams can introduce new fields (Shopify variant IDs, localized strings, inventory tags) without waiting for SDK or platform schema releases.
2. **Direct Frontend Binding**: UI components receive the enriched object directly without needing a secondary backend lookup roundtrip.
3. **Clean Telemetry Isolation**: Because telemetry uses structs without `enrich`, frontend visual metadata never pollutes the Data Lake.

---

## 5. Concrete Case Study: Frequently Bought Together (FBT)

### Target Package: `sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt`

### Step 1: Input & Partitions
```json
{
  "dataset": "demo-fashion",
  "partitions": { "store_id": "store_soho", "version": "v1" },
  "params": {
    "session_id": "sess_88291",
    "user_id": "usr_7712",
    "skus": [{ "sku_id": "SKU_JACKET_01" }],
    "limit": 10
  }
}
```

### Step 2: Model Prediction $\to$ `PreSelect`
The model executes candidate generation and scoring:
```json
{
  "rec_id": "rec_01HZX829A",
  "candidates": [
    { "sku_id": "SKU_SCARF_02", "score": 0.97 },
    { "sku_id": "SKU_BOOTS_09", "score": 0.91 },
    { "sku_id": "SKU_GLOVES_04", "score": 0.85 }
  ]
}
```

### Step 3: Callback Execution (Store Inventory & Business Rules)
The callback runs store-level availability logic:
- `SKU_BOOTS_09` is out of stock in `store_soho`.
- `SKU_SCARF_02` and `SKU_GLOVES_04` are in stock.
- The callback enriches in-stock items with CMS image URLs and localized prices.

### Step 4: `PostSelect`
```json
{
  "selected_skus": [
    {
      "sku_id": "SKU_SCARF_02",
      "score": 0.97,
      "enrich": {
        "title": "Cashmere Knit Scarf",
        "price": 35.00,
        "image_url": "https://cdn.store.com/scarf.jpg"
      }
    },
    {
      "sku_id": "SKU_GLOVES_04",
      "score": 0.85,
      "enrich": {
        "title": "Leather Driving Gloves",
        "price": 28.00,
        "image_url": "https://cdn.store.com/gloves.jpg"
      }
    }
  ],
  "unavailable_sku_ids": [
    "SKU_BOOTS_09"
  ],
  "enrich": {
    "headline": "Complete the Look"
  }
}
```

### Step 5: High-Value Merchandising Analytics
Because `PreSelect` and `PostSelect` are preserved separately:
- **`InferPreSelect`**: Records that the ML model recommended `SKU_BOOTS_09` with a high score ($0.91$).
- **`InferPostSelect`**: Records that the customer only saw the scarf and gloves.
- **Analytics Insight**: Store management can run an aggregation to discover:
  > *"Across 10,000 sessions in Store Soho, `SKU_BOOTS_09` was recommended as FBT but unavailable 4,200 times, representing $168,000 in lost demand."*

---

## 6. Telemetry Specification (`relevancefashiondataz.Event`)

### 6.1 Modernizing `Event` with `Partitions`, `Params`, and Inference Payloads

Rather than maintaining flat, fragmented identity fields, `relevancefashiondataz.Event` adopts modern `Partitions` and `Params` sub-structs that match the `Func.Req` schema structure 1:1. 

The legacy top-level fields `StoreId`, `SessionId`, and `UserId` remain alongside them temporarily during the transition and will be dropped before release without requiring any masking or sync gymnastics in `Validate()`.

```go
type EventPartitions struct {
    StoreId string  `json:"store_id" bigquery:"store_id"`
    Version *string `json:"version,omitempty" bigquery:"version,nullable"`
}

type EventParams struct {
    SessionId string  `json:"session_id,omitempty" bigquery:"session_id,nullable"`
    UserId    *string `json:"user_id,omitempty" bigquery:"user_id,nullable"`
}

type Event struct {
    tabledataz.UnimplementedTableData `json:"-"`

    ID         string     `json:"id" bigquery:"id"`
    Dataset    *string    `json:"dataset" bigquery:"dataset"`
    CreatedAt  time.Time  `json:"created_at" bigquery:"created_at"`
    IngestedAt string     `json:"ingested_at" bigquery:"ingested_at"`

    // Modern envelopes matching Func.Req:
    Partitions *EventPartitions `json:"partitions,omitempty" bigquery:"partitions,nullable"`
    Params     *EventParams     `json:"params,omitempty" bigquery:"params,nullable"`

    // Legacy fields (kept temporarily for transition; to be dropped with v1):
    StoreId   string  `json:"store_id,omitempty" bigquery:"store_id,nullable"`
    SessionId string  `json:"session_id,omitempty" bigquery:"session_id,nullable"`
    UserId    *string `json:"user_id,omitempty" bigquery:"user_id,nullable"`
    DisplayId *string `json:"display_id,omitempty" bigquery:"display_id,nullable"`

    // Standard user interactions:
    Click          *Click          `json:"click,omitempty" bigquery:"click,nullable"`
    AddToCart      *AddToCart      `json:"add_to_cart,omitempty" bigquery:"add_to_cart,nullable"`
    RemoveFromCart *RemoveFromCart `json:"remove_from_cart,omitempty" bigquery:"remove_from_cart,nullable"`
    Search         *Search         `json:"search,omitempty" bigquery:"search,nullable"`
    Purchase       *Purchase       `json:"purchase,omitempty" bigquery:"purchase,nullable"`

    // Legacy recommendation telemetry (to be phased out):
    Recraw         *Recraw         `json:"recraw,omitempty" bigquery:"recraw,nullable"`
    Recshow        *Recshow        `json:"recshow,omitempty" bigquery:"recshow,nullable"`

    // Modern typed inference telemetry payloads:
    InferPreSelect  *InferPreSelect  `json:"infer_pre_select,omitempty" bigquery:"infer_pre_select,nullable"`
    InferPostSelect *InferPostSelect `json:"infer_post_select,omitempty" bigquery:"infer_post_select,nullable"`
}
```

### 6.2 Struct Definitions & The `enrich` Separation Guarantee

#### The Separation:
1. **Application Response (`fn.Resp.PostSelect` / `fn.Resp.Output`)**:
   - Retains full `enrich` metadata intact for UI rendering (e.g. `price`, `title`, `image_url`, `badge`).
   - Returned directly to the frontend caller.
2. **Telemetry Event Payload (`relevancefashiondataz.Event.InferPostSelect`)**:
   - Strictly analytical: only extracts `rec_id`, `model_id`, `model_version`, `selected_skus` (`sku_id`, `score`), and `unavailable_sku_ids`.
   - Never contains `enrich` fields, preventing BigQuery schema rot and storage bloat.

#### The Zero-Mutation Mapping Guarantee:
Because `InferPostSelect` is explicitly defined for telemetry without any `enrich` fields, no risky dynamic schema stripping, reflection deletion, or deep cloning is required. When `infer_telemetry.go` builds the telemetry event:
- `infernav` navigates the schema extracting only the analytical fields (`sku_id`, `score`, `unavailable_sku_ids`).
- Any unknown JSON keys (such as `"enrich"`) are naturally ignored during mapping into `InferPostSelect`.
- The caller's original in-memory `fn.Resp.PostSelect` struct is **never modified or pruned**.

```go
type InferCandidate struct {
    SkuId string  `json:"sku_id" bigquery:"sku_id"`
    Score float64 `json:"score" bigquery:"score"`
}

type InferPreSelect struct {
    RecId        string            `json:"rec_id" bigquery:"rec_id"`
    ModelId      string            `json:"model_id" bigquery:"model_id"`
    ModelVersion string            `json:"model_version" bigquery:"model_version"`
    Candidates   []*InferCandidate `json:"candidates" bigquery:"candidates"`
}

type InferPostSelect struct {
    RecId             string            `json:"rec_id" bigquery:"rec_id"`
    ModelId           string            `json:"model_id" bigquery:"model_id"`
    ModelVersion      string            `json:"model_version" bigquery:"model_version"`
    SelectedSkus      []*InferCandidate `json:"selected_skus" bigquery:"selected_skus"`
    UnavailableSkuIds []string          `json:"unavailable_sku_ids" bigquery:"unavailable_sku_ids"`
}
```

### 6.3 Downstream Analytical Power in BigQuery

Because `InferPreSelect` and `InferPostSelect` share the same `rec_id` and store session metadata, lost-demand analysis requires zero complex regex parsing or string unmarshaling:

```sql
SELECT 
    r.store_id,
    r.infer_pre_select.rec_id,
    ARRAY_LENGTH(r.infer_pre_select.candidates) AS total_model_candidates,
    ARRAY_LENGTH(s.infer_post_select.selected_skus) AS displayed_count,
    s.infer_post_select.unavailable_sku_ids AS lost_demand_skus
FROM `events` r
JOIN `events` s 
  ON r.infer_pre_select.rec_id = s.infer_post_select.rec_id
WHERE r.infer_pre_select IS NOT NULL AND s.infer_post_select IS NOT NULL;
```

### 6.4 Domain-Agnostic Client vs Domain-Specific Telemetry (Gap E)

`sdkgov2/infer` is a **generic, domain-agnostic recommendation orchestrator**. It must **NEVER directly import `relevancefashiondataz`**, nor should it know about retail concepts like `SkuId`, `SelectedSkus`, or `StoreId`.

Instead, `sdkgov2/infer` passes native `*schemaz.Schema` pointers directly without premature JSON serialization overhead:

```go
// TelemetryEvent carries native schema nodes across domain boundaries without hardcoded types.
type TelemetryEvent struct {
    Dataset      string
    ModelId      string
    ModelVersion string
    RecId        string
    Partitions   *schemaz.Schema
    Params       *schemaz.Schema
    Payload      *schemaz.Schema // PreSelect or PostSelect schema node
}

// Convenience helpers if a sink needs serialized JSON bytes:
func (e TelemetryEvent) PartitionsBytes() []byte {
    if e.Partitions == nil { return nil }
    return jsonz.MustFormat(e.Partitions).Bytes()
}

func (e TelemetryEvent) ParamsBytes() []byte {
    if e.Params == nil { return nil }
    return jsonz.MustFormat(e.Params).Bytes()
}

func (e TelemetryEvent) PayloadBytes() []byte {
    if e.Payload == nil { return nil }
    return jsonz.MustFormat(e.Payload).Bytes()
}

type EventSink interface {
    EmitPreSelect(ctx context.Context, eventApi string, evt TelemetryEvent) error
    EmitPostSelect(ctx context.Context, eventApi string, evt TelemetryEvent) error
}
```

#### How the Wiring Works:
- **`sdkgov2/infer`**: Passes schema pointers directly with zero JSON serialization overhead:
  ```go
  c.eventSink.EmitPreSelect(ctx, spec.EventApi, TelemetryEvent{
      Dataset:      dataset,
      ModelId:      spec.ModelId,
      ModelVersion: spec.Version,
      RecId:        recId,
      Partitions:   refs.Partitions,
      Params:       navz.Nav(refs.Input, "params"),
      Payload:      refs.PreSelect,
  })
  ```
- **`sdkgov2/client` (Domain Adapter)**: When `sdkgov2.NewClient(...)` initializes `infer.Client`, it provides the `EventSink` implementation that unmarshals `Partitions`, `Params`, and `Payload` directly into `relevancefashiondataz.Event`:
  ```go
  event := &relevancefashiondataz.Event{
      ID:        uuid.NewString(),
      CreatedAt: time.Now().UTC(),
  }
  _ = json.Unmarshal(evt.PartitionsBytes(), &event.Partitions)
  _ = json.Unmarshal(evt.ParamsBytes(),     &event.Params)
  _ = json.Unmarshal(evt.PayloadBytes(),    &event.InferPreSelect) // or InferPostSelect

  // Auto-populate RecId, ModelId, and ModelVersion if not present in payload
  if event.InferPreSelect != nil {
      event.InferPreSelect.RecId = evt.RecId
      event.InferPreSelect.ModelId = evt.ModelId
      event.InferPreSelect.ModelVersion = evt.ModelVersion
  }
  return c.apis.Ingest().StreamEvent(ctx, event)
  ```
- **Unit Testing**: Unit tests in `sdkgov2/infer` pass a mock `EventSink` that records emitted `TelemetryEvent` structs in-memory, asserting directly on schema pointers via `navz.GetField` with zero JSON parsing overhead.

---

## 7. Client API & Implementation (`sdkgov2/infer`)

### 7.1 Primary Client Contract & Interfaces

```go
package infer

import (
    "context"
    "database/sql"

    "github.com/infinity6-ai/i6sdk/sdkcorez/sdkfunc/inferfuncz"
)

// DBProvider resolves and opens a SQLite database connection for model feature and candidate lookups.
type DBProvider interface {
    GetDB(ctx context.Context, dataset, modelId string, partitions map[string]string) (*sql.DB, error)
}

// DBProviderFunc is an adapter allowing functions to act as DBProvider.
type DBProviderFunc func(ctx context.Context, dataset, modelId string, partitions map[string]string) (*sql.DB, error)

func (f DBProviderFunc) GetDB(ctx context.Context, dataset, modelId string, partitions map[string]string) (*sql.DB, error) {
    return f(ctx, dataset, modelId, partitions)
}

// ModelPredictor abstracts model inference (remote apitfz.TfModelPredict or local engine).
type ModelPredictor interface {
    Predict(ctx context.Context, dataset, modelId, version string, partitions map[string]string, inputs string) (outputs string, err error)
}

// EventSink abstracts domain-specific telemetry event dispatching.
type EventSink interface {
    EmitPreSelect(ctx context.Context, eventApi string, evt TelemetryEvent) error
    EmitPostSelect(ctx context.Context, eventApi string, evt TelemetryEvent) error
}

// Options configures the recommendation inference client.
type Options struct {
    DBProvider DBProvider
    Predictor  ModelPredictor
    EventSink  EventSink
}

// Client coordinates local candidate generation, model prediction, and hydration.
type Client struct {
    dbProvider DBProvider
    predictor  ModelPredictor
    eventSink  EventSink
}

// NewClient creates an initialized infer Client.
func NewClient(opts Options) *Client {
    return &Client{
        dbProvider: opts.DBProvider,
        predictor:  opts.Predictor,
        eventSink:  opts.EventSink,
    }
}

// Execute runs an inference workflow function through the 5-step pipeline.
func (c *Client) Execute(ctx context.Context, fn inferfuncz.InferFunc, opts ...ExecuteOption) (int, error)
```

### 7.2 Functional Execution Options (`ExecuteOption`)

`opts ...ExecuteOption` allows callers to pass custom business callbacks or override behavior:

```go
type ExecuteOptions struct {
    Limit     int
    Callback  InferCallback
    EventSink EventSink
}

type ExecuteOption func(*ExecuteOptions)

// WithLimit overrides the maximum number of recommendation candidates to return.
func WithLimit(limit int) ExecuteOption {
    return func(o *ExecuteOptions) {
        o.Limit = limit
    }
}

// WithCallback attaches a custom post-processing callback to filter inventory and enrich items.
func WithCallback(cb InferCallback) ExecuteOption {
    return func(o *ExecuteOptions) {
        o.Callback = cb
    }
}

// InferCallback signature receives pre-select candidate predictions and input params, returning post-select showcase.
type InferCallback func(ctx context.Context, params any, preSelect any) (postSelect any, err error)
```

#### Default Callback Behavior:
If `WithCallback` is not supplied, `infer.Client` applies a default passthrough:
- Maps `PreSelect.Candidates` directly into `PostSelect.SelectedSkus`.
- Leaves `PostSelect.UnavailableSkuIds` empty.
- Sets `PostSelect.Enrich` to `nil`.

This ensures callers who only want raw ML predictions without store inventory filtering can execute `cli.Execute(ctx, fn)` with zero boilerplate.

### 7.3 Package Layout

```
sdkgov2/
└── infer/
    ├── infer_client.go              # Primary entrypoint: Execute(ctx, fn, opts...) (int, error)
    ├── infer_client_unit_test.go    # E2E pipeline unit test with in-memory SQLite and mock predictor
    ├── infer_options.go             # Options, DBProvider, ModelPredictor, EventSink, WithLimit
    ├── infer_options_unit_test.go
    ├── infer_sqlite.go              # sqliteExec with variadic positional parameter binding (?1, ?2, ...)
    ├── infer_sqlite_unit_test.go
    ├── infer_telemetry.go           # Decoupled InferPreSelect and InferPostSelect event dispatch
    ├── infer_telemetry_unit_test.go
    └── internal/
        └── infernav/                # Pure schema extraction via gox/schemaz/navz
            ├── infernav.go          # GetDataset, GetPartitions, GetParamsJSON, GetLimit, GetPreSelect, GetPostSelect
            └── infernav_unit_test.go
```

### 7.4 Standards Compliance (`GEMINI.md`)
- **Testing**: 1:1 matching test files (`infer_[name].go` $\to$ `infer_[name]_unit_test.go`).
- **Explicit Scenario Sub-Tests**: `testScenario`, `check` helper closure, and `t.Run`.
- **Error Wrapping**: All errors wrapped with `fmt.Errorf("...: %w", err)`.
- **Zero Reflection Trampoline**: Direct field extraction through `schemaz/navz`.

### 7.5 Integration into Unified SDK Client (`sdkgov2/client`)

To ensure recommendation workflows are seamlessly accessible from the unified SDK client alongside `c.Dash()`, `c.Auth()`, and `c.Tokens()`:

#### Client Surface Additions (`sdkgov2/client/client.go`):
```go
type Client struct {
    ...
    infer *infer.Client
}

// Infer returns the recommendation inference engine client.
func (c *Client) Infer() *infer.Client {
    return c.infer
}
```

#### Functional Configuration Options:
```go
// WithInferDBProvider overrides the SQLite database provider for model lookups.
func WithInferDBProvider(p infer.DBProvider) Option {
    return func(o *options) {
        o.inferDBProvider = p
    }
}

// WithInferPredictor overrides the model prediction engine (e.g. for local ONNX or mock testing).
func WithInferPredictor(p infer.ModelPredictor) Option {
    return func(o *options) {
        o.inferPredictor = p
    }
}

// WithInferEventSink overrides the telemetry event sink.
func WithInferEventSink(s infer.EventSink) Option {
    return func(o *options) {
        o.inferEventSink = s
    }
}
```

#### Default Production Wiring:
When options are not explicitly overridden, `client.New(...)` automatically wires:
1. **Default `ModelPredictor`**: Invokes `c.apis.Tf().ModelPredict(ctx, ...)` targeting the configured `tfinferUrl`.
2. **Default `EventSink`**: Implements `infer.EventSink` by mapping `PreSelectEvent` $\to$ `relevancefashiondataz.Event{ InferPreSelect: ... }` and `PostSelectEvent` $\to$ `relevancefashiondataz.Event{ InferPostSelect: ... }` and dispatching via `c.apis.Ingest().StreamEvent(ctx, ...)` targeting `decsuiteUrl`.
