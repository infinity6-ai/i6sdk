# i6sdk Mono-Repo

The unified SDK mono-repo for the Infinity6 platform, providing official language SDKs (**Go**, **Web / TypeScript**, **Python**) and automated multi-language client generators.

## Architecture

Modeled after `github.com/infinity6-ai/gox`, `i6sdk` is structured into focused, independent Go modules with strict dependency layering:

```
i6sdk/
├── build.sh                  # Workspace orchestrator (test, update, codegen, release)
├── comp.sh                   # Component runner: ./comp.sh <comp> <cmd> (test, fmt, update, clean, run)
├── go.mod                    # Root module definition
├── versionz/                 # Central version management (v0.0.1)
├── sdkcorez/                 # Foundational domain entities (dsz, grants, logzinit, product, pipez, reqsign, resultz, speclabels, tabledataz)
├── apiuserz/                 # User, Auth, Token, Password & Settings APIs
├── apidatasetz/              # Dataset, Store, Table, Model, Payment, Plan & Stripe APIs
├── apiingestz/               # Ingestion Streaming, Events, & Batch Summary APIs
├── apipipez/                 # Pipeline execution & Scheduler APIs
├── apitfz/                   # ML Model metadata & prediction APIs
├── sdkspecz/                 # Contract specification & registry of all service APIs & flat function registries
├── forgez/                   # Multi-language client AST generator, verifier & bundler (forgesdk, forgesdkfunc, forgejs, forgepy)
├── sdkgo/                    # Official Go client SDK
├── i6cli/                    # Official cross-platform CLI tool
├── sdkweb/                   # Official Web JS/TS client SDK (ES modules & browser bundle via jsDelivr)
└── sdkpy/                    # Official Python client SDK (Python >= 3.10)
```

### Dependency Hierarchy

```mermaid
graph TD
    Version[versionz]
    Core[sdkcorez] --> Version

    %% Service APIs
    User[apiuserz] --> Core
    Dataset[apidatasetz] --> Core
    Ingest[apiingestz] --> Core
    Pipe[apipipez] --> Core
    TF[apitfz] --> Core

    %% Schema Generation (in-memory via sdkcorez/schemagen)
    Core -. "schemagen" .-> User
    Core -. "schemagen" .-> Dataset
    Core -. "schemagen" .-> Ingest
    Core -. "schemagen" .-> Pipe
    Core -. "schemagen" .-> TF

    %% Contract Specification
    Spec[sdkspecz] --> User
    Spec --> Dataset
    Spec --> Ingest
    Spec --> Pipe
    Spec --> TF
    Spec --> Core

    %% Generators & Tooling
    Forge[forgez] --> Spec

    %% Client SDKs & CLI
    GoSDK[sdkgo] --> Spec
    GoSDK --> Core
    CLI[i6cli] --> GoSDK
    CLI --> Forge

    WebSDK[sdkweb] -. "generated bundle" .-> Forge
    PySDK[sdkpy] -. "generated package" .-> Forge
```

---

## The Single-Path SDK Architecture ("One Operation, One Path")

The SDK ecosystem (`sdkgo`, `sdkpy`, `sdkweb`) is organized around a clean 4-tier taxonomy:

1. **Tier 1: Domain Workflows (`relevance`, etc.)**:
   Business workflows combining local SQLite analytics and machine learning recommendation pipelines:
   - Go: Typed `&pkg.Func{}` executed via `cli.Dash().Execute(ctx, fn)` or `cli.Infer().Execute(ctx, inferFn)`
   - Python: `client.relevance.fashion_dash_funnel_v1(...)` and `client.relevance.fashion_fbt_v1(...)`
   - Web/JS: `client.relevance.fashionDashFunnelV1(...)` and `client.relevance.fashionFbtV1(...)`

2. **Tier 2: Platform Services (`ingest`, `auth`, `tokens`)**:
   Core platform capabilities that operate as first-class client services without "func" wrappers:
   - **`Ingest`**: High-throughput parallel multipart chunked lake streaming (`cli.Ingest().Upload(...)`, `client.ingest.upload(...)`).
   - **`Auth`**: PKCE OAuth2 authentication, device code flows, login, and session revocation (`client.auth`).
   - **`Tokens`**: Background token persistence, automatic silent renewal, and attenuation (`client.tokens`).

