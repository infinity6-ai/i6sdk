# Python SDK: Real Per-Endpoint Generated Files

## 1. Goal

Make the generated Python package `sdkpy/src/i6sdkpy/sdkapis/` really split into separate files:

- one module per API endpoint, `apis/<group>/<method>.py`
- one module per SDK workflow, `sdkfuncs/<group>/<method>.py`
- one package per group, `apis/<group>/__init__.py` and `sdkfuncs/<group>/__init__.py`
- small aggregators, `apis/__init__.py` and `sdkfuncs/__init__.py`, that only import and compose the groups

The public surface must not change. That covers `Apis`, `ApiSamples`, `SdkFuncs`, `FuncSamples`, every group class, every method name and signature, the flat backward-compatible methods on `Apis` and `SdkFuncs`, and the exact HTTP requests sent.

## 2. Current State (findings)

Generation path: `sdkpy generate` (`sdkpy/cmdsdkpy/cmdgenerate.go`) and `forgez py` (`forgez/cmdforgez/cmdforgez.go`) both call `forgepybundle.WriteDir` → `forgepygranular.Generate`.

| Generated path | Status today |
|---|---|
| `apis/__init__.py` (~3600 lines) | **Live.** Single-file output of `forgepyapi.Write`. Defines every group class plus `Apis` with flat methods |
| `sdkfuncs/__init__.py` (~1200 lines) | **Live.** Single-file output of `forgepysdkfunc.Write` |
| `types/__init__.py` | **Live** |
| `config.py`, `sdk.py`, `__init__.py` | **Live** |
| `apis/<group>/*.py`, `apis/<group>/__init__.py` | **Dead.** Never imported. `Generate` overwrites the granular `apis/__init__.py` with the single-file output |
| `sdkfuncs/<group>/*.py`, `sdkfuncs/<group>/__init__.py` | **Dead**, for the same reason |
| `types/base.py`, `types.py` | **Dead.** Identical copies of `types/__init__.py` |
| `apis.py`, `sdkfuncs.py` | **Dead.** Shadowed by the packages of the same name |

The dead per-endpoint files also behave differently from the live code:

1. They pass `servname`, which `Invoker.invoke` ignores, so every call goes to `decsuite`. The live code builds `url` from `config().serv_urls[servname]`.
2. They pass `options=` instead of `opts=` and never set `labels` (`token_types`, `sinkable`), so auth and token selection are lost.
3. `{param...}` placeholders are never filled in (e.g. `table_get` sends `/table-file/{path...}`). The live code uses `quote(..., safe='/')`.
4. They have only the summary docstring, not the full name, summary, param and return docs.
5. The per-workflow files wrap results in `Resp(...)`. The live `SdkFuncs` methods return raw values with different bodies.
6. Their file and method names come from their own `toSnakeCase`/`clean*` copies. Docs snippets (`forgedocsnippet`) use `forgepyapi.MethodName` and `forgepysdkfunc.MethodName`.

Other issues:

- `WriteDir` never cleans the output dir, so stale files stay behind. It writes files with `os.ModePerm` (0777).
- `generateRootInit` hardcodes the group list. The `dummy` group is generated but not exported from `sdkapis/__init__.py`.

Out of scope (decided): the handwritten `src/i6sdkpy/config.py` stays as is. It is not merged with the generated `sdkapis/config.py`.

## 3. Verification Gate (run after every step)

**No step starts until the previous step's gate is fully green.** If a gate fails, fix it inside that step. Do not carry a failure forward.

Standard gate, referred to below as **GATE**:

1. Go unit tests:
   ```bash
   cd forgez && go test ./forgepy/... ./forgedoc/...
   cd sdkpy && go test ./...
   ```
2. Clean regeneration through both entry points, then compare them:
   ```bash
   rm -rf sdkpy/src/i6sdkpy/sdkapis
   (cd sdkpy && go run . generate)
   (cd forgez && go run . py --out <tmp>/forgez-py)
   diff -r sdkpy/src/i6sdkpy/sdkapis <tmp>/forgez-py   # must be empty (ignoring __pycache__)
   ```
