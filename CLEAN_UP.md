# Monorepo Architecture Cleanup: Complete Retirement of `sdkfuncz.Func` (`CLEAN_UP.md`)

This document outlines the rationale, architectural impact, execution plan, and file-by-file checklist for completely retiring the legacy `sdkfuncz.Func` abstraction and its 8 remaining phantom implementations across the Infinity6 monorepo.

---

## 1. Executive Summary & Objective

### The Problem
Early in the monorepo's history, `sdkfuncz.Func` was created as a universal RPC abstraction intended to wrap every client action in a generic Go struct with `Req.Input` and `Resp.Output`.

As the SDKs matured, this model was replaced by:
1. **Hand-Written Native Engines:** SDKs built high-level, ergonomic engines (`auth.Client`, `tokens.Manager`, `ingest.Client`) that execute complex flows (e.g. PKCE challenges, token storage, multipart chunking) directly against REST APIs.
2. **Specialized Product Contracts:** High-level domain workflows split off into dedicated contracts with rich pipeline schemas (`dashfuncz.DashFunc` for SQLite dashboards and `inferfuncz.InferFunc` for ML recommendations).

Today, **zero SDKs (`sdkgo`, `sdkpy`, `sdkweb`) and zero CLI tools (`i6cli`) execute any `sdkfuncz.Func` at runtime**. The remaining 8 functions (`authz*`, `tokenz*`, `ingestz*`) are phantom artifacts that:
- Clutter `sdkcorez` and `sdkspecz`.
- Force generators (`forgepy`, `forgejs`, `forgesdk`) to maintain exclusion filter workarounds (`if grp == "auth" || grp == "tokens" ... continue`).
- Generate misleading reference docs on `sdkdocs` for non-existent RPC endpoints.

### The Objective
Delete the `sdkfuncz.Func` layer and its 8 phantom implementations, leaving the monorepo governed by **3 clean, unambiguous architectural tiers**:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ TARGET ARCHITECTURE (3 Clean Tiers)                                                    │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 1. REST APIs (apis.* via apispecz.Api)                                                 │
│    51 microservices: user, dataset, ingest, pipe, and tf                               │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 2. Product Workflows (product.* via DashFunc / InferFunc)                              │
│    Strongly-typed business workflows: relevance.fashion_fbt_v1, fashion_dash_funnel...  │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 3. Client Engines (Hand-written & Lowlevel)                                            │
│    • Stable: auth (PKCE login), tokens (Manager), ingest (chunked lake upload)         │
│    • Lowlevel: infer, dash, downloader, cache                                          │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Audit of Phantom Implementations Being Deleted

| Package Path | Function ID | Category | Status |
| :--- | :--- | :--- | :--- |
| `sdkcorez/authz/authzme/` | `auth-me` | Auth | **Phantom** (Handled natively by `sdkgo/auth.Client.Me`) |
| `sdkcorez/authz/authzsignin/` | `auth-sign-in` | Auth | **Phantom** (Handled natively by `sdkgo/auth.Client.SignIn`) |
| `sdkcorez/authz/authzsignout/` | `auth-sign-out` | Auth | **Phantom** (Handled natively by `sdkgo/auth.Client.SignOut`) |
| `sdkcorez/authz/authzsignup/` | `auth-sign-up` | Auth | **Phantom** (Handled natively by `sdkgo/auth.Client.SignUp`) |
| `sdkcorez/tokenz/tokenzaccess/` | `tokens-access` | Tokens | **Phantom** (Handled natively by `sdkgo/tokens.Manager`) |
| `sdkcorez/tokenz/tokenzingest/` | `tokens-ingest` | Tokens | **Phantom** (Handled natively by `sdkgo/tokens.Manager`) |
| `sdkcorez/tokenz/tokenzregister/` | `tokens-register` | Tokens | **Phantom** (Handled natively by `sdkgo/tokens.Manager`) |
| `sdkcorez/ingestz/ingestzupload/` | `ingest-upload` | Ingest | **Phantom** (Handled natively by `sdkgo/ingest.Client.Upload`) |
| `sdkcorez/sdkfuncz/` | &mdash; | Core Interface | **Obsolete** (Replaced by `dashfuncz` and `inferfuncz`) |
| `sdkspecz/sdkspecz/sdkfuncs.go` | &mdash; | Registry | **Obsolete** |

