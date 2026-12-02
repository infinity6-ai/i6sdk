# Pre-Production SDK Cleanup & Simplification TODOs

Checklist of cleanup tasks to eliminate legacy aliases, redundant overloads, dual-casing fallbacks, and deprecated pre-release artifacts before entering production.

---

## Category 1: Drop CamelCase Method Aliases & Built-in Shadowing in Python (`sdkpy`)

- [x] **Drop `forgepy` camelCase method alias generator**
  - `forgez/forgepy/forgepyapi/forgepyapi.go`: Remove generation of `%s = %s` camelCase aliases in `Apis` class.
  - `forgez/forgepy/forgepysdkfunc/forgepysdkfunc.go`: Remove generation of `%s = %s` camelCase aliases in `SdkFuncs` class.
- [x] **Regenerate `sdkpy` APIs and SdkFuncs**
  - `sdkpy/src/i6sdkpy/sdkapis/apis.py`: Re-generate to strip ~43 redundant camelCase method aliases.
  - `sdkpy/src/i6sdkpy/sdkapis/sdkfuncs.py`: Re-generate to strip redundant camelCase SdkFunc method aliases.
- [x] **Remove manual camelCase method aliases in Python service classes**
  - `sdkpy/src/i6sdkpy/services.py`: Remove `setConfig = set_config`.
  - `sdkpy/src/i6sdkpy/ingest/ingest.py`: Remove `getUrl = get_url`.
  - `sdkpy/src/i6sdkpy/infer/infer.py`: Remove `selectResults = select_results`.
- [x] **Remove built-in shadowing alias in `bitmapz.py`**
  - `sdkpy/src/i6sdkpy/internal/bitmapz.py`: Remove `set = set_bits` to avoid shadowing Python's built-in `set` type.
- [x] **Update tests & documentation**
  - `sdkpy/tests/test_apis.py`: Remove test assertions expecting camelCase method aliases.
  - `FEATURES_TABLE.md`: Update documentation to reflect pure `snake_case` in `sdkpy`.

---

## Category 2: Standardize Parameter Casing & Drop Dual-Lookup Fallbacks

- [x] **Python (`sdkpy`): Enforce canonical `snake_case` options**
  - `sdkpy/src/i6sdkpy/infer/infer.py`: Drop camelCase option lookups (`sessionId`, `userId`, `modelName`, `sqliteUrl`, `serviceOptions`, `selectResults`, `recId`, `modelVersion`). Keep strictly canonical `snake_case`.
  - `sdkpy/src/i6sdkpy/invoker.py`: Remove `bearerToken` fallback; retain only `bearer_token`.
  - `sdkpy/src/i6sdkpy/ingest/ingest.py`: Remove `onProgress` (keep `on_progress`) and `signal` (keep `cancel_event`) in `upload()`.
  - `sdkpy/src/i6sdkpy/tokens/tokens.py`: Remove `private_key` (keep `priv_key`) and `sub` (keep `user_id`).
- [x] **Go (`sdkgo`): Standardize partition key on `"store_id"`**
  - `sdkgo/dash/dash.go`: Remove fallback to `opts.Partitions["storeId"]`; standardize strictly on `"store_id"`.
  - `sdkgo/infer/infer.go`: Remove fallback to `partitions["storeId"]`; standardize strictly on `"store_id"`.
- [x] **Web (`sdkweb`): Enforce canonical configuration & option keys**
  - `sdkweb/src/main/index.js`: Remove `partition` alias in `WarmupModelOptions`; retain `partitions`.
  - `sdkweb/src/main/invoker/invoker.js`: Remove `config.fetch` fallback; retain `config.fetcher`.
  - `sdkweb/src/main/tokens/tokens.js`: Remove `config.localStorage` fallback; retain `config.storage`.
  - `sdkweb/src/main/auth/auth.js`: Remove `config.storageSession` fallback; retain `config.sessionStorage`.

---

## Category 3: Clean Up Class, Type, and Model Aliases

