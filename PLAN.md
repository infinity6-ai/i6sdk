# Architectural Plan: The Grand Unified SDK Funcs Architecture

## Objective
To collapse the entire SDK architecture into exactly two fundamental primitives: **`Apis`** (pure, stateless HTTP endpoints) and **`Funcs`** (stateful, high-level client capabilities). 

By redefining every internal runtime engine (`Infer`, `Dash`, `Ingest`, `Tokens`, `Auth`) as a first-class `Func`, we achieve complete symmetry: 100% of the SDK becomes statically discoverable, CLI-introspectable (`list`, `describe`, `sample`, `call`), and strictly code-generated for Python and Web. The only hand-written component remaining in the SDK user-facing surface will be the root `Sdk` and `SdkConfig`.

```text
sdk.Apis()     <-- Low-level, stateless, server-side HTTP definitions
├── .User()
├── .Dataset()
├── .Ingest()
└── ...

sdk.Funcs()    <-- High-level, stateful, client-side managed capabilities
├── .Auth()        -> .SignIn(), .SignUp(), .SignOut(), .Me()
├── .Tokens()      -> .Access(), .Ingest()
├── .Infer()       -> .Run(), .Metadata()
├── .Dash()        -> .Query()
├── .Ingest()      -> .Upload()
└── .Relevance()   -> .FashionFbtV1(), .FashionDashFunnelV1(), ...
```

---

## Detailed Phases & Granular Steps

### Phase 1: Core Type System & Spec Foundation
- [x] **Step 1.1**: Add `TypClientIngest`, `TypClientAuth`, and `TypClientTokens` to `sdkcorez/sdkfuncz/sdkfuncz.go`.
- [x] **Step 1.2**: Update `sdkspecz.FuncGroup(id)` in `sdkspecz/sdkspecz/apis.go` to map prefixes: `infer-`, `dash-`, `ingest-`, `auth-`, `tokens-` to their respective groups.
- [x] **Step 1.3**: Update `mold/apisgen` group name heuristics so it can automatically generate `InferFuncs`, `DashFuncs`, `IngestFuncs`, `AuthFuncs`, and `TokensFuncs`.
- [x] **Validation Gate 1**: Run `./comp.sh sdkcorez test`, `./comp.sh sdkspecz test`, and `./comp.sh mold test`.

### Phase 2: Local Compute Engine Contracts (`infer` & `dash`)
- [x] **Step 2.1**: Implement `sdkcorez/inferz/inferzrun` (`infer-run`). Run `go generate`.
- [x] **Step 2.2**: Implement `sdkcorez/inferz/inferzmetadata` (`infer-metadata`). Run `go generate`.
- [x] **Step 2.3**: Implement `sdkcorez/dashz/dashzquery` (`dash-query`). Run `go generate`.
- [x] **Step 2.4**: Register the 3 new Funcs in `sdkspecz/sdkspecz/funcs.go` and run `go generate` in `sdkspecz` to emit `InferFuncs` and `DashFuncs` in `sdkfuncs.donotedit.go`.
- [x] **Validation Gate 2**: Run `./comp.sh sdkspecz test` and verify typed `sdk.Funcs().Infer()` and `sdk.Funcs().Dash()` exist.

### Phase 3: I/O & Identity Contracts (`ingest`, `tokens`, `auth`)
- [x] **Step 3.1**: Implement `sdkcorez/ingestz/ingestzupload` (`ingest-upload`). Run `go generate`.
- [x] **Step 3.2**: Implement `sdkcorez/tokenz/tokenzaccess` (`tokens-access`). Run `go generate`.
- [x] **Step 3.3**: Implement `sdkcorez/tokenz/tokenzingest` (`tokens-ingest`). Run `go generate`.
- [x] **Step 3.4**: Implement `sdkcorez/authz/authzsignin` (`auth-sign-in`) and `authzsignout` (`auth-sign-out`). Run `go generate`.
- [x] **Step 3.5**: Implement `sdkcorez/authz/authzsignup` (`auth-sign-up`) and `authzme` (`auth-me`). Run `go generate`.
- [x] **Step 3.6**: Register all 6 in `sdkspecz/sdkspecz/funcs.go` and run `go generate` to emit `IngestFuncs`, `TokensFuncs`, and `AuthFuncs`.
- [x] **Validation Gate 3**: Run `./comp.sh sdkspecz test`.

### Phase 4: Runtime Invoker & Root Forwarding in Go SDK (`sdkgo`)
- [x] **Step 4.1**: In `sdkgo/client/client.go`, update the `sdk.funcs` invoker callback switch statement to handle all 5 execution types (`TypClientInfer`, `TypClientQuery`, `TypClientIngest`, `TypClientAuth`, `TypClientTokens`).
- [x] **Step 4.2**: Wire root convenience methods (`sdk.Infer().Run`, `sdk.Dash().Query`, `sdk.Auth().Me`, etc.) to forward through `sdk.Funcs()`.
- [x] **Step 4.3**: Add unit tests in `sdkgo/client/client_unit_test.go` confirming both direct engine methods and `sdk.Funcs()` calls execute identically.
- [x] **Validation Gate 4**: Run `./comp.sh sdkgo test`.

### Phase 5: Multi-Language Code Generation (`forgepy` & `forgejs`)
- [x] **Step 5.1**: Verify and update `forgepygranular` to generate granular Python files for all new func groups.
- [x] **Step 5.2**: Verify and update `forgejsgranular` to generate granular JS files for all new func groups.
- [x] **Step 5.3**: Run `./comp.sh forgez run py` and verify with `./comp.sh sdkpy test`.
- [x] **Step 5.4**: Run `./comp.sh forgez run js` and verify with `./comp.sh sdkweb test`.
- [x] **Validation Gate 5**: All 70 Python unit tests and Web browser tests pass 100%.

### Phase 6: CLI Universal Integration & Simplification (`i6cli`)
- [x] **Step 6.1**: Verify `i6 funcs list`, `describe`, `sample`, and `call` for all new groups (`infer/*`, `dash/*`, `ingest/*`, `auth/*`, `tokens/*`).
- [x] **Step 6.2**: Add CLI integration tests in `i6cli/internal/cmd/cmdfuncs/` covering the new groups.
- [x] **Step 6.3**: Connect legacy CLI top-level commands (`i6 auth login`, `i6 infer run`, etc.) to delegate through the generic `funcs call` dispatcher.
- [x] **Validation Gate 6**: Run `./comp.sh i6cli test`.

### Phase 7: Full Monorepo Conformance & Documentation
- [x] **Step 7.1**: Update `mold verify` conformance gate to assert the unified architecture across Go, Python, and Web.
- [x] **Step 7.2**: Update `README.md` and `PLAN.md` reflecting the completion of the unified two-pillar (`Apis` / `Funcs`) model.
- [x] **Step 7.3**: Run `./build.sh test` and `./build.sh verify` across all 14 monorepo components.
- [x] **Validation Gate 7**: `./build.sh test` and `./build.sh verify` exit 0 with 100% green tests.

---

## Final Architecture Status: COMPLETE (100%)
- **Two Pillars**: `Apis()` (stateless HTTP RPC) + `Funcs()` (stateful capability execution) across Go, Python, Web, and CLI.
- **Languages**: Full 1:1 granular code generation and native runtime execution across Go, Python, and TypeScript/Browser.
- **Monorepo**: All 14 components compiling cleanly with zero warnings, zero errors, and 100% passing tests.
