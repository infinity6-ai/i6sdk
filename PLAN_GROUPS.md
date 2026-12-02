# SDK API & SdkFunc Grouping Architecture Plan (`PLAN_GROUPS.md`)

This document outlines the architectural plan for organizing Infinity6 APIs and SDK Functions into domain/module groups across the entire SDK ecosystem: **Go (`sdkgo`)**, **Python (`sdkpy`)**, **Web / JS (`sdkweb`)**, and the **CLI (`i6cli`)**.

---

## 1. Executive Summary & Goals

### Current State
Today, `apicollectionz` exposes two flat structs:
- `SdkApis`: A single struct embedding 50+ API compile-time stubs across 5 different Go modules (`apiuserz`, `apidatasetz`, `apiingestz`, `apipipez`, `apitfz`).
- `SdkFuncs`: A single struct embedding all product workflow functions (`inferzrelevancefashionfbt`, dash queries, etc.).

All generated client SDKs inherit this flat structure:
- **Go**: `c.Apis().UserAuthMe(...)`, `c.Apis().DszListDatasets(...)`, `c.Funcs().ProductRelevanceFashionFbtV1(...)`
- **Python**: `client.apis().user_auth_me(...)`, `client.apis().dsz_list_datasets(...)`
- **Web**: `sdk.apis().userAuthMe(...)`, `sdk.apis().dszListDatasets(...)`
- **CLI**: `i6 apis call user-auth-me`, `i6 apis list`

### Objectives
1. **Domain Grouping**: Group APIs and SDK funcs according to their underlying Go modules and product domains.
2. **Clean Naming**: Eliminate redundant, stuttering method prefixes (`User...`, `Dsz...`, `Ingestz...`, `Pipez...`, `Tfz...`, `ProductRelevance...`).
3. **Out-of-the-Box `sdkgo` Integration**: Configure `apicollectionz` so that `sdkgo` automatically inherits all grouped APIs without requiring manual forwarding boilerplate.
4. **Multi-Language Harmony**: Provide idiomatic ergonomics across Go, Python, Web/JS, and the CLI while sharing a single canonical catalog definition.
5. **Zero-Breakage Migration**: Retain backward-compatible flat methods during a transition period to prevent disruption to existing apps.

---

## 2. Group Taxonomy & Module Mapping

### A. API Groups (Mapped to Go Modules)

Each group maps 1:1 to an existing service Go module in the repository:

| Group Name | Source Go Module | Responsibilities | Current Prefix | Example Methods (Cleaned) |
| :--- | :--- | :--- | :--- | :--- |
| **`User`** (`userz`) | `github.com/infinity6-ai/i6sdk/apiuserz` | Identity, OAuth, Passwords, Refresh tokens, Dataset tokens | `User...` | `AuthMe()`, `AuthExchange()`, `DatasetTokenRefresh()`, `ConfSettings()` |
| **`Dataset`** (`datasetz`) | `github.com/infinity6-ai/i6sdk/apidatasetz` | Datasets, Stores, Displays, Pricing plans, Subscriptions, Tables | `Dsz...` | `ListDatasets()`, `CreateStore()`, `GetSubscription()`, `SignedUrl()` |
| **`Ingest`** (`ingestz`) | `github.com/infinity6-ai/i6sdk/apiingestz` | Batch ingestion summaries, Signed upload URLs, Telemetry events, Streaming | `Ingestz...` | `GetUrl()`, `LastBatchSummary()`, `EventRelevanceFashionCatalog()` |
| **`Pipe`** (`pipez`) | `github.com/infinity6-ai/i6sdk/apipipez` | Data processing pipelines and cron schedulers | `Pipez...` | `Get()`, `List()`, `StartRelevanceFashionMain()`, `SchedulerActivateMain()` |
| **`Tf`** (`tfz`) | `github.com/infinity6-ai/i6sdk/apitfz` | ML model metadata and raw tensor prediction | `Tfz...` | `ModelMetadata()`, `ModelPredict()` |

---

### B. SdkFunc Groups (Mapped to Product Domains)

SDK workflow functions currently live under `sdkcorez/productz/` and represent high-level analytical queries (`client_query`) and ML inference pipelines (`client_infer`). They are grouped by product:

| Func Group Name | Source Directory | Responsibilities | Example Methods (Cleaned) |
| :--- | :--- | :--- | :--- |
| **`Relevance`** | `sdkcorez/productz/relevance/` | Fashion & retail recommendation inference (`fbt`) and analytical dashboards (revenue, coverage, funnel, showcase categories) | `FashionFbtV1()`, `AttachedRevenueV1()`, `CoverageV1()`, `FunnelV1()`, `ListShowcaseCategoriesV1()` |
| *(Future Products)* | `sdkcorez/productz/<product>/` | Search, pricing, bidding, or custom customer pipelines | *(Extensible for new products)* |

---

## 3. Language Ergonomics: Method Chaining vs. Property Access

### Analysis: `sdk.apis().[group]().[method]()` vs. `sdk.apis().[group].[method]()`

```
Option A (Method Chaining):   sdk.apis().user().authMe(...)
Option B (Property Access):   sdk.apis().user.authMe(...)
```

| Aspect | Go (`sdkgo`) | Python (`sdkpy`) | Web / JS (`sdkweb`) |
| :--- | :--- | :--- | :--- |
| **Option A (Method Chaining)** | **Strongly Preferred**<br>• Fully compatible with Go `interface` definition.<br>• Struct fields cannot be placed in interfaces (breaks mocking).<br>• Matches `c.Tokens()`, `c.Dash()`, `c.Infer()`. | **Supported via `__call__`**<br>• `user()` returns `self`.<br>• Consistent call chain. | **Supported**<br>• Idiomatic nested service method call. |
| **Option B (Property Access)** | **Not Idiomatic / Restricted**<br>• Requires exposed struct pointer fields.<br>• Cannot be part of Go interfaces.<br>• Inconsistent with existing client methods. | **Highly Pythonic**<br>• Natural attribute traversal `client.apis.user.auth_me()`. | **Supported**<br>• `sdk.apis().user.authMe()`. |

### The Unified Multi-Language Solution
1. **Golang**: Strict **Method Chaining** (`c.Apis().User().AuthMe(ctx, api)`). This ensures full interface compatibility, testability, and zero deviation from the existing `I6Client` pattern.
2. **Python**: **Dual Support** (both work!). By declaring group classes as callable (`__call__(self) -> self`) and exposing `@property` getters, Python natively supports **both** forms:
   - `client.apis().user().auth_me(...)`
   - `client.apis.user.auth_me(...)`
3. **Web / JS**: Support **Method Chaining** (`sdk.apis().user().authMe(...)`), with a property getter alias attached so developers who prefer `sdk.apis().user.authMe(...)` get it automatically.
4. **CLI**: Provide clear namespace scoping:
   - `i6 apis user call auth-me`
   - `i6 apis user list`
   - `i6 apis list --group user`

---

## 4. Golang Architectural Design (`sdkgo` & `apicollectionz`)

### A. The Group Structs in `apicollectionz`

In `apicollectionz/apicollectionz/apis.go`, each group has its own struct that embeds the compile-time stubs from that service's Go module:

```go
package apicollectionz

import (
    "context"
    "github.com/infinity6-ai/gox/routez/apiz"
    // apiuserz imports
    "github.com/infinity6-ai/i6sdk/apiuserz/userapiauthme"
    "github.com/infinity6-ai/i6sdk/apiuserz/userapiauthrefresh"
    // apidatasetz imports
    "github.com/infinity6-ai/i6sdk/apidatasetz/dszapidatasetlist"
    // ...
)

type InvokerFunc func(ctx context.Context, api apiz.Api) (int, error)

// UserApis groups all authentication, identity, and token endpoints.
type UserApis struct {
    userapiauthme.UserAuthMeId
    userapiauthrefresh.UserAuthRefreshId
    // ... all apiuserz stubs

    Invoker InvokerFunc
    Samples UserSamples
}

// DatasetApis groups all dataset catalog, store, and table endpoints.
type DatasetApis struct {
    dszapidatasetlist.DszListDatasetsId
    // ... all apidatasetz stubs

    Invoker InvokerFunc
    Samples DatasetSamples
}

// IngestApis, PipeApis, TfApis defined identically...
```

---

### B. The Unified `SdkApis` Container