---

## 3. Component Impact Analysis

### A. `sdkcorez`
1. **Delete 3 Parent Directories**:
   - `sdkcorez/authz/` (4 packages)
   - `sdkcorez/tokenz/` (3 packages)
   - `sdkcorez/ingestz/` (1 package)
2. **Relocate `Typ` Constants**:
   - `TypClientQuery` and `TypClientInfer` move to `sdkcorez/sdkfunc/` (or into `dashfuncz` / `inferfuncz`).
   - Obsolete constants `TypClientIngest`, `TypClientAuth`, and `TypClientTokens` are removed.
3. **Delete `sdkcorez/sdkfuncz/`**:
   - Removes `Func` interface, `DataRefs`, `Spec`, and `UnimplementedFunc`.

### B. `sdkspecz`
1. **Delete `sdkspecz/sdkspecz/sdkfuncs.go` & `sdkfuncs_unit_test.go`**:
   - `sdkspecz` no longer maintains a generic `Funcs()` registry.
   - Retains `Apis()`, `AllDashFuncs()`, `AllInferFuncs()`, and `Config()`.
2. **Update `sdkspecz/sdkspecz/sample.go`**:
   - Remove the `case sdkfuncz.Func` branch from `SampleFrom()`.

### C. `forgez` (Generators)
1. **Delete Obsolete Generator Packages**:
   - `forgez/forgejs/forgejssdkfunc/`: Deleted (specialized generators `forgedash` and `forgeinfer` already handle product funcs).
   - `forgez/forgepy/forgepysdkfunc/`: Deleted.
2. **Simplify `forgesdkfunc`**:
   - Retain `SdkFunc` AST model (used to represent parsed `DashFunc` and `InferFunc`).
   - Remove `ParseSdkFunc` and `ParseSdkFuncs(ctx, funcs []sdkfuncz.Func)`.
   - Retain `ParseDashFunc` and `ParseInferFunc`.
3. **Clean Up Bundlers & Models**:
   - `forgez/forgesdk/forgesdk.go`: Remove the dead "Generic sdkfunc workflow functions" loop.
   - `forgez/forgepy/forgepybundle/forgepybundle.go`: Remove the dead loop and hardcoded group skip filter.
   - `forgez/forgejs/forgejsbundle/forgejsbundle.go`: Remove the dead loop and hardcoded group skip filter.
4. **Documentation Generator (`cmdforgez` & `sdkdocs`)**:
   - Update `cmdforgez.go` doc command to index real product domain workflows (`AllDashFuncs` + `AllInferFuncs`) instead of phantom platform funcs.
   - Cleans up `sdkdocs` so it documents what users actually integrate with.

### D. `i6cli`, `sdkgo`, `sdkpy`, `sdkweb`
- **Zero runtime impact.** None of the SDKs or CLI commands import or invoke these phantom packages.
- Minor import update in `i6cli/internal/clifuncs/clifuncs.go` to reference `TypClientQuery` / `TypClientInfer` from their new location in `sdkcorez/sdkfunc/`.

---

## 4. Phased Execution Roadmap

