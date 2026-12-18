# Infinity6 SDK: Low-Level API Architecture & Implementation Plan (`LOWLEVEL_PLAN.md`)

This document defines the architectural specification, technical rationale, multi-language developer experience, and phased implementation roadmap for establishing the **Lowlevel** tier across the Infinity6 SDK ecosystem.

---

## 1. Executive Summary & Boundary Scope

### What is a "Lowlevel" Call?
In the Infinity6 SDK, a **Lowlevel** call or engine is defined as:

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
│ LOWLEVEL TIER (Cross-Language, Callable & Documented — NO Backwards Compatibility)     │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 1. Core Query & Scoring Engines:                                                       │
│    • infer: Local ML Recommendation & Tensor Scoring Engine                            │
│    • dash: Local SQLite Analytical Query Execution Engine                              │
│                                                                                        │
│ 2. Local Asset & Cache Management:                                                     │
│    • downloader: Versioned asset streaming, atomic swaps, ETags, beforeRelease hooks   │
│    • cache: Local filesystem cache root inspection, bundle path resolution, wipe       │
└────────────────────────────────────────────────────────────────────────────────────────┘
                                           │
                                           ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ STEP 1 CLEANUP: PRUNED LEGACY & DEPRECATED ARTIFACTS                                  │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ • sdkcorez/dashz/dashzquery (dash-query): Deleted (superseded by dash.Client.Run)      │
│ • sdkcorez/inferz/inferzrun (infer-run): Deleted (superseded by infer.Client.Run)      │
│ • sdkcorez/inferz/inferzmetadata (infer-metadata): Deleted (superseded by apis.Tf)    │
│ • forgez generator special-case hacks for dash-query/infer-run: Deleted                │
│ • i6cli/bla: Deleted (stale scratch file)                                              │
└────────────────────────────────────────────────────────────────────────────────────────┘
                                           │
                                           ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ PRIVATE INTERNAL HELPERS (Not in Lowlevel, Not Publicly Exported)                      │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ • reqsign: Internal Ed25519 PoP signing helper used under the hood by tokens manager   │
│ • bitmapz: Internal roaring bitmap bitmask parser for Lake and partition filters       │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Technical Rationale: Why These Components are Lowlevel

### 1. `infer` and `dash` (Local Hybrid Query Engines)
- **Local SQLite Bundle Coupling:** Both engines download, unpack, and query versioned SQLite bundle databases (`${dataset}-${table}-${partitions}-sqlite`). Embedded SQL queries (`${modelName}-input`, `${modelName}-output`, analytical tables) and indices (such as `bootstrap` indexing on `encoded_catalog`) evolve rapidly to deliver massive performance optimizations (e.g. the 184x speedup documented in `INFER_PERFORMANCE_ISSUES.md`).
- **Dynamic Interfaces vs. Frozen Contracts:** `infer.Client.Run(ctx, opts)` and `dash.Client.Run(ctx, opts)` allow dynamic, untyped query execution for internal tools and CLI reflection without being locked into frozen SemVer contracts.
- **Evolving ML Telemetry Pipelines:** Inference telemetry is transitioning (e.g. from v1 polymorphic event tables to v2 dedicated lake tables as documented in `INFER_V2.md`), requiring iteration on lifecycle hooks, tensor normalization, and ranking callbacks.

### 2. `downloader` and `cache` (Asset Engine & Cache Store)
- **Filesystem Store Plumbing:** `Downloader` and `Fs` manage atomic temporary file swaps (`blob.bin.tmp` → `blob.bin`), version locking (`version.txt`), and asset invalidation.
- **Pre-Release Execution Hooks:** The `beforeRelease` hook runs SQLite commands directly against downloaded binary blobs before committing versions.
- **Store Path Introspection:** Exposing raw filesystem directory structures or internal `i6tb://` table paths under stable SemVer would prevent future transitions to in-memory caches, WASM OPFS, or custom bundle formats.