`SdkApis` holds pointers to each group, initialized with the shared invoker:

```go
type SdkApis struct {
    user    *UserApis
    dataset *DatasetApis
    ingest  *IngestApis
    pipe    *PipeApis
    tf      *TfApis

    Invoker InvokerFunc
}

func (a *SdkApis) User() *UserApis       { return a.user }
func (a *SdkApis) Dataset() *DatasetApis { return a.dataset }
func (a *SdkApis) Ingest() *IngestApis   { return a.ingest }
func (a *SdkApis) Pipe() *PipeApis       { return a.pipe }
func (a *SdkApis) Tf() *TfApis           { return a.tf }

// NewApis instantiates SdkApis and wires the invoker into all groups.
func NewApis(invoker InvokerFunc) *SdkApis {
    return &SdkApis{
        user:    &UserApis{Invoker: invoker},
        dataset: &DatasetApis{Invoker: invoker},
        ingest:  &IngestApis{Invoker: invoker},
        pipe:    &PipeApis{Invoker: invoker},
        tf:      &TfApis{Invoker: invoker},
        Invoker: invoker,
    }
}
```

---

### C. Generated Code (`apis.donotedit.go`)

`mold apisgen` generates the concrete delegation methods directly on each group struct:

```go
// Code generated by apisgen. DO NOT EDIT.
package apicollectionz

// Cleaned method name on UserApis:
func (a *UserApis) AuthMe(ctx context.Context, api *userapiauthme.Api) (int, error) {
    return a.Invoker(ctx, api)
}

// Cleaned method name on DatasetApis:
func (a *DatasetApis) ListDatasets(ctx context.Context, api *dszapidatasetlist.Api) (int, error) {
    return a.Invoker(ctx, api)
}
```

*(Optional Backward Compatibility: During migration, `SdkApis` can also generate flat alias methods like `a.UserAuthMe(...)` that simply call `a.User().AuthMe(...)`).*

---

### D. Zero-Boilerplate Integration in `sdkgo`

In `sdkgo/client/client.go`, `I6Client` creates `SdkApis` via `NewApis`:

```go
// 6. Initialize SdkApis with apiclientz invoker dispatching by service path
c.apis = apicollectionz.NewApis(func(ctx context.Context, api apiz.Api) (int, error) {
    spec := api.ApiSpec()
    targetClient := c.ClientForPath(spec.Path)
    if spec.Desc != nil {
        if desc := spec.Desc(); desc != nil && desc.Labels != nil && desc.Labels[speclabeltokentype.Key] == speclabeltokentype.None {
            ctx = context.WithValue(ctx, authSkipKey{}, true)
        }
    }
    return apiclientz.Do(ctx, targetClient, api)
})
```

Because `c.Apis()` returns `*apicollectionz.SdkApis`, any developer using `sdkgo` immediately gets:
```go
// Go client usage:
statusCode, err := c.Apis().User().AuthMe(ctx, req)
statusCode, err := c.Apis().Dataset().ListDatasets(ctx, req)
statusCode, err := c.Apis().Ingest().GetUrl(ctx, req)
statusCode, err := c.Funcs().Relevance().FashionFbtV1(ctx, fn)
```
**`sdkgo` requires no manual forwarding code for new endpoints.** When a new API is added to `apicollectionz`, `sdkgo` exposes it automatically.

---

### E. SdkFuncs Architectural Design (`Relevance` & Future Products)

Just as APIs are grouped by Go module, SdkFuncs are grouped by **Product Domain**.

#### 1. Current State vs. Grouped State
Today, all 8 funcs in `apicollectionz/apicollectionz/sdkfuncs.go` belong to the `relevance` product (fashion e-commerce recommendation inference and analytical dashboards) under `sdkcorez/productz/relevance/`. Every single method is currently named with a redundant `ProductRelevance` prefix:
- `ProductRelevanceFashionFbtV1`
- `ProductRelevanceFashionDashAttachedRevenueV1`
- `ProductRelevanceFashionDashCoverageV1`
- `ProductRelevanceFashionDashDisplayMetricsStatusV1`
- `ProductRelevanceFashionDashFunnelV1`
- `ProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryV1`
- `ProductRelevanceFashionDashImpactedMetricsBySkuV1`
- `ProductRelevanceFashionDashListShowcaseCategoriesV1`

