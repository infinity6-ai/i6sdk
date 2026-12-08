# JS SDK Split Plan

Split the generated web SDK code (`sdkweb/src/main/sdkapis/`) into one file per API and one file per SDK function, the same layout the Python SDK already uses.

## Current state

- `forgejsbundle.WriteDir` calls `forgejsgranular.Generate`, which writes two things:
  - `sdkapis.js`: one ~8000-line file built by `forgejsapi.Write` and `forgejssdkfunc.Write`. This is the only file the SDK imports (`index.js:8`, `services/services.js:9`).
  - Per-endpoint files (`apis/<group>/<name>.js`, `sdkfuncs/<group>/<name>.js`, `types/`, `config.js`). Nothing imports them. They come from a second, separate code path in `forgejsgranular`, and that code is wrong:
    - path params (`{dataset}`) are not replaced
    - `servUrls`, `labels` (`token_types`) and `sinkable` are dropped
    - it calls `invoker.invoke` instead of `invokeResult`
    - there are no JSDoc types
    - method names differ from `MethodName`, which the docs snippets use
    - there are no flat methods on `Apis` / `SdkFuncs`
- `WriteDir` never cleans the output folder. Files from old names stay (for example `createStore.js` next to newer files).
- `tsc` and esbuild compile everything under `src/main`, so these dead and stale files end up in `dist/types`, in `i6sdkweb.d.ts` (classes like `DatasetApis` are declared twice) and in `dist/module`.

## Goals

1. One file per API and per SDK function, generated from the same code that writes `sdkapis.js` today, so behaviour stays exactly the same.
2. One code path. Delete the duplicate writers in `forgejsgranular`.
3. No changes for SDK users: the same classes, method names, flat methods, `samples`, signatures and `.d.ts` types.
4. A clean output folder after every generate.

## Layout

```
sdkapis/
  index.js                entry file: re-exports config.js, apis/ and sdkfuncs/
  config.js               config presets + engine option typedefs
  wrap.js                 _wrapCallable helper
  types/index.js          all request/response typedefs
  apis/index.js           Apis, ApiSamples (flat methods delegate to endpoint files), re-exports groups
  apis/<group>/index.js   <Group>Apis, <Group>ApiSamples
  apis/<group>/<name>.js  export call(services, req, opts), then export sample()
  sdkfuncs/...            same shape: SdkFuncs, FuncSamples, <Group>Funcs, <Group>FuncSamples
```

- `<name>` is `forgejsapi.MethodName` / `forgejssdkfunc.MethodName`, so the file name is the method name.
- Each endpoint file exports `call` and `sample`, the same shape as the Python modules. Group files import them with `import * as createStore from "./createStore.js"`.
- Class methods keep their full JSDoc and become one-line delegations, for example `async createStore(req, opts) { return createStore.call(this._services, req, opts); }`.
- Infer functions keep their `(req, selectResults, opts)` signature.
- `index.js` has the same exports the old `sdkapis.js` had. `src/main/index.js` and `services/services.js` import it.
- `mold/moldsdk/verify.go` checks the config presets and engine option typedefs in `config.js`, the same way it checks `config.py` for Python, and checks that `index.js` re-exports `config.js`.

## Design

### Writers (`forgejsapi`, `forgejssdkfunc`)

- `writeApiDeclWithName` / `writeFuncDeclWithName` produce the endpoint `call` function body (`services.` instead of `this._services.`), and the JSDoc moves to a small helper that both the endpoint file and the class method use.
- New `WriteFiles(ctx, items) map[string]string` in each package returns the endpoint files, group `index.js` files and the root `index.js`.
- `Write` / `WriteV2` (single string) are removed. The unit tests move to `WriteFiles`.
- `WriteModuleTypedefs` takes the relative path to `src/main`, because `types/index.js` is one folder deeper than the old `sdkapis.js`.

### JSDoc type references

- Relative `import(...)` paths in JSDoc (`../invoker/invoker.js`, `../services/services.js`) are written for the depth of each file.
- `types/index.js` stays a script file with no imports or exports, so `tsc` treats its typedefs as global and endpoint files can use names like `apiDatasetCreateStoreReq` directly.
- Every generated file that uses the typedefs starts with `import "../../types/index.js";` (or `../types/` at the root). `tsc` keeps this import in the `.d.ts`, so code that loads only `sdkapis.d.ts` still finds the types. Without it the types turn into `any`. At runtime the file is empty.

