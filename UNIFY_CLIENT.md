# Architecture Plan: The Single-Path SDK (`UNIFY_CLIENT.md`)

## 1. Executive Summary & Motivation

Across the Infinity6 SDK ecosystem (`sdkgov2`, `sdkpy`, `sdkweb`), developers currently face multiple overlapping and competing ways to execute the exact same operation:

```
                                  Current API Fragmentation
┌──────────────────────────────┬────────────────────────────────────────────────────────┐
│ Analytical Dashboards (Dash) │ 1. client.funcs().relevance.fashion_dash_funnel_v1(...)│
│                              │ 2. client.dash().query(...)                            │
├──────────────────────────────┼────────────────────────────────────────────────────────┤
│ ML Model Recommendations     │ 1. client.funcs().relevance.fashion_fbt_v1(...)        │
│ (Infer)                      │ 2. client.infer().run(...) + select_results(...)       │
├──────────────────────────────┼────────────────────────────────────────────────────────┤
│ Ingestion                    │ 1. client.funcs().ingest.upload(...)                   │
│                              │ 2. client.ingest().upload(...)                         │
│                              │ 3. client.apis().ingest.batch_summary(...)             │
└──────────────────────────────┴────────────────────────────────────────────────────────┘
```

### Root Causes of Ambiguity:
1. **Public Exposure of Low-Level Engines**: The internal execution engines (`dash`, `infer`, `invoker`, `downloader`, `fs`) were exposed as public methods on the root client, encouraging developers to bypass typed domain workflows and write raw queries.
2. **The Redundant `.funcs()` Container**: Generated business workflows were buried under an unnecessary intermediate accessor (`client.funcs().relevance...` instead of direct `client.relevance...`).
3. **Language Inconsistency**: Go historically attempted to mirror dynamic catalog trees, while Python and TypeScript exposed low-level engine methods that duplicated high-level workflows.

---

## 2. The Core Philosophy: "One Operation, One Path"

Every SDK establishes a single, idiomatic, canonical path for each kind of operation:

| Category | What It Represents | Go (`sdkgov2`) | Python (`sdkpy`) | JS/TS (`sdkweb`) |
| :--- | :--- | :--- | :--- | :--- |
| **Domain Operations** | Business workflows (Dashboards, ML models, Recommenders) | Direct `&pkg.Func{}` passed to `cli.Dash().Execute()` or `cli.Infer().Execute()` | `client.<domain>.<method>()` | `client.<domain>.<method>()` |
| **REST APIs** | Raw service endpoints (Auth, Ingest, Lake control) | `cli.Do(ctx, &api)` | `client.apis.<service>.<endpoint>()` | `client.apis.<service>.<endpoint>()` |
| **Internal Engines** | SQLite caching, TF prediction, Token storage, HTTP invoker | Unexported / internal packages | Private (`_dash`, `_infer`, `_invoker`, `_fs`) | Private (`_dash`, `_infer`, `_invoker`, `_fs`) |

---

## 3. Language-by-Language Canonical Specification

### 3.1 Go (`sdkgov2`)

#### The Canonical Path:
1. **Dashboards (`cli.Dash().Execute`)**:
   ```go
   import "github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashfunnel"

   fn := &relevancefashiondashfunnel.Func{
       Req: &relevancefashiondashfunnel.Req{
           Input: &relevancefashiondashfunnel.ReqInput{
               Dataset: lakedsz.MustParse("fashion-store"),
               Params: &relevancefashiondashfunnel.Params{
                   MinYearMonth: "2026-01",
                   MaxYearMonth: "2026-12",
               },
           },
           Partitions: &relevancefashiondashfunnel.ReqPartitions{
               StoreId: "store_soho",
           },
       },
   }
   status, err := cli.Dash().Execute(ctx, fn)
   // Results available in fn.Resp.Output
   ```

2. **ML Recommendation Inference (`cli.Infer().Execute`)**:
   ```go
   import "github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt"

   inferFn := &relevancefashioninferfbt.Func{
       Req: &relevancefashioninferfbt.Req{
           Input: &relevancefashioninferfbt.ReqInput{
               Dataset: lakedsz.MustParse("fashion-store"),
               Params: &relevancefashioninferfbt.Params{
                   Skus: []*relevancefashioninferfbt.Sku{{SkuId: "SKU_JACKET"}},
               },
           },
           Partitions: &relevancefashioninferfbt.ReqPartitions{
               StoreId: "store_soho",
           },
       },
   }
   status, err := cli.Infer().Execute(ctx, inferFn, infer.WithCallback(myCallback))
   // Hydrated showcase available in inferFn.Resp.Output.PostSelect
   ```

3. **REST APIs (`cli.Do`)**:
   ```go
   api := &authzme.Api{}
   status, err := cli.Do(ctx, api)
   ```

#### Deprecations & Cleanups:
- Make low-level `cli.Dash().Run(...)` internal / unexported.
- Sunset legacy `sdkgo` (v1) and `sdkfuncz.Func`.