When grouped under `c.Funcs().Relevance()`, the methods become clean and concise:
- `c.Funcs().Relevance().FashionFbtV1(ctx, fn)`
- `c.Funcs().Relevance().AttachedRevenueV1(ctx, fn)`
- `c.Funcs().Relevance().CoverageV1(ctx, fn)`
- `c.Funcs().Relevance().DisplayMetricsStatusV1(ctx, fn)`
- `c.Funcs().Relevance().FunnelV1(ctx, fn)`
- `c.Funcs().Relevance().ImpactedMetricsByShowcaseCategoryV1(ctx, fn)`
- `c.Funcs().Relevance().ImpactedMetricsBySkuV1(ctx, fn)`
- `c.Funcs().Relevance().ListShowcaseCategoriesV1(ctx, fn)`

#### 2. Group Struct & Container Definition in `apicollectionz`

```go
package apicollectionz

type SdkFuncInvokerFunc func(ctx context.Context, fn sdkfuncz.Func) (int, error)

// RelevanceFuncs groups all recommendation and dashboard analytics for fashion & retail.
type RelevanceFuncs struct {
    inferzrelevancefashionfbt.ProductRelevanceFashionFbtV1Id
    relevancefashiondashattachedrevenue.ProductRelevanceFashionDashAttachedRevenueV1Id
    relevancefashiondashcoverage.ProductRelevanceFashionDashCoverageV1Id
    relevancefashiondashdisplaymetricsstatus.ProductRelevanceFashionDashDisplayMetricsStatusV1Id
    relevancefashiondashfunnel.ProductRelevanceFashionDashFunnelV1Id
    relevancefashiondashimpactedmetricsbyshowcasecategory.ProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryV1Id
    relevancefashiondashimpactedmetricsbysku.ProductRelevanceFashionDashImpactedMetricsBySkuV1Id
    relevancefashiondashlistshowcasecategories.ProductRelevanceFashionDashListShowcaseCategoriesV1Id

    Invoker SdkFuncInvokerFunc
    Samples RelevanceFuncSamples
}

// SdkFuncs container holding all product groups:
type SdkFuncs struct {
    relevance *RelevanceFuncs
    // Future products plug in here:
    // search   *SearchFuncs
    // pricing  *PricingFuncs
    // fraud    *FraudFuncs

    Invoker SdkFuncInvokerFunc
}

func (s *SdkFuncs) Relevance() *RelevanceFuncs { return s.relevance }

// NewFuncs instantiates SdkFuncs and wires the shared delegator into each product group.
func NewFuncs(invoker SdkFuncInvokerFunc) *SdkFuncs {
    return &SdkFuncs{
        relevance: &RelevanceFuncs{Invoker: invoker},
        Invoker:   invoker,
    }
}
```

#### 3. Why Future Products Plug in with Zero Runtime Code Changes
In `sdkgo/client/client.go`, SdkFunc execution is handled by inspecting the function's execution type (`spec.Typ`):
```go
c.funcs = apicollectionz.NewFuncs(func(ctx context.Context, fn sdkfuncz.Func) (int, error) {
    spec := fn.SdkFuncSpec()
    switch spec.Typ {
    case sdkfuncz.TypClientQuery:
        return c.dash.Execute(ctx, fn)
    case sdkfuncz.TypClientInfer:
        return c.infer.Execute(ctx, fn)
    default:
        return 501, fmt.Errorf("sdkfunc typ %q not yet implemented", spec.Typ)
    }
})
```
This dispatch mechanism is **100% product-agnostic**:
- Any analytical query (`TypClientQuery`) across *any* product runs automatically through `dash.Client` (fetches signed SQLite asset, queries local SQLite database).
- Any ML inference (`TypClientInfer`) across *any* product runs automatically through `infer.Client` (runs input query, dispatches to `apitfz`, runs output query, reports attribution telemetry).

