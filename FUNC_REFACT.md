# Architecture & Plan: Domain-Specific Function Refactoring (`FUNC_REFACT.md`)

## 1. Executive Summary & Motivation

In the legacy architecture (`sdkgo` v1 and `sdkcorez/sdkfuncz`), all SDK client operations were forced into a single universal interface:

```go
type Func interface {
    SdkFuncSpec() Spec
    SdkFuncDataRefs() *DataRefs
}
```

While well-intentioned, this **one-size-fits-all abstraction** has created severe structural coupling and domain leakage across the monorepo:

1. **Fundamental Topology Mismatch**:
   - **Analytical Dashboards (`dash`)**: 1-step direct SQL query against local SQLite bundles. Takes inputs/partitions, binds parameters, and unmarshals row results.
   - **Machine Learning Inference (`infer`)**: 5-stage assembly pipeline (`Input` $\to$ SQLite feature tensor $\to$ Model Predict $\to$ SQLite candidate score $\to$ `PreSelect` $\to$ in-flight client inventory/business callback $\to$ `PostSelect` $\to$ dual telemetry dispatch $\to$ `Output`).
   - **Auth / Tokens / Ingest**: RPC-style service calls with direct request/response semantics.
2. **Schema & Spec Pollution**:
   - `sdkfuncz.Spec` contains `Table` (which only `dash` uses) and `EventApi` (which only `infer` uses), dead weight for all other domains.
   - Forcing `PreSelect` and `PostSelect` into `sdkfuncz.DataRefs` would pollute Auth, Dash, Tokens, and Ingest with `nil` ML candidate fields.
3. **Generator Fragility (`forgez`)**:
   - Multi-language generators (`forgez/forgepy` and `forgez/forgejs`) are riddled with brittle `if fn.Spec.Typ == sdkfuncz.TypClientInfer` branching because the client execution semantics for `dash` and `infer` are completely different.
4. **Loss of Compile-Time Type Safety**:
   - `dash.Client.Execute(ctx, fn sdkfuncz.Func)` accepts any function (including `authzsignin.Func`), relying on runtime panics when `spec.Typ != sdkfuncz.TypClientQuery`.

### Strategic Objective
Rather than overloading the legacy generic `sdkfuncz.Func`, we define **domain-native function contracts** in dedicated subpackages under `sdkcorez/sdkfunc/`:
- `sdkcorez/sdkfunc/dashfuncz`: Analytical query contract (`DashFunc`).
- `sdkcorez/sdkfunc/inferfuncz`: 5-stage ML pipeline contract (`InferFunc`, `InferDataRefs`, `InferSpec`).

Legacy `sdkcorez/sdkfuncz` remains untouched to guarantee backward compatibility with v1 while `sdkgov2`, `schemagen`, and modern generators adopt the specialized contracts.

---

## 2. Directory Layout & Domain-Specific Contracts

```
sdkcorez/
└── sdkfunc/
    ├── dashfuncz/
    │   ├── dashfuncz.go              # DashFunc contract & UnimplementedDashFunc
    │   └── dashfuncz_unit_test.go
    └── inferfuncz/
        ├── inferfuncz.go             # InferFunc contract, InferDataRefs, InferSpec
        └── inferfuncz_unit_test.go
```

---

### 2.1 `DashFunc` (`sdkcorez/sdkfunc/dashfuncz`)

Analytical queries execute directly against local SQLite partition bundles and use 3 schema nodes (`Input`, `Partitions`, `Output`) with dedicated query metadata (`DashSpec`):

```go
package dashfuncz

import (
    "github.com/infinity6-ai/gox/schemaz/schemaz"
)

// DashDataRefs provides the 3 schema nodes for an analytical SQL query.
type DashDataRefs struct {
    Input      *schemaz.Schema // dataset, params
    Partitions *schemaz.Schema // store_id, etc.
    Output     *schemaz.Schema // query row results
}

// DashSpec contains analytical SQLite query metadata.
type DashSpec struct {
    Id      string // named query identifier in SQLite namedqueries (e.g. "relevance-fashion-dash-funnel")
    Version string // query version string (e.g. "v1")
    Table   string // analytical table or bundle name (e.g. "dash")
}

// DashFunc defines the contract for analytical dashboard SQL queries.
type DashFunc interface {
    DashSpec() DashSpec
    DashDataRefs() *DashDataRefs
}

// UnimplementedDashFunc provides default panicking stubs for code generation.
type UnimplementedDashFunc struct{}
```