### 3. Why Untyped SdkFuncs are Removed Instead of Kept in Lowlevel
- `dashzquery`, `inferzrun`, and `inferzmetadata` were untyped SdkFunc wrappers created before `sdkgo/dash.Client.Run`, `sdkgo/infer.Client.Run`, and `cli.Apis().Tf().ModelMetadata` were standardized.
- `dashzquery` already carries an explicit deprecation notice:
  ```go
  // Deprecated: dashzquery is deprecated and will be removed. sdkgo gets rid of
  // dashzquery in favor of executing arbitrary queries directly via sdkgo/dash.Client.Run(ctx, opts).
  ```
- Neither `sdkgo`, `i6cli`, `sdkpy`, nor `sdkweb` actually calls them anymore. Rather than keeping dead wrappers alive under Lowlevel, Step 1 removes them completely, keeping `sdkspecz.Funcs()` clean.

### 4. Why `reqsign` and `bitmapz` are NOT in Lowlevel
- **`reqsign`:** Only exists in Go (`sdkcorez/reqsign`) and Python (`sdkpy/internal/reqsign.py`). It is completely absent from the Web SDK (`sdkweb/src/main`) and is not exposed as a client capability in Go or Python. It is strictly an internal cryptographic PoP assertion helper used privately by `tokens.Manager` to refresh dataset tokens. Exposing it in the public Lowlevel namespace would violate cross-language symmetry and leak token manager internals.
- **`bitmapz`:** Roaring bitmap utilities are internal data-structure helpers for feature compression and partition bitmaps; they are not user-invocable SDK workflows.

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
└─── 2. Lowlevel Namespace (Callable & Documented — No Backwards Compatibility)
     └── .Lowlevel() / .lowlevel ──► Lowlevel Services Container
         ├── .Infer() / .infer   ──► Machine Learning recommendation engine
         ├── .Dash()  / .dash    ──► Analytical SQLite query engine
         ├── .Downloader()       ──► Versioned bundle downloader & asset store
         └── .Cache() / .cache   ──► Cache storage management & path introspection
```

---

### A. Go SDK (`sdkgo`)

#### 1. Canonical Access via `client.Lowlevel()`
In `sdkgo/client/lowlevel.go`:

```go
package client

import (
	"github.com/infinity6-ai/i6sdk/sdkgo/cache"
	"github.com/infinity6-ai/i6sdk/sdkgo/dash"
	"github.com/infinity6-ai/i6sdk/sdkgo/downloader"
	"github.com/infinity6-ai/i6sdk/sdkgo/infer"
)

// LowlevelClient provides access to low-level engines and internal operational primitives.
//
// LOWLEVEL DISCLAIMER:
// Methods and engines under Lowlevel are fully operational and documented,
// but carry NO BACKWARDS COMPATIBILITY GUARANTEES. APIs, query formats,
// partition structures, and engine contracts may change without notice.
type LowlevelClient struct {
	client *Client
}

// Lowlevel returns the low-level engine and utilities namespace.
func (c *Client) Lowlevel() *LowlevelClient {
	return &LowlevelClient{client: c}
}

// Infer returns the recommendation inference client (LOWLEVEL).
func (l *LowlevelClient) Infer() *infer.Client {
	return l.client.infer
}

// Dash returns the analytical SQLite query engine client (LOWLEVEL).
func (l *LowlevelClient) Dash() *dash.Client {
	return l.client.dash
}

// Downloader returns the SQLite bundle cache downloader and versioned store (LOWLEVEL).
func (l *LowlevelClient) Downloader() *downloader.Downloader {
	return l.client.downloader
}

// Cache returns the local cache store management client (LOWLEVEL).
func (l *LowlevelClient) Cache() *cache.Client {
	return l.client.cache
}
```

#### 2. Root Convenience Forwarders with Lowlevel Documentation
In `sdkgo/client/client.go`, retain direct accessors for ergonomics while explicitly documenting their Lowlevel classification:

```go
// Dash returns the analytical query engine client.
//
// LOWLEVEL CALL: Dash is a low-level engine call with NO backwards compatibility
// guarantee. Schemas, query parameters, and SQLite bundle contracts may change across any
// release. Canonical access is via client.Lowlevel().Dash().
func (c *Client) Dash() *dash.Client {
	return c.dash
}