When a new product is added (e.g. `search` under `sdkcorez/productz/search/`):
1. Define the input/partition/output schemas and stub in `sdkcorez/productz/search/...`.
2. Add `type SearchFuncs struct` to `apicollectionz/apicollectionz/sdkfuncs.go` and embed its stubs.
3. Expose `func (s *SdkFuncs) Search() *SearchFuncs` on `SdkFuncs`.
4. Run `go generate ./...`.
5. **Done!** `c.Funcs().Search().VisualSearchV1(ctx, fn)` immediately works in `sdkgo` with zero modifications to `dash`, `infer`, or `I6Client`.

#### 4. Unified Reflection & Catalog Discovery
- **Per-Group Listing**: `c.Funcs().Relevance().List()` returns `[]sdkfuncz.Func` for relevance only.
- **Global Listing**: `c.Funcs().List()` or `apicollectionz.Funcs()` aggregates funcs across all product groups.
- **ID Lookup**: `apicollectionz.SdkFunc("product-relevance-fashion-fbt")` continues to find any func regardless of group.
- **Group Inspection**: A helper `apicollectionz.FuncGroups() []string` returns `[]string{"relevance", ...}` for dynamic tooling and CLI reflection.

---

## 5. Generator Updates (`mold` & `forgez`)

```
 ┌──────────────────┐
 │  Go Modules      │
 │  (apiuserz, …)   │
 └────────┬─────────┘
          │ defines endpoint specs & stubs
 ┌────────▼─────────┐
 │ apicollectionz   │◄─────────┐
 │ (groups & stubs) │          │
 └────────┬─────────┘          │ mold apisgen
          │                    │ (generates *.donotedit.go)
          ├────────────────────┴──────────┐
          │                               │
 ┌────────▼─────────┐            ┌────────▼─────────┐
 │ forgepy          │            │ forgejs          │
 │ (Python Gen)     │            │ (JS / Web Gen)   │
 └────────┬─────────┘            └────────┬─────────┘
          │                               │
 ┌────────▼─────────┐            ┌────────▼─────────┐
 │ sdkpy            │            │ sdkweb           │
 │ (sdkapis/*.py)   │            │ (sdkapis.js)     │
 └──────────────────┘            └──────────────────┘
```

### 1. `mold/apisgen`
- **Current Behavior**: Finds `type SdkApis struct` and `type SdkFuncs struct` and generates methods directly on them.
- **New Behavior**: 
  - Scans `apis.go` for all `*Apis` structs (`UserApis`, `DatasetApis`, `IngestApis`, `PipeApis`, `TfApis`).
  - Emits methods on the respective group structs.
  - Generates `NewApis(invoker)` helper and group accessor methods on `SdkApis`.
  - Performs intelligent prefix trimming (e.g. `UserAuthMe` -> `AuthMe`, `DszListDatasets` -> `ListDatasets`).

### 2. `forgez/forgepy` (Python SDK Generator)
- Generates separate classes for each API and Func group:
  - `UserApis`: `auth_me(...)`, `auth_exchange(...)`
  - `DatasetApis`: `list_datasets(...)`, `create_store(...)`
  - `RelevanceFuncs`: `fashion_fbt(...)`, `attached_revenue(...)`
- In `Apis` and `SdkFuncs`:
  ```python
  class Apis:
      def __init__(self, services: Any) -> None:
          self.user = UserApis(services)
          self.dataset = DatasetApis(services)
          self.ingest = IngestApis(services)
          self.pipe = PipeApis(services)
          self.tf = TfApis(services)
      
      def __call__(self) -> "Apis":
          return self

  class SdkFuncs:
      def __init__(self, services: Any) -> None:
          self.relevance = RelevanceFuncs(services)
          # future: self.search = SearchFuncs(services)
      
      def __call__(self) -> "SdkFuncs":
          return self
  ```
- Each group class implements `__call__(self) -> self` so both `client.funcs().relevance().fashion_fbt()` and `client.funcs.relevance.fashion_fbt()` are valid.

