# SDK Reference — Plan

We simplify the docs site to one thing: a **static reference** of everything a customer can use in the i6 SDK. That covers the `Sdk` and `SdkConfig`, the engines (`infer`, `dash`, `ingest`, `tokens`), the workflows (`relevance`), every HTTP API, and every type they take or return, each with its doc.

**No code runs on the site.** It has no Try it box, no autocomplete, no sign-in and no SDK loaded in the page. It is plain HTML and CSS, plus a small search script.

**One source.** The handwritten modules now have specs too: `mold/moldsdk` builds an `SdkModel` that covers the config, the engines, the workflows and the APIs. The site is generated from that model and nothing else.

```
sdkspecz + api*z + sdkcorez/productz + sdkgo engines
        │
        ▼
moldsdk.Parse ──► SdkModel ──┬──► mold docs ──► target/docs (static HTML)
                             └──► mold verify (already exists)
```

- **The docs no longer need the JS build.** They no longer depend on `npm`, `tsc` or `dist/types`. `mold docs` reads Go only.
- **Customer API does not change.** No public name, signature, wire string or behaviour changes. We fill in the model, move the generator, delete code, and edit doc comments.
- **Out of scope for now:** Try it, autocomplete, runnable examples, guides and tutorials (those stay in the READMEs).

---

## Today vs. after

| | Today (`sdkweb ./build.sh docs`) | After (`mold docs`) |
| --- | --- | --- |
| Source of the APIs and workflows | `sdkspecz` via `apispecz` / `moldsdkfunc` | `SdkModel` |
| Source of the handwritten modules | `.d.ts` that `tsc` writes, parsed by `sdkwebdts` | `SdkModel` (the engine specs) |
| Build needs | `npm install`, `tsc`, esbuild bundle, Go | Go |
| Try it box (`tryit.js`) | yes | **removed** |
| Config bar, sign-in, `callback.html` (`bar.js`) | yes | **removed** |
| Autocomplete (`types.json`) | yes | **removed** |
| Generated examples and response samples (`sdkwebdocs_sample.go`) | yes | **removed** (see Questions) |
| Pages: index, group, method, types | yes | yes, same layout and CSS |
| Sidebar, prev / next, search (`nav.js`, `search.js`) | yes | yes (static, no SDK needed) |
| Missing-docs check | yes | yes, over the whole model |

### What gets deleted

| Code | Why it goes |
| --- | --- |
| `sdkweb/internal/sdkwebdts` (whole package) | Handwritten modules come from `SdkModel` |
| `sdkweb/internal/sdkwebdocs` (moved, then deleted) | The generator moves to `mold/molddocs` |
| `sdkweb/cmdsdkweb/cmddocs.go` and `cmd_docs` in `sdkweb/build.sh` | Replaced by `mold docs` |
| `sdkweb/src/site/docs/tryit.js`, `bar.js` | No running code |
| `callback.html.tmpl`, the Try it block in `method.html.tmpl` and `layout.html.tmpl`, `NoTryIt` / `noTryIt` | No running code |
| `writeTypesJson` and `types.json` | No autocomplete |
| `sdkwebdocs_sample.go` and the `forgesample` use in the docs | No generated examples (see Questions) |

Left alone: the `_wrapCallable` typing in `forgez/forgejs/forgejsapi` (it also types the published `.d.ts`), and the infer demo and console pages in `sdkweb/src/site`.

---

## What each page shows

| Page | Content | Comes from |
| --- | --- | --- |
| **Index** | What the SDK is, the groups with their summary, a link to Types | Group docs in `SdkModel` |
| **Sdk & SdkConfig** | Every config field (name, type, required, doc), the `UrlConfig` fields, the URL presets (`default`, `sandbox`, `staging`) | `SdkModel.Config` |
| **Engine group** (infer, dash, ingest, tokens) | Group doc, then each method: call path, signature, params, return type, options struct with its fields, doc | `SdkModel.Engines` |
| **Workflow group** (relevance) | Group doc, then each function: call path, `Input`, `Partitions`, `Output` fields, doc | `SdkModel.Workflows` |
| **API group** (user, dataset, ingest, pipe, tf) | Group doc, then each endpoint: HTTP method and path, call path, summary, request slots (`Params`, `Query`, `Headers`, `Payload`) and response slots (`Headers`, `Payload`) with every field | `SdkModel.Apis` |
| **Types** | Every named type used above, once, with its fields; every type name elsewhere links here | Typedefs collected from the model |

---

## Decisions