3. **Tier 3: REST APIs (`apis`)**:
   Direct, type-safe RPC access to Infinity6 platform backend microservices (`User`, `Dataset`, `Ingest`, `Pipe`, `Tf`).
   - Go: `cli.Do(ctx, &api)`
   - Python: `client.apis.<service>.<endpoint>(...)`
   - Web/JS: `client.apis.<service>.<endpoint>(...)`
   - CLI: `i6 apis user call auth-me`

4. **Tier 4: Internal Execution Engines**:
   Low-level execution engines (`_dash`, `_infer`, `_invoker`, `_fs`, `_downloader`) are privatized inside the client, keeping public surfaces clean while Go retains `Run(...)` for dynamic CLI execution (`i6 dash query`, `i6 infer run`).

Every product workflow is introspectable with zero-codegen in the CLI (`i6 product list`, `describe`, `sample`, `call`):

```bash
# Hierarchical CLI commands
i6 product <group> <action> [call|describe|sample]
i6 apis <group> <endpoint> [call|describe|sample]

# Examples:
i6 product relevance fashion-fbt describe
i6 product relevance fashion-dash-funnel sample
i6 apis user auth-me describe
i6 apis dataset list-datasets sample
```

---

## Explicit Envelope Architecture

Every API definition across `apiuserz/`, `apidatasetz/`, `apiingestz/`, `apipipez/`, and `apitfz/` is standardized around explicit request and response envelopes:

- **Explicit HTTP Transport Slots**: Requests define explicit sub-structs for slots they consume (`Req{Params, Query, Headers, Payload}`) and responses define `Resp{Headers, Payload}`. Unused transport slots are simply omitted.
- **Go Doc Comments**: Standard doc comments (`// ...`) written above structs and fields are automatically parsed and mapped into schema summaries (`schemaz.Desc{Summary: "..."}`), eliminating documentation duplication.
- **Zero Custom Tag DSL**: Standard `json:"..."` tags handle naming and serialization natively without risk of path parameters polluting JSON request bodies.
- **Clean Checkout Compilation (`<MethodName>Id` Stubs)**: Every API package defines a compile-time stub struct `type <MethodName>Id struct{}` with an actionable panic. Group structs (`UserApis`, `DatasetApis`, `IngestApis`, `PipeApis`, `TfApis`) in `sdkspecz` embed these stubs so that fresh checkouts compile cleanly without requiring `.donotedit.go` files on disk.
- **Domain & Product Grouping**: Endpoints and functions are grouped into clean namespaces by module (`User`, `Dataset`, `Ingest`, `Pipe`, `Tf`) and product domain (`Relevance`), providing clean method names and `Samples()` accessors across Go (`sdk.Apis().User().AuthMe(...)`), Python (`sdk.apis.user.auth_me()`), Web/JS (`sdk.apis.user.authMe()`), and the CLI (`i6 apis user call auth-me`).
- **Client Workflow Symmetry (`dashfuncz`, `inferfuncz`)**: Client workflow functions in `sdkcorez/product/` mirror the envelope architecture with `{Input, Partitions, Output}` sub-structs and direct domain access.

---

## Tooling Commands

### Workspace Orchestration (`build.sh`)

- **Run all tests (with automated conformance check):**
  ```bash
  ./build.sh test
  ```
- **Verify multi-language SDK conformance against SdkModel:**
  ```bash
  ./build.sh verify
  ```
- **Run unit tests only:**
  ```bash
  ./build.sh test_unit
  ```
- **Run web browser tests:**
  ```bash
  ./build.sh test_web
  ```
- **Run format across all components:**
  ```bash
  ./build.sh fmt
  ```
- **Tidy and update dependencies:**
  ```bash
  ./build.sh update
  ```
- **Enable internal module replaces across all components:**
  ```bash
  ./build.sh gomod_replace_on
  ```
- **Drop internal module replaces across all components:**
  ```bash
  ./build.sh gomod_replace_off
  ```