3. Generated code compiles: `python3 -m compileall -q sdkpy/src/i6sdkpy/sdkapis`
4. Python unit tests (71 tests at baseline):
   ```bash
   cd sdkpy && PYTHONPATH=src python3 -m unittest discover -s tests
   ```
5. Surface snapshot diff against the baseline (see Step 0). It must be identical unless the step explicitly lists an expected difference.
6. Conformance check: `cd mold && go run . verify ..`, with the Python section passing.

Baseline at plan time: all Go tests green, 71/71 Python tests green.

## 4. Steps

### Step 0: Safety net (surface snapshot)

Add `sdkpy/tests/surface_snapshot.py`, a standalone script that imports the generated package and writes a deterministic JSON document containing:

- `sdkapis.__all__` and the set of public names in `sdkapis`, `sdkapis.apis`, `sdkapis.sdkfuncs` and `sdkapis.types`
- for every class reachable from `Apis`, `ApiSamples`, `SdkFuncs` and `FuncSamples` (groups included): its public method names, `inspect.signature` as a string, and docstring
- for every API method, both on the group and as a flat method on `Apis`: calls it with its own `samples` request against a fake services object whose invoker records `invoke_result(**kwargs)`, and stores the recorded kwargs. This pins URL, server, query, headers, json, labels and `sinkable`.
- for every workflow method, both on the group and flat on `SdkFuncs`: calls it with its sample against fake `auth()`, `dash()`, `infer()`, `ingest()` and `tokens()` objects that record calls and return sentinels, then stores the recorded calls and the return value

Then generate with the current code and save the baseline outside git, e.g. `sdkpy/target/surface_baseline.json` (`target` is gitignored).

GATE: items 1–4 and 6 green. The snapshot runs without errors and is identical across two runs.

### Step 1: Clean output dir and file modes

In `forgepybundle.WriteDir`:

- remove `outDir` completely before writing (it holds only generated files)
- write files with `0o644` and dirs with `0o755`

Add a Go unit test: put a stale file in a temp out dir, run `WriteDir`, and assert the file is gone.

GATE: full. Snapshot identical.

### Step 2: Drop dead duplicates

Stop emitting `types/base.py`, `types.py`, `apis.py` and `sdkfuncs.py`. Check that nothing imports them: `grep -rn "types.base\|sdkapis.types\b" sdkpy/src sdkpy/tests`.

GATE: full. Snapshot identical.

### Step 3: Single source for names

Make `forgepygranular` derive file names and group method names from `forgepyapi.MethodName` and `forgepysdkfunc.MethodName`. Delete its own `funcName`, `cleanApiMethodName`, `cleanFuncMethodName` and `toSnakeCase` copies. This keeps the file layout, the live classes and the docs snippets in step.

Add a Go unit test: for every API and workflow, the generated file path equals `<group>/<MethodName>.py`.

GATE: full. Snapshot identical. The set of generated file names may change only where the two naming schemes disagreed. List any renamed files in the step's notes.

### Step 4: API endpoint modules with the real body

Rewrite `writeEndpointFile` so each `apis/<group>/<method>.py` contains a module-level

```python
def call(services, req=None, opts=None) -> Resp[<RespType>]
```

Omit `req` when the endpoint has no request, as the live methods do. The body must be exactly the live one: path interpolation (including `safe='/'` for `{x...}`), labels merge, `url` from `serv_urls[servname]` with `decsuite` as fallback, `query`, `headers`, `json`, `opts`, `sinkable`, and the full docstring. Plus `def sample() -> Dict[str, Any]`.

Generate the body from the same `forgepyapi` code the live classes use, by extracting the shared body writer into one helper that both callers use. There must be no second copy of the logic.

The live `apis/__init__.py` is unchanged in this step. That lets us compare the two directly.

Add to the snapshot script, as a temporary equivalence check, that for every endpoint `module.call(fake_services, sample)` records the same kwargs as the live group method.

GATE: full. Snapshot identical. Equivalence check passes for every endpoint.

### Step 5: API group packages

