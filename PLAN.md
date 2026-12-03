# Architectural Plan: Unified `Sdk(SdkConfig)` & Multi-Language Generation (`PLAN.md`)

This document outlines the architectural plan to redesign the Infinity6 SDK ecosystem around a clean, hand-written root **`Sdk(SdkConfig)`** pattern. 

Because there are **no legacy external users**, we have zero backward-compatibility constraints. We will perform a complete, clean-slate refactoring that eliminates all historical artifacts, stutters, and indirection.

---

## 1. Core Architectural Vision

### A. The Mental Model
The entire SDK across all languages (Go, Python, Web/JS) is organized around a single root object:
```
sdk = Sdk(SdkConfig)
```

Every capability provided by the SDK is accessed as a **functional group** directly on the root `sdk`:
```
sdk.[group]().[func](...)
```

There is exactly **one** nested special group, `sdk.Apis()`, which serves as the escape hatch for raw HTTP API endpoints.

```go
// 1. Core Engine Capability Groups (Hand-written Go runtimes)
sdk.Infer().Run(...)
sdk.Dash().Query(...)
sdk.Ingest().Upload(...)
sdk.Tokens().GetValidAccessToken(...)

// 2. Product Workflow Groups (Formerly nested under Funcs)
sdk.Relevance().FashionFbtV1(...)
sdk.Relevance().AttachedRevenueV1(...)
sdk.Relevance().CoverageV1(...)
// sdk.Search().... (future product workflow groups)

// 3. Raw HTTP APIs (Dedicated nested catalog)
sdk.Apis().User().AuthMe(...)
sdk.Apis().Dataset().ListDatasets(...)
sdk.Apis().Ingest().GetUrl(...)
sdk.Apis().Pipe().Get(...)
sdk.Apis().Tf().ModelPredict(...)
```

### B. What Gets Eliminated
1. **`apicollectionz` is Deleted**: Completely removed from the repository. Its catalog moves into `sdkgo/sdkapis`.
2. **`I6Client` is Replaced by `Sdk`**: The stuttering names (`I6Client`, `I6Sdk`, `Services = I6Client`) are removed. The root class is universally named `Sdk`.
3. **`config.Options` is Replaced by `SdkConfig`**: A clean, unified configuration struct with explicit presets.
4. **`c.Funcs()` is Flattened**: Product workflow groups (`Relevance`, etc.) are promoted to top-level groups on `Sdk`. The redundant `Funcs()` intermediate wrapper is removed.
5. **No Flat Method Duplication**: We delete all deprecated flat methods (e.g. `c.Apis().UserAuthMe()`, `c.Funcs().ProductRelevanceFashionFbtV1()`). Strict method chaining (`sdk.apis().user().authMe()`) is used everywhere.

---

## 2. Multi-Language Parity: Developer Ergonomics

| Area | Golang (`sdkgo`) | Python (`sdkpy`) | Web / JavaScript (`sdkweb`) |
| :--- | :--- | :--- | :--- |
| **Root Class** | `sdk, err := sdkgo.New(ctx, sdkgo.SdkConfig{...})` | `sdk = Sdk(SdkConfig(...))` | `const sdk = new Sdk(new SdkConfig({...}))` |
| **Config** | `sdkgo.SdkConfig`<br>Presets: `DefaultConfig()`, `SandboxConfig()`, `StagingConfig()` | `SdkConfig`<br>Presets: `default_config()`, `sandbox_config()`, `staging_config()` | `SdkConfig`<br>Presets: `defaultConfig()`, `sandboxConfig()`, `stagingConfig()` |
| **Engine Groups** | `sdk.Infer().Run(ctx, opts)`<br>`sdk.Dash().Query(ctx, opts)`<br>`sdk.Ingest().Upload(ctx, opts)`<br>`sdk.Tokens().GetToken(ctx)` | `sdk.infer.run(opts)` or `sdk.infer().run(opts)`<br>`sdk.dash.query(opts)`<br>`sdk.ingest.upload(opts)`<br>`sdk.tokens.get_token()` | `sdk.infer.run(opts)` or `sdk.infer().run(opts)`<br>`sdk.dash.query(opts)`<br>`sdk.ingest.upload(opts)`<br>`sdk.tokens.getToken()` |
| **Product Groups** | `sdk.Relevance().FashionFbtV1(ctx, req)`<br>`sdk.Relevance().FunnelV1(ctx, req)` | `sdk.relevance.fashion_fbt_v1(req)`<br>`sdk.relevance.funnel_v1(req)` | `sdk.relevance.fashionFbtV1(req)`<br>`sdk.relevance.funnelV1(req)` |
| **Raw HTTP APIs** | `sdk.Apis().User().AuthMe(ctx, api)`<br>`sdk.Apis().Dataset().ListDatasets(ctx, api)` | `sdk.apis.user.auth_me(req)`<br>`sdk.apis.dataset.list_datasets(req)` | `sdk.apis.user.authMe(req)`<br>`sdk.apis.dataset.listDatasets(req)` |