### 3. `forgez/forgejs` (Web / JavaScript SDK Generator)
- Generates group classes (`UserApis`, `DatasetApis`, `RelevanceFuncs`, etc.) in `sdkapis.js`.
- In `Apis` and `SdkFuncs`:
  ```javascript
  class Apis {
    constructor(services) {
      this._services = services;
      this._user = new UserApis(services);
      this._dataset = new DatasetApis(services);
      // ...
    }
    user() { return this._user; }
    get user() { return this._user; } // Property alias
    dataset() { return this._dataset; }
    get dataset() { return this._dataset; }
  }

  class SdkFuncs {
    constructor(services) {
      this._services = services;
      this._relevance = new RelevanceFuncs(services);
      // future: this._search = new SearchFuncs(services);
    }
    relevance() { return this._relevance; }
    get relevance() { return this._relevance; }
  }
  ```
  ```

---

## 6. CLI Updates (`i6cli`)

### Command Organization
Update `i6 apis` and `i6 funcs` command hierarchy:

```
i6 apis list [--group <name>]
i6 apis describe <group> <api-name>
i6 apis call <group> <api-name> [flags]
i6 apis sample <group> <api-name>

# Also supported for convenience:
i6 apis <group> list
i6 apis <group> call <api-name> [flags]
```

#### Example Usage:
```bash
# List all user APIs
i6 apis user list
# Or
i6 apis list --group user

# Call an endpoint
i6 apis user call auth-me
i6 apis dataset call list-datasets --param userId=u_123

# Functions
i6 funcs relevance call fashion-fbt-v1 --input @req.json
```

---

## 7. Step-by-Step Implementation Plan

### Phase 1: Generator & `apicollectionz` Foundation
1. **Extend `mold/apisgen`**:
   - Update AST parser in `mold/apisgen/apisgen.go` to parse group structs (`UserApis`, `DatasetApis`, etc.) and `SdkFuncs` groups.
   - Implement method prefix stripping logic while retaining compile-time safety.
   - Update `apisgen_unit_test.go` to test multi-group generation.
2. **Restructure `apicollectionz/apicollectionz/apis.go` & `sdkfuncs.go`**:
   - Define `UserApis`, `DatasetApis`, `IngestApis`, `PipeApis`, `TfApis`.
   - Define `SdkFuncs` product groups (e.g. `RelevanceFuncs`).
   - Run `go generate ./...` to emit `apis.donotedit.go` and `sdkfuncs.donotedit.go`.
   - Update `apicollectionz_unit_test.go` to verify group access.

### Phase 2: `sdkgo` Integration & Validation
1. Update `sdkgo/client/client.go` to instantiate groups via `apicollectionz.NewApis` and `apicollectionz.NewFuncs`.
2. Update internal calls in `sdkgo` (e.g. `tokens`, `infer`, `dash`, `ingest`) to use the new group syntax (`c.apis.User()...`, `c.apis.Dataset()...`).
3. Add tests in `sdkgo/client/client_unit_test.go` verifying that all groups can be invoked.
4. Run `./comp.sh sdkgo test` to ensure zero regressions.

### Phase 3: Python Generator (`forgepy`) & `sdkpy`
1. Update `forgez/forgepy/forgepyapi/` to group APIs into child classes.
2. Update `forgez/forgepy/forgepysdkfunc/` to group funcs by product.
3. Re-generate `sdkpy/src/i6sdkpy/sdkapis/`.
4. Update internal `sdkpy` services (`tokens.py`, `auth.py`, `infer.py`) to use grouped calls.
5. Run `./comp.sh sdkpy test` and verify both `apis.user.auth_me()` and `apis().user().auth_me()`.

### Phase 4: Web Generator (`forgejs`) & `sdkweb`
1. Update `forgez/forgejs/forgejsapi/` and `forgez/forgejs/forgejssdkfunc/` to generate nested group classes.
2. Re-generate `sdkweb/src/main/sdkapis/sdkapis.js`.
3. Update internal services in `sdkweb` (`auth.js`, `infer.js`, `dash.js`).
4. Run `./comp.sh sdkweb test` to verify browser and Node test suites.

### Phase 5: CLI (`i6cli`) Reflection & UX
1. Update `i6cli/internal/cmd/cmdapis/` and `cmd/cmdfuncs/` to recognize API groups.
2. Add group filtering to `i6 apis list` and support `i6 apis <group> call <method>`.
3. Run `./comp.sh i6cli test`.

### Phase 6: Documentation & Matrix Updates
1. Update `FEATURES_TABLE.md` and `README.md` reflecting the new grouped API syntax.
2. Run full monorepo build: `./build.sh test`.