Generate `apis/<group>/__init__.py` with `<Group>ApiSamples` and `<Group>Apis`. They have the same `__call__`, `samples` attribute, method names, signatures and docstrings as the live classes. Each method delegates to `<method>.call(self._services, ...)` and `<method>.sample()`.

Extend the temporary equivalence check: the group-package classes produce the same signatures, docstrings and recorded kwargs as the live classes.

GATE: full. Snapshot identical. Equivalence passes.

### Step 6: Switch `apis/__init__.py` to the aggregator

Replace the single-file output with a generated aggregator that:

- imports every `<Group>Apis` and `<Group>ApiSamples` from the group packages, with the group list derived from the data (no hardcoding, `dummy` included as today)
- defines `ApiSamples` and `Apis` with the same group attributes and the same flat backward-compatible methods (names from `funcName`, unchanged), each delegating to the endpoint module

Stop calling `forgepyapi.Write` from `Generate`.

GATE: full. Snapshot identical, except that `__module__` of the group classes may now point at the group packages; the snapshot should not record `__module__`. Handwritten callers (`auth.py`, `tokens.py`, `dash.py`) are covered by the Python unit tests.

### Step 7: Workflow modules with the real body

Same as Step 4 for `sdkfuncs/<group>/<method>.py`. The module-level `call(services, req)` body and return contract must be exactly the live `forgepysdkfunc` ones: raw return values, not `Resp`. Extract the shared body writer in `forgepysdkfunc` so there is only one copy. Delete the hand-coded `switch fn.Spec.Typ` bodies in `forgepygranular.writeFuncFile`.

Temporary equivalence check: each module's `call` records the same fake-service calls and returns the same value as the live group method.

GATE: full. Snapshot identical. Equivalence passes.

### Step 8: Workflow group packages

Same as Step 5 for `sdkfuncs/<group>/__init__.py`.

GATE: full. Snapshot identical. Equivalence passes.

### Step 9: Switch `sdkfuncs/__init__.py` to the aggregator

Same as Step 6. `FuncSamples` and `SdkFuncs` keep their group attributes and flat versioned methods (`auth_me_v1`, ...). Stop calling `forgepysdkfunc.Write` from `Generate`. `services.relevance` must keep resolving to `funcs.relevance`.

GATE: full. Snapshot identical.

### Step 10: Data-driven root `__init__.py`

Generate `sdkapis/__init__.py` imports and `__all__` from the actual group lists instead of the hardcoded names. Config exports stay as they are.

GATE: full. Expected snapshot difference: `DummyApis` and `DummyApiSamples` show up in `sdkapis.__all__` unless excluded (see Decisions). Nothing else changes.

### Step 11: Cleanup

- Remove the temporary equivalence checks from the snapshot script (the old single-file classes no longer exist).
- Remove code left unused in `forgepygranular`, `forgepyapi` and `forgepysdkfunc` (old `writeApisRootInit` and `writeFuncsRootInit`, single-file `Write` functions if nothing else uses them). Update their Go unit tests to target the new per-file writers.
- Update `sdkpy/README.md` Architecture section to describe the generated layout.

GATE: full. Snapshot identical to the Step 10 result. Also a manual smoke run of `sdkpy/examples/quickstart.py` by the user against a real environment.

## 5. Open Questions / Decisions

1. **Keep the surface snapshot permanently?** One option is to promote it to a unittest with a checked-in golden JSON, so future generator changes are caught automatically. The other is to keep it only as a script for this migration.
2. **`dummy` group in root exports (Step 10)?** It is already reachable as `Apis().dummy`. Should `DummyApis`/`DummyApiSamples` also be exported from `sdkapis/__init__.py`, or excluded?
3. **Endpoint module signature.** The plan uses `call(services, req=None, opts=None)`, taking `services` rather than `invoker`, because the URL needs `services.config().serv_urls`, and naming the argument `opts` to match the live methods. Confirm this is the public shape you want for direct module use.
4. **Shared body writer extraction (Steps 4 and 7)** means a small, targeted change inside `forgepyapi.writeApiDeclWithName` and `forgepysdkfunc.writeFuncDeclWithName`: their body-writing part moves into a helper that both the class method and the module function use. This is the only way to avoid two copies of the request logic. OK?
