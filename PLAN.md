# Architectural Plan: Unified `Sdk(SdkConfig)` & Layered Registry Architecture (`PLAN.md`)

This document outlines the architectural plan to redesign the Infinity6 SDK ecosystem around a clean separation of concerns:
1. **Phase 1 establishes `sdkspecz`**: Renames `apicollectionz` to `sdkspecz`, establishing it as the canonical contract specification, API/SdkFunc registry, and home of `SdkConfig`. (Follows workspace `z` conventions alongside `versionz`, `sdkcorez`, and `forgez` without naming collisions).
2. **`sdkgo` as the Client Runtime (`Sdk(SdkConfig)`)**: Rebuilt cleanly via shadow component `sdkgoblasting` as the developer-facing runtime container providing unified functional groups (`sdk.Infer()`, `sdk.Dash()`, `sdk.Ingest()`, `sdk.Tokens()`, `sdk.Relevance()`, `sdk.Apis()`). Accepts `sdkspecz.SdkConfig` directly with **no type-aliasing**.
3. **`mold` & `forgez` Multi-Language Synchronization**: Upgraded to understand both the contract registry (`sdkspecz`) and runtime engine interfaces (`sdkgo`) to generate unified Python (`sdkpy`) and Web (`sdkweb`) client SDKs.
4. **Blue/Green Staging via `sdkgoblasting`**: Safely constructing the new Go runtime in an isolated shadow component importing `sdkspecz` directly, keeping `./build.sh test` 100% green before performing an atomic cutover.

---

## 1. Architectural Vision: `sdkspecz` (Specs) vs. `sdk{lang}` (Runtimes)

### A. The Clean Multi-Language Symmetry
```
                       [sdkspecz]
                       • SdkConfig & URL presets (DefaultConfig, SandboxConfig)
                       • SdkApis (raw endpoint definitions)
                       • SdkFuncs (Relevance product workflows)
                       • Reflection & dynamic discovery: Apis(), Funcs(), Sample()
                       • Pure contracts, zero network/I/O drivers
                               │
     ┌─────────────────────────┼─────────────────────────┐
     ▼                         ▼                         ▼
  [sdkgo]                   [sdkpy]                   [sdkweb]
Go Client Runtime      Python Client Runtime      Web Client Runtime
sdkgo.New(ctx, cfg)    sdkpy.Sdk(cfg)             new sdkweb.Sdk(cfg)
```

### B. Why `SdkConfig` Belongs in `sdkspecz` (Specification Package)
1. **Single Source of Truth for URLs Across Languages**:
   Service endpoint URLs (Decsuite, Tfinfer, Userz) are platform properties, not just Go SDK properties. Placing `SdkConfig`, `UrlConfig`, and the environment presets (`DefaultConfig()`, `SandboxConfig()`, `StagingConfig()`) in `sdkspecz` allows `forgepy` and `forgejs` to generate the default configuration and URL presets for Python and Web automatically from Go.
2. **Zero Heavy Dependencies**:
   `SdkConfig` is composed of pure primitives (`string`, `bool`). It requires no SQLite, disk caches, or HTTP connection pools.
3. **Explicit Go Ergonomics (No Type-Aliasing)**:
   In Go, `sdkgo.New(ctx, cfg)` takes `cfg` directly from `sdkspecz`:
   ```go
   import (
       "github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
       "github.com/infinity6-ai/i6sdk/sdkgo"
   )

   cfg := sdkspecz.DefaultConfig()
   sdk, err := sdkgo.New(ctx, cfg)
   ```
   Idiomatic, explicit, and with zero type-aliasing magic.

---

## 2. Multi-Language Parity: Developer Ergonomics

The developer mental model across all languages is unified around `sdk = Sdk(SdkConfig)`:

```go
sdk, err := sdkgo.New(ctx, sdkspecz.DefaultConfig())

// 1. Core Engine Capability Groups (Hand-written Go runtimes)
sdk.Infer().Run(...)
sdk.Dash().Query(...)
sdk.Ingest().Upload(...)
sdk.Tokens().GetValidAccessToken(...)

// 2. Product Workflow Groups (Delegated to sdkspecz.RelevanceFuncs)
sdk.Relevance().FashionFbtV1(...)
sdk.Relevance().AttachedRevenueV1(...)
sdk.Relevance().CoverageV1(...)

// 3. Raw HTTP APIs (Delegated to sdkspecz.SdkApis)
sdk.Apis().User().AuthMe(...)
sdk.Apis().Dataset().ListDatasets(...)
sdk.Apis().Ingest().GetUrl(...)
```

| Area | Golang (`sdkgo`) | Python (`sdkpy`) | Web / JavaScript (`sdkweb`) |
| :--- | :--- | :--- | :--- |
| **Root Class** | `sdk, err := sdkgo.New(ctx, cfg)` | `sdk = Sdk(cfg)` | `const sdk = new Sdk(cfg)` |
| **Config Source** | `sdkspecz.DefaultConfig()` | `default_config()`<br>*(generated from spec)* | `defaultConfig()`<br>*(generated from spec)* |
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
    "github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
    "github.com/infinity6-ai/i6sdk/sdkgo/dash"
    "github.com/infinity6-ai/i6sdk/sdkgo/infer"
    "github.com/infinity6-ai/i6sdk/sdkgo/ingest"
    "github.com/infinity6-ai/i6sdk/sdkgo/tokens"
    "github.com/infinity6-ai/i6sdk/sdkgo/tokenstore"
)

type Sdk struct {
    config     sdkspecz.SdkConfig
    tokenStore tokenstore.Store
    tokens     *tokens.Manager
    dash       *dash.Client
    infer      *infer.Client
    ingest     *ingest.Client
    apis       *sdkspecz.SdkApis
    relevance  *sdkspecz.RelevanceFuncs
}