### Output cleanup (`forgejsbundle.WriteDir`)

- Before writing, delete `apis/`, `sdkfuncs/`, `types/` and the known generated files (`index.js`, `config.js`, `wrap.js`, and `sdkapis.js` from older generators) in the output folder. Only these paths are deleted, never the whole folder, because the folder comes from the `--out` flag.

## Steps

1. Baseline and equivalence harness. Save the current `sdkapis.js` and `i6sdkweb.d.ts`. Write a node script that loads the old `sdkapis.js` and the new one with a stub `Services` that records every `invokeResult`, `infer`, `dash`, `ingest`, `tokens` and `auth` call. The script calls every group method, flat method and sample on both and deep-compares the results and method names.
2. `forgejsapi.WriteFiles`: endpoint files, group indexes and `apis/index.js`. Update the unit tests.
3. `forgejssdkfunc.WriteFiles`: same for functions. Update the unit tests.
4. `forgejsgranular.Generate`: write `types/typedefs.js`, `wrap.js` and the thin `sdkapis.js`. Delete the duplicate writers and `config.js`. (Python parity step 1 later renamed these to `types/index.js`, `index.js` and `config.js`.)
5. `forgejsbundle.WriteDir`: clean the output folder first. Update its unit test.
6. Regenerate and verify: run the harness, diff the old and new `.d.ts` signatures (nothing should turn into `any`), `go test` the forgez unit tests, and run `./build.sh test` and `./build.sh bundle` in sdkweb.

## Result

- The ~8000-line `sdkapis.js` is replaced by `index.js` (three re-exports) and `config.js` (presets and engine options). There are 89 generated files in total.
- Runtime equivalence: all 142 calls and samples (group, flat, samples) behave the same as the old generator on the same specs.
- One addition: `DummyApis` / `DummyApiSamples` are now exported. The old generator used a hardcoded export list that left out the `dummy` group, even though `Apis.dummy` used it.
- `.d.ts`: every API and function method keeps its request/response types. The only `any` members are the `samples` and group properties typed by `_wrapCallable`, the same as before.
- `i6sdkweb.d.ts` no longer declares the group classes twice (the old dead files did).
- forgez unit tests, `mold` verify test, `sdkweb ./build.sh test` (with `TestWebSdk`) and `./build.sh bundle` pass.

## Published types (`package.json` `types`)

`build.sh` builds `bundle/i6sdkweb.d.ts` by `cat`-ing every `.d.ts`. That file never worked, before or after the split: the relative imports inside it cannot be resolved in one flat file, so everything under `sdk.apis()` and `sdk.funcs()` is `any`. Only `Sdk` itself is typed. `tsc` reports 84 errors on it on main and 501 after the split, with the same result for users.

`dts-bundle-generator` cannot replace the `cat`: sdkweb uses TypeScript 7 (the native compiler), which has no JS API for it to load.

Done:
- `package.json` `types` points at `dist/types/index.d.ts`. The per-file declarations resolve: flat API methods and SDK functions keep their request/response types, and wrong arguments or unknown methods are errors.
- `README.md` describes `types/` as the typed entry and says that `bundle/i6sdkweb.d.ts` resolves `apis()` / `funcs()` to `any`.
- `bundle/i6sdkweb.d.ts` is still built and published.

Group calls (`sdk.apis().dataset().x()`) stay `any`, as before: the group properties are typed through `_wrapCallable`. Not changed.

## Python parity

The JS split mirrors the Python layout in intent. File by file, these differences remain:

| Python (`sdkapis/`) | JS (`sdkapis/`) | Note |
|---|---|---|
| `__init__.py` (entry) | `index.js` | `index.js` is the JS equivalent of `__init__.py` |
| `config.py` | `config.js` | `verify.go` checks both the same way |
| `types/__init__.py` | `types/index.js` | |
| `apis/__init__.py` | `apis/index.js` | |
| `apis/<group>/__init__.py` | `apis/<group>/index.js` | |
| `apis/<group>/<name>.py`: `call`, then `sample` | `<name>.js`: `call`, then `sample` | |
| `sdk.py` (re-exports `Sdk`) | none | `Sdk` lives in `src/main/index.js`; a re-export here would be a circular import |
| none (classes are callable with `__call__`) | `wrap.js` | JS has no `__call__` |