---

### 3.2 Python (`sdkpy`)

#### The Canonical Path:
Promote domain workflow groups directly to properties on the root `Sdk` client, eliminate the `.funcs()` container, and privatize low-level engines:

```python
from i6sdkpy import create_client

client = create_client()

# 1. Dashboards (Single Path):
funnel = client.relevance.fashion_dash_funnel_v1({
    "input": {
        "dataset": "demo-fashion",
        "params": {"min_year_month": "2026-01", "max_year_month": "2026-12"}
    },
    "partitions": {"store_id": "store_soho"}
})
print(funnel.views, funnel.clicks, funnel.purchases)

# 2. ML Inference (Single Path with In-Place Hydration Callback):
recs = client.relevance.fashion_fbt_v1(
    req={
        "input": {
            "dataset": "demo-fashion",
            "session_id": "sess_88291",
            "skus": [{"sku_id": "SKU_JACKET_01"}]
        },
        "partitions": {"store_id": "store_soho"}
    },
    select_results=my_inventory_filter
)

# 3. REST APIs (Single Path):
me = client.apis.user.auth_me()
```

#### What We Make Private / Remove:
- `client.dash()` $\to$ `client._dash` (internal engine called only by generated dash functions).
- `client.infer()` $\to$ `client._infer` (internal engine called only by generated infer functions).
- `client.ingest()` $\to$ `client._ingest` (internal upload runner).
- `client.invoker()` $\to$ `client._invoker` (internal HTTP transport).
- `client.fs()` $\to$ `client._fs` (internal cache filesystem).
- `client.downloader()` $\to$ `client._downloader` (internal bundle downloader).
- `client.funcs()` $\to$ **REMOVED**. Domain workflows are accessed directly via `client.<domain>.<method>()`.

---

### 3.3 JavaScript / TypeScript (`sdkweb`)

#### The Canonical Path:
Matching Python, eliminate `.funcs()` nesting and privatize internal engines:

```typescript
import { Sdk } from "@infinity6/sdk";

const client = new Sdk();

// 1. Dashboards (Single Path):
const funnel = await client.relevance.fashionDashFunnelV1({
  input: {
    dataset: "demo-fashion",
    params: { minYearMonth: "2026-01", maxYearMonth: "2026-12" }
  },
  partitions: { storeId: "store_soho" }
});
console.log(funnel.views, funnel.clicks, funnel.purchases);

// 2. ML Inference (Single Path with In-Place Hydration Callback):
const recs = await client.relevance.fashionFbtV1(
  {
    input: {
      dataset: "demo-fashion",
      sessionId: "sess_88291",
      skus: [{ skuId: "SKU_JACKET_01" }]
    },
    partitions: { storeId: "store_soho" }
  },
  myInventoryFilter
);

// 3. REST APIs (Single Path):
const me = await client.apis.user.authMe();
```

#### What We Make Private / Remove:
- `client.dash()` $\to$ internal engine only.
- `client.infer()` $\to$ internal engine only.
- `client.ingest()` $\to$ internal engine only.
- `client.invoker()` $\to$ internal engine only.
- `client.funcs()` $\to$ **REMOVED**. Domain workflows are accessed directly via `client.<domain>.<method>()`.

---

## 4. Implementation Plan in `forgez`

To execute this unification cleanly without regressions, we follow 4 sequential phases:

### Phase 1: Generator Architecture in `forgez/forgesdk`
1. Update `SdkModel` in `forgez/forgesdk/forgesdk.go`:
   - Categorize domain workflows by product/domain group (`relevance`, `catalog`, etc.).
   - Model the root client surface to expose `client.<domain>` namespaces directly alongside `client.apis`.
2. Privatize internal engine models (`Dash`, `Infer`, `Ingest`, `Downloader`, `Fs`, `Invoker`).

### Phase 2: Python Code Generation (`forgez/forgepy`)
1. In `forgepybundle.go` / `services.py`:
   - Expose domain groups (`self.relevance = RelevanceWorkflowGroup(self)`) as first-class client properties.
   - Rename public engine accessors to `_dash`, `_infer`, `_ingest`, `_invoker`, `_fs`, `_downloader`.
   - Delete `SdkFuncs` wrapper class.
2. Update Python SDK unit tests to use `client.relevance.*`.

### Phase 3: JavaScript / TypeScript Code Generation (`forgez/forgejs`)
1. In `forgejsbundle.go` / `services.js`:
   - Expose domain groups (`this.relevance = new RelevanceWorkflowGroup(this)`) as first-class client properties.
   - Privatize internal engine accessors.
   - Delete `SdkFuncs` wrapper class.
2. Update JavaScript / TypeScript unit tests to use `client.relevance.*`.

### Phase 4: Documentation & Monorepo Validation
1. Update `forgedoc` code snippet generators to render `client.<domain>.<method>()`.
2. Re-generate all packages via `./build.sh codegen`.
3. Validate monorepo health via `./build.sh test-unit`.
