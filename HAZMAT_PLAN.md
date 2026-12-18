# Infinity6 SDK: Hazmat API Architecture & Implementation Plan (`HAZMAT_PLAN.md`)

This document defines the architectural specification, technical rationale, multi-language developer experience, and phased implementation roadmap for establishing the **Hazmat** tier across the Infinity6 SDK ecosystem.

---

## 1. Executive Summary & Boundary Scope

### What is a "Hazmat" Call?
Borrowing from the established pattern in systems programming and cryptographic libraries (such as Python's `cryptography.hazmat`), a **Hazmat** ("Hazardous Materials") call in the Infinity6 SDK is defined as:

> **An official, fully supported, first-class SDK call or engine that works just like any standard call—it has typed inputs, options, and responses, can be invoked directly by users, and is comprehensively documented—but carries an explicit contractual disclaimer: NO BACKWARDS COMPATIBILITY GUARANTEES.**

### Boundary Scope Decisions

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ STABLE TIER (Standard SemVer Guarantees — No Breaking Changes without Major Bumps)     │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ • Product Domain Workflows:                                                            │
│   client.product.relevance.* (fashion_fbt_v1, fashion_dash_funnel_v1, etc.)           │
│ • All Platform REST APIs (51 endpoints):                                               │
│   client.apis.user.*, client.apis.dataset.*, client.apis.ingest.*, client.apis.pipe.*  │
│   client.apis.tf.* (including tfzapimodelpredict and tfzapimodelmetadata)              │
│ • Core Platform Services:                                                              │
│   client.auth.* (Authentication & Identity)                                            │
│   client.tokens.* (Token Manager & Lifecycle)                                          │
│   client.ingest.* (Lake Streaming & Uploads)                                           │
└────────────────────────────────────────────────────────────────────────────────────────┘
                                           │
                                           ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ HAZMAT TIER (Fully Callable & Documented — NO Backwards Compatibility Guarantees)      │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 1. Core Runtime Engines:                                                               │
│    • infer: Local ML Recommendation & Tensor Pipeline Engine                           │
│    • dash: Local SQLite Analytical Query Execution Engine                              │
│                                                                                        │
│ 2. Local Asset & Cache Management:                                                     │
│    • downloader: Versioned asset streaming, atomic swaps, ETags, beforeRelease hooks   │
│    • cache: Local filesystem cache root inspection, bundle path resolution, wipe       │
│                                                                                        │
│ 3. Dynamic Untyped SdkFuncs:                                                           │
│    • infer-run (inferzrun.Func)                                                        │
│    • infer-metadata (inferzmetadata.Func)                                              │
│    • dash-query (dashzquery.Func)                                                      │
│                                                                                        │
│ 4. Low-Level Cryptographic & Data Primitives:                                         │
│    • reqsign: Ed25519 request signing, key serialization, and header generation        │
│    • bitmapz: Roaring bitmap compression, decompression, and bitmask operations        │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Technical Rationale: Why These Components are Hazmat

### 1. `infer` and `dash` (Local Hybrid Query Engines)
- **Local SQLite Bundle Coupling:** Both engines download, unpack, and query versioned SQLite bundle databases (`${dataset}-${table}-${partitions}-sqlite`). Embedded SQL queries (`${modelName}-input`, `${modelName}-output`, analytical tables) and indices (such as `bootstrap` indexing on `encoded_catalog`) evolve rapidly to deliver massive performance optimizations (e.g. the 184x speedup documented in `INFER_PERFORMANCE_ISSUES.md`).
- **Dynamic Interfaces vs. Frozen Contracts:** `infer.Client.Run(ctx, opts)` and `dash.Client.Run(ctx, opts)` allow dynamic, untyped query execution for internal tools and CLI reflection without being locked into frozen SemVer contracts.
- **Evolving ML Telemetry Pipelines:** Inference telemetry is transitioning (e.g. from v1 polymorphic event tables to v2 dedicated lake tables as documented in `INFER_V2.md`), requiring iteration on lifecycle hooks, tensor normalization, and ranking callbacks.

### 2. `downloader` and `cache` (Asset Engine & Cache Store)
- **Filesystem Store Plumbing:** `Downloader` and `Fs` manage atomic temporary file swaps (`blob.bin.tmp` → `blob.bin`), version locking (`version.txt`), and asset invalidation.
- **Pre-Release Execution Hooks:** The `beforeRelease` hook runs SQLite commands directly against downloaded binary blobs before committing versions.
- **Store Path Introspection:** Exposing raw filesystem directory structures or internal `i6tb://` table paths under stable SemVer would prevent future transitions to in-memory caches, WASM OPFS, or custom bundle formats.

### 3. Dynamic SdkFuncs (`infer-run`, `infer-metadata`, `dash-query`)
- These reflect untyped legacy execution pipelines and dynamic model runners. Marking them as Hazmat signals to consumers that typed `product.relevance.*` workflows should be preferred for production integrations.

### 4. `reqsign` and `bitmapz` (Low-Level Primitives)
- **`reqsign`:** Implements Ed25519 signature generation and request signing headers for robot authentication. If signature headers or key representations evolve, Hazmat classification allows immediate updates without deprecation windows.
- **`bitmapz`:** Provides raw roaring bitmap compression/decompression for feature bitmasks and partition sets. While useful for specialized performance-critical integrations, it represents internal data-structure plumbing.

---

## 3. Developer Experience (DX) & API Architecture Across Languages

```
SDK Unified Client Architecture
│
├─── 1. Stable Workflows & Services (SemVer Protected)
│    ├── .product.relevance.*  ──► Strongly-typed business workflows (e.g. fashion_fbt_v1)
│    ├── .ingest.*             ──► Lake data ingestion client
│    ├── .auth.*               ──► Authentication & PKCE client
│    ├── .tokens.*             ──► Token management client
│    └── .apis.*               ──► Platform REST microservices catalog (including .tf)
│
└─── 2. Hazmat Namespace (Callable & Documented — No Backwards Compatibility)
     └── .Hazmat() / .hazmat   ──► Hazmat Services Container
         ├── .Infer() / .infer ──► Machine Learning recommendation engine
         ├── .Dash()  / .dash  ──► Analytical SQLite query engine
         ├── .Downloader()     ──► Versioned bundle downloader & asset store
         ├── .Cache() / .cache ──► Cache storage management & path introspection
         ├── .ReqSign()        ──► Ed25519 cryptographic request signing
         └── .Bitmapz          ──► Roaring bitmap bitmask operations
```

---

### A. Go SDK (`sdkgo`)

#### 1. Canonical Access via `client.Hazmat()`
In `sdkgo/client/hazmat.go`:

```go
package client

import (
	"github.com/infinity6-ai/i6sdk/sdkcorez/reqsign"
	"github.com/infinity6-ai/i6sdk/sdkgo/cache"
	"github.com/infinity6-ai/i6sdk/sdkgo/dash"
	"github.com/infinity6-ai/i6sdk/sdkgo/downloader"
	"github.com/infinity6-ai/i6sdk/sdkgo/infer"
)

// HazmatClient provides access to experimental engines and low-level SDK primitives.
//
// HAZMAT DISCLAIMER:
// Methods and engines under Hazmat are fully operational and documented,
// but carry NO BACKWARDS COMPATIBILITY GUARANTEES. APIs, query formats,
// partition structures, and engine contracts may change without notice.
type HazmatClient struct {
	client *Client
}

// Hazmat returns the Hazmat engine and low-level utilities namespace.
func (c *Client) Hazmat() *HazmatClient {
	return &HazmatClient{client: c}
}

// Infer returns the recommendation inference client (HAZMAT).
func (h *HazmatClient) Infer() *infer.Client {
	return h.client.infer
}

// Dash returns the analytical SQLite query engine client (HAZMAT).
func (h *HazmatClient) Dash() *dash.Client {
	return h.client.dash
}

// Downloader returns the SQLite bundle cache downloader and versioned store (HAZMAT).
func (h *HazmatClient) Downloader() *downloader.Downloader {
	return h.client.downloader
}

// Cache returns the local cache store management client (HAZMAT).
func (h *HazmatClient) Cache() *cache.Client {
	return h.client.cache
}

// ReqSign returns cryptographic Ed25519 request signing utilities (HAZMAT).
func (h *HazmatClient) ReqSign() reqsign.Signer {
	return h.client.reqSigner
}
```

#### 2. Root Convenience Forwarders with Hazmat Documentation
In `sdkgo/client/client.go`, retain direct accessors for ergonomics while explicitly documenting their Hazmat classification:

```go
// Dash returns the analytical query engine client.
//
// HAZMAT CALL: Dash is an experimental engine call with NO backwards compatibility
// guarantee. Schemas, query parameters, and SQLite bundle contracts may change across any
// release. Canonical access is via client.Hazmat().Dash().
func (c *Client) Dash() *dash.Client {
	return c.dash
}

// Infer returns the recommendation inference client.
//
// HAZMAT CALL: Infer is an experimental engine call with NO backwards compatibility
// guarantee. Model contracts, tensor layouts, and SQLite bundle contracts may change across any
// release. Canonical access is via client.Hazmat().Infer().
func (c *Client) Infer() *infer.Client {
	return c.infer
}

// Downloader returns the SQLite bundle cache downloader.
//
// HAZMAT CALL: Downloader exposes internal versioned asset store plumbing with NO backwards
// compatibility guarantee. Canonical access is via client.Hazmat().Downloader().
func (c *Client) Downloader() *downloader.Downloader {
	return c.downloader
}

// Cache returns the local cache management client.
//
// HAZMAT CALL: Cache exposes local disk layout introspection with NO backwards
// compatibility guarantee. Canonical access is via client.Hazmat().Cache().
func (c *Client) Cache() *cache.Client {
	return c.cache
}
```

---

### B. Python SDK (`sdkpy`)

In `sdkpy/src/i6sdkpy/hazmat.py`:
```python
"""Hazmat service container for experimental engines and low-level primitives."""

from __future__ import annotations
from typing import TYPE_CHECKING

from .internal import bitmapz
from .internal import reqsign

if TYPE_CHECKING:
    from .cache import Cache
    from .dash.dash import Dash
    from .infer.infer import Infer
    from .internal.downloader import Downloader
    from .internal.fs import Fs
    from .services import Sdk


class Hazmat:
    """Hazmat (Hazardous Materials) services container.

    WARNING: Calls under this namespace are fully functional and documented,
    but do NOT provide backwards compatibility guarantees. Breaking changes
    may occur in any minor or patch release.
    """

    bitmapz = bitmapz
    reqsign = reqsign

    def __init__(self, sdk: Sdk) -> None:
        self._sdk = sdk

    @property
    def infer(self) -> Infer:
        """Returns the ML recommendation inference client (HAZMAT)."""
        return self._sdk._infer()

    @property
    def dash(self) -> Dash:
        """Returns the analytical SQLite dashboard query client (HAZMAT)."""
        return self._sdk._dash()

    @property
    def downloader(self) -> Downloader:
        """Returns the internal versioned file downloader (HAZMAT)."""
        return self._sdk._downloader()

    @property
    def fs(self) -> Fs:
        """Returns the internal versioned filesystem cache store (HAZMAT)."""
        return self._sdk._fs()

    @property
    def cache(self) -> Cache:
        """Returns the cache management client (HAZMAT)."""
        return self._sdk.cache()
```

In `sdkpy/src/i6sdkpy/services.py`:
```python
    @property
    def hazmat(self) -> Hazmat:
        """Returns the Hazmat namespace for low-level engines and experimental tools."""
        return Hazmat(self)
```

Usage in Python:
```python
from i6sdkpy import create_client

client = create_client()

# Canonical Hazmat ML query execution:
result = client.hazmat.infer.run(
    dataset="fashion_store",
    model_name="relevance-fashion-fbt",
    partitions={"store_id": "1", "version": "v1"},
    params={"skus": ["SKU123"]},
)

# Cache management via Hazmat:
client.hazmat.cache.wipe()
```

---

### C. Web / TypeScript SDK (`sdkweb`)

In `sdkweb/src/main/hazmat/hazmat.js`:
```javascript
/**
 * @fileoverview Hazmat service container for experimental engines and low-level tools.
 */

import * as bitmapz from "../internal/bitmapz/bitmapz.js";

export class Hazmat {
    /**
     * @param {import("../services/services.js").Services} services
     */
    constructor(services) {
        this._services = services;
        this.bitmapz = bitmapz;
    }

    /**
     * Returns the Infer ML prediction engine (HAZMAT: No backwards compatibility guarantee).
     * @returns {import("../infer/infer.js").Infer}
     */
    infer() {
        return this._services._infer();
    }

    /**
     * Returns the Dash analytical SQLite query engine (HAZMAT: No backwards compatibility guarantee).
     * @returns {import("../dash/dash.js").Dash}
     */
    dash() {
        return this._services._dash();
    }

    /**
     * Returns the internal SQLite bundle downloader (HAZMAT).
     * @returns {import("../internal/downloader/downloader.js").Downloader}
     */
    downloader() {
        return this._services._downloader();
    }

    /**
     * Returns the internal filesystem store manager (HAZMAT).
     * @returns {import("../internal/fs/fs.js").Fs}
     */
    fs() {
        return this._services._fs();
    }

    /**
     * Returns the cache management client (HAZMAT).
     * @returns {import("../cache/cache.js").Cache}
     */
    cache() {
        return this._services.cache();
    }
}
```

In `sdkweb/src/main/services/services.js`:
```javascript
    hazmat() {
        if (!this._hazmat) {
            this._hazmat = new Hazmat(this);
        }
        return this._hazmat;
    }
```

---

### D. CLI Tooling (`i6cli`)

CLI commands for Hazmat features will prominently display the `[HAZMAT]` disclaimer in their help descriptions:

```bash
$ i6 infer --help
[HAZMAT] Execute model inference and inspect tensor metadata (No backwards compatibility guarantee).

$ i6 dash --help
[HAZMAT] Query pre-aggregated SQLite analytical dashboard bundles (No backwards compatibility guarantee).

$ i6 cache wipe --help
[HAZMAT] Wipe local SDK SQLite bundle cache and versioned storage (No backwards compatibility guarantee).
```

Convenience aliases `i6 hazmat infer`, `i6 hazmat dash`, and `i6 hazmat cache` can be registered for symmetry with SDKs.

---

## 4. Documentation Architecture (`sdkdocs` & `forgez/forgedoc`)

Documentation is an explicit requirement: **Hazmat calls must have 100% complete, rich documentation, but with unmistakable visual indicators that the API is exempt from SemVer guarantees.**

### A. Visual Badging & Callout Box
1. **Header Badge:** An amber/hazard badge next to the function/method title:
   ```html
   <span class="badge badge-hazmat">HAZMAT</span>
   ```
2. **Prominent Callout Banner:** Positioned at the top of all Hazmat documentation pages (`docfuncs/infer/*.html`, `docfuncs/dash/*.html`):
   ```html
   <aside class="callout callout-hazmat" role="alert">
     <div class="callout-header">
       <svg class="icon icon-hazard" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
         <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
         <line x1="12" y1="9" x2="12" y2="13"/>
         <line x1="12" y1="17" x2="12.01" y2="17"/>
       </svg>
       <strong>HAZMAT API &mdash; No Backwards Compatibility Guarantee</strong>
     </div>
     <p>
       This API is fully supported, callable, and documented, but is explicitly exempt from backwards compatibility
       guarantees. Parameters, return types, query names, tensor layouts, and local SQLite schemas may change across
       minor and patch releases without deprecation windows.
     </p>
   </aside>
   ```

### B. Styling in `sdkdocs/stzfiles/docs.css`
```css
/* Hazmat Badging & Callout Tokens */
:root {
  --hazmat-bg: oklch(94% .08 75 / .15);
  --hazmat-border: oklch(75% .18 65);
  --hazmat-text: oklch(48% .18 55);
}

.badge-hazmat {
  display: inline-flex;
  align-items: center;
  padding: 0.15rem 0.5rem;
  font-size: 0.75rem;
  font-weight: 800;
  letter-spacing: 0.05em;
  color: var(--hazmat-text);
  background: var(--hazmat-bg);
  border: 1px solid var(--hazmat-border);
  border-radius: var(--radius-md);
  text-transform: uppercase;
}

.callout-hazmat {
  margin-block: 1.5rem;
  padding: 1rem 1.25rem;
  background: var(--hazmat-bg);
  border-left: 4px solid var(--hazmat-border);
  border-radius: var(--radius-md);
}

.callout-hazmat .callout-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--hazmat-text);
  font-weight: 700;
  margin-bottom: 0.5rem;
}
```

---

## 5. Specification & Code Generator Integration (`sdkspecz` & `forgez`)

### A. Spec Metadata (`sdkcorez/sdkfuncz`)
Add `Hazmat bool` to `sdkfuncz.Spec`:

```go
type Spec struct {
	Id         string
	Version    string
	Desc       func() *schemaz.Desc
	Typ        Typ
	EventTable laketbnamez.TableName
	Table      string
	Hazmat     bool // Indicates experimental call without backwards compatibility guarantee
}
```

Set `Hazmat: true` on dynamic funcs:
- `sdkcorez/inferz/inferzrun/inferzrun.go` (`infer-run`)
- `sdkcorez/inferz/inferzmetadata/inferzmetadata.go` (`infer-metadata`)
- `sdkcorez/dashz/dashzquery/dashzquery.go` (`dash-query`)

### B. Unified Model Representation (`forgez/forgesdk/model.go`)
Reflect Hazmat status in the language-agnostic `SdkModel`:

```go
type EngineGroupModel struct {
	Name    string              `json:"name"`
	Doc     string              `json:"doc,omitempty"`
	Private bool                `json:"private,omitempty"`
	Hazmat  bool                `json:"hazmat,omitempty"`
	Methods []EngineMethodModel `json:"methods"`
}
```

In `forgez/forgesdk/forgesdk.go`:
```go
// Mark Hazmat engine groups
dashGroup.Hazmat = true
inferGroup.Hazmat = true
downloaderGroup.Hazmat = true
cacheGroup.Hazmat = true
```

### C. Conformance Verification (`forgez/forgesdk/verify.go`)
Update `verifyGoSdk`, `verifyPythonSdk`, and `verifyWebSdk` to assert that Hazmat accessors are correctly exposed:
- `sdkgo`: `c.Hazmat()` getter returns `*HazmatClient` with `.Infer()`, `.Dash()`, `.Downloader()`, `.Cache()`.
- `sdkpy`: `client.hazmat.infer`, `client.hazmat.dash`, `client.hazmat.downloader`, `client.hazmat.cache` exist.
- `sdkweb`: `services.hazmat().infer()`, `services.hazmat().dash()`, `services.hazmat().downloader()`, `services.hazmat().cache()` exist.

---

## 6. Phased Implementation Roadmap

```
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 1: Specifications & Metadata                                    │
│ • sdkcorez: Add Hazmat field to sdkfuncz.Spec                          │
│ • sdkspecz: Mark infer-run, infer-metadata, dash-query as Hazmat       │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 2: Go SDK Implementation (`sdkgo`)                               │
│ • Implement sdkgo/client/hazmat.go (*HazmatClient)                     │
│ • Wire Hazmat(), Infer(), Dash(), Downloader(), Cache() in client.go   │
│ • Unit tests in sdkgo/client/client_hazmat_unit_test.go                │
│ • Update sdkgo/CLIENT_TREE.md & README.md                              │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 3: Multi-Language Generator & SDK Parity                         │
│ • forgez/forgesdk: Expose Hazmat on EngineGroupModel in SdkModel       │
│ • sdkpy: Implement hazmat.py container (infer, dash, downloader, cache)│
│ • sdkweb: Implement hazmat.js container (infer, dash, downloader, cache)│
│ • forgez/forgesdk/verify.go: Add Hazmat conformance assertions        │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 4: CLI Tooling (`i6cli`)                                         │
│ • Add [HAZMAT] disclaimer in cmdinfer, cmddash, and cmdcache help text │
│ • Add i6 hazmat infer, i6 hazmat dash, and i6 hazmat cache aliases     │
│ • Update i6cli/CLIENT_TREE.md                                          │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 5: Documentation Generation (`forgez/forgedoc`)                  │
│ • Update forgedocfunc to render .badge-hazmat & warning callout        │
│ • Update docs.css with hazard design tokens                            │
│ • Re-generate sdkdocs bundle via forgez doc                            │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 6: Full Validation & Conformance Suite                           │
│ • ./build.sh fmt && ./build.sh lint                                    │
│ • ./build.sh verify (conformance checks)                               │
│ • ./build.sh test-unit (all unit tests pass across components)         │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 7. Concrete File Modification Checklist

### 1. `sdkcorez`
- [ ] `sdkcorez/sdkfuncz/sdkfuncz.go`: Add `Hazmat bool` to `Spec`.
- [ ] `sdkcorez/inferz/inferzrun/inferzrun.go`: Set `Hazmat: true` in `SdkFuncRoute()`.
- [ ] `sdkcorez/inferz/inferzmetadata/inferzmetadata.go`: Set `Hazmat: true` in `SdkFuncRoute()`.
- [ ] `sdkcorez/dashz/dashzquery/dashzquery.go`: Set `Hazmat: true` in `SdkFuncRoute()`.

### 2. `sdkspecz`
- [ ] `sdkspecz/sdkspecz/sdkfuncs.go`: Validate Hazmat metadata propagation.
- [ ] `sdkspecz/sdkspecz/sdkfuncs_unit_test.go`: Add assertion verifying `infer-run`, `infer-metadata`, and `dash-query` have `Hazmat == true`.

### 3. `sdkgo`
- [ ] `sdkgo/client/hazmat.go`: Create `HazmatClient` struct with `Infer()`, `Dash()`, `Downloader()`, `Cache()`.
- [ ] `sdkgo/client/client.go`: Add `func (c *Client) Hazmat() *HazmatClient`; add Hazmat docstrings to `Infer()`, `Dash()`, `Downloader()`, `Cache()`.
- [ ] `sdkgo/client/client_hazmat_unit_test.go`: Add unit tests verifying `cli.Hazmat().*` getters return non-nil configured instances.
- [ ] `sdkgo/CLIENT_TREE.md`: Update feature tree.
- [ ] `sdkgo/README.md`: Document Hazmat namespace and stability policy.

### 4. `sdkpy`
- [ ] `sdkpy/src/i6sdkpy/hazmat.py`: Create `Hazmat` class wrapping `_infer()`, `_dash()`, `_downloader()`, `_fs()`, `cache()`, `bitmapz`, `reqsign`.
- [ ] `sdkpy/src/i6sdkpy/services.py`: Expose `@property def hazmat(self) -> Hazmat`.
- [ ] `sdkpy/src/i6sdkpy/__init__.py`: Export `Hazmat` type.
- [ ] `sdkpy/tests/test_hazmat.py`: Unit test verifying `client.hazmat.*` capabilities.
- [ ] `sdkpy/CLIENT_TREE.md`: Update feature tree.

### 5. `sdkweb`
- [ ] `sdkweb/src/main/hazmat/hazmat.js`: Create `Hazmat` class wrapping `_infer()`, `_dash()`, `_downloader()`, `_fs()`, `cache()`, `bitmapz`.
- [ ] `sdkweb/src/main/services/services.js`: Add `hazmat()` method.
- [ ] `sdkweb/src/test/hazmat-test.js`: Add test verifying `services.hazmat().*`.

### 6. `i6cli`
- [ ] `i6cli/internal/cmd/cmdinfer/cmdinfer.go`: Add `[HAZMAT]` banner in help descriptions.
- [ ] `i6cli/internal/cmd/cmddash/cmddash.go`: Add `[HAZMAT]` banner in help descriptions.
- [ ] `i6cli/internal/cmd/cmdcache/cmdcache.go`: Add `[HAZMAT]` banner in help descriptions.
- [ ] `i6cli/CLIENT_TREE.md`: Update feature tree.

### 7. `forgez` & `sdkdocs`
- [ ] `forgez/forgesdk/model.go`: Add `Hazmat bool` to `EngineGroupModel` and `SdkFunc`.
- [ ] `forgez/forgesdk/forgesdk.go`: Set `Hazmat = true` on Infer, Dash, Downloader, Cache engine models.
- [ ] `forgez/forgesdk/verify.go`: Add verification checks for `Hazmat` across Go, Python, and Web.
- [ ] `forgez/forgedoc/forgedocfunc/forgedocfunc.go`: Render Hazmat badge and warning callout.
- [ ] `forgez/forgedoc/forgedocnav/forgedocnav.go`: Add Hazmat styling hooks in sidebar and index.
- [ ] `sdkdocs/stzfiles/docs.css`: Add CSS classes for `.badge-hazmat` and `.callout-hazmat`.
