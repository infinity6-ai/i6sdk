# Architectural Plan: Unified `Sdk(SdkConfig)` & Layered Registry Architecture (`PLAN.md`)

This document outlines the architectural plan to redesign the Infinity6 SDK ecosystem around a clean separation of concerns:
1. **`apicollectionz` as the Contract Specification & Registry**: Preserved as the lightweight, zero-dependency catalog of API definitions, SdkFunc specifications, schema reflections, and dynamic CLI discovery.
2. **`sdkgo` as the Client Runtime (`Sdk(SdkConfig)`)**: Rebuilt cleanly as the developer-facing runtime container providing unified functional groups (`sdk.Infer()`, `sdk.Dash()`, `sdk.Ingest()`, `sdk.Tokens()`, `sdk.Relevance()`, `sdk.Apis()`).
3. **`mold` & `forgez` Multi-Language Synchronization**: Upgraded to understand both the contract registry (`apicollectionz`) and the runtime engine interfaces (`sdkgo`) to generate unified Python (`sdkpy`) and Web (`sdkweb`) client SDKs.
4. **Blue/Green Staging via `sdkgoblasting`**: Safely constructing the new Go runtime in an isolated shadow component to keep `./build.sh test` 100% green before performing an atomic cutover.

---

## 1. Architectural Vision: Registry vs. Runtime

### A. Separation of Concerns
```
[Domain API Packages] (apiuserz, apidatasetz, apipipez, apitfz, sdkcorez, ...)
           │
           ▼
   [apicollectionz]  <-- CONTRACT SPECIFICATION & REGISTRY
   • SdkApis, SdkFuncs, RelevanceFuncs
   • Reflection & dynamic discovery: Apis(), Funcs(), Api(id), SdkFunc(id), Sample()
   • Zero network I/O, zero token caching, zero SQLite drivers
           │
           ├──► [mold]    (inspects apicollectionz specs + sdkgo engines)
           │      │
           │      ▼
           │   [forgez]  (generates Python/JS schemas & facades)
           │
           ├──► [i6cli]   (CLI uses apicollectionz for `i6 apis list`, `i6 funcs describe`)
           │
           ▼
        [sdkgo]       <-- CLIENT RUNTIME
   • Sdk(SdkConfig) root container
   • Embeds/delegates: sdk.Apis(), sdk.Relevance()
   • Owns engines: sdk.Infer(), sdk.Dash(), sdk.Ingest(), sdk.Tokens()
```

### B. Why Keeping `apicollectionz` as Registry is Ideal
1. **Zero Weight / Pure Metadata**: `apicollectionz` contains no networking pools, disk caching, or SQLite drivers. Any tool that only needs to know *what APIs exist* or validate contracts can import `apicollectionz` without pulling in client runtime dependencies.
2. **First-Class CLI Discovery**: `i6cli` uses `apicollectionz` for dynamic inspection (`i6 apis list`, `i6 funcs describe`) without needing to instantiate a runtime client.
3. **Surgical Refactoring**: `apicollectionz` and `mold apisgen` remain stable and untouched. We do not need to rewrite or move the 50+ files currently importing `apicollectionz`.
4. **Simpler `sdkgoblasting`**: The shadow component does not need to duplicate or recreate the API catalog; it simply imports `apicollectionz` and wires its delegates to `sdk.Apis()` and `sdk.Relevance()`.

---

## 2. Multi-Language Parity: Developer Ergonomics

The developer mental model across all languages is unified around `sdk = Sdk(SdkConfig)`:

```go
sdk, err := sdkgo.New(ctx, sdkgo.DefaultConfig())

// 1. Core Engine Capability Groups (Hand-written Go runtimes)
sdk.Infer().Run(...)
sdk.Dash().Query(...)
sdk.Ingest().Upload(...)
sdk.Tokens().GetValidAccessToken(...)

// 2. Product Workflow Groups (Delegated to apicollectionz.RelevanceFuncs)
sdk.Relevance().FashionFbtV1(...)
sdk.Relevance().AttachedRevenueV1(...)
sdk.Relevance().CoverageV1(...)

// 3. Raw HTTP APIs (Delegated to apicollectionz.SdkApis)
sdk.Apis().User().AuthMe(...)
sdk.Apis().Dataset().ListDatasets(...)
sdk.Apis().Ingest().GetUrl(...)
```