- **Run code generation across the mono-repo:**
  ```bash
  ./build.sh codegen
  ```
- **Check current version:**
  ```bash
  ./build.sh version
  ```
- **Increment version:**
  ```bash
  ./build.sh version-inc
  ```
- **Clean build targets:**
  ```bash
  ./build.sh clean
  ```

### Component Execution (`comp.sh`)

Run commands on specific components:

```bash
./comp.sh <component> <command>
```

Examples:
```bash
./comp.sh sdkcorez test
./comp.sh apicollectionz test
./comp.sh sdkgo test
./comp.sh sdkpy test
./comp.sh sdkweb test
```

---

## Code Generation

Running `./build.sh codegen` executes the complete generation pipeline across all tiers:

1. **Schema Generation (`sdkcorez/schemagen`)**: Inspects Go AST and doc comments across all `api*z` and `sdkcorez/product` packages to emit `<endpoint>.donotedit.go` in a fast in-memory batch pass.
2. **Catalog & Stubs Generation (`sdkspecz/internal/apisgen`)**: Emits `apis.donotedit.go` and `sdkfuncs.donotedit.go` in `sdkspecz`, shadowing compile-time stubs with runtime delegating methods.
3. **Unified SdkModel & Verification (`forgez`)**: Extracts all Go AST schemas, engine options, methods, and doc comments into a language-agnostic `SdkModel` (`forgez sdkmodel`) and verifies multi-language API conformance (`forgez verify`).
4. **Multi-Language SDK Bundles (`forgez`)**:
   - **Web JS/TS SDK**: Generates `sdkweb/src/main/sdkapis/` (via `forgejs`).
   - **Python SDK**: Generates `sdkpy/src/i6sdkpy/sdkapis/` (via `forgepy`).
   - **Static Assets**: Generates `sdkweb/internal/stzfiles/stzfiles.blob.go`.

You can also trigger generation directly within specific components:

```bash
# Generate schemas for a component
cd apidatasetz && go generate .

# Re-generate sdkspecz catalog
cd sdkspecz && go generate .

# Re-generate Web SDK package
cd sdkweb && go generate .

# Re-generate Python SDK package
cd sdkpy && go generate .
```

---

## Go SDK (`sdkgo`)

High-performance, concurrency-safe Go client SDK built natively for Go applications and backend microservices:

- **Root `Client`**: Single, unified client instance organizing all platform capabilities into clean, domain-specific functional groups (`sdk.Infer()`, `sdk.Dash()`, `sdk.Ingest()`, `sdk.Tokens()`, `sdk.Auth()`, `sdk.Apis()`, `sdk.Downloader()`).
- **Direct Package Workflows**: Product functions (e.g. `relevancefashioninferfbt`) are imported and instantiated directly as typed Go structs, with execution delegated to `sdk.Infer().Execute(ctx, fn)` or `sdk.Dash().Execute(ctx, fn)`.
- **Automatic SQLite Caching**: Transparently downloads and caches versioned SQLite bundles for analytical queries and local ML candidate ranking via `sdkgo/downloader`.
- **Pluggable Token Storage**: Pure in-memory caching and persistent WAL-mode SQLite database storage (`tokens.NewMemoryStore()`, `tokens.NewSqliteStore()`).
- **Zero CGO**: Pure Go implementation using `modernc.org/sqlite` with zero external C dependencies.

### Test
```bash
./comp.sh sdkgo test
```

### Quickstart
```go
package main

import (
	"context"
	"fmt"
	"log"

	"github.com/infinity6-ai/i6sdk/apidatasetz/dszapidatasetlist"
	"github.com/infinity6-ai/i6sdk/sdkgo/client"
	"github.com/infinity6-ai/i6sdk/sdkspecz/sdkspecz"
)

func main() {
	ctx := context.Background()

	// Initialize Client using default configuration presets
	cfg := sdkspecz.DefaultConfig()
	cfg.Token = "my_access_token"

	sdk, err := client.New(ctx, client.WithSpecConfig(cfg))
	if err != nil {
		log.Fatalf("failed to create sdk: %v", err)
	}

	// Prepare typed request envelope
	api := &dszapidatasetlist.Api{
		Req: &dszapidatasetlist.Req{
			Params: &dszapidatasetlist.ReqParams{Dataset: "my-dataset"},
		},
	}

	// Dispatch call via SdkApis
	status, err := sdk.Apis().Dataset().DatasetList(ctx, api)
	if err != nil {
		log.Fatalf("api call failed: %v", err)
	}

	fmt.Printf("HTTP Status: %d\n", status)
}
```

