# sdkdocs — Static SDK Reference (Go first)

## Context

We want one full, static reference for the SDK: config and presets, the `Sdk` container, engines (infer, dash, ingest, tokens, and auth once it lands), workflows (`Relevance`), every API, and every request/response type. It lives in a new module, `sdkdocs/`, a sibling of `sdkweb/`, `sdkpy/` and `sdkgo/`. **Everything comes from forge**: the same parse that generates the JS and Python SDKs (`apispecz.ParseApis`, `moldsdkfunc.ParseSdkFuncs`, `moldsdk.Parse`) feeds the docs, so they can't drift from the code.

This plan replaces the previous version of this file (interactive sdkweb docs with Monaco and Try-it). Decisions taken:

- **Go only for now.** Signatures and examples use the Go SDK (`sdkgo`). Other languages come later.
- **Static only.** No code completion, no execution, no sign-in. Plain HTML; the only JS is a small nav filter.
- **Plain HTML via Go `html/template`**, embedded templates, no npm.
- **Auth:** it is being built in the Go SDK on `main`. We sync with `main` before starting, then auth gets documented through the engine model like the others.

## Architecture

```
sdkspecz (Apis, Funcs, SdkConfig) ─┐
sdkgo (engine packages, AST) ──────┼─► mold/moldsdk.Parse ──┐
apispecz.ParseApis ────────────────┤                        ├─► forgez/forgedocs.WriteDir ─► sdkdocs/target/docs/*.html
moldsdkfunc.ParseSdkFuncs ─────────┘   forgez/forgesample ──┘
                                        ▲
                           sdkdocs/cmdsdkdocs `generate` (only wiring, like sdkweb/cmdsdkweb/cmdgenerate.go)
```

- **`forgez/forgedocs`** (new package) holds all the rendering: the model for the pages, the Go names, the Markdown, the templates (`go:embed`). Same shape as `forgejsbundle` / `forgepybundle`: `WriteDir(ctx, outDir, Options{Apis, SdkFuncs, SdkModel})` and `WriteFiles(ctx, opts) map[string]string` (for tests). It also has `Generate(ctx, outDir)`, which runs the parse and then `WriteDir`, so both entry points share one path.
- **Two entry points, one code path:** `sdkdocs generate` (in the new `sdkdocs/` module) and `forgez docs` (next to `forgez py` in `forgez/cmdforgez/cmdforgez.go`). Both call `forgedocs.Generate`.
- **All links are relative** (`../types/x.html`, `docs.css` relative to each page), so the site works from any domain or path, or opened from disk. There is no base URL, no canonical link and no sitemap until hosting is decided.

## Steps

### Step 0: Sync with main
You merge or rebase `main` into the branch, so the Go auth work is in. Then re-read the sdkgo auth package before Step 4. Its shape isn't assumed here.

### Step 1: Plan file (done)
This file replaces the previous `SDK_DOCS_PLAN.md`.

### Step 2: Create the `sdkdocs` module
- `sdkdocs/main.go`, `go.mod` (`github.com/infinity6-ai/i6sdk/sdkdocs`), and `build.sh`, which has `cmd_run`, `cmd_release_prepare` and `cmd_docs` (= `go run . generate --out target/docs`), the same pattern as `sdkpy/build.sh`.
- `cmdsdkdocs/cmdsdkdocs.go`: a cobra root with `version` and `generate`, the same as `sdkweb/cmdsdkweb/cmdsdkweb.go`.
- `cmdsdkdocs/cmdgenerate.go`: flag `--out` (default `target/docs`), then calls `forgedocs.Generate`.
- `forgez/cmdforgez/cmdforgez.go`: add `prepareDocsCmd()` (`forgez docs --out ...`, default `sdkdocs/target/docs` resolved against `moldsdk.FindRepoRoot()`, like `py`), calling `forgedocs.Generate`.
- `forgedocs.Generate` does the parse the way `sdkweb/cmdsdkweb/cmdgenerate.go` does (`apispecz.New(...).ParseApis`, `moldsdkfunc.New(...).ParseSdkFuncs`, `moldsdk.New().Parse`), with a schema parser that fills `go_typ` (see Step 3).
- Register: `./sdkdocs` in `go.work`, `echo "sdkdocs"` in `cmd_comps_list` in the root `build.sh`, and a line in the README architecture tree.

### Step 3: `forgez/forgedocs`, the page model
A `Site` struct built from the forge inputs, with one entry per page. Existing code isn't changed; all new logic lives here.

| Section | Source | Content |
| --- | --- | --- |
| Getting started / `Sdk` | `SdkModel.Config` (fields, url fields, presets) | `client.New(ctx, cfg, ...)`, the `SdkConfig`/`UrlConfig` field tables, the default/sandbox/staging preset URLs |
| Engines | `SdkModel.Engines` (`EngineMethodModel`: Name, Doc, Params, ReturnType, Options) | One page per engine and per method: Go signature, params, options table (`InferRunOptions`, …), call path (`sdk.Infer().Run(...)`) |
| Workflows | `SdkModel.Workflows` + parsed `SdkFuncs` | One page per func: input/partitions/response tables, JSON sample from `forgesample.SampleFromFunc` |
| APIs | `apispecz.ParseApis` output (spec + typedefs) | One page per API: HTTP method and path, token type (`labels.token_types`), name/summary/markdown, request (params, payload) and response field tables, JSON sample from `forgesample.SampleFromApi`, Go call snippet |
| Types | typedefs from APIs + workflows (deduped by name) | One page per object typedef, with field anchors; field types link to their typedef page |

**No reflection. If forge doesn't have something a page needs, the build fails.** `Generate` collects every gap, prints them all sorted (`<api id>: <what>: not in forge model`), and exits 1. There is no fallback and nothing is guessed.

