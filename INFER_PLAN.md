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

In `sdkgov2`, we introduce a clean **Retrieve $\to$ Score $\to$ Hydrate $\to$ Business Logic** pipeline with strongly-typed `InferDataRefs` separation (`Input`, `Partitions`, `Raw`, `Show`, `Output`), an open-once SQLite lifecycle for both local queries, and an opaque **`enrich`** passthrough.

---

## 2. The 5-Stage Inference Pipeline

```
┌────────────────────────────────────────────────────────┐
│ 1. Input: Dataset, Params (user_id, session_id, skus)  │
│    Partitions: (store_id, version, etc.)               │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
              [ Open Model SQLite Connection ]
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
              [ Close Model SQLite Connection ]
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│ 2. Raw: Pure ML outputs, candidate IDs, scores, rec_id │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
              [ Stage 4: Callback / Logic ]     (receives Params + Raw)
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│ 3. Show: Filtered & hydrated showcase items            │
│    (selected_skus, unavailable_sku_ids, enrich)        │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
              [ Stage 5: Telemetry & Output ]   (emits InferRaw / InferShow, fills Output)
```

### Pipeline Breakdown
1. **Input & Partitions**: Provides the request parameters (`user_id`, `session_id`, target items, filters) and partition filters (`store_id`, `version`) extracted cleanly via `infernav`.
2. **Open SQLite Connection (`ModelId` vs `Table`)**:
   - In `sdkgov2/dash`, analytical queries run against Lake tables (`Table`, e.g. `results.relevance-fashion-store-dash`).
   - In `sdkgov2/infer`, the SQLite bundle is an ML model artifact (`sqlite.bin`) generated during training and registered under `ModelId` (e.g. `relevance-fashion-fbt`). Thus, `infer` is keyed by `ModelId` rather than `Table`.
   - The connection is opened once via `c.dbProvider.GetDB(ctx, dataset, spec.ModelId, partitions)`. It executes both Stage 1 and Stage 3 queries on the same connection, and closes when finished (`defer conn.Close()`) to isolate resources across model bundles.
3. **Stage 1 SQLite Query (`{modelId}-input`)**: Executes via `sqliteExec(ctx, db, spec.ModelId+"-input", params)`. Following the exact same mechanism as `sdkgov2/dash`:
   - Looks up the SQL query in `namedqueries`: `SELECT query FROM namedqueries WHERE name = ?`
   - Binds dynamic parameters as a JSON string.
   - Scans the `ret` JSON column to retrieve tensor input features (e.g. `{"input_1": [...]}`).
4. **Stage 2 Model Predict**: Invokes the prediction model via `c.predictor.Predict(ctx, dataset, spec.ModelId, spec.Version, partitions, string(inputTensorsJSON))` (remote TensorFlow service via `apitfz` or local engine) using the tensor inputs.
5. **Stage 3 SQLite Query (`{modelId}-output`)**: Resolves the candidate limit (from `opts.Limit` or `infernav.GetLimit(refs)`, defaulting to 20 if `<= 0`), and executes on the same open database connection via `sqliteExec(ctx, db, spec.ModelId+"-output", map[string]any{"outputs": outputsJSON, "rec_id": recId, "limit": limit})`:
   - Looks up the named query in `namedqueries` and scans candidate IDs and association scores from the `ret` JSON column (capped by `limit`).
   - Populates `refs.Raw` directly with zero reflection via `jsonz.Parse(candidatesJSON, refs.Raw)`.
6. **Stage 4 Callback (Client Business Rules)**: A user-defined or default post-processing function that receives `(Input.Params, Raw)` and returns **`Show`**:
   - Checks real-time inventory and marks missing items as `unavailable_sku_ids`.
   - Filters out items already present in the shopper's active cart.
   - Attaches item-level and showcase-level presentation metadata (`enrich`).
7. **Stage 5 Telemetry & Output Packaging**:
   - Emits an `InferRaw` telemetry event using `Raw`.
   - Emits an `InferShow` telemetry event using `Show` (natively mapped to a telemetry struct without `enrich`).
   - Populates the final typed `Resp.Output` containing `Show` and execution metadata.

---

## 3. InferDataRefs Schema Structure (Defined in `FUNC_REFACT.md`)