Differences that come from each SDK's public API (they stay):
- File names follow each SDK's method names: `store_create.py` / `storeCreate.js`, `me.py` / `meV1.js`.
- API `call` takes `invoker` in Python and `services` in JS, because the JS body reads `services.config().servUrls`.

Problems on the Python side (JS does not copy them):
- `apis/__init__.py` (3630 lines) and `sdkfuncs/__init__.py` (1181 lines) still hold the whole implementation inline. They never import the group packages or the per-endpoint modules, so those modules are generated but unused, which is the same state JS was in before this change.
- Files from old names are never removed (`create_store.py` next to `store_create.py`).
- The typedefs are written three times (`types.py`, `types/__init__.py`, `types/base.py`).
- `apis.py`, `sdkfuncs.py` and `types.py` can never be imported, because the folders with the same names win, and `apis.py` imports itself.

### Steps

1. Done. JS: rename `sdkapis.js` to `index.js`, move the config to `config.js`, rename `types/typedefs.js` to `types/index.js`, and write `call` before `sample`. Update `src/main/index.js`, `services/services.js`, `cmd_unit_test.sh`, the `generate --out` default, the `verify.go` web checks, `README.md` and `FEATURES_TABLE.md`. The equivalence harness, the `.d.ts` probes, the forgez unit tests, the `mold` verify test, `./build.sh test` and `./build.sh bundle` give the same results as before.
2. Not in this branch (JS only). Python: the root `apis/__init__.py` and `sdkfuncs/__init__.py` import the group packages and delegate, as JS does now. Check the behaviour stays the same with a Python harness like the JS one.
3. Not in this branch (JS only). Python: clean the output folder before writing, write the typedefs once, and stop writing `apis.py`, `sdkfuncs.py` and `types.py`.

## Not in scope

- Anything in the Python SDK, including Python parity steps 2 and 3. This branch is only for JS.

## Found while testing

Fixed:
- `apiUserConfSettingsGetReq` was used but never defined. `writeSampleDoc` (`forgejsapi`) wrote `@returns {<Api>Req}` for APIs with no request fields, which get no Req typedef. It now writes `@returns {{}}` for them.
- `src/main/index.js` used `I6SdkConfig`, which is not defined. `config()` and `setConfig()` now use `SdkConfig`, and the README too.
- `config.js` declared `DashQueryOptions` twice. `forgejssdk.WriteConfig` now writes each engine options typedef once.

- 25 class fields were implicit `any` in the `.d.ts`. TypeScript 7 drops `@private` and `@type` from a JSDoc on a constructor assignment (`this._services = services`), but keeps them on a class field. The `@private` / `@type` JSDoc now sits on a class field declared above the constructor, and the constructor only assigns it. The generators write it with `writeServicesField` (`forgejsapi`, `forgejssdkfunc`); the hand-written classes are `Sdk`, `Auth`, `Dash`, `Infer`, `Ingest`, `Invoker`, `Services` and `Tokens`. The `.d.ts` now has `private _services;`, so the fields stay hidden from users.
- 3 `#private` methods (`Infer.#sendRecEvent`, `Ingest.#getUrl`, `Ingest.#put`) also had `@private` in their JSDoc, which TypeScript 7 emits as the invalid `private #x`. The redundant `@private` line is removed.

`tsc` on `dist/types/index.d.ts` now reports no errors.

Unit tests: `forgejsapi` checks the sample type with and without request fields and the `_services` class field; `forgejssdkfunc` checks the `_services` class field; the new `forgejssdk_unit_test.go` checks that a shared options type is written once. Each test fails on the generator code from before the fix.

## Open decisions

- Per-endpoint files (matches Python) instead of one file per group.
- Endpoint function takes `services` as its first argument (instead of being bound with `this`).
- Typedefs stay global (script file, imported for side effect) instead of each file importing every type it uses by name. This puts the typedef names in the global type scope for TypeScript users.