// Infer returns the recommendation inference client.
//
// LOWLEVEL CALL: Infer is a low-level engine call with NO backwards compatibility
// guarantee. Model contracts, tensor layouts, and SQLite bundle contracts may change across any
// release. Canonical access is via client.Lowlevel().Infer().
func (c *Client) Infer() *infer.Client {
	return c.infer
}

// Downloader returns the SQLite bundle cache downloader.
//
// LOWLEVEL CALL: Downloader exposes internal versioned asset store plumbing with NO backwards
// compatibility guarantee. Canonical access is via client.Lowlevel().Downloader().
func (c *Client) Downloader() *downloader.Downloader {
	return c.downloader
}

// Cache returns the local cache management client.
//
// LOWLEVEL CALL: Cache exposes local disk layout introspection with NO backwards
// compatibility guarantee. Canonical access is via client.Lowlevel().Cache().
func (c *Client) Cache() *cache.Client {
	return c.cache
}
```

---

### B. Python SDK (`sdkpy`)

In `sdkpy/src/i6sdkpy/lowlevel.py`:
```python
"""Lowlevel service container for internal engines and low-level tools."""

from __future__ import annotations
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from .cache import Cache
    from .dash.dash import Dash
    from .infer.infer import Infer
    from .internal.downloader import Downloader
    from .internal.fs import Fs
    from .services import Sdk


class Lowlevel:
    """Lowlevel services container.

    WARNING: Calls under this namespace are fully functional and documented,
    but do NOT provide backwards compatibility guarantees. Breaking changes
    may occur in any minor or patch release.
    """

    def __init__(self, sdk: Sdk) -> None:
        self._sdk = sdk

    @property
    def infer(self) -> Infer:
        """Returns the ML recommendation inference client (LOWLEVEL)."""
        return self._sdk._infer()

    @property
    def dash(self) -> Dash:
        """Returns the analytical SQLite dashboard query client (LOWLEVEL)."""
        return self._sdk._dash()

    @property
    def downloader(self) -> Downloader:
        """Returns the internal versioned file downloader (LOWLEVEL)."""
        return self._sdk._downloader()

    @property
    def fs(self) -> Fs:
        """Returns the internal versioned filesystem cache store (LOWLEVEL)."""
        return self._sdk._fs()

    @property
    def cache(self) -> Cache:
        """Returns the cache management client (LOWLEVEL)."""
        return self._sdk.cache
```

In `sdkpy/src/i6sdkpy/services.py`:
```python
    @property
    def lowlevel(self) -> Lowlevel:
        """Returns the Lowlevel namespace for low-level engines and tools."""
        return Lowlevel(self)
```

Usage in Python:
```python
from i6sdkpy import create_client

client = create_client()

# Canonical Lowlevel ML query execution:
result = client.lowlevel.infer.run(
    dataset="fashion_store",
    model_name="relevance-fashion-fbt",
    partitions={"store_id": "1", "version": "v1"},
    params={"skus": ["SKU123"]},
)

# Cache management via Lowlevel:
client.lowlevel.cache.wipe()
```

---

### C. Web / TypeScript SDK (`sdkweb`)

In `sdkweb/src/main/lowlevel/lowlevel.js`:
```javascript
/**
 * @fileoverview Lowlevel service container for internal engines and low-level tools.
 */

export class Lowlevel {
    /**
     * @param {import("../services/services.js").Services} services
     */
    constructor(services) {
        this._services = services;
    }

    /**
     * Returns the Infer ML prediction engine (LOWLEVEL: No backwards compatibility guarantee).
     * @returns {import("../infer/infer.js").Infer}
     */
    infer() {
        return this._services._infer();
    }

    /**
     * Returns the Dash analytical SQLite query engine (LOWLEVEL: No backwards compatibility guarantee).
     * @returns {import("../dash/dash.js").Dash}
     */
    dash() {
        return this._services._dash();
    }

    /**
     * Returns the internal SQLite bundle downloader (LOWLEVEL).
     * @returns {import("../internal/downloader/downloader.js").Downloader}
     */
    downloader() {
        return this._services._downloader();
    }

    /**
     * Returns the internal filesystem store manager (LOWLEVEL).
     * @returns {import("../internal/fs/fs.js").Fs}
     */
    fs() {
        return this._services._fs();
    }