- [x] **Go (`sdkcorez`): Drop unused request signing type aliases**
  - `sdkcorez/reqsign/reqsign.go`: Remove unused `BuildRequestSignatureData` and `BuildRequestSignatureOptions`.
- [x] **Python (`sdkpy`): Drop legacy storage & input aliases**
  - `sdkpy/src/i6sdkpy/tokens/storage.py`: Remove `FileTokenStorage = SqliteTokenStorage`.
  - `sdkpy/src/i6sdkpy/tokens/__init__.py` and `sdkpy/src/i6sdkpy/__init__.py`: Remove `FileTokenStorage` from exports.
  - `sdkpy/src/i6sdkpy/ingest/ingest.py`: Remove `StreamInput = StreamItem`.
- [x] **Python (`sdkpy`): Standardize `I6Client` naming**
  - `sdkpy/src/i6sdkpy/services.py`: Rename class `Services` directly to `I6Client` (aligning with Go's `I6Client` and Web's `I6Sdk`).
  - `sdkpy/src/i6sdkpy/__init__.py`: Export `I6Client` directly.

---

## Category 4: Eliminate 1-Line Functional Wrappers & Redundant Prefixing

- [x] **Go (`sdkcorez/grants`): Remove 1-line wrapper and stuttering constants**
  - `sdkcorez/grants/grants.go`: Remove `AllGrants()` (keep `All()`).
  - `sdkcorez/grants/grants.go`: Remove `GrantSystem`, `GrantAdmin`, `GrantWrite`, `GrantRead` (keep `System`, `Admin`, `Write`, `Read`).
  - `sdkcorez/grants/grants_unit_test.go`: Update unit tests to verify canonical constants (`System`, `Admin`, etc.).
- [x] **Python (`sdkpy/grants.py`): Enforce PEP 8 uppercase enum constants**
  - `sdkpy/src/i6sdkpy/grants.py`: Remove TitleCase aliases (`System`, `Admin`, `Write`, `Read`, `All`); retain canonical `SYSTEM`, `ADMIN`, `WRITE`, `READ`, `ALL`.
  - `sdkpy/tests/`: Update any test references relying on TitleCase `Grants`.

---

## Category 5: Purge Deprecated Legacy Storage Keys & Obsolete Fields

- [x] **Go (`sdkgo`): Drop deprecated monolithic token storage keys**
  - `sdkgo/tokens/tokens.go`: Remove `DatasetTokensKey` and `DatasetRefreshTokensKey`.
- [x] **Python (`sdkpy`): Drop deprecated monolithic token storage keys**
  - `sdkpy/src/i6sdkpy/tokens/tokens.py`: Remove `DATASET_TOKENS_KEY` and `DATASET_REFRESH_TOKENS_KEY`.
- [x] **Web (`sdkweb`): Remove legacy JWT user fields in documentation & types**
  - `sdkweb/src/main/auth/auth.js`: Remove deprecated legacy fields `sub`, `display`, and `email` from `AuthPayload` typedef.

---

## Category 6: Support `JsonTyp` in Typedefs/Mold & Fix `grants` in `Sample()`

### Phase 1: `gox` (`../gox`) - Schema AST & Mold `JsonTyp` Support
- [x] **Define `JsonTyp` constants and extend `Tuple` struct**
  - `../gox/schemaz/typeastz/typeastz_typs.go`: Define canonical constants `JsonTypString = "string"`, `JsonTypNumber = "number"`, `JsonTypBoolean = "boolean"`, `JsonTypArray = "array"`, `JsonTypObject = "object"`, `JsonTypUnknown = "unknown"`.
  - `../gox/schemaz/typeastz/typeastz_typedefs.go`: Add `JsonTyp string json:"json_typ,omitempty"` to `Tuple`.
  - `../gox/schemaz/typeastz/typeastz_typs.go`: Update `BasicTypes()` (`typTime` with `JsonTypString`, `typFileStat` with `JsonTypObject` and property `JsonTyp`s).