```
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 1: sdkcorez Pruning                                              │
│ • Relocate TypClientQuery and TypClientInfer to sdkfunc/               │
│ • Delete sdkcorez/authz/, sdkcorez/tokenz/, sdkcorez/ingestz/          │
│ • Delete sdkcorez/sdkfuncz/                                            │
│ • Update schemagen/schema_func.go to focus on DashFunc & InferFunc     │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 2: sdkspecz Pruning                                              │
│ • Delete sdkspecz/sdkspecz/sdkfuncs.go & sdkfuncs_unit_test.go         │
│ • Remove sdkfuncz.Func branch in sdkspecz/sdkspecz/sample.go           │
│ • Validate sdkspecz: ./build.sh comp sdkspecz test                     │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 3: i6cli & sdkgo Touch-ups                                       │
│ • Update i6cli/internal/clifuncs/clifuncs.go to new Typ import path    │
│ • Validate i6cli: ./build.sh comp i6cli test                           │
│ • Validate sdkgo: ./build.sh comp sdkgo test                           │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 4: forgez Generator Cleanup                                      │
│ • Delete forgez/forgejs/forgejssdkfunc/ & forgepy/forgepysdkfunc/      │
│ • Remove ParseSdkFunc & ParseSdkFuncs from forgesdkfunc.go             │
│ • Prune dead loops from forgesdk.go, forgepybundle.go, forgejsbundle.go│
│ • Update cmdforgez.go to feed DashFuncs & InferFuncs to doc generator  │
│ • Validate forgez: ./build.sh comp forgez test                         │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────┐
│ Phase 5: Monorepo Verification & Complete Test Suite                   │
│ • ./build.sh fmt && ./build.sh lint                                    │
│ • ./build.sh verify                                                    │
│ • ./build.sh test-unit (all 14 components pass green)                  │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 5. Concrete File Modification Checklist

### 1. `sdkcorez`
- [x] `sdkcorez/sdkfunc/sdkfunckindz/sdkfunckindz.go`: Create lightweight package for `Typ` (`TypClientQuery`, `TypClientInfer`).
- [x] `sdkcorez/sdkfunc/dashfuncz/dashfuncz.go` & `inferfuncz/inferfuncz.go`: Verified independent of `sdkfuncz`.
- [x] `sdkcorez/authz/`: Delete entire directory (`authzme`, `authzsignin`, `authzsignout`, `authzsignup`).
- [x] `sdkcorez/tokenz/`: Delete entire directory (`tokenzaccess`, `tokenzingest`, `tokenzregister`).
- [x] `sdkcorez/ingestz/`: Delete entire directory (`ingestzupload`).
- [x] `sdkcorez/sdkfuncz/`: Delete entire directory.
- [x] `sdkcorez/schemagen/schema_func.go`: Clean up unused `sdkfuncz.Func` generator branches.
- [x] Run `./build.sh comp sdkcorez test`.

### 2. `sdkspecz`
- [x] `sdkspecz/sdkspecz/sdkfuncs.go`: Delete file.
- [x] `sdkspecz/sdkspecz/sdkfuncs_unit_test.go`: Delete file.
- [x] `sdkspecz/sdkspecz/sample.go`: Remove `case sdkfuncz.Func` branch.
- [x] Run `./build.sh comp sdkspecz test`.

### 3. `i6cli`
- [x] `i6cli/internal/clifuncs/clifuncs.go`: Replaced `sdkfuncz` constants with string literals `"client_query"` and `"client_infer"`.
- [x] `i6cli/internal/cmd/cmddash/cmdquery/cmdquery.go`: Removed dead fallback to `sdkspecz.Funcs()`.
- [x] Run `./build.sh comp i6cli test`.

### 4. `forgez`
- [x] `forgez/forgesdkfunc/forgesdkfunc.go`: Removed `ParseSdkFunc` and `ParseSdkFuncs`; defined `Typ` locally.
- [x] `forgez/forgesdkfunc/forgesdkfunc_unit_test.go`: Removed `sdkfuncz.Func` test cases.
- [x] `forgez/forgejs/forgejssdkfunc/`: Cleaned of `sdkfuncz` and simplified to product Dash/Infer calls.
- [x] `forgez/forgepy/forgepysdkfunc/`: Cleaned of `sdkfuncz` and simplified to product Dash/Infer calls.
- [x] `forgez/forgesdk/forgesdk.go`: Removed generic `sdkfuncs` loop.
- [x] `forgez/forgepy/forgepybundle/forgepybundle.go`: Removed generic `sdkfuncs` loop.
- [x] `forgez/forgejs/forgejsbundle/forgejsbundle.go`: Removed generic `sdkfuncs` loop.
- [x] `forgez/cmdforgez/cmdforgez.go`: Fed `AllDashFuncs()` and `AllInferFuncs()` into documentation and python SDK generators.
- [x] `forgez/forgesample/forgesample.go`: Removed `case sdkfuncz.Func` branch and `SampleFromFunc`.
- [x] Run `./build.sh comp forgez test`.

### 5. Final Monorepo Validation
- [ ] `./build.sh fmt && ./build.sh lint`
- [ ] `./build.sh verify`
- [ ] `./build.sh test-unit`
