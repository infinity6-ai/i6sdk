# Infinity6 Go SDK Feature Tree (`CLIENT_TREE.md`)

This document outlines the complete feature tree and operational access paths available from the root `cli` (`*client.Client`) in `sdkgo`.

```
cli (*client.Client)
│
├─── 1. PLATFORM SERVICES & WORKFLOWS (SemVer Protected)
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
├─── 2. REST APIS (Platform Microservices Catalog)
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
├─── 3. LOWLEVEL TIER (No Backwards Compatibility Guarantee)
│    │
│    └── .Lowlevel() ──────────────► Lowlevel Services Container (*client.LowlevelClient)
│        ├── .Infer()              ──► ML Recommendation & Tensor Scoring Engine (*infer.Client)
│        │   ├── .Execute(ctx, fn, ...)──► Strongly-typed ML pipeline with hydration callback
│        │   ├── .Run(ctx, opts)       ──► Dynamic 3-stage model execution
│        │   └── .Metadata(ctx, m, v)  ──► Inspect model tensor shapes and metadata
│        │
│        ├── .Dash()               ──► Analytical SQLite Query Engine (*dash.Client)
│        │   ├── .Execute(ctx, fn)     ──► Strongly-typed dashboard query
│        │   ├── .Query(ctx, opts)     ──► Named analytical SQLite query
│        │   └── .Run(ctx, opts)       ──► Dynamic raw query execution
│        │
│        ├── .Downloader()         ──► Versioned Bundle Downloader & Asset Store (*downloader.Downloader)
│        └── .Cache()              ──► Local Disk Cache Inspection & Management (*cache.Client)
│
│    [Note: Convenience forwarders .Infer(), .Dash(), .Downloader(), and .Cache()
│     are also available directly on root client.Client, documented as LOWLEVEL calls.]
│
└─── 4. RUNTIME UTILITIES & CONFIG
     │
     ├── .Config()                 ──► Active configuration (URLs, timeouts, storage)
     ├── .Token(ctx)               ──► Resolve active bearer token string
     ├── .Sample(&apiOrFunc)       ──► Auto-generate sample request struct for any target
     └── .Api(id)                  ──► Instantiate empty API struct dynamically by ID
```