    /**
     * Returns the cache management client (LOWLEVEL).
     * @returns {import("../cache/cache.js").Cache}
     */
    cache() {
        return this._services.cache();
    }
}
```

In `sdkweb/src/main/services/services.js`:
```javascript
    lowlevel() {
        if (!this._lowlevel) {
            this._lowlevel = new Lowlevel(this);
        }
        return this._lowlevel;
    }
```

---

### D. CLI Tooling (`i6cli`)

CLI commands for Lowlevel features will prominently display the `[LOWLEVEL]` disclaimer in their help descriptions:

```bash
$ i6 infer --help
[LOWLEVEL] Execute model inference and inspect tensor metadata (No backwards compatibility guarantee).

$ i6 dash --help
[LOWLEVEL] Query pre-aggregated SQLite analytical dashboard bundles (No backwards compatibility guarantee).

$ i6 cache wipe --help
[LOWLEVEL] Wipe local SDK SQLite bundle cache and versioned storage (No backwards compatibility guarantee).
```

Convenience aliases `i6 lowlevel infer`, `i6 lowlevel dash`, and `i6 lowlevel cache` can be registered for symmetry with SDKs.

---

## 4. Documentation Architecture (`sdkdocs` & `forgez/forgedoc`)

Documentation is an explicit requirement: **Lowlevel calls must have 100% complete, rich documentation, but with unmistakable visual indicators that the API is exempt from SemVer guarantees.**

### A. Visual Badging & Callout Box
1. **Header Badge:** An amber/accent badge next to the function/method title:
   ```html
   <span class="badge badge-lowlevel">LOWLEVEL</span>
   ```
2. **Prominent Callout Banner:** Positioned at the top of all Lowlevel documentation pages:
   ```html
   <aside class="callout callout-lowlevel" role="alert">
     <div class="callout-header">
       <svg class="icon icon-hazard" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
         <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
         <line x1="12" y1="9" x2="12" y2="13"/>
         <line x1="12" y1="17" x2="12.01" y2="17"/>
       </svg>
       <strong>LOWLEVEL API &mdash; No Backwards Compatibility Guarantee</strong>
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
/* Lowlevel Badging & Callout Tokens */
:root {
  --lowlevel-bg: oklch(94% .08 75 / .15);
  --lowlevel-border: oklch(75% .18 65);
  --lowlevel-text: oklch(48% .18 55);
}

.badge-lowlevel {
  display: inline-flex;
  align-items: center;
  padding: 0.15rem 0.5rem;
  font-size: 0.75rem;
  font-weight: 800;
  letter-spacing: 0.05em;
  color: var(--lowlevel-text);
  background: var(--lowlevel-bg);
  border: 1px solid var(--lowlevel-border);
  border-radius: var(--radius-md);
  text-transform: uppercase;
}

.callout-lowlevel {
  margin-block: 1.5rem;
  padding: 1rem 1.25rem;
  background: var(--lowlevel-bg);
  border-left: 4px solid var(--lowlevel-border);
  border-radius: var(--radius-md);
}

