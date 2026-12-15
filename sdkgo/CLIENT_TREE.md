# Infinity6 Go SDK Feature Tree (`CLIENT_TREE.md`)

This document outlines the complete feature tree and operational access paths available from the root `cli` (`*client.Client`) in `sdkgo`.

## 1. Client Feature Tree

```
cli (*client.Client)
│
├─── 1. DOMAIN OPERATIONS (Business Workflows)
│    │
│    ├── .Dash() ──────────────────► Dashboards Engine (*dash.Client)
│    │   ├── .Execute(ctx, fn)     ──► Strongly-typed dashboard query (&relevancefashiondashfunnel.Func{})
│    │   ├── .Query(ctx, opts)     ──► Named analytical SQLite query (by table & query name)
│    │   └── .Run(ctx, opts)       ──► Dynamic raw query execution (used by i6cli)
│    │
│    └── .Infer() ─────────────────► ML Recommendation Engine (*infer.Client)
│        ├── .Execute(ctx, fn, ...)──► Strongly-typed ML pipeline with hydration callback (&fashioninferfbt.Func{})
│        ├── .Run(ctx, opts)       ──► Dynamic 3-stage model execution (feature gen + predict + filter)
│        └── .Metadata(ctx, m, v)  ──► Inspect model tensor shapes and metadata
│
├─── 2. PLATFORM SERVICES (No "Func" Abstraction)
│    │
│    ├── .Ingest() ────────────────► Lake Ingestion Client (*ingest.Client)
│    │   ├── .Upload(ctx, opts)    ──► Parallel multipart chunked gzip streaming to lake
│    │   └── .GetUrl(ctx, ...)     ──► Request presigned S3/GCS upload URLs
│    │
│    ├── .Auth() ──────────────────► Identity & PKCE Client (*auth.Client)
│    │   ├── .SignIn(ctx, ...)     ──► Authenticate user credentials
│    │   ├── .DeviceCode(ctx, ...) ──► CLI/Device authentication flow
│    │   └── .SignOut(ctx, ...)    ──► Revoke active session
│    │
│    └── .Tokens() ────────────────► Token Manager (*tokens.Manager)
│        ├── .GetValidAccessToken()
│        ├── .GetValidDatasetAccessToken(dataset)
│        ├── .SetUserToken(token)
│        ├── .SetDatasetToken(dataset, token)
│        └── .Clear()
│
├─── 3. REST APIS (Platform Microservices Catalog)
│    │
│    ├── .Do(ctx, &api) ───────────► Execute any raw endpoint struct (e.g. &userapiauthme.Api{})
│    │
│    └── .Apis() ──────────────────► Typed Microservices Catalog (*sdkspecz.SdkApis)
│        ├── .User()               ──► Identity, password, exchange, token checks (14 endpoints)
│        ├── .Dataset()            ──► Datasets, stores, tables, plans, portal (20 endpoints)
│        ├── .Ingest()             ──► Raw batch summaries, event streams, URLs (3 endpoints)
│        ├── .Pipe()               ──► Pipeline triggers & schedulers (7 endpoints)
│        ├── .Tf()                 ──► TensorFlow prediction RPCs (2 endpoints)
│        ├── .Samples()            ──► Pre-filled request templates for every endpoint
│        └── .List()               ──► Reflection list of all 51 registered APIs
│
└─── 4. RUNTIME UTILITIES & CONFIG
     │
     ├── .Config()                 ──► Active configuration (URLs, timeouts, storage)
     ├── .Token(ctx)               ──► Resolve active bearer token string
     ├── .Sample(&apiOrFunc)       ──► Auto-generate sample request struct for any target
     ├── .Api(id)                  ──► Instantiate empty API struct dynamically by ID
     └── .Downloader()             ──► Internal SQLite bundle downloader & cache validator
```

---

## 2. Where is Product Domain Logic (`relevance`) in Go?

