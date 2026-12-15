# Architecture Plan: The Single-Path SDK (`UNIFY_CLIENT.md`)

## 1. Executive Summary & Motivation

The Infinity6 SDK ecosystem (`sdkgo`, `sdkpy`, `sdkweb`) recently underwent a major domain-specific refactoring (`FUNC_REFACT.md`):
1. **Domain Workflows**: The legacy monolithic `sdkfuncz.Func` ("one-size-fits-all") abstraction was refactored into domain-native contracts:
   - `sdkcorez/sdkfunc/dashfuncz`: Dedicated analytical queries against SQLite tables (`DashFunc`).
   - `sdkcorez/sdkfunc/inferfuncz`: Dedicated 5-stage ML recommendation pipelines (`InferFunc`).
2. **Platform Services & Infrastructure**: Core platform features (`ingest`, `auth`, `tokens`) and execution engines (`downloader`, `fs`, `invoker`) were decoupled into top-level capabilities that **do not use any "func" abstraction**.

However, developers across language SDKs still face multiple overlapping ways to execute operations:

```
                                  Current API Fragmentation
┌──────────────────────────────┬────────────────────────────────────────────────────────┐
│ Analytical Dashboards (Dash) │ 1. client.relevance.fashion_dash_funnel_v1(...) [New]  │
│                              │ 2. client.funcs().relevance.fashion_dash_funnel_v1(...)│
│                              │ 3. client.dash().query(...)                            │
├──────────────────────────────┼────────────────────────────────────────────────────────┤
│ ML Model Recommendations     │ 1. client.relevance.fashion_fbt_v1(...) [New]          │
│ (Infer)                      │ 2. client.funcs().relevance.fashion_fbt_v1(...)        │
│                              │ 3. client.infer().run(...) + select_results(...)       │
├──────────────────────────────┼────────────────────────────────────────────────────────┤
│ Ingestion                    │ 1. client.ingest().upload(...)                         │
│                              │ 2. client.funcs().ingest.upload(...) [Zombie Func]     │
│                              │ 3. client.apis().ingest.batch_summary(...)             │
└──────────────────────────────┴────────────────────────────────────────────────────────┘
```

### Root Causes of Ambiguity:
1. **Zombie `sdkfuncz` Wrappers**: Legacy generic wrappers (`ingestzupload.Func`, `dashzquery.Func`, `inferzrun.Func`, `tokenzaccess.Func`, `authzme.Func`) remained in `sdkspecz.Funcs()`. As a result, multi-language generators continued emitting the redundant `client.funcs().ingest`, `client.funcs().auth`, `client.funcs().tokens`, etc.
2. **The Redundant `.funcs()` Container**: Generated business workflows (`relevance`) were nested under an unnecessary intermediate accessor (`client.funcs().relevance...` instead of direct `client.relevance...`).
3. **Public Exposure of Internal Engines**: Low-level execution engines (`dash`, `infer`, `invoker`, `downloader`, `fs`) were exposed as public methods on root clients, encouraging developers to bypass typed domain workflows and write raw SQL/tensor queries.

---

## 2. The Core Philosophy: "One Operation, One Path"

Every SDK establishes a single, idiomatic, canonical path across a clean 4-tier taxonomy:

| Tier | Category | What It Represents | Go (`sdkgo`) | Python (`sdkpy`) | JS/TS (`sdkweb`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Domain Operations** | Business workflows (Dashboards, ML models) | Direct `&pkg.Func{}` passed to `cli.Dash().Execute()` or `cli.Infer().Execute()` | `client.<domain>.<method>()` | `client.<domain>.<method>()` |
| **2** | **Platform Services** | Standalone platform features (Ingest, Auth, Tokens — zero "funcs") | `cli.Ingest().Upload(...)`<br>`cli.Auth()`<br>`cli.Tokens()` | `client.ingest.upload(...)`<br>`client.auth`<br>`client.tokens` | `client.ingest.upload(...)`<br>`client.auth`<br>`client.tokens` |
| **3** | **REST APIs** | Raw service endpoints (Catalog, Lake metadata, Admin) | `cli.Do(ctx, &api)` | `client.apis.<service>.<endpoint>()` | `client.apis.<service>.<endpoint>()` |
| **4** | **Internal Engines** | SQLite caching, TF prediction, Token storage, HTTP invoker | Unexported / internal packages (advanced `Run` for CLI) | Private (`_dash`, `_infer`, `_invoker`, `_downloader`, `_fs`) | Private (`_dash`, `_infer`, `_invoker`, `_downloader`, `_fs`) |

---

## 3. Language-by-Language Canonical Specification

### 3.1 Go (`sdkgo`)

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

3. **Data Ingestion (`cli.Ingest().Upload`)**:
   ```go
   import "github.com/infinity6-ai/i6sdk/sdkgo/ingest"

   res, err := cli.Ingest().Upload(ctx, ingest.UploadOptions{
       Dataset: "fashion-store",
       Table:   "catalog",
       Streams: []io.Reader{file1, file2},
   })
   ```

4. **REST APIs (`cli.Do`)**:
   ```go
   api := &authzme.Api{}
   status, err := cli.Do(ctx, api)
   ```

#### Go Engine Guidelines:
- `cli.Dash().Execute(...)` and `cli.Infer().Execute(...)` are the canonical typed operational entrypoints.
- `cli.Dash().Run(...)` and `cli.Infer().Run(...)` remain public in `sdkgo` to support dynamic query execution in `i6cli` (`i6 dash query`, `i6 infer run`) and advanced raw debugging.

---

### 3.2 Python (`sdkpy`)

#### The Canonical Path:
Promote domain workflow groups directly to properties on the root `Sdk` client, eliminate the `.funcs()` container, expose platform services directly, and privatize low-level engines:

```python
from i6sdkpy import create_client

client = create_client()

# 1. Domain Operations (Single Path):
# Dashboards:
funnel = client.relevance.fashion_dash_funnel_v1({
    "input": {
        "dataset": "demo-fashion",
        "params": {"min_year_month": "2026-01", "max_year_month": "2026-12"}
    },
    "partitions": {"store_id": "store_soho"}
})

# ML Inference with In-Place Hydration Callback:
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

# 2. Platform Services (Single Path — Zero "Funcs"):
# Ingestion:
upload_res = client.ingest.upload(
    dataset="demo-fashion",
    table="catalog",
    streams=[file_obj],
)

# Auth & Tokens:
token = client.auth.get_valid_access_token()
ds_token = client.tokens.get_valid_dataset_access_token("demo-fashion")

# 3. REST APIs (Single Path):
me = client.apis.user.auth_me()
```

#### What We Make Private / Remove:
- `client.dash()` $\to$ `client._dash` (internal engine called only by generated dash functions).
- `client.infer()` $\to$ `client._infer` (internal engine called only by generated infer functions).
- `client.invoker()` $\to$ `client._invoker` (internal HTTP transport).
- `client.fs()` $\to$ `client._fs` (internal cache filesystem).
- `client.downloader()` $\to$ `client._downloader` (internal bundle downloader).
- `client.funcs()` $\to$ **REMOVED**. Domain workflows are accessed directly via `client.<domain>.<method>()`.
- `client.ingest()` $\to$ **PRESERVED** as top-level platform service `client.ingest.upload(...)` (callable as `client.ingest.upload` or `client.ingest().upload`).

---

### 3.3 JavaScript / TypeScript (`sdkweb`)

#### The Canonical Path:
Matching Python, eliminate `.funcs()` nesting, expose platform services directly, and privatize internal engines:

```typescript
import { Sdk } from "@infinity6/sdk";

const client = new Sdk();

// 1. Domain Operations (Single Path):
// Dashboards:
const funnel = await client.relevance.fashionDashFunnelV1({
  input: {
    dataset: "demo-fashion",
    params: { minYearMonth: "2026-01", maxYearMonth: "2026-12" }
  },
  partitions: { storeId: "store_soho" }
});

// ML Inference with In-Place Hydration Callback:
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

// 2. Platform Services (Single Path — Zero "Funcs"):
// Ingestion:
const uploadRes = await client.ingest.upload({
  dataset: "demo-fashion",
  table: "catalog",
  streams: [fileObj],
});

// Auth & Tokens:
await client.auth.login(callbackUrl);
const user = await client.auth.user();

// 3. REST APIs (Single Path):
const me = await client.apis.user.authMe();
```

#### What We Make Private / Remove:
- `client.dash()` $\to$ internal engine only.
- `client.infer()` $\to$ internal engine only.
- `client.invoker()` $\to$ internal engine only.
- `client.funcs()` $\to$ **REMOVED**. Domain workflows are accessed directly via `client.<domain>.<method>()`.
- `client.ingest` $\to$ **PRESERVED** as top-level platform service `client.ingest.upload(...)`.

---

## 4. Implementation Status [COMPLETED]

The client unification roadmap has been fully executed across all 4 phases:

### Phase 1: Generator Architecture in `forgez/forgesdk` [COMPLETED]
1. `SdkModel` updated (`model.go`, `forgesdk.go`):
   - Categorized domain workflows (`relevance`) as first-class root workflows.
   - Categorized `ingest` and `tokens` as public platform services (`Private: false`).
   - Privatized internal execution engines (`dash` and `infer` marked `Private: true`).
   - Removed silent fallbacks to `"relevance"` or `"v1"`—missing group or version now fails fast.
2. `forgez/forgesdk/verify.go` updated:
   - Updated `verifyPythonSdk` and `verifyWebSdk` to validate root domain workflows (`relevance`), platform services (`ingest`, `auth`, `tokens`), and REST APIs (`apis`).
   - Removed obsolete checks requiring public `.funcs()` or public engines (`dash`, `infer`).

### Phase 2: Python Client Code Generation (`forgez/forgepy` & `sdkpy`) [COMPLETED]
1. `forgepy` generators updated:
   - Retired `SdkFuncs` and `FuncSamples` classes; removed zombie wrappers (`auth`, `dash`, `infer`, `ingest`, `tokens`) from code generation.
   - Attached `RelevanceFuncs` directly to the client; generated callers invoke private internal engines (`_dash()`, `_infer()`, `_invoker()`).
2. `sdkpy/src/i6sdkpy/services.py` updated:
   - Privatized internal execution engines (`_dash()`, `_infer()`, `_invoker()`, `_fs()`, `_downloader()`).
   - Attached `relevance` directly to `Sdk` via `@property def relevance(self) -> RelevanceFuncs`.
   - Preserved public platform services (`ingest()`, `auth()`, `tokens()`, `apis`).
   - Completely removed `funcs()` and `SdkFuncs`.
3. All 78 Python unit tests passing with updated baseline snapshot (`surface_baseline.json`).

### Phase 3: JavaScript / TypeScript Code Generation (`forgez/forgejs` & `sdkweb`) [COMPLETED]
1. `forgejs` generators updated:
   - Retired `SdkFuncs` and `FuncSamples` classes; removed zombie wrappers from code generation.
   - Attached `RelevanceFuncs` directly to `Sdk`; generated callers invoke private internal engines (`_dash()`, `_infer()`, `_invoker()`).
2. `sdkweb` (`services.js` & `index.js`) updated:
   - Privatized internal execution engines (`_dash()`, `_infer()`, `_invoker()`, `_fs()`, `_downloader()`).
   - Attached `relevance` directly to `Sdk` via `Object.defineProperty(this, 'relevance', ...)`.
   - Preserved public platform services (`ingest()`, `auth()`, `tokens()`, `apis`).
   - Completely removed `funcs()` and `SdkFuncs`.
3. All 65 browser/web unit tests passing (`sdk-test.js`, `apis-test.js`, `surface-baseline-test.js`).

### Phase 4: Documentation & Monorepo Validation [COMPLETED]
1. Snippet generators in `forgedoc` confirmed to emit `client.<domain>.<method>()` across JS and Python.
2. Documentation updated across `README.md`, `sdkpy/README.md`, `sdkweb/README.md`, and `sdkdocs/README.md` to document the unified 4-tier single path.
3. Monorepo verified with `./build.sh codegen`, `./build.sh test`, and `./build.sh verify`.