.callout-lowlevel .callout-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--lowlevel-text);
  font-weight: 700;
  margin-bottom: 0.5rem;
}
```

---

## 5. Specification & Code Generator Integration (`sdkspecz` & `forgez`)

### A. Unified Model Representation (`forgez/forgesdk/model.go`)
Reflect Lowlevel status in the language-agnostic `SdkModel`:

```go
type EngineGroupModel struct {
	Name     string              `json:"name"`
	Doc      string              `json:"doc,omitempty"`
	Private  bool                `json:"private,omitempty"`
	Lowlevel bool                `json:"lowlevel,omitempty"`
	Methods  []EngineMethodModel `json:"methods"`
}
```

In `forgez/forgesdk/forgesdk.go`:
```go
// Mark Lowlevel engine groups
dashGroup.Lowlevel = true
inferGroup.Lowlevel = true
downloaderGroup.Lowlevel = true
cacheGroup.Lowlevel = true
```

### B. Conformance Verification (`forgez/forgesdk/verify.go`)
Update `verifyGoSdk`, `verifyPythonSdk`, and `verifyWebSdk` to assert that Lowlevel accessors are correctly exposed:
- `sdkgo`: `c.Lowlevel()` getter returns `*LowlevelClient` with `.Infer()`, `.Dash()`, `.Downloader()`, `.Cache()`.
- `sdkpy`: `client.lowlevel.infer`, `client.lowlevel.dash`, `client.lowlevel.downloader`, `client.lowlevel.cache` exist.
- `sdkweb`: `services.lowlevel().infer()`, `services.lowlevel().dash()`, `services.lowlevel().downloader()`, `services.lowlevel().cache()` exist.

---

## 6. Phased Implementation Roadmap

```
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 1: Legacy Code Cleanup & Pruning (Pre-implementation)            │
│ • Remove sdkcorez/dashz/dashzquery (deprecated in favor of dash.Run)   │
│ • Remove sdkcorez/inferz/inferzrun & inferzmetadata (superseded)       │
│ • Remove empty sdkcorez/dashz & sdkcorez/inferz directories            │
│ • Prune registrations from sdkspecz/sdkspecz/sdkfuncs.go & unit tests  │
│ • Remove generator special cases in forgez/forgedash & forgeinfer      │
│ • Remove stale i6cli/bla script                                        │
│ • Validate baseline: ./build.sh comp sdkcorez test && comp sdkspecz... │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 2: Go SDK Implementation (`sdkgo`)                               │
│ • Implement sdkgo/client/lowlevel.go (*LowlevelClient)                 │
│ • Wire Lowlevel(), Infer(), Dash(), Downloader(), Cache() in client.go │
│ • Unit tests in sdkgo/client/client_lowlevel_unit_test.go              │
│ • Update sdkgo/CLIENT_TREE.md & README.md                              │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 3: Multi-Language Generator & SDK Parity                         │
│ • forgez/forgesdk: Expose Lowlevel on EngineGroupModel in SdkModel     │
│ • sdkpy: Implement lowlevel.py (infer, dash, downloader, cache)        │
│ • sdkweb: Implement lowlevel.js (infer, dash, downloader, cache)       │
│ • forgez/forgesdk/verify.go: Add Lowlevel conformance assertions      │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 4: CLI Tooling (`i6cli`)                                         │
│ • Add [LOWLEVEL] disclaimer in cmdinfer, cmddash, and cmdcache help    │
│ • Add i6 lowlevel infer, i6 lowlevel dash, i6 lowlevel cache aliases   │
│ • Update i6cli/CLIENT_TREE.md                                          │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 5: Documentation Generation (`forgez/forgedoc`)                  │
│ • Update forgedocfunc to render .badge-lowlevel & warning callout      │
│ • Update docs.css with hazard/accent design tokens                     │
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

### 1. Phase 1: Legacy Code Cleanup (Step 1)
- [x] `sdkcorez/dashz/dashzquery/`: Delete entire directory and parent `sdkcorez/dashz/`.
- [x] `sdkcorez/inferz/inferzrun/`: Delete entire directory.
- [x] `sdkcorez/inferz/inferzmetadata/`: Delete entire directory and parent `sdkcorez/inferz/`.
- [x] `sdkspecz/sdkspecz/sdkfuncs.go`: Remove `dashzquery`, `inferzrun`, and `inferzmetadata` from `allFuncs` and `init()`.
- [x] `sdkspecz/sdkspecz/sdkfuncs_unit_test.go`: Remove assertions for `infer-run`, `infer-metadata`, and `dash-query`.
- [x] `forgez/forgedash/forgedash_pygen.go`: Remove `if fn.Spec.Id == "dash-query"` branch.
- [x] `forgez/forgedash/forgedash_jsgen.go`: Remove `if fn.Spec.Id == "dash-query"` branch.
- [x] `forgez/forgeinfer/forgeinfer_pygen.go`: Remove `if fn.Spec.Id == "infer-run"` branch.
- [x] `forgez/forgeinfer/forgeinfer_jsgen.go`: Remove `if fn.Spec.Id == "infer-run"` branch.
- [x] `forgez/forgejs/forgejssdkfunc/forgejssdkfunc.go`: Remove `if fn.Spec.Id == "infer-metadata"` branch.
- [x] `forgez/forgepy/forgepysdkfunc/forgepysdkfunc.go`: Remove `if fn.Spec.Id == "infer-metadata"` branch.
- [x] `i6cli/bla`: Delete stale scratch file.
- [x] Validate cleanup: Run `./build.sh comp sdkcorez test && ./build.sh comp sdkspecz test && ./build.sh comp forgez test`.