**Go names** come only from forge data and from the Go AST, the way `mold/apisgen` and `moldsdk.ExtractMethods` already read code. `moldsdk.ApiMethodDef.Name` isn't used: it holds a camel-cased package name, and `ReqType`/`RespType` are empty.
- Group: `sdkspecz.SdkApis.GroupMap()[spec.Id]`.
- Method: parse `sdkspecz/sdkspecz/apis.donotedit.go` with `moldsdk.ParsePackageDir` and `ExtractMethods("DatasetApis")`, `("UserApis")`, …. Each method's param type (for example `*dszapicustomerportalcreate.Api`) gives the package alias. The import path comes from the file's import list (`go/parser`, as `apisgen` does).
- Link to the parsed API: the flat method on `SdkApis` has the same name as `spec.CamelId` without its `api` prefix (`apiDszCreateCustomerPortal` becomes `DszCreateCustomerPortal`). That method's param gives the package, and the group method with the same param type gives the short name (`Dataset().CreateCustomerPortal`).
- An API with no matching group method, flat method or import is a build error.
- Example: `status, err := sdk.Apis().Dataset().CreateCustomerPortal(ctx, &dszapicustomerportalcreate.Api{...})`, plus the import line.

**Go field types** come only from `go_typ` on the parsed typedef properties. A field with no `go_typ` is a build error. The fix goes in forge or mold: fill `go_typ` in the schema parser, not in sdkdocs. Step 3 starts by running the parse and listing which fields lack it, so the size of that fix is known before the templates are written.

**Markdown:** a small renderer (`forgedocs/markdown.go`) for paragraphs, inline code, lists, code blocks and bold. It escapes first, then adds tags.

### Step 4: Auth and the `Sdk` container in the model
After Step 0:
- Add the sdkgo auth package to `moldsdk.parseEngines` as a fifth `EngineGroupModel`, following the existing four entries, plus a check in `verifyGoSdk`.
- If the `Sdk` accessors (`Apis()`, `Infer()`, …) need to be listed on the overview page, take them from `ExtractMethods("Sdk")` on `sdkgo/client` inside forgedocs, not by changing `moldsdk`.

### Step 5: Templates and output
`forgedocs/tpl/`, embedded with `go:embed`:
- `layout.html` (side nav with all sections, the content area, a search box that filters the nav links), `index.html`, `section.html`, `api.html`, `engine.html`, `func.html`, `type.html`, `404.html`, `docs.css`, `nav.js`.
- Paths: `apis/<group>/<api-id>.html`, `engines/<engine>/<method>.html`, `workflows/<group>/<func>.html`, `types/<name>.html`. Every link is built relative to the current page (a `rel(from, to)` helper used by the templates), with no leading `/` and no host.
- `<title>` and `<meta name="description">` come from name and summary.
- Deterministic output: sorted, no dates. Written to `sdkdocs/target/docs/` and not committed.

### Step 6: Tests
- `forgedocs`: golden tests for one API page (`dsz-create-customer-portal`), one engine method page (`infer` `Run`) and one type page, updated with `-update`, plus table tests for the Markdown renderer (one case per feature and one for escaping).
- **Model-gap test:** a fixture API with no `go_typ` on a field, or with no matching group method, makes `Generate` return an error that names it.
- **Snippet compile test:** write every generated Go snippet into a temp package inside the workspace and run `go vet`, so a wrong method or type name fails the test.
- `sdkdocs/cmdsdkdocs`: a `TestUnit` that runs `generate` into a temp dir and checks the page count and `index.html`.

### Step 7: Missing docs (warn and list)
`Generate` collects every API, func, engine method, option, type and field whose doc is empty or `missing summary`, prints them sorted (`<page>: <field>: missing doc`) and still succeeds. Pages show those fields with an empty description. Doc fixes go in the specs (`apicollectionz` / `sdkspecz` / sdkgo comments) only. A test checks that a missing doc is listed.

## Critical files

- New: `forgez/forgedocs/*`, `sdkdocs/*`
- Edit: `forgez/cmdforgez/cmdforgez.go` (`docs` subcommand), `go.work`, root `build.sh` (`cmd_comps_list`), `README.md`, `SDK_DOCS_PLAN.md` (replaced), `mold/moldsdk/moldsdk.go` (`parseEngines`: auth only), `mold/moldsdk/verify.go` (auth check)
- Reuse: `sdkweb/cmdsdkweb/cmdgenerate.go` (the parse pattern), `forgez/forgesample` (`SampleFromApi`, `SampleFromFunc`, `IndexTypedefs`), `moldsdk.SdkModel` / `ParsePackageDir` / `ExtractMethods`, `sdkspecz.SdkApis.GroupMap()`

## Verification

1. `./comp.sh forgez test_unit` and `./comp.sh sdkdocs test_unit`: the golden, Markdown and snippet-compile tests pass.
2. `./sdkdocs/build.sh docs`, then open `sdkdocs/target/docs/index.html` in your browser and check: the nav has every section; an API page shows the method, path, token type, tables and a Go snippet; an engine page shows the Go signature and options; type links work.
3. Running `generate` twice produces identical output (`diff -r`).

## Decisions

- Go only, static only, plain HTML via `html/template`; this plan replaces the earlier interactive sdkweb plan.
- Auth comes from the Go SDK after syncing with `main`.
- Missing docs: warn and list, don't fail.
- Missing model data (Go type, method, group, import): fail the build. No reflection, no fallback.
- Hosting decided later; all links relative, no base URL or sitemap.
- Entry points: both `sdkdocs generate` and `forgez docs`.

## Open questions

- None right now.