In Go, product domains like `relevance` follow the **Target-Dispatcher** pattern rather than huge monolithic client properties:

```
[ Your Code ]
      │
      ├── 1. Imports specific domain package:
      │      "github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashfunnel"
      │      fn := &relevancefashiondashfunnel.Func{ ... }
      │
      └── 2. Dispatches to engine via cli:
             cli.Dash().Execute(ctx, fn)
```

For ML recommendations with in-place hydration callbacks:
```
[ Your Code ]
      │
      ├── 1. Imports specific model package:
      │      "github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt"
      │      inferFn := &relevancefashioninferfbt.Func{ ... }
      │
      └── 2. Dispatches with callback via cli:
             cli.Infer().Execute(ctx, inferFn, infer.WithCallback(myCallback))
```

And in the platform REST APIs (`cli.Apis()`):
- **Pipelines**: `cli.Apis().Pipe().PipeRelevanceFashionMainStart(...)`, `PipeRelevanceFashionBatchIngestStart(...)`
- **Telemetry**: `cli.Apis().Ingest().IngestStreamRelevanceFashionEvent(...)`
- **Lake Catalog**: `cli.Apis().Dataset().DatasetResultRelevanceFashionCatalogGet(...)`

---

## 3. Code Walkthrough

```go
package main

import (
    "context"
    "fmt"
    "os"

    // 1. Root Client
    "github.com/infinity6-ai/i6sdk/sdkgo/client"
    "github.com/infinity6-ai/i6sdk/sdkgo/infer"
    "github.com/infinity6-ai/i6sdk/sdkgo/ingest"

    // 2. Domain Operations
    "github.com/infinity6-ai/i6sdk/sdkcorez/dsz/lakedsz"
    "github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/dash/relevancefashiondashfunnel"
    "github.com/infinity6-ai/i6sdk/sdkcorez/product/relevancefashion/infer/relevancefashioninferfbt"

    // 3. REST APIs
    "github.com/infinity6-ai/i6sdk/apiuserz/userapiauthme"
)

func main() {
    ctx := context.Background()
    cli, err := client.New(ctx, client.WithToken("my-token"))
    if err != nil {
        panic(err)
    }

    // Tier 1: Domain Dashboards
    dashFn := &relevancefashiondashfunnel.Func{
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
    status, err := cli.Dash().Execute(ctx, dashFn)
    if err == nil {
        fmt.Println("Funnel Views:", dashFn.Resp.Output.Results.Views)
    }

    // Tier 1: Domain ML Recommendations with In-Place Hydration Callback
    inferFn := &relevancefashioninferfbt.Func{
        Req: &relevancefashioninferfbt.Req{
            Input: &relevancefashioninferfbt.ReqInput{
                Dataset: lakedsz.MustParse("fashion-store"),
                Params: &relevancefashioninferfbt.Params{
                    Skus: []*relevancefashioninferfbt.Sku{{SkuId: "SKU_JACKET_01"}},
                },
            },
            Partitions: &relevancefashioninferfbt.ReqPartitions{
                StoreId: "store_soho",
            },
        },
    }
    cli.Infer().Execute(ctx, inferFn, infer.WithCallback(func(ctx context.Context, req *relevancefashioninferfbt.Req, out *relevancefashioninferfbt.PreSelect) (*relevancefashioninferfbt.PostSelect, error) {
        // Hydrate or filter inventory in-place
        return &relevancefashioninferfbt.PostSelect{
            RecId: out.RecId,
            Showcase: out.Candidates,
        }, nil
    }))

    // Tier 2: Parallel Lake Ingestion
    file, _ := os.Open("events.jsonl")
    cli.Ingest().Upload(ctx, ingest.UploadOptions{
        Dataset: "fashion-store",
        Table:   "catalog",
        Streams: []io.Reader{file},
    })

    // Tier 3: REST APIs
    meApi := &userapiauthme.Api{}
    cli.Do(ctx, meApi)
}
```