### 2. Phase 2: Go SDK (`sdkgo`)
- [x] `sdkgo/client/lowlevel.go`: Create `LowlevelClient` struct with `Infer()`, `Dash()`, `Downloader()`, `Cache()`.
- [x] `sdkgo/client/client.go`: Add `func (c *Client) Lowlevel() *LowlevelClient`; add Lowlevel docstrings to `Infer()`, `Dash()`, `Downloader()`, `Cache()`.
- [x] `sdkgo/client/client_lowlevel_unit_test.go`: Add unit tests verifying `cli.Lowlevel().*` getters return non-nil configured instances.
- [x] `sdkgo/CLIENT_TREE.md`: Update feature tree.
- [x] `sdkgo/README.md`: Document Lowlevel namespace and stability policy.

### 3. Phase 3: Multi-Language Generator & Parity (`forgez`, `sdkpy`, `sdkweb`)
- [x] `forgez/forgesdk/model.go`: Add `Lowlevel bool` to `EngineGroupModel`.
- [x] `forgez/forgesdk/forgesdk.go`: Set `Lowlevel = true` on Infer, Dash, Downloader, Cache engine models.
- [x] `forgez/forgesdk/verify.go`: Add verification checks for `Lowlevel` across Go, Python, and Web.
- [x] `sdkpy/src/i6sdkpy/lowlevel.py`: Create `Lowlevel` class wrapping `_infer()`, `_dash()`, `_downloader()`, `_fs()`, `cache`.
- [x] `sdkpy/src/i6sdkpy/services.py`: Expose `@property def lowlevel(self) -> Lowlevel`.
- [x] `sdkpy/src/i6sdkpy/__init__.py`: Export `Lowlevel` type.
- [x] `sdkpy/tests/test_lowlevel.py`: Unit test verifying `client.lowlevel.*` capabilities.
- [x] `sdkpy/CLIENT_TREE.md`: Update feature tree.
- [x] `sdkweb/src/main/lowlevel/lowlevel.js`: Create `Lowlevel` class wrapping `_infer()`, `_dash()`, `_downloader()`, `_fs()`, `cache()`.
- [x] `sdkweb/src/main/services/services.js`: Add `lowlevel()` method.
- [x] `sdkweb/src/test/lowlevel-test.js`: Add test verifying `services.lowlevel().*`.

### 4. Phase 4: CLI (`i6cli`)
- [x] `i6cli/internal/cmd/cmdinfer/cmdinfer.go`: Add `[LOWLEVEL]` banner in help descriptions.
- [x] `i6cli/internal/cmd/cmddash/cmddash.go`: Add `[LOWLEVEL]` banner in help descriptions.
- [x] `i6cli/internal/cmd/cmdcache/cmdcache.go`: Add `[LOWLEVEL]` banner in help descriptions.
- [x] `i6cli/internal/cmd/cmdlowlevel/cmdlowlevel.go`: Create 'lowlevel' command group.
- [x] `i6cli/CLIENT_TREE.md`: Update feature tree.

### 5. Phase 5: Documentation Site (`forgez/forgedoc` & `sdkdocs`)
- [x] `forgez/forgedoc/forgedocfunc/forgedocfunc.go`: Render Lowlevel badge and warning callout.
- [x] `forgez/forgedoc/forgedocnav/forgedocnav.go`: Add Lowlevel styling hooks in sidebar and index.
- [x] `sdkdocs/stzfiles/docs.css`: Add CSS classes for `.badge-lowlevel` and `.callout-lowlevel`.
- [x] Codegen: Re-generate docs bundle via `go run ./forgez doc`.

### 6. Phase 6: Monorepo Conformance & Validation
- [x] Run `./build.sh fmt && ./build.sh lint`.
- [x] Run `./build.sh verify` (schema & engine conformance across all 3 languages).
- [x] Run `./build.sh test-unit` (all unit tests across all 14 components).