See [sdkgo/README.md](sdkgo/README.md) for detailed capability groups, query options, and token storage.

---

## Python SDK (`sdkpy`)

Lightweight, high-performance Python client SDK for Python $\ge 3.10$ with minimal runtime dependencies (`cryptography`).

### Installation
```bash
# Latest official release
pip install --upgrade "https://github.com/infinity6-ai/i6sdk/releases/latest/download/i6sdkpy-latest-py3-none-any.whl"

# Or pin to an immutable release
pip install "https://github.com/infinity6-ai/i6sdk/releases/download/v0.0.51/i6sdkpy-0.0.51-py3-none-any.whl"

# Edge preview channel (continuous development build)
pip install --upgrade "https://github.com/infinity6-ai/i6sdk/releases/download/edge/i6sdkpy-edge-py3-none-any.whl"
```

### Quickstart
```python
from i6sdkpy import Sdk, default_config

# Initialize client using default production presets
sdk = Sdk(default_config())

# Call product workflows
resp = sdk.relevance.fashion_fbt_v1(req={...})

# Or call low-level API endpoints
resp = sdk.apis.dataset.list_datasets()
if resp.ok:
    print("Datasets:", resp.parse())
```

See [sdkpy/README.md](sdkpy/README.md) for full installation methods, typed options, and architecture.

---

## Web SDK (`sdkweb`)

Browser-optimized JavaScript/TypeScript SDK served directly via CDN with zero install or build step.

### Quickstart
```html
<!-- Single all-in-one browser bundle (latest rolling release) -->
<script src="https://sdk.lp.infinity6.ai/release/sdkweb/latest/bundle/i6sdkweb.min.js"></script>

<!-- Or edge preview channel -->
<!-- <script src="https://sdk.lp.infinity6.ai/release/sdkweb/edge/bundle/i6sdkweb.min.js"></script> -->

<script>
  const sdk = new Sdk();
  // sdk.product.relevance, sdk.lowlevel.infer(), sdk.lowlevel.dash(), sdk.ingest, sdk.tokens, sdk.auth, sdk.apis
</script>
```

Or using ES Modules:
```html
<script type="module">
  import { Sdk, defaultConfig } from "https://sdk.lp.infinity6.ai/release/sdkweb/latest/module-min/index.js";
  const sdk = new Sdk(defaultConfig());
</script>
```

*(For production environments requiring pinned versions, download `i6sdkweb-vX.Y.Z.tar.gz` from [GitHub Releases](https://github.com/infinity6-ai/i6sdk/releases) and host/vendor the bundle locally).*

See [sdkweb/README.md](sdkweb/README.md) for channels (`latest`, `edge`), ES module usage, and distribution layout.

---

## CLI (`i6cli`)

Official standalone command-line client for Infinity6 platform services and ML workflows.

### Installation
```bash
# One-line installer (Linux & macOS)
curl -fsSL https://sdk.lp.infinity6.ai/install.sh | sh
```

See [i6cli/README.md](i6cli/README.md) for manual binary downloads across platforms, shell completion, and profile configuration.

---

## SDK Documentation (`sdkdocs`)

Interactive reference documentation for all SDK APIs and functions is hosted directly on GitHub Pages:

- **Live Documentation (Latest)**: [https://sdk.lp.infinity6.ai/release/sdkdocs/latest/](https://sdk.lp.infinity6.ai/release/sdkdocs/latest/)
- **Edge Documentation**: [https://sdk.lp.infinity6.ai/release/sdkdocs/edge/](https://sdk.lp.infinity6.ai/release/sdkdocs/edge/)

See [sdkdocs/README.md](sdkdocs/README.md) for local server execution and test details.