In Python and JavaScript, groups support both callable syntax (`sdk.infer().run()`) and property syntax (`sdk.infer.run()`). In Go, clean method chaining (`sdk.Infer().Run()`) is standard and interface-friendly.

---

## 3. Repository Architecture & Dependency Graph

### Consolidated Dependency Flow
```
apiuserz, apidatasetz, apiingestz, apipipez, apitfz, sdkcorez
                             │
                             ▼
          ┌─────────────────────────────────────────┐
          │                  sdkgo                  │
          │  ├── sdk.go       (Sdk root class)      │
          │  ├── config.go    (SdkConfig & presets) │
          │  ├── sdkapis/     (APIs & SdkFuncs)     │
          │  ├── dash/        (SQLite analytics)    │
          │  ├── infer/       (Inference runner)    │
          │  ├── ingest/      (Streaming upload)    │
          │  ├── tokens/      (Token manager)       │
          │  └── tokenstore/  (SQLite & Memory)     │
          └────────────────────┬────────────────────┘
                               │
            ┌──────────────────┼──────────────────┐
            ▼                  ▼                  ▼
          i6cli               mold              (Go Apps)
                               │
                               ▼
                            forgez
                               │
            ┌──────────────────┴──────────────────┐
            ▼                                     ▼
          sdkpy                                 sdkweb
     (Generated Types,                     (Generated Types,
     Facades & Conformance)                Facades & Conformance)
```

### Component Build Order in `build.sh`
```bash
versionz
sdkcorez
apiuserz
apidatasetz
apiingestz
apipipez
apitfz
sdkgo          # Hand-written Sdk + sdkapis catalog
mold           # Analyzes sdkgo AST and extracts SdkModel
forgez         # Generates multi-language facades & types from SdkModel
i6cli          # CLI tool compiled against sdkgo
sdkweb         # Web SDK bundle
sdkpy          # Python SDK package
```

---

## 4. Detailed Component Design

### A. `sdkgo`: The Hand-Written Foundation

#### 1. Root `Sdk` Container (`sdkgo/sdk.go`)
```go
package sdkgo

import (
    "context"
    "github.com/infinity6-ai/i6sdk/sdkgo/dash"
    "github.com/infinity6-ai/i6sdk/sdkgo/infer"
    "github.com/infinity6-ai/i6sdk/sdkgo/ingest"
    "github.com/infinity6-ai/i6sdk/sdkgo/sdkapis"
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
    apis       *sdkapis.SdkApis
    relevance  *sdkapis.RelevanceFuncs
}

func New(ctx context.Context, cfg SdkConfig) (*Sdk, error) {
    // 1. Resolve configuration and defaults
    // 2. Initialize tokenStore and tokens.Manager
    // 3. Initialize HTTP routing clients
    // 4. Initialize Apis() dispatcher
    // 5. Initialize Dash, Infer, Ingest runners
    // 6. Initialize RelevanceFuncs delegator
    // ...
}

// Capability Groups
func (s *Sdk) Infer() *infer.Client          { return s.infer }
func (s *Sdk) Dash() *dash.Client            { return s.dash }
func (s *Sdk) Ingest() *ingest.Client        { return s.ingest }
func (s *Sdk) Tokens() *tokens.Manager       { return s.tokens }
func (s *Sdk) Relevance() *sdkapis.RelevanceFuncs { return s.relevance }

// Raw APIs Escape Hatch
func (s *Sdk) Apis() *sdkapis.SdkApis        { return s.apis }

// Configuration & Utilities
func (s *Sdk) Config() SdkConfig             { return s.config }
func (s *Sdk) TokenStore() tokenstore.Store  { return s.tokenStore }
```