| # | Decision | Why |
| --- | --- | --- |
| 1 | The site is built from `SdkModel` only | It is already the contract `mold verify` checks all three SDKs against. One extractor, not two (`sdkwebdts` goes) |
| 2 | The generator moves to `mold` as `mold docs` (`mold/molddocs`) | It sits next to the model it reads. sdkweb goes back to being the web SDK only |
| 3 | We keep the current HTML layout, templates and CSS, and cut them down | The site already exists and is published by hand. Less new code than a new format |
| 4 | Plain static HTML. The only scripts are `nav.js` (sidebar) and `search.js` (search over a static index) | No code runs against the SDK or the servers |
| 5 | Call paths are shown in the web SDK form (`sdk.apis().dataset().createStore`), with no `z` in names or URLs | Same as the site today |
| 6 | Types are shown in a neutral form (`string`, `int64`, `Item[]`, `map<string,string>`, `?` for optional) | The model carries Go type strings. The site should not show `context.Context` or `*dash.Result` |
| 7 | Missing docs fail the build: any group, method, endpoint, field or type with an empty doc is listed and `mold docs` exits non-zero. `--allow-missing` builds anyway | Same rule as today, now over the whole model |
| 8 | Entries are sorted by name inside each group | Stable output |
| 9 | Wire strings (`ApiSpec.Id`, paths, `json` tags) are shown as they are | They are a contract with the servers |
| 10 | The site is still built into `target/docs` and published by hand | Same as today |

---

## Gaps in SdkModel today

`SdkModel` was built for conformance checks, so it knows *names* but not all *types* yet. We fill these gaps before the site can replace the current one:

| Gap | Where | Fix |
| --- | --- | --- |
| `ApiMethodDef.ReqType` / `RespType` are never set, and there are no request or response fields | `moldsdk.parseApis` | Read each API's `ApiDataRefs` (the same schemas the site reads today through `apispecz`) and add the slot fields and typedefs to the model |
| API and workflow group docs are hardcoded strings in the parser | `moldsdk.parseApis`, `parseWorkflows` | Read them from the group doc comments in `sdkspecz` (`ApiGroup` / `FuncGroup`) |
| Engine params and return types are Go type strings, and the structs they return are not described | `moldsdk.parseEngines` | Collect the param, return and options structs as typedefs, drop `context.Context` from the shown params |
| Engine doc fallbacks are hardcoded in the parser (`"Local SQLite analytical query engine…"`) | `moldsdk.parseEngines` | Use the package doc comment only, so a missing one is reported as a missing doc |

---

## Steps

1. **Base branch.** Start from the branch that has `mold/moldsdk` (`feat/superdoc-v2`). See Questions.
2. **Fill the API types in the model.** In `moldsdk.parseApis`, add request and response slot fields and typedefs. Unit test: `user-auth-me` has a `Headers.authorization` field with its summary.
3. **Fill the engine types in the model.** In `moldsdk.parseEngines`, collect param, return and options structs as typedefs, and drop the hardcoded doc fallbacks. Unit test: `dash.Query` returns a type that resolves to a typedef with fields.
4. **Group docs from the specs.** Read API and workflow group docs from `sdkspecz` instead of the parser.
5. **Neutral types.** One small function: Go type string → neutral type. Unit test over the types the model uses.
6. **Move the generator.** Copy `sdkwebdocs` to `mold/molddocs`, switch its input from `apispecz` / `moldsdkfunc` / `sdkwebdts` to `SdkModel`, and add `mold docs --out target/docs [--allow-missing]`.
7. **Cut the running code.** Remove the Try it box, `bar.js`, `callback.html`, `types.json` and the generated examples from the templates and the generator. Keep `nav.js`, `search.js` and the CSS.
8. **Delete the old path.** Remove `sdkweb/internal/sdkwebdts`, `sdkweb/internal/sdkwebdocs`, `cmddocs.go` and `cmd_docs` in `sdkweb/build.sh`. Add `./build.sh docs` at the root that runs `mold docs`.
9. **Tests.** Port the page tests from `sdkwebdocs_unit_test.go`. Check that every call path the site prints exists in the generated `sdkapis.js`. Check that no page contains a `<script>` other than `nav.js` and `search.js`.
10. **Write the missing doc comments** in the Go source until `mold docs` runs without `--allow-missing`.
11. **Build and check** `target/docs` by hand before publishing.

---

## Questions

1. **Base branch.** `SdkModel` (the engine specs) exists only on `feat/superdoc-v2`. Do we build this on v2, or merge v2 into `feat/superdoc` first?
2. **Examples.** Keep a static, non-runnable example per method (the snippet and response sample the site generates today), or show only the signature and the field tables? The plan removes them.
3. **One language or all?** The plan shows web SDK call paths only, like today. Should each method also show the Go, Python and CLI call?
4. **Search.** Keep `search.js` (static, no SDK)? The plan keeps it.
5. **Old plans.** `SDK_DOCS_PLAN.md` (missing docs, still valid as step 10) and `SDK_DOCS_GROUPS_PLAN.md` (done) are replaced by this plan. Delete both?
6. **Errors.** Should the reference also list the error types and HTTP error responses? They are not in `SdkModel` today.