To support typed inference without reflection or polluting other domains, `inferfuncz.InferDataRefs` (in `sdkcorez/sdkfunc/inferfuncz`) exposes 5 distinct schema nodes:

```go
type InferDataRefs struct {
    Input      *schemaz.Schema
    Partitions *schemaz.Schema
    Raw        *schemaz.Schema
    Show       *schemaz.Schema
    Output     *schemaz.Schema
}
```

| Schema Node | Purpose | Contents |
| :--- | :--- | :--- |
| **`Input`** | Request Arguments | `dataset`, `params` (`user_id`, `session_id`, `skus`, filters) |
| **`Partitions`** | Partition Keys | Key-value partition filters (`store_id`, `version`, etc.) |
| **`Raw`** | Pure ML Candidate Scores | Model candidate IDs, association scores, confidence ratings, and `rec_id` |
| **`Show`** | Client Presentation Data | `selected_skus`, `unavailable_sku_ids`, and presentation `enrich` metadata |
| **`Output`** | Final API Response Envelope | Wrapped `Show` payload, telemetry status, and execution metadata |

### Go Struct Layout for Generated ML Functions

In code generated by `schemagen` (e.g. `sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt` implementing `inferfuncz.InferFunc`):

```go
type Req struct {
    Input      *ReqInput      `json:"input,omitempty"`
    Partitions *ReqPartitions `json:"partitions,omitempty"`
}

type Resp struct {
    Raw    *Raw        `json:"raw,omitempty"`
    Show   *Show       `json:"show,omitempty"`
    Output *RespOutput `json:"output,omitempty"`
}

type Func struct {
    inferfuncz.UnimplementedInferFunc `json:"-"`
    Req                               *Req  `json:"req,omitempty"`
    Resp                              *Resp `json:"resp,omitempty"`
}
```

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

### Showcase-Level `enrich` (`show.enrich`)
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

### Step 2: Model Prediction $\to$ `Raw`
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

### Step 4: `Show`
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
Because `Raw` and `Show` are preserved separately:
- **`InferRaw`**: Records that the ML model recommended `SKU_BOOTS_09` with a high score ($0.91$).
- **`InferShow`**: Records that the customer only saw the scarf and gloves.
- **Analytics Insight**: Store management can run an aggregation to discover:
  > *"Across 10,000 sessions in Store Soho, `SKU_BOOTS_09` was recommended as FBT but unavailable 4,200 times, representing $168,000 in lost demand."*

---

## 6. Telemetry Specification (`relevancefashiondataz.Event`)

### 6.1 Extending `Event` with `InferRaw` and `InferShow`

Rather than introducing a separate `EventV2` table and triggering complex migration overhead in BigQuery and `apiingestz`, we extend the existing `relevancefashiondataz.Event` with modern typed payloads: `InferRaw` and `InferShow`.

*Task note: We will add `InferRaw` and `InferShow` to `sdkcorez/tabledataz/relevancefashiondataz/relevancefashiondataz_event.go` and update `Event.Validate()` so that `InferRaw` and `InferShow` satisfy the single-payload check alongside existing event types.*

The legacy stringified fields `Recraw` and `Recshow` remain for backward compatibility and will be gradually phased out.

```go
type Event struct {
    tabledataz.UnimplementedTableData `json:"-"`

    ID         string     `json:"id" bigquery:"id"`
    Dataset    *string    `json:"dataset" bigquery:"dataset"`
    StoreId    string     `json:"store_id" bigquery:"store_id"`
    SessionId  string     `json:"session_id" bigquery:"session_id"`
    DisplayId  *string    `json:"display_id" bigquery:"display_id"`
    UserId     *string    `json:"user_id" bigquery:"user_id"`
    CreatedAt  time.Time  `json:"created_at" bigquery:"created_at"`
    IngestedAt string     `json:"ingested_at" bigquery:"ingested_at"`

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
    InferRaw       *InferRaw       `json:"infer_raw,omitempty" bigquery:"infer_raw,nullable"`
    InferShow      *InferShow      `json:"infer_show,omitempty" bigquery:"infer_show,nullable"`
}
```

### 6.2 Struct Definitions: No Dynamic Stripping Required

Because `InferShow` is explicitly defined for telemetry, it naturally contains only analytical fields (`sku_id`, `score`, position) and stockouts, completely omitting `enrich`. This eliminates the need for expensive and risky dynamic schema stripping or deep cloning at runtime:

```go
type InferCandidate struct {
    SkuId string  `json:"sku_id" bigquery:"sku_id"`
    Score float64 `json:"score" bigquery:"score"`
}

type InferRaw struct {
    RecId        string            `json:"rec_id" bigquery:"rec_id"`
    ModelId      string            `json:"model_id" bigquery:"model_id"`
    ModelVersion string            `json:"model_version" bigquery:"model_version"`
    Candidates   []*InferCandidate `json:"candidates" bigquery:"candidates"`
}

type InferShow struct {
    RecId             string            `json:"rec_id" bigquery:"rec_id"`
    ModelId           string            `json:"model_id" bigquery:"model_id"`
    ModelVersion      string            `json:"model_version" bigquery:"model_version"`
    SelectedSkus      []*InferCandidate `json:"selected_skus" bigquery:"selected_skus"`
    UnavailableSkuIds []string          `json:"unavailable_sku_ids" bigquery:"unavailable_sku_ids"`
}
```

### 6.3 Downstream Analytical Power in BigQuery

Because `InferRaw` and `InferShow` share the same `rec_id` and store session metadata, lost-demand analysis requires zero complex regex parsing or string unmarshaling:

```sql
SELECT 
    r.store_id,
    r.infer_raw.rec_id,
    ARRAY_LENGTH(r.infer_raw.candidates) AS total_model_candidates,
    ARRAY_LENGTH(s.infer_show.selected_skus) AS displayed_count,
    s.infer_show.unavailable_sku_ids AS lost_demand_skus
FROM `events` r
JOIN `events` s 
  ON r.infer_raw.rec_id = s.infer_show.rec_id
WHERE r.infer_raw IS NOT NULL AND s.infer_show IS NOT NULL;
```

### 6.4 Telemetry Dispatching Decoupling

- **Non-blocking & Optional**: If telemetry parameters (`SessionId`, `EventApi`) are omitted or telemetry dispatch fails, inference still succeeds seamlessly.
- **Domain-Agnostic Client**: `infer.Client` constructs telemetry payloads generically via `infernav` and dispatches to `spec.EventApi` without hardcoding domain-specific types.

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

// EventSink abstracts telemetry event dispatching.
type EventSink interface {
    Emit(ctx context.Context, eventApi string, payload any) error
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

// InferCallback signature receives raw candidates and input params, returning the showcase.
type InferCallback func(ctx context.Context, params any, raw any) (show any, err error)
```

#### Default Callback Behavior:
If `WithCallback` is not supplied, `infer.Client` applies a default passthrough:
- Maps `Raw.Candidates` directly into `Show.SelectedSkus`.
- Leaves `Show.UnavailableSkuIds` empty.
- Sets `Show.Enrich` to `nil`.

This ensures callers who only want raw ML predictions without store inventory filtering can execute `cli.Execute(ctx, fn)` with zero boilerplate.

### 7.3 Package Layout

```
sdkgov2/
└── infer/
    ├── infer_client.go              # Primary entrypoint: Execute(ctx, fn, opts...) (int, error)
    ├── infer_client_unit_test.go    # E2E pipeline unit test with in-memory SQLite and mock predictor
    ├── infer_options.go             # Options, DBProvider, ModelPredictor, EventSink, WithLimit
    ├── infer_options_unit_test.go
    ├── infer_sqlite.go              # sqliteExec querying namedqueries and scanning ret column (matches dash)
    ├── infer_sqlite_unit_test.go
    ├── infer_telemetry.go           # Decoupled InferRaw and InferShow event dispatch
    ├── infer_telemetry_unit_test.go
    └── internal/
        └── infernav/                # Pure schema extraction via gox/schemaz/navz
            ├── infernav.go          # GetDataset, GetPartitions, GetParams, GetLimit, GetRaw, GetShow
            └── infernav_unit_test.go
```

### 7.4 Standards Compliance (`GEMINI.md`)
- **Testing**: 1:1 matching test files (`infer_[name].go` $\to$ `infer_[name]_unit_test.go`).
- **Explicit Scenario Sub-Tests**: `testScenario`, `check` helper closure, and `t.Run`.
- **Error Wrapping**: All errors wrapped with `fmt.Errorf("...: %w", err)`.
- **Zero Reflection Trampoline**: Direct field extraction through `schemaz/navz`.