| Area | Golang (`sdkgo`) | Python (`sdkpy`) | Web / JavaScript (`sdkweb`) |
| :--- | :--- | :--- | :--- |
| **Root Class** | `sdk, err := sdkgo.New(ctx, cfg)` | `sdk = Sdk(cfg)` | `const sdk = new Sdk(cfg)` |
| **Config** | `sdkgo.SdkConfig`<br>Presets: `DefaultConfig()`, `SandboxConfig()`, `StagingConfig()` | `SdkConfig`<br>Presets: `default_config()`, `sandbox_config()`, `staging_config()` | `SdkConfig`<br>Presets: `defaultConfig()`, `sandboxConfig()`, `stagingConfig()` |
| **Engine Groups** | `sdk.Infer().Run(ctx, opts)`<br>`sdk.Dash().Query(ctx, opts)`<br>`sdk.Ingest().Upload(ctx, opts)`<br>`sdk.Tokens().GetToken(ctx)` | `sdk.infer.run(opts)` or `sdk.infer().run(opts)`<br>`sdk.dash.query(opts)`<br>`sdk.ingest.upload(opts)`<br>`sdk.tokens.get_token()` | `sdk.infer.run(opts)` or `sdk.infer().run(opts)`<br>`sdk.dash.query(opts)`<br>`sdk.ingest.upload(opts)`<br>`sdk.tokens.getToken()` |
| **Product Groups** | `sdk.Relevance().FashionFbtV1(ctx, req)` | `sdk.relevance.fashion_fbt_v1(req)` | `sdk.relevance.fashionFbtV1(req)` |
| **Raw HTTP APIs** | `sdk.Apis().User().AuthMe(ctx, api)` | `sdk.apis.user.auth_me(req)` | `sdk.apis.user.authMe(req)` |

---

## 3. Detailed Runtime Design (`sdkgo`)

### A. Root `Sdk` Container (`sdkgo/sdk.go`)
```go
package sdkgo

import (
    "context"
    "github.com/infinity6-ai/i6sdk/apicollectionz/apicollectionz"
    "github.com/infinity6-ai/i6sdk/sdkgo/dash"
    "github.com/infinity6-ai/i6sdk/sdkgo/infer"
    "github.com/infinity6-ai/i6sdk/sdkgo/ingest"
    "github.com/infinity6-ai/i6sdk/sdkgo/tokens"
    "github.com/infinity6-ai/i6sdk/sdkgo/tokenstore"
)

type Sdk struct {
    config     SdkConfig
    tokenStore tokenstore.Store
    tokens     *tokens.Manager
    dash       *dash.Client
    infer      *infer.Client
    ingest     *ingest.Client
    apis       *apicollectionz.SdkApis
    relevance  *apicollectionz.RelevanceFuncs
}

func New(ctx context.Context, cfg SdkConfig) (*Sdk, error) {
    // 1. Resolve configuration and URL presets
    // 2. Initialize tokenStore (SQLite or in-memory) and tokens.Manager
    // 3. Initialize HTTP routing clients with bearer token injection
    // 4. Initialize Apis() dispatcher
    // 5. Initialize Dash, Infer, Ingest engine clients
    // 6. Initialize RelevanceFuncs delegator
    // ...
}

// Capability Groups (Core Engines)
func (s *Sdk) Infer() *infer.Client                  { return s.infer }
func (s *Sdk) Dash() *dash.Client                    { return s.dash }
func (s *Sdk) Ingest() *ingest.Client                { return s.ingest }
func (s *Sdk) Tokens() *tokens.Manager               { return s.tokens }

// Product Workflow Groups (Delegated to apicollectionz)
func (s *Sdk) Relevance() *apicollectionz.RelevanceFuncs { return s.relevance }

// Raw APIs Escape Hatch (Delegated to apicollectionz)
func (s *Sdk) Apis() *apicollectionz.SdkApis        { return s.apis }

// Configuration & Utilities
func (s *Sdk) Config() SdkConfig                     { return s.config }
func (s *Sdk) TokenStore() tokenstore.Store          { return s.tokenStore }
```

### B. Configuration (`sdkgo/config.go`)
```go
package sdkgo

import (
    "github.com/infinity6-ai/gox/httpz/httpzclient"
)

type SdkConfig struct {
    Token       string              `json:"token,omitempty"`
    Urls        UrlConfig           `json:"urls,omitempty"`
    CacheUrl    string              `json:"cache_url,omitempty"`
    MemoryCache bool                `json:"memory_cache,omitempty"`
    Http        httpzclient.Options `json:"http,omitempty"`
}

type UrlConfig struct {
    Decsuite string `json:"decsuite,omitempty"`
    Tfinfer  string `json:"tfinfer,omitempty"`
    Userz    string `json:"userz,omitempty"`
}

func DefaultConfig() SdkConfig { /* production endpoint defaults */ }
func SandboxConfig() SdkConfig { /* sandbox endpoint defaults */ }
func StagingConfig() SdkConfig { /* staging endpoint defaults */ }
```

---

## 4. Expanding `mold` & `forgez`

### A. Role of `mold`
`mold` reads two distinct sources of truth:
1. **From `apicollectionz`**: Extracts all API endpoints (`apispecz`), SdkFunc definitions (`moldsdkfunc`), request/response data contracts, and validation rules.
2. **From `sdkgo`**: Extracts `SdkConfig`, option structs (`DashQueryOptions`, `InferRunOptions`, `UploadOptions`), return models, and public engine method signatures.

`mold` outputs the unified `SdkModel` combining both contract specs and engine facades into a single coherent schema.