#### 2. Configuration (`sdkgo/config.go`)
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

func DefaultConfig() SdkConfig { /* production URLs */ }
func SandboxConfig() SdkConfig { /* sandbox URLs */ }
func StagingConfig() SdkConfig { /* staging URLs */ }
```

#### 3. Catalog Package (`sdkgo/sdkapis/`)
Contains all raw API group structs (`UserApis`, `DatasetApis`, `IngestApis`, `PipeApis`, `TfApis`, `SdkApis`) and product workflow groups (`RelevanceFuncs`).
- `apis.go` & `apis.donotedit.go`
- `sdkfuncs.go` & `sdkfuncs.donotedit.go`
- `sample.go`
- `mold apisgen .` generates the delegation methods for `sdkapis`.

---

## 5. Expanding `mold` to Model the Entire `sdkgo`

### A. The AST Extraction Engine (`mold sdkmodel`)
Because `Sdk` is the root container and all groups are methods on `Sdk`, `mold` can parse the Go AST of `sdkgo` without special cases:
1. **Finds all methods on `*Sdk`**:
   - Discovers group names: `Infer`, `Dash`, `Ingest`, `Tokens`, `Relevance`, `Apis`.
2. **Inspects the return type of each group**:
   - `Infer` -> inspects `*infer.Client` -> extracts `Run`, `SelectResults`.
   - `Dash` -> inspects `*dash.Client` -> extracts `Query`.
   - `Ingest` -> inspects `*ingest.Client` -> extracts `Upload`, `GetUrl`.
   - `Tokens` -> inspects `*tokens.Manager` -> extracts `GetValidAccessToken`, `IngestToken`, etc.
   - `Relevance` -> inspects `*sdkapis.RelevanceFuncs` -> extracts `FashionFbtV1`, `FunnelV1`, etc.
   - `Apis` -> inspects `*sdkapis.SdkApis` -> extracts sub-groups (`User`, `Dataset`, `Ingest`, `Pipe`, `Tf`).
3. **Parses Options and Struct Types**:
   - Extracts `SdkConfig`, `DashQueryOptions`, `InferRunOptions`, `UploadOptions`, etc., along with field names, types, JSON tags, and doc comments.

### B. The Unified `SdkModel` (JSON Schema)
```json
{
  "version": "0.1.0",
  "root": "Sdk",
  "config": {
    "name": "SdkConfig",
    "fields": [
      { "name": "token", "type": "string", "doc": "Bearer authentication token" },
      { "name": "urls", "type": "UrlConfig", "doc": "Service endpoint URLs" }
    ]
  },
  "groups": [
    {
      "name": "infer",
      "type": "engine",
      "doc": "TensorFlow and ONNX ML inference client",
      "methods": [
        {
          "name": "run",
          "doc": "Executes model inference against cached SQLite feature tensors",
          "params": [{ "name": "options", "type": "InferRunOptions" }],
          "returns": { "type": "InferRunResult" }
        }
      ]
    },
    {
      "name": "relevance",
      "type": "workflow",
      "doc": "E-commerce recommendations and analytical dashboards",
      "methods": [
        {
          "name": "fashionFbtV1",
          "doc": "Frequently Bought Together recommendations for retail items",
          "params": [{ "name": "req", "type": "RelevanceFashionFbtReq" }],
          "returns": { "type": "RelevanceFashionFbtResp" }
        }
      ]
    },
    {
      "name": "apis",
      "type": "apis_catalog",
      "doc": "Raw HTTP endpoint callers",
      "subgroups": ["user", "dataset", "ingest", "pipe", "tf"]
    }
  ]
}
```

---

## 6. Enhancing `forgez` (`forgepy` & `forgejs`)

### A. Generator Scope
`forgez` reads `SdkModel` and generates:
1. **The Root `Sdk` Class**:
   - Python: `class Sdk: def __init__(self, config: SdkConfig): ...`
   - JS: `class Sdk { constructor(config) { ... } }`
2. **Group Accessors & Facades**:
   - Emits property getters / callable methods for `sdk.infer`, `sdk.dash`, `sdk.relevance`, `sdk.apis`.
   - Performs clean casing translation (`fashionFbtV1` in JS vs `fashion_fbt_v1` in Python).
3. **Typed Options & Return Schemas**:
   - Python: Generates `TypedDict`s for all options and payloads in `i6sdkpy/sdkapis/types.py`.
   - Web: Generates TypeScript declarations (`.d.ts`) and JSDoc typedefs.
4. **Algorithmic Utilities**:
   - Generates partition path helpers (`partition_path()`, `partition_key()`), Grants bitmasks (`Grants`), and token expiration checks.

### B. Platform-Native Engines Underneath
The generated facades delegate to platform-native engines:
- **Web (`sdkweb`)**: Delegates to OPFS cache, `sql.js` WASM engine, browser Fetch, and PKCE auth.
- **Python (`sdkpy`)**: Delegates to POSIX disk cache, Python `sqlite3`, `urllib`, and threading locks.
- **Go (`sdkgo`)**: Native `modernc.org/sqlite`, `fszcache`, and `httpzclient`.

---

## 7. SDK Conformance & Drift Testing (`mold verify`)

To ensure that no language implementation falls out of sync:
1. **Command**:
   ```bash
   ./comp.sh mold verify
   ```
2. **Automated Checks**:
   - **Method Parity**: Asserts that every method in `SdkModel` exists on `sdkpy.Sdk` and `sdkweb.Sdk`.
   - **Option Parity**: Asserts that every option field defined in Go exists in Python and JS type definitions.
   - **Documentation Check**: Asserts that all public SDK methods have non-empty doc comments.

---

## 8. Staging Strategy: Shadow Component (`sdkgoblasting`)

To execute this major refactoring without destabilizing the monorepo or causing intermediate broken builds, we employ a **Blue/Green shadow component** strategy named `sdkgoblasting`.

### A. Core Benefits
1. **Workspace Stays 100% Green**: Existing `sdkgo`, `apicollectionz`, and `i6cli` continue to compile and pass `./build.sh test` completely uninterrupted while the new architecture is built in isolation.
2. **Clean-Slate Development**: No need to compromise or juggle deprecated structs, legacy naming, or migration shims. We build `Sdk(SdkConfig)` from scratch.
3. **Atomic Cutover**: Once `sdkgoblasting` is fully built, tested, and verified, the switch takes place as a single atomic swap.

### B. Shadow Module Setup
1. **Directory & Go Module**:
   Create directory `sdkgoblasting/` with:
   ```go
   module github.com/infinity6-ai/i6sdk/sdkgoblasting
   ```
   Internal packages import:
   ```go
   import "github.com/infinity6-ai/i6sdk/sdkgoblasting/sdkapis"
   import "github.com/infinity6-ai/i6sdk/sdkgoblasting/dash"
   ```
2. **Monorepo Integration**:
   Add `sdkgoblasting` to `build.sh` (`cmd_comps_list`) and run `./build.sh work init`.
   This enables dedicated testing during development:
   ```bash
   ./comp.sh sdkgoblasting test
   ```

### C. Construction in Isolation
Inside `sdkgoblasting/`:
1. Build `sdkapis/` combining all API groups and product workflows (generated via `mold apisgen`).
2. Build `config.go` with clean `SdkConfig`, `UrlConfig`, and presets (`DefaultConfig()`, `SandboxConfig()`, `StagingConfig()`).
3. Build `sdk.go` implementing `Sdk` and top-level groups (`Infer()`, `Dash()`, `Ingest()`, `Tokens()`, `Relevance()`, `Apis()`).
4. Port and clean up engines: `dash/`, `infer/`, `ingest/`, `tokens/`, `tokenstore/`.
5. Implement unit tests verifying 100% test coverage and behavioral parity.

### D. The Atomic Cutover
When `sdkgoblasting` is green and passing all tests:
1. **Delete Legacy Modules**:
   - Delete `apicollectionz/`.
   - Delete legacy `sdkgo/`.
2. **Rename Shadow Component**:
   - Rename directory `sdkgoblasting/` -> `sdkgo/`.
3. **Module & Import Path Swap**:
   - Replace `module github.com/infinity6-ai/i6sdk/sdkgoblasting` with `module github.com/infinity6-ai/i6sdk/sdkgo` in `sdkgo/go.mod`.
   - Global find-and-replace across `sdkgo/`: replace `github.com/infinity6-ai/i6sdk/sdkgoblasting` with `github.com/infinity6-ai/i6sdk/sdkgo`.
4. **Rewire Downstream Consumers**:
   - Update `i6cli` to instantiate `sdkgo.New(ctx, cfg)`.
   - Update `forgez`, `sdkpy`, and `sdkweb` generators.
5. **Update Monorepo Build**:
   - Update `build.sh` (remove `apicollectionz` and `sdkgoblasting`, keep `sdkgo`).
   - Run `./build.sh work init` and `./build.sh test` across all components.

---

## 9. Step-by-Step Implementation Roadmap

### Phase 1: Build Shadow Component (`sdkgoblasting`)

* **Phase 1.1 (Scaffolding & Workspace Wiring)**: Create `sdkgoblasting/go.mod`, register it in `build.sh` and `go.work`, and verify `./comp.sh sdkgoblasting test` passes on an initial skeleton.
* **Phase 1.2 (Merged Catalog `sdkapis`)**: Port all API and SdkFunc definitions into `sdkgoblasting/sdkapis`, run `mold apisgen` to generate delegation methods, and verify unit tests pass.
* **Phase 1.3 (Port `internal/sqlitez`)**: Port SQLite connection and schema management utilities into `sdkgoblasting/internal/sqlitez/` and verify unit tests pass.
* **Phase 1.4 (Port `internal/fszcache`)**: Port filesystem caching, asset downloading, and synchronization utilities into `sdkgoblasting/internal/fszcache/` and verify unit tests pass.
* **Phase 1.5 (Port `tokenstore`)**: Port `tokenstore` (SQLite and memory store implementations) into `sdkgoblasting/tokenstore/` and verify unit tests pass.
* **Phase 1.6 (Port `tokens`)**: Port `tokens.Manager` into `sdkgoblasting/tokens/`, rewire dependencies to `sdkapis` and `tokenstore`, and verify unit tests pass.
* **Phase 1.7 (Port `dash`)**: Port the Dash SQLite analytical query engine into `sdkgoblasting/dash/`, rewire to `sdkapis` and internal caches, and verify unit tests pass.
* **Phase 1.8 (Port `infer`)**: Port the ML inference runner into `sdkgoblasting/infer/`, rewire to `sdkapis` and internal caches, and verify unit tests pass.
* **Phase 1.9 (Port `ingest`)**: Port the streaming ingestion client into `sdkgoblasting/ingest/`, rewire to `sdkapis`, and verify unit tests pass.
* **Phase 1.10 (Root `Sdk` & `SdkConfig` Container)**: Implement `SdkConfig` presets and the hand-written `Sdk` container wiring all functional groups (`Infer()`, `Dash()`, `Ingest()`, `Tokens()`, `Relevance()`, `Apis()`).
* **Phase 1.11 (Verification & End-to-End Testing)**: Write integration and unit tests for `Sdk(SdkConfig)` verifying all functional groups and ensuring `./comp.sh sdkgoblasting test` is 100% green while existing monorepo tests remain unaffected.

### Phase 2: Atomic Cutover to `sdkgo`
1. Delete `apicollectionz/` and legacy `sdkgo/`.
2. Rename `sdkgoblasting/` to `sdkgo/` and update module paths.
3. Rewire `i6cli` to use `sdkgo.Sdk`.
4. Run `./build.sh test` to verify the entire Go monorepo passes all tests.

### Phase 3: `mold sdkmodel` Implementation
1. Add `mold/moldsdk` AST parser inspecting `sdkgo`.
2. Extract all groups, methods, options, and doc comments into `SdkModel`.
3. Add CLI command `mold sdkmodel`.
4. Add unit tests verifying model extraction against `sdkgo`.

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