- [x] **Populate `JsonTyp` across `schemamold` parsing stages**
  - `../gox/schemaz/schemamold/schemamold_any.go`: Assign `JsonTyp` in `ParseAny` for numbers (`JsonTypNumber`), strings (`JsonTypString`), booleans (`JsonTypBoolean`), slices/arrays (`JsonTypArray`), and maps/structs (`JsonTypObject`).
  - `../gox/schemaz/schemamold/schemamold_custom.go`: In `Resolve()`, if custom type does not specify `JsonTyp`, automatically infer it from underlying Go `reflect.Kind()` (e.g. `uint8` -> `JsonTypNumber`).
  - `../gox/schemaz/schemamold/schemamold_object.go`: Propagate `JsonTyp` from child schemas (`s.Head.JsonTyp`) into property `Tuple`s.
  - `../gox/schemaz/schemamold/schemamold_array.go`: Set `JsonTyp: typeastz.JsonTypArray` on array typedefs.
  - `../gox/schemaz/schemamold/schemamold_known.go`: Propagate `JsonTyp` for registered known types.
- [x] **Propagate `JsonTyp` in Route & API Spec parsing**
  - `../gox/routez/apispecz/apispecz.go`: Ensure `JsonTyp` is preserved when copying tuples into `reqTypedef` and `respTypedef` (`params`, `query`, `headers`, `payload`).
- [x] **Unit testing in `gox`**
  - `../gox/schemaz/typeastz/typeastz_typedefs_unit_test.go`: Verify `JsonTyp` serialization and handling.
  - `../gox/schemaz/schemamold/schemamold_unit_test.go`: Test `JsonTyp` assignment for primitive, custom, and nested types.
  - `../gox/routez/apispecz/apispecz_unit_test.go`: Assert `JsonTyp` presence on API request/response tuples.

### Phase 2: `i6sdk` - Custom Types & SdkFunc Mold Support
- [x] **Set `JsonTyp` in foundational domain types**
  - `sdkcorez/grants/grants.go`: Update `Grant.JSTypedef()` to set `JsonTyp: typeastz.JsonTypNumber` (or `"number"`) on `ref.Head` and `def.Head`.
  - `sdkcorez/grants/grants_unit_test.go`: Update assertions to check `JsonTyp == "number"`.
- [x] **Preserve `JsonTyp` in `moldsdkfunc`**
  - `mold/moldsdkfunc/moldsdkfunc.go`: Ensure `JsonTyp` is preserved across SdkFunc input, partition, and output tuples.
  - `mold/moldsdkfunc/moldsdkfunc_unit_test.go`: Add assertion verifying `JsonTyp` on SdkFunc tuples.

### Phase 3: `i6sdk` - Sample Generator & SDK Regeneration
- [x] **Update `forgesample` to utilize `JsonTyp`**
  - `forgez/forgesample/forgesample.go`: In `SampleFromType` / `SampleFromTypedef`, check `JsonTyp` before falling back to type string guessing:
    - `JsonTypNumber`: return `0`
    - `JsonTypString`: return `""`
    - `JsonTypBoolean`: return `false`
    - `JsonTypArray`: recurse into array element type
    - `JsonTypObject`: recurse into properties or record map
- [x] **Update unit tests & regenerate SDK APIs**
  - `forgez/forgesample/forgesample_unit_test.go`: Update `TestUnitSampleFromApiComplex` to expect `"grants": 0` instead of `"grants": ""`.
  - Regenerate SDK artifacts for JS (`sdkweb`) and Python (`sdkpy`).
  - Verify `sdkweb/src/main/sdkapis/sdkapis.js` generates `"grants": 0` and `"subgrants": 0`.
  - Verify `sdkpy/src/i6sdkpy/sdkapis/apis.py` generates `"grants": 0` and `"subgrants": 0`.
- [x] **End-to-end verification**
  - Run tests in `../gox` (`go test ./...`).
  - Run tests in `i6sdk` (`./build.sh test` or `./comp.sh forgez test`).