### B. Role of `forgez` (`forgepy` & `forgejs`)
`forgez` reads `SdkModel` and generates:
1. **The Root `Sdk` Class**: Unified container wrapping both native engine facades and `apicollectionz` delegators.
2. **Typed Options & Schemas**: `TypedDict`s for Python and JSDoc/`.d.ts` definitions for Web.
3. **Algorithmic Utilities**: Partition path formatting (`partition_path()`), Grants bitmasks (`bitmapz`), token expiration calculations.
4. **Platform Engines Stay Native**: The generated facades call into native Web (OPFS / `sql.js` / Fetch) and Python (disk / `sqlite3` / `urllib`) runtimes.

---

## 5. Blue/Green Staging Strategy (`sdkgoblasting`)

To implement this without breaking monorepo tests or destabilizing existing code:
1. **Shadow Component**: Build the new Go runtime in `sdkgoblasting/` (`module github.com/infinity6-ai/i6sdk/sdkgoblasting`).
2. **Workspace Isolation**: Register `sdkgoblasting` in `build.sh` and `go.work`. Run `./comp.sh sdkgoblasting test` during development while `./build.sh test` remains 100% green.
3. **Atomic Cutover**: Once `sdkgoblasting` is complete and fully tested:
   - Delete legacy `sdkgo/`.
   - Rename `sdkgoblasting/` -> `sdkgo/`.
   - Replace module path `sdkgoblasting` with `sdkgo` in `sdkgo/go.mod` and all internal imports.
   - Rewire `i6cli` to use `sdkgo.New(ctx, cfg)`.
   - Run `./build.sh test`.

---

## 6. Step-by-Step Implementation Roadmap

### Phase 1: Build Shadow Component (`sdkgoblasting`)

* **Phase 1.1 (Scaffolding & Workspace Wiring)**: Create `sdkgoblasting/go.mod`, register it in `build.sh` and `go.work`, and verify `./comp.sh sdkgoblasting test` passes on an initial skeleton.
* **Phase 1.2 (Port `internal/sqlitez`)**: Port SQLite connection and schema management utilities into `sdkgoblasting/internal/sqlitez/` and verify unit tests pass.
* **Phase 1.3 (Port `internal/fszcache`)**: Port filesystem caching, asset downloading, and synchronization utilities into `sdkgoblasting/internal/fszcache/` and verify unit tests pass.
* **Phase 1.4 (Port `tokenstore`)**: Port `tokenstore` (SQLite and memory store implementations) into `sdkgoblasting/tokenstore/` and verify unit tests pass.
* **Phase 1.5 (Port `tokens`)**: Port `tokens.Manager` into `sdkgoblasting/tokens/`, wire to `apicollectionz` and `tokenstore`, and verify unit tests pass.
* **Phase 1.6 (Port `dash`)**: Port the Dash SQLite analytical query engine into `sdkgoblasting/dash/`, wire to `apicollectionz` and internal caches, and verify unit tests pass.
* **Phase 1.7 (Port `infer`)**: Port the ML inference runner into `sdkgoblasting/infer/`, wire to `apicollectionz` and internal caches, and verify unit tests pass.
* **Phase 1.8 (Port `ingest`)**: Port the streaming ingestion client into `sdkgoblasting/ingest/`, wire to `apicollectionz`, and verify unit tests pass.
* **Phase 1.9 (Root `Sdk` & `SdkConfig` Container)**: Implement `SdkConfig` presets and the hand-written `Sdk` container wiring all functional groups (`Infer()`, `Dash()`, `Ingest()`, `Tokens()`, `Relevance()`, `Apis()`).
* **Phase 1.10 (Verification & End-to-End Testing)**: Write integration and unit tests for `Sdk(SdkConfig)` verifying all functional groups and ensuring `./comp.sh sdkgoblasting test` is 100% green while monorepo tests remain unaffected.

### Phase 2: Atomic Cutover to `sdkgo`
1. Delete legacy `sdkgo/`.
2. Rename `sdkgoblasting/` to `sdkgo/` and update module paths.
3. Rewire `i6cli` to instantiate `sdkgo.New(ctx, cfg)`.
4. Run `./build.sh test` to verify the entire Go monorepo passes all tests.

### Phase 3: `mold sdkmodel` Implementation
1. Add `mold/moldsdk` AST parser inspecting `apicollectionz` (specs) and `sdkgo` (runtime engines/options).
2. Extract all groups, methods, options, and doc comments into unified `SdkModel`.
3. Add CLI command `mold sdkmodel`.
4. Add unit tests verifying model extraction.

### Phase 4: `forgez` Multi-Language Synchronization
1. Update `forgepy`:
   - Generate `Sdk` root container and group facades.
   - Generate all `TypedDict` options from `SdkModel`.
2. Update `forgejs`:
   - Generate `Sdk` root container and group facades.
   - Generate JSDoc typedefs and `.d.ts` declaration files.
3. Update `sdkpy` and `sdkweb` runtimes to use the new `Sdk(SdkConfig)` pattern.
4. Run full workspace test suite: `./build.sh test`.

### Phase 5: CI Conformance Gate
1. Implement `mold verify` to compare Python and JS SDK surfaces against `SdkModel`.
2. Add conformance step to GitHub Actions CI workflow.