In `sdkgov2/dash`, execution delegates directly to `Run` via `dashnav`:
```go
func (c *Client) Execute(ctx context.Context, fn dashfuncz.DashFunc) (int, error) {
    refs := fn.DashDataRefs()
    spec := fn.DashSpec()

    rawRet, err := c.Run(ctx, RunOptions{
        Dataset:    dashnav.GetDataset(refs).String(),
        Table:      spec.Table,
        DashName:   spec.Id,
        Partitions: dashnav.GetPartitions(refs),
        Params:     dashnav.GetParams(refs),
    })
    if err != nil {
        return 500, err
    }
    if len(rawRet) == 0 {
        return 200, nil
    }
    if _, err := jsonz.Parse(rawRet, refs.Output); err != nil {
        return 500, fmt.Errorf("dash: failed to populate output: %w", err)
    }
    return 200, nil
}
```

---

### 2.2 `InferFunc` (`sdkcorez/sdkfunc/inferfuncz`)

Machine learning recommendation models operate as a pipeline with intermediate artifacts: pure candidate generation (`PreSelect`), presentation filtering (`PostSelect`), and response packaging (`Output`).

```go
package inferfuncz

import (
    "github.com/infinity6-ai/gox/schemaz/schemaz"
)

// InferDataRefs models the 5 distinct schema nodes of an inference pipeline.
type InferDataRefs struct {
    Input      *schemaz.Schema // dataset, params (user_id, session_id, target skus)
    Partitions *schemaz.Schema // store_id, version
    PreSelect  *schemaz.Schema // rec_id, candidates, scores
    PostSelect *schemaz.Schema // selected_skus, unavailable_sku_ids (no enrich)
    Output     *schemaz.Schema // wrapped showcase with enrich passthrough
}

// InferSpec contains metadata specific to ML inference pipelines.
type InferSpec struct {
    ModelId  string
    Version  string
    EventApi string
}

// InferFunc defines the contract for machine learning recommendation workflows.
type InferFunc interface {
    InferSpec() InferSpec
    InferDataRefs() *InferDataRefs
}

// UnimplementedInferFunc provides default panicking stubs for code generation.
type UnimplementedInferFunc struct{}
```

#### Struct Layout for Generated ML Functions:
```go
type Req struct {
    Input      *ReqInput      `json:"input,omitempty"`
    Partitions *ReqPartitions `json:"partitions,omitempty"`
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

---

## 3. The Official Go Pattern: Direct Struct Construction (No Nested Entrypoints)

### The Anti-Pattern: Monolithic Nested Catalog Trees
In the legacy generation (`apisgen`), every function was stitched into a giant nested entrypoint tree:
```go
// ANTI-PATTERN: Forces the root package to import all functions in existence
cli.Dash().Relevance().Fashion().FunnelV1(ctx, fn)
```
This pattern introduces severe structural liabilities in Go:
1. **"God-Object" Monolithic Imports**: The root catalog package (`sdkspecz`) must import **every single function package in the entire monorepo**.
2. **Zero Tree-Shaking & Binary Bloat**: A microservice or worker needing only one analytical query or ML model is forced to compile and link all 50+ function packages and dependencies across all domains.
3. **Circular Dependencies**: Changes in individual function schemas frequently trigger package rebuilds of the entire catalog tree.

### The Idiomatic Go Standard: Direct Package Import
Following the design of the AWS SDK, Kubernetes client-go, and gRPC, the official Go standard is **direct package import and struct instantiation**:

```go
// 1. Analytical Dashboards:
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

