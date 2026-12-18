# Infinity6 SDK: Hazmat API Architecture & Implementation Plan (`HAZMAT_PLAN.md`)

This document defines the architectural specification, technical rationale, multi-language developer experience, and phased implementation roadmap for establishing **Hazmat** calls in the Infinity6 SDK ecosystem—specifically designating **`infer`** (ML Recommendation Engine) and **`dash`** (Analytical SQLite Engine) as official Hazmat calls.

---

## 1. Executive Summary & Guiding Philosophy

### What is a "Hazmat" Call?
Borrowing from the established pattern in systems programming and cryptographic libraries (such as Python's `cryptography.hazmat`), a **Hazmat** ("Hazardous Materials") call in the Infinity6 SDK is defined as:

> **An official, fully supported, first-class SDK call that works just like any standard call—it has typed inputs, options, and responses, can be invoked directly by users, and is comprehensively documented—but carries an explicit contractual disclaimer: NO BACKWARDS COMPATIBILITY GUARANTEES.**

### Core Tenets

| Property | Standard SDK Call (`auth`, `ingest`, `product.*`, `apis.*`) | Hazmat SDK Call (`infer`, `dash`) |
| :--- | :--- | :--- |
| **Usability** | Fully functional, strongly typed | **Fully functional, strongly typed** |
| **User Invocability** | Publicly accessible on SDK client | **Publicly accessible on SDK client** |
| **Documentation** | Documented on `sdkdocs` reference site with samples | **Documented on `sdkdocs` reference site with samples** |
| **Testing & CI** | Automated unit, E2E, and conformance checks | **Automated unit, E2E, and conformance checks** |
| **SemVer Guarantee** | Strict backwards compatibility; deprecation cycles | **NO backwards compatibility guarantees** |
| **Breaking Changes** | Restricted to major SemVer increments | **Permitted across minor and patch releases** |
| **Callsite Warning** | None | **Explicit namespace / `@hazmat` documentation banner** |

---

## 2. Technical Rationale: Why Designate `infer` and `dash` as Hazmat?

Unlike stateless platform microservices (`auth`, `dataset`, `user`) or lake ingestion streams (`ingest`), `infer` and `dash` are **local-first hybrid execution engines**:

1. **Tight Coupling to Local SQLite Bundles:**
   - Both engines download, unpack, and query versioned SQLite bundle databases (`${dataset}-${table}-${partitions}-sqlite`).
   - Execution relies on embedded named queries (`${modelName}-input`, `${modelName}-output`, pre-aggregated analytical tables).
   - Schema layouts, B-Tree indices (e.g. `bootstrap` indexing on `encoded_catalog`), and SQLite execution plans evolve rapidly to deliver critical performance gains (e.g., the 184x speedup documented in `INFER_PERFORMANCE_ISSUES.md`).
2. **Dynamic Query & Tensor Interfaces vs. Static Contracts:**
   - `dash.Client.Run(ctx, opts)` and `infer.Client.Run(ctx, opts)` provide raw, dynamic querying capabilities necessary for internal tools like `i6cli` and experimental frontend widgets.
   - Freezing these interfaces under strict SemVer backwards compatibility creates immense friction and forces premature API lock-in.
3. **Evolving ML Telemetry & Pipeline Architectures:**
   - ML inference pipelines are actively transitioning (e.g., from v1 polymorphic event tables to v2 dedicated lake tables as explored in `INFER_V2.md`).
   - Tensor input normalization, candidate generation, in-flight hydration callbacks, and telemetry schemas require continuous iteration.
4. **Engineering Velocity with User Transparency:**
   - Users who need raw dynamic model inference or analytical SQLite execution can use these tools immediately without reverse-engineering internal code.
   - At the same time, Infinity6 engineers retain the freedom to refactor, optimize, or redesign the underlying query and scoring plumbing without violating SemVer promises.

---

## 3. Developer Experience (DX) & API Architecture Across Languages

To ensure structural consistency across all components, Hazmat calls will be exposed with a clear, predictable pattern across Go, Python, TypeScript/JavaScript, and the CLI.

```
SDK Client Architecture
│
├─── 1. Stable Domain Workflows (Standard Backwards Compatibility)
│    ├── .product.relevance.* (Typed product business workflows)
│    ├── .ingest.*            (Lake data ingestion)
│    ├── .auth.*              (PKCE identity & credentials)
│    ├── .tokens.*            (Token manager & diagnostics)
│    └── .apis.*              (REST microservices catalog)
│
└─── 2. Hazmat Engines (No Backwards Compatibility Guarantee)
     └── .Hazmat() / .hazmat ──► Hazmat Services Container
         ├── .Infer() / .infer ──► Dynamic ML Recommendation Engine
         └── .Dash()  / .dash  ──► Dynamic SQLite Analytical Query Engine
```

---

### A. Go SDK (`sdkgo`)

#### 1. Primary Access via `client.Hazmat()`
In `sdkgo/client/hazmat.go`, define a dedicated `HazmatClient` accessor:

```go
package client

import (
	"github.com/infinity6-ai/i6sdk/sdkgo/dash"
	"github.com/infinity6-ai/i6sdk/sdkgo/infer"
)

// HazmatClient provides access to experimental and low-level SDK engines.
//
// HAZMAT DISCLAIMER:
// Methods and engines under Hazmat are fully operational and documented,
// but carry NO BACKWARDS COMPATIBILITY GUARANTEES. APIs, query formats,
// partition structures, and engine contracts may change without notice.
type HazmatClient struct {
	client *Client
}

// Hazmat returns the Hazmat engine namespace.
func (c *Client) Hazmat() *HazmatClient {
	return &HazmatClient{client: c}
}

// Infer returns the recommendation inference client.
func (h *HazmatClient) Infer() *infer.Client {
	return h.client.infer
}

// Dash returns the analytical SQLite query engine client.
func (h *HazmatClient) Dash() *dash.Client {
	return h.client.dash
}
```

#### 2. Root Convenience Forwarders with Hazmat Documentation
In `sdkgo/client/client.go`, retain direct accessors for ergonomics while explicitly noting their Hazmat nature:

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
```

---

### B. Python SDK (`sdkpy`)

Currently, `sdkpy` encapsulates `Infer` and `Dash` as private internal engines (`_infer()`, `_dash()`). By introducing the `hazmat` namespace, users gain official, documented access without polluting the root namespace or making false stability promises.

In `sdkpy/src/i6sdkpy/hazmat.py`:
```python
"""Hazmat service container for experimental engines without backwards compatibility guarantees."""

from __future__ import annotations
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from .dash.dash import Dash
    from .infer.infer import Infer
    from .services import Sdk


class Hazmat:
    """Hazmat (Hazardous Materials) services container.

    WARNING: Calls under this namespace are fully functional and documented,
    but do NOT provide backwards compatibility guarantees. Breaking changes
    may occur in any minor or patch release.
    """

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
```

In `sdkpy/src/i6sdkpy/services.py`:
```python
    @property
    def hazmat(self) -> Hazmat:
        """Returns the Hazmat namespace for low-level and experimental engines."""
        return Hazmat(self)
```

Usage in Python:
```python
from i6sdkpy import create_client

client = create_client()

# Canonical Hazmat execution:
result = client.hazmat.infer.run(
    dataset="fashion_store",
    model_name="relevance-fashion-fbt",
    partitions={"store_id": "1", "version": "v1"},
    params={"skus": ["SKU123"]},
)
```

---

### C. Web / TypeScript SDK (`sdkweb`)

In `sdkweb/src/main/hazmat/hazmat.js`:
```javascript
/**
 * @fileoverview Hazmat service container for experimental engines.
 */

export class Hazmat {
    /**
     * @param {import("../services/services.js").Services} services
     */
    constructor(services) {
        this._services = services;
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

In `i6cli`, commands will prominently display the `[HAZMAT]` designation:

```bash
$ i6 infer --help
[HAZMAT] Execute model inference and inspect tensor metadata (No backwards compatibility guarantee).

$ i6 dash --help
[HAZMAT] Query pre-aggregated SQLite analytical dashboard bundles (No backwards compatibility guarantee).
```

Optional aliases `i6 hazmat infer` and `i6 hazmat dash` can be wired into the root command hierarchy for symmetry with `sdkgo`.

---

## 4. Documentation Architecture (`sdkdocs` & `forgez/forgedoc`)

Documentation is a core requirement of the Hazmat pattern: **users must have full, rich documentation, but with unmistakable visual indicators that the API is exempt from SemVer guarantees.**

### A. Visual Badging & Warning Callout
1. **Header Badge:** An amber/hazard badge next to the function/method title:
   ```html
   <span class="badge badge-hazmat">HAZMAT</span>
   ```
2. **Prominent Callout Box:** Positioned at the very top of `docfuncs/infer/*.html` and `docfuncs/dash/*.html`:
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

### C. Sidebar Navigation & Index Table
- In `forgedocnav/forgedocnav.go`, functions in the `dash` and `infer` groups receive an amber indicator or small `[H]` tag in the navigation sidebar.
- On `index.html`, Hazmat functions are grouped with an explanatory footnote detailing the backwards compatibility policy.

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

In `sdkcorez/inferz/inferzrun/inferzrun.go`:
```go
func (d *Func) SdkFuncRoute() sdkfuncz.Spec {
	return sdkfuncz.Spec{
		Id:      "infer-run",
		Version: "v1",
		Typ:     sdkfuncz.TypClientInfer,
		Hazmat:  true,
	}
}
```

In `sdkcorez/inferz/inferzmetadata/inferzmetadata.go`:
```go
func (d *Func) SdkFuncRoute() sdkfuncz.Spec {
	return sdkfuncz.Spec{
		Id:      "infer-metadata",
		Version: "v1",
		Typ:     sdkfuncz.TypClientInfer,
		Hazmat:  true,
	}
}
```

In `sdkcorez/dashz/dashzquery/dashzquery.go`:
```go
func (d *Func) SdkFuncRoute() sdkfuncz.Spec {
	return sdkfuncz.Spec{
		Id:      "dash-query",
		Version: "v1",
		Typ:     sdkfuncz.TypClientQuery,
		Hazmat:  true,
	}
}
```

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
// Mark Dash and Infer engine groups as Hazmat
dashGroup.Hazmat = true
inferGroup.Hazmat = true
```

### C. Conformance Verification (`forgez/forgesdk/verify.go`)
Update `verifyGoSdk`, `verifyPythonSdk`, and `verifyWebSdk` to assert that Hazmat accessors are correctly exposed across all 3 SDK implementations:

- `sdkgo`: `c.Hazmat()` getter returns `*HazmatClient` with `.Infer()` and `.Dash()`.
- `sdkpy`: `client.hazmat.infer` and `client.hazmat.dash` exist.
- `sdkweb`: `services.hazmat().infer()` and `services.hazmat().dash()` exist.

---

## 6. Phased Implementation Roadmap

The implementation will be executed in strict topological dependency order using the monorepo build tool (`./build.sh`):

```
┌─────────────────────────────────────────────────────────────┐
│ Phase 1: Specifications & Metadata                          │
│ - sdkcorez: Add Hazmat field to sdkfuncz.Spec               │
│ - sdkspecz: Mark infer-run, infer-metadata, dash-query       │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│ Phase 2: Go SDK Implementation (`sdkgo`)                    │
│ - Implement sdkgo/client/hazmat.go (*HazmatClient)          │
│ - Update sdkgo/client/client.go (Hazmat(), Infer(), Dash()) │
│ - Add unit tests in sdkgo/client/client_hazmat_unit_test.go │
│ - Update sdkgo/CLIENT_TREE.md & README.md                   │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│ Phase 3: Multi-Language Generator & SDK Parity              │
│ - forgez/forgesdk: Expose Hazmat in SdkModel                │
│ - sdkpy: Expose client.hazmat.infer & client.hazmat.dash    │
│ - sdkweb: Expose services.hazmat().infer() & .dash()        │
│ - forgez/forgesdk/verify.go: Add Hazmat conformance checks  │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│ Phase 4: CLI Tooling (`i6cli`)                              │
│ - Add [HAZMAT] disclaimer in cmdinfer & cmddash help text   │
│ - Add i6 hazmat infer and i6 hazmat dash alias routes       │
│ - Update i6cli/CLIENT_TREE.md                               │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│ Phase 5: Documentation Generation (`forgez/forgedoc`)       │
│ - Update forgedocfunc to render .badge-hazmat & callout     │
│ - Update docs.css with hazard design tokens                 │
│ - Re-generate sdkdocs bundle via forgez doc                 │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│ Phase 6: Full Validation & Test Suite                       │
│ - ./build.sh fmt && ./build.sh lint                         │
│ - ./build.sh verify (conformance checks)                    │
│ - ./build.sh test-unit (all unit tests pass)                │
└─────────────────────────────────────────────────────────────┘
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
- [ ] `sdkgo/client/hazmat.go`: Create `HazmatClient` struct with `Infer()` and `Dash()`.
- [ ] `sdkgo/client/client.go`: Add `func (c *Client) Hazmat() *HazmatClient`; add Hazmat docstrings to `Infer()` and `Dash()`.
- [ ] `sdkgo/client/client_hazmat_unit_test.go`: Add unit tests verifying `cli.Hazmat().Infer()` and `cli.Hazmat().Dash()` return non-nil configured instances.
- [ ] `sdkgo/CLIENT_TREE.md`: Update feature tree to document the Hazmat category.
- [ ] `sdkgo/README.md`: Add Hazmat section with code samples and disclaimer.

### 4. `sdkpy`
- [ ] `sdkpy/src/i6sdkpy/hazmat.py`: Create `Hazmat` class wrapping `_infer()` and `_dash()`.
- [ ] `sdkpy/src/i6sdkpy/services.py`: Expose `@property def hazmat(self) -> Hazmat`.
- [ ] `sdkpy/src/i6sdkpy/__init__.py`: Export `Hazmat` type definition.
- [ ] `sdkpy/tests/test_hazmat.py`: Unit test verifying `client.hazmat.infer` and `client.hazmat.dash`.
- [ ] `sdkpy/CLIENT_TREE.md`: Update feature tree.

### 5. `sdkweb`
- [ ] `sdkweb/src/main/hazmat/hazmat.js`: Create `Hazmat` class wrapping `_infer()` and `_dash()`.
- [ ] `sdkweb/src/main/services/services.js`: Add `hazmat()` method.
- [ ] `sdkweb/src/test/hazmat-test.js`: Add test verifying `services.hazmat().infer()` and `services.hazmat().dash()`.

### 6. `i6cli`
- [ ] `i6cli/internal/cmd/cmdinfer/cmdinfer.go`: Add `[HAZMAT]` banner in `Short` and `Long` help descriptions.
- [ ] `i6cli/internal/cmd/cmddash/cmddash.go`: Add `[HAZMAT]` banner in `Short` and `Long` help descriptions.
- [ ] `i6cli/CLIENT_TREE.md`: Update feature tree.

### 7. `forgez` & `sdkdocs`
- [ ] `forgez/forgesdk/model.go`: Add `Hazmat bool` to `EngineGroupModel` and `SdkFunc`.
- [ ] `forgez/forgesdk/forgesdk.go`: Set `Hazmat = true` on Dash and Infer engine models.
- [ ] `forgez/forgesdk/verify.go`: Add verification checks for `Hazmat` across Go, Python, and Web.
- [ ] `forgez/forgedoc/forgedocfunc/forgedocfunc.go`: Render Hazmat badge and warning callout.
- [ ] `forgez/forgedoc/forgedocnav/forgedocnav.go`: Add Hazmat styling hooks in sidebar and index.
- [ ] `sdkdocs/stzfiles/docs.css`: Add CSS classes for `.badge-hazmat` and `.callout-hazmat`.

---

## 8. Summary of Design Decisions

1. **Explicit Namespace (`client.Hazmat()`) with Ergonomic Root Aliases:**
   Developers calling `client.Hazmat().Infer().Run(...)` are explicitly reminded at the callsite that the API has no backwards compatibility guarantee, preventing accidental production dependencies without awareness.
2. **Preserving Root Accessors with Warnings:**
   Existing code using `cli.Infer()` and `cli.Dash()` continues to compile and work without breaking changes, but IDE autocomplete and godoc immediately display the Hazmat disclaimer.
3. **Legitimate Access in Python without Private Leakage:**
   Python previously hid `_infer` and `_dash`. Exposing `client.hazmat.infer` and `client.hazmat.dash` gives Python developers official, documented access while upholding the policy that stability is not guaranteed.
4. **Rich Documentation with Hazard Guardrails:**
   Full documentation and interactive samples remain accessible on `sdkdocs`, with unmistakable visual callouts ensuring developers integrate with appropriate expectations.