func New(ctx context.Context, cfg sdkspecz.SdkConfig) (*Sdk, error) {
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

// Product Workflow Groups (Delegated to sdkspecz)
func (s *Sdk) Relevance() *sdkspecz.RelevanceFuncs   { return s.relevance }

// Raw APIs Escape Hatch (Delegated to sdkspecz)
func (s *Sdk) Apis() *sdkspecz.SdkApis               { return s.apis }

// Configuration & Utilities
func (s *Sdk) Config() sdkspecz.SdkConfig            { return s.config }
func (s *Sdk) TokenStore() tokenstore.Store          { return s.tokenStore }
```

### B. Configuration Contract (`sdkspecz/config.go`)
```go
package sdkspecz

type SdkConfig struct {
    Token       string    `json:"token,omitempty"`
    Urls        UrlConfig `json:"urls,omitempty"`
    CacheUrl    string    `json:"cache_url,omitempty"`
    MemoryCache bool      `json:"memory_cache,omitempty"`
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
1. **From `sdkspecz`**: Extracts all API endpoints (`apispecz`), SdkFunc definitions (`moldsdkfunc`), `SdkConfig`, `UrlConfig`, environment presets, request/response data contracts, and validation rules.
2. **From `sdkgo`**: Extracts engine option structs (`DashQueryOptions`, `InferRunOptions`, `UploadOptions`), return models, and public engine method signatures.

`mold` outputs the unified `SdkModel` combining both contract specs and engine facades into a single coherent schema.

### B. Role of `forgez` (`forgepy` & `forgejs`)
`forgez` reads `SdkModel` and generates:
1. **The Root `Sdk` Class**: Unified container wrapping both native engine facades and `sdkspecz` delegators.
2. **Typed Options & Schemas**: `TypedDict`s for Python and JSDoc/`.d.ts` definitions for Web, including `SdkConfig` and URL presets.
3. **Algorithmic Utilities**: Partition path formatting (`partition_path()`), Grants bitmasks (`bitmapz`), token expiration calculations.
4. **Platform Engines Stay Native**: The generated facades call into native Web (OPFS / `sql.js` / Fetch) and Python (disk / `sqlite3` / `urllib`) runtimes.

---

## 5. Blue/Green Staging Strategy (`sdkgoblasting`)

To implement this without breaking monorepo tests or destabilizing existing code:
1. **Phase 1 executes first**: Rename `apicollectionz` $\rightarrow$ `sdkspecz`, add `SdkConfig`, verify `./build.sh test` is green.
2. **Shadow Component**: Build the new Go runtime in `sdkgoblasting/` (`module github.com/infinity6-ai/i6sdk/sdkgoblasting`). It imports `sdkspecz` cleanly and directly.
3. **Workspace Isolation**: Register `sdkgoblasting` in `build.sh` and `go.work`. Run `./comp.sh sdkgoblasting test` during development while `./build.sh test` remains 100% green.
4. **Atomic Cutover**: Once `sdkgoblasting` is complete and fully tested:
   - Delete legacy `sdkgo/`.
   - Rename `sdkgoblasting/` $\rightarrow$ `sdkgo/`.
   - Replace module path `sdkgoblasting` with `sdkgo` in `sdkgo/go.mod` and internal imports.
   - Rewire `i6cli` to use `sdkgo.New(ctx, cfg)`.
   - Run `./build.sh test`.

---

## 6. Step-by-Step Implementation Roadmap

### Phase 1: Rename `apicollectionz` to `sdkspecz` & Add `SdkConfig` [DONE]
1. [x] Rename directory `apicollectionz/` to `sdkspecz/`.
2. [x] Update module path in `sdkspecz/go.mod` to `github.com/infinity6-ai/i6sdk/sdkspecz`.
3. [x] Add `SdkConfig`, `UrlConfig`, and environment presets in `sdkspecz/sdkspecz/config.go`.
4. [x] Update import paths across legacy `sdkgo`, `i6cli`, `mold`, `forgez`, `sdkpy`, and `sdkweb`.
5. [x] Update `build.sh` (`cmd_comps_list`) and run `./build.sh work init`.
6. [x] Run `./build.sh test` to verify workspace integrity and ensure all existing tests remain 100% green.

### Phase 2: Build Shadow Component (`sdkgoblasting`) [DONE]
* [x] **Phase 2.1 (Scaffolding & Workspace Wiring)**: Create `sdkgoblasting/go.mod`, register in `build.sh` and `go.work`, and verify `./comp.sh sdkgoblasting test` passes on an initial skeleton importing `sdkspecz`.
* [x] **Phase 2.2 (Port `internal/sqlitez`)**: Port SQLite connection and schema management utilities into `sdkgoblasting/internal/sqlitez/` and verify unit tests pass.
* [x] **Phase 2.3 (Port `internal/fszcache`)**: Port filesystem caching, asset downloading, and synchronization utilities into `sdkgoblasting/internal/fszcache/` and verify unit tests pass.
* [x] **Phase 2.4 (Port `tokenstore`)**: Port `tokenstore` (SQLite and memory store implementations) into `sdkgoblasting/tokenstore/` and verify unit tests pass.
* [x] **Phase 2.5 (Port `tokens`)**: Port `tokens.Manager` into `sdkgoblasting/tokens/`, wire to `sdkspecz` and `tokenstore`, and verify unit tests pass.
* [x] **Phase 2.6 (Port `dash`)**: Port the Dash SQLite analytical query engine into `sdkgoblasting/dash/`, wire to `sdkspecz` and internal caches, and verify unit tests pass.
* [x] **Phase 2.7 (Port `infer`)**: Port the ML inference runner into `sdkgoblasting/infer/`, wire to `sdkspecz` and internal caches, and verify unit tests pass.
* [x] **Phase 2.8 (Port `ingest`)**: Port the streaming ingestion client into `sdkgoblasting/ingest/`, wire to `sdkspecz`, and verify unit tests pass.
* [x] **Phase 2.9 (Root `Sdk` Container)**: Implement the hand-written `Sdk` container accepting `sdkspecz.SdkConfig` directly and wiring all functional groups (`Infer()`, `Dash()`, `Ingest()`, `Tokens()`, `Relevance()`, `Apis()`).
* [x] **Phase 2.10 (Verification & End-to-End Testing)**: Write integration and unit tests for `Sdk(SdkConfig)` verifying all functional groups and ensuring `./comp.sh sdkgoblasting test` is 100% green while monorepo tests remain unaffected.

### Phase 3: Atomic Cutover to `sdkgo` [DONE]
1. [x] Delete legacy `sdkgo/`.
2. [x] Rename `sdkgoblasting/` to `sdkgo/` and update module paths.
3. [x] Rewire `i6cli` to instantiate `sdkgo.New(ctx, cfg)`.
4. [x] Remove legacy `type I6Client = Sdk` aliases and clean up all backwards-compatibility overloads.
5. [x] Run `go vet ./...` and `./build.sh test` to verify the entire Go monorepo passes all tests.

### Phase 4: `mold sdkmodel` Implementation [DONE]
1. [x] Add `mold/moldsdk` AST parser using Go standard `go/parser` and `go/doc` to inspect `sdkspecz` (specs/config) and `sdkgo` (runtime engines/options) directly from `.go` source files without hardcoding.
2. [x] Extract all groups, methods, options, field types, JSON tags, and doc comments into unified `SdkModel`.
3. [x] Add CLI command `mold sdkmodel`.
4. [x] Add unit tests verifying model extraction and exact doc comment preservation.

### Phase 5: `forgez` Multi-Language Synchronization
* **Phase 5.1 (Python Generator `forgepy`) [DONE]**:
  - [x] Create `forgepysdk` consuming `SdkModel`.
  - [x] Generate `Sdk` root container delegating to all capability groups (`infer`, `dash`, `ingest`, `tokens`, `relevance`, `apis`).
  - [x] Generate `TypedDict` options (`InferRunOptions`, `DashQueryOptions`, `IngestUploadOptions`) and `SdkConfig` presets (`default_config()`, `sandbox_config()`, `staging_config()`).
  - [x] Ensure all generated files have `# Code generated by mold/forgez. DO NOT EDIT.` at line 1.
  - [x] Synchronize `sdkpy` and verify all 70 unit tests pass.
* **Phase 5.2 (Web / TypeScript Generator `forgejs`) [DONE]**:
  - [x] Enhance `forgejs` to consume `SdkModel`.
  - [x] Generate JSDoc typedefs for `SdkConfig`, `UrlConfig`, and presets (`defaultConfig()`, `sandboxConfig()`, `stagingConfig()`).
  - [x] Generate JSDoc typedefs for engine options (`InferRunOptions`, `DashQueryOptions`, `IngestUploadOptions`) with Go doc comments.
  - [x] Generate the root `Sdk` container class with matching functional groups.
  - [x] Ensure all generated files have `// Code generated by mold/forgez. DO NOT EDIT.` at line 1.
  - [x] Leverage `sdkweb`'s automated `npx tsc` pipeline to compile JSDoc into `.d.ts` declaration bundles.
  - [x] Run `./comp.sh sdkweb test` to verify all Node and browser web tests pass.
* **Phase 5.3 (Clean-Slate Alias Elimination) [DONE]**:
  - [x] Fully replace older `I6Client` / `I6Sdk` / `I6SdkConfig` classes across `sdkpy` and `sdkweb` with canonical `Sdk` and `SdkConfig`.
  - [x] Ensure zero legacy alias shims remain.

### Phase 6: CI Conformance Gate [DONE]
1. [x] Implement `mold verify` to compare Go, Python, and Web SDK surfaces against `SdkModel`.
2. [x] Add conformance verification step (`./build.sh verify`) to GitHub Actions CI workflow (`.github/workflows/release.yml`) and `build.sh`.
3. [x] Verify all SDK surfaces pass conformance check with 100% success.