// 2. Machine Learning Inference:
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
status, err := cli.Infer().Execute(ctx, inferFn, infer.WithCallback(myInventoryCallback))
// Hydrated showcase available in inferFn.Resp.Output.PostSelect
```

### Role of Catalog Registries: Dynamic Tooling Only
The nested accessor tree methods (`(s *SdkDashFuncs) Relevance()...`, `(s *SdkFuncs) Relevance()...`) will be removed. 

Catalog registries in Go (`sdkspecz.AllDashFuncs()`, `sdkspecz.AllInferFuncs()`) are strictly retained as flat slices for:
1. **The CLI (`i6cli`)**: Looking up and invoking functions by string name (`i6 funcs call ...`).
2. **Multi-Language Generators (`forgez`)**: Generating fluid chaining APIs for Python (`client.dash.*`) and TypeScript (`client.dash.*`) where dynamic entrypoints are platform-idiomatic.
3. **Documentation Generators (`sdkdocs`)**: Enumerating available functions and schemas.

Go application developers never need or touch the catalog tree.

---

## 4. Impact on Multi-Language Generators (`forgez`)

### The Current Generator Problem
In `forgez/forgepy/forgepysdkfunc.go` and `forgez/forgejs/forgejssdkfunc.go`, code generation checks:
```go
if fn.Spec.Typ == sdkfuncz.TypClientInfer {
    // 100+ lines generating ML pipeline plumbing, callbacks, and telemetry
} else if fn.Spec.Typ == sdkfuncz.TypClientQuery {
    // 50 lines generating SQLite analytical query runner
}
```
This conflates disparate domain requirements into a single monolithic generator.

### The Modular Generator Architecture
With dedicated contracts, `forgez` splits into domain-specific modules:

```
forgez/
├── forgedash/
│   ├── forgedash_py.go     # Generates client.dash.* query helpers from dashfuncz.DashFunc
│   └── forgedash_js.go     # Generates client.dash.* Web/Node query helpers
└── forgeinfer/
    ├── forgeinfer_py.go    # Generates client.infer.* pipelines from inferfuncz.InferFunc
    └── forgeinfer_js.go    # Generates client.infer.* async recommendation pipelines
```

Benefits:
1. **Clean Separation of Concerns**: ML pipeline generation can evolve (e.g. streaming inference, WebAssembly local inference) without risking regression in analytical dashboards.
2. **Platform-Idiomatic Client APIs**:
   - Python: `client.dash.relevance_fashion_funnel(...)` returns typed DataFrames or records.
   - Python: `client.infer.relevance_fashion_fbt(req, callback=my_inventory_filter)` handles in-flight hydration naturally.

---

## 5. Phased Migration Plan

To ensure continuous CI green builds across the monorepo, we execute the migration in non-breaking phases:

```
┌─────────────────────────────────────────────────────────────────┐
│ Phase 1: Foundation & Coexistence [COMPLETED]                   │
│ - Implement sdkcorez/sdkfunc/dashfuncz/                         │
│ - Implement sdkcorez/sdkfunc/inferfuncz/                        │
│ - Implement sdkgov2/infer against inferfuncz.InferFunc          │
│ - Wire into sdkgov2/client (cli.Infer())                        │
│ - Keep sdkfuncz untouched while v2 matures                      │
└────────────────────────────────┬────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│ Phase 2: Schema & Function Updates [COMPLETED]                  │
│ - Update schemagen to emit InferFunc & DashFunc                 │
│ - Modernize all 7 dash functions in relevancefashion/dash/      │
│ - Implement reference ML infer func relevancefashioninferfbt    │
│ - Modernize relevancefashiondataz.Event (Partitions, Params)    │
└────────────────────────────────┬────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│ Phase 3: Generator Splitting & Legacy sdkgo Dropped [COMPLETED] │
│ - Port downloader and ingest services to sdkgov2                │
│ - Migrate all i6cli commands to sdkgov2/client                  │
│ - Delete legacy sdkgo (v1) and remove from go.work              │
│ - Retire Go nested entrypoint generators in apisgen.go          │
└────────────────────────────────┬────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│ Phase 4: Multi-Language Client Unification [COMPLETED]          │
│ - Direct domain access across JS & Python (client.relevance.*)  │
│ - Eliminate .funcs() intermediate nesting                       │
│ - Update forgedoc code snippets to direct canonical syntax      │
└─────────────────────────────────────────────────────────────────┘
```

---

## 6. Architecture Status & Verification

The domain-specific function refactoring and client unification are fully implemented and verified across the monorepo:
1. **Go (`sdkgov2`)**: Sole official Go client, completely decoupled from v1 `sdkfuncz`. Built-in SQLite caching via `sdkgov2/downloader` and streaming ingestion via `sdkgov2/ingest`.
2. **JavaScript / TypeScript (`sdkweb`)**: Direct domain workflows on root client (`await client.relevance.fashionFbtV1(...)`) passing 100% of browser unit tests.
3. **Python (`sdkpy`)**: Direct domain workflows on root client (`client.relevance.fashion_fbt_v1(...)`) passing all 78 test cases.
4. **Documentation (`sdkdocs` / `forgedoc`)**: Snippets rendered directly against the canonical `client.<domain>.<method>()` syntax.
5. **CLI (`i6cli`)**: Fully unified on `sdkgov2/client` with zero references to legacy `sdkgo`.
