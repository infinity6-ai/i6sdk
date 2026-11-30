# SDK Docs Site — Plan

We build an interactive HTML reference for the i6 SDK, like Swagger. Every method has its own static page with its docs and a code box: the VS Code editor (Monaco), with autocomplete for the methods and for the request JSON. The user signs in, changes the call and presses **Run**, and the call runs for real in the browser.

We build it once, on **sdkweb**, because sdkweb runs in the browser. There is no page per language.

**The pages are static.** All the docs are plain HTML written at build time, nothing is rendered in the browser. Google can index every page, and every method has its own URL to share. JavaScript only adds the interactive parts on top (the editor, **Run**, sign in, search).

**How it works, in one line:** forge already has every API spec, and a small script reads the handwritten modules from the SDK types; one Go command turns both into static HTML pages.

```
apicollectionz ─► forge (parse, in process) ──────────┐
                                                      ├─► go run . docs ─► target/docs/*.html  (static, one page per method)
sdkweb src ─► tsc ─► dist/types/**/*.d.ts             │
                          │                           │
                          ├─► docgen.mjs ─► sdk.json ─┘ (handwritten modules)
                          └─► types.json ─► Monaco autocomplete (loaded by the pages)
```

- **Scope:** sdkweb only.
- **Customer API does not change.** No public name, signature or behaviour changes. We add the docs build and edit JSDoc comments.
- **Hosting:** GitHub Pages, through the existing `i6pages` repo (`cdn.infinity6.ai/docs/`), copied there by hand (not by the release). There is one copy, the last one published; older versions are not kept.
- **Out of scope:** the Python and Go SDKs, guides and tutorials (they stay in the READMEs).

---

## Status

| Step | State |
| --- | --- |
| 1 — TypeScript 5 for `docgen.mjs` | Done |
| 2 — `docgen.mjs` | Done |
| 3 — `go run . docs` | Done |
| 4 — Interactive parts | Done |
| 5 — Build wiring | Done |
| 5a — Simplify Steps 1–4 | Done |
| 6 — Doc fixes | Later (kept for future work) |
| 7 — Simplify the whole docs code | Done |

**Also done along the way:**

- The docs start with the SDK's own defaults (`DEFAULT_CONFIG`: sandbox servers, app `default`); only `userExchangeCallbackUrl` is set by the docs. Another environment is set with **Edit** in the config bar.
- The config bar shows a one-line summary that opens a dropdown with the full `new I6Sdk({...})`. **Edit** shows that same full config as JSON; **Save** keeps only the keys that differ from the defaults.
- `Infer` and `Dash` got real class JSDoc (it is the module summary on the index page).
- The example generator builds a placeholder of the right type for every required field, so all 106 examples type check in the editor (checked by `TestWebDocs`).

**How to try it locally:** `./build.sh docs --allow-missing`, then `python3 -m http.server -d sdkweb/target/docs 8000` and open `http://127.0.0.1:8000/index.html`. Use `--allow-missing` until Step 6 is done.

**Known issues, outside the docs work (already on `main`):**

- `go run . server start` panics with `already configured`: it calls `Start()` and then `Serve()`. Until it is fixed, the `/docs/*` route can't be used from that command; use the `http.server` line above.
- On the dev server, `/src/site/index.html` returns 404: the `/src` route strips its prefix and looks for `./site/...`.

---

## What changed from the first plan

| Before | Now |
| --- | --- |
| A Markdown file, `sdkpy/SDK.md` | Static HTML pages for sdkweb, one per method |
| One extractor per language (`docgen.py`, …) | Forge for the APIs (in process), one small script for the handwritten modules |
| Read-only | Code box with autocomplete, sign in, and a **Run** button |
| HTTP method and path hidden (old decision 8) | Shown, like Swagger: forge has them (`POST /api/ds/dataset/{dataset}/portal`) |
| Python examples | JS examples, written the way customers call the SDK: `sdk.apis().dszCreateCustomerPortal(...)` |

---

## Decisions

| # | Decision | Why |
| --- | --- | --- |
| 1 | Only sdkweb | It runs in the browser, so the pages can run real calls with it |
| 2 | **Static pages, built at build time.** Docs are never rendered in the browser | Google indexes them, and links can be shared. The pages work (read-only) with JavaScript off |
| 3 | One page per method, plus one page per section and an index | Every method gets its own URL, title and description, so it shows up in search results and can be shared: `cdn.infinity6.ai/docs/apis/dsz-create-customer-portal.html` |
| 4 | One Go command, `go run . docs` in sdkweb, writes every page with `html/template` | Go, like the rest of forge. `html/template` escapes everything, so no doc text can break the page |
| 5 | The API docs come from forge, in process: `docs` calls the same parse as `generate` | Same parse that writes `sdkapis.js`, so the docs can't drift from the code. No JSON file in between |
| 6 | The handwritten modules (auth, tokens, ingest, infer, dash, `I6Sdk`) are read from the `tsc` output (`dist/types/`) by `sdkweb/docgen.mjs`, which writes `sdk.json` for `docs` | They are not in forge. The same `.d.ts` files are what Monaco uses, so the docs and the autocomplete always agree |
| 7 | The docs read the per-file `tsc` output (`dist/types/`); the shipped `i6sdk-web.d.ts` bundle stays as it is | The bundle is the module files joined with `cat`; its relative imports don't resolve, so Monaco would show `any`. Loading each file under its own path lets Monaco resolve the imports, with no change to what customers download |
| 8 | TypeScript 5 next to TypeScript 7, as a dev dependency. TypeScript 7 keeps building the code (`tsc`); TypeScript 5 is used only by `docgen.mjs` | TypeScript 7 has no stable JS compiler API (only `typescript/unstable/…`, which can break in any 7.x release) |
| 9 | The code box is a **JS** box per method, prefilled with the call, not a separate JSON body editor | Monaco completes the methods *and* the request fields from the same `.d.ts` |
| 10 | The example in the box is written into the static page at build time, from the request typedef, with a placeholder of the right type per required field | Google sees it, and it is readable without JavaScript. It type checks, so the editor shows no false errors. Monaco takes it over when **Try it** is opened |
| 11 | The SDK is set up in the page the way we tell customers to: `new I6Sdk({ servUrls, app, userExchangeCallbackUrl })`. A bar at the top of every page always shows that config and the sign-in state | Users see exactly what the calls use, and the example is the code they will write |
| 12 | Sign in is the SDK's own flow (`sdk.auth().requireUser()`), from the top bar | Nothing new to build; the page gets real user and dataset tokens |
| 13 | No confirm before calls that change data | The user signs in with their own account and presses **Run** on purpose |
| 14 | Missing docs fail the build | Docs can't get worse over time |
| 15 | Monaco is loaded from jsDelivr at a pinned version. Doc text is rendered at build time by a small Markdown renderer in `docs` (Step 3), not a library | No npm or bundler for the pages, like the rest of `src/site/`. The docs use only a few Markdown features, so about 80 lines cover them with no new dependency, and every word is in the static HTML |
| 16 | Generated pages are not committed: `docs` writes to `target/docs/`, and they are copied to `i6pages` by hand | They are built from code we already commit, and `i6pages` keeps the published copy |
| 17 | **Try it** has an `inspect(x)` function that prints everything about what it is given: a call shows the HTTP requests the SDK made and what came back | Swagger shows the raw request and response; `inspect` gives the same, and more, from the code box. It exists only in the docs page, so the SDK's customer API does not change |

---

## Which methods get a page, and which can run

The question was whether the handwritten modules belong in the page. They do: login, upload, inference and dashboards are the main things customers do with the SDK. They don't all get **Try it**, though.

| Module | Page | Try it | Why |
| --- | --- | --- | --- |
| API reference (`sdk.apis()`, about 63 methods) | yes | yes | Plain JSON in, JSON out. The core of the Swagger part |
| Functions (`sdk.funcs()`) | yes | yes | Same as the APIs |
| `I6Sdk`, config | yes | no | Shown in the top bar instead (decision 11) |
| Auth (`sdk.auth()`) | yes | no | The top bar already does sign in and sign out. Running `requireUser` from a box would redirect away from the page |
| Tokens (`sdk.tokens()`) | yes | no | The SDK manages tokens by itself; customers only read about them |
| Inference (`sdk.infer().run`, …) | yes | yes | JSON options, JSON result |
| Dashboards (`sdk.dash().query`) | yes | yes | JSON options, JSON result |
| Ingestion (`sdk.ingest().upload`) | yes | no | An upload writes real data into a dataset |
| Errors, `Resp`, `bitmapz`, `Grants` | yes | no | Types and helpers, nothing to call on the server |

---

## The page

```
┌───────────────────────────────────────────────────────────────────────────┐
│ i6 SDK docs   [search]                                                    │
│ ┌ SDK config ───────────────────────────────────────────┐  ┌ Account ───┐ │
│ │ const sdk = new I6Sdk({                               │  │ Signed in  │ │
│ │   app: "default",                                     │  │ ana@acme   │ │
│ │   servUrls: { decsuite: "https://decsuite.sandbox…",  │  │ [Sign out] │ │
│ │               tfinfer: "…", userz: "…" },             │  └────────────┘ │
│ │   userExchangeCallbackUrl: "…/docs/callback.html",    │                 │
│ │ })                                          [Edit]    │                 │
│ └───────────────────────────────────────────────────────┘                 │
├────────────┬──────────────────────────────────────────────────────────────┤
│ Auth       │ POST  /api/ds/dataset/{dataset}/portal       token: dataset  │
│ Tokens     │ sdk.apis().dszCreateCustomerPortal                           │
│ Ingestion  │                                                              │
│ Inference  │ Create Customer Portal                                       │
│ Dashboards │ Creates a Stripe billing portal session URL where ...        │
│ API ▾      │                                                              │
│  dsz       │ Request                                                      │
│  pipez     │ | Field           | Type   | Description             |       │
│  ...       │ | params.dataset  | string | Dataset of the customer |       │
│ Functions  │ | payload.locale  | string | Locale for the portal … |       │
│            │                                                              │
│            │ Response                                                     │
│            │ | payload.url     | string | URL of the Stripe …     |       │
│            │                                                              │
│            │ ┌ Try it ───────────────────────────────────────────────┐    │
│            │ │ const result = await sdk.apis().dszCreateCustomerPortal({ │
│            │ │   params: { dataset: "" },                            │    │
│            │ │   payload: { locale: "", return_url: "" },            │    │
│            │ │ })                                                    │    │
│            │ │ return result                                         │    │
│            │ └──────────────────────────────────────── [Run] [Reset]─┘    │
│            │ ┌ Result ───────────────────────────────────────────────┐    │
│            │ │ 200  { "payload": { "url": "https://..." } }          │    │
│            │ └───────────────────────────────────────────────────────┘    │
└────────────┴──────────────────────────────────────────────────────────────┘
```

**Static parts (in the HTML file):** the nav, the method's HTTP method and path, the call path, the token type it needs (`labels.token_types`), name, summary and description text (rendered from Markdown at build time, decision 15), the request and response fields as flat tables with dotted names (nested records are followed once, so cycles stop), the example code (every required field with a placeholder of its type, so it type checks; optional fields are only in the table; the result is kept in a `const` before `return`, because the editor does not type check what follows a top-level `return`), and the page `<title>` and `<meta name="description">` from the method's name and summary. Each field row also has an anchor, so a link can point to one field.

**Interactive parts (JavaScript on top):**

- **SDK config bar**, on every page. It shows the `new I6Sdk({...})` call the page uses, with the SDK's defaults (read from `sdk.config()`) and the docs' own `userExchangeCallbackUrl`. **Edit** opens it in Monaco, so the user can point to another environment the same way a customer would. The edited config is kept in `localStorage`, so it stays while moving between pages, and **Reset** goes back to the defaults.
- **Account**, on every page: **Sign in** (the SDK's PKCE flow, coming back to the same page through `callback.html`), the signed-in user, and **Sign out**. **Run** without signing in shows "Sign in to run".
- **Try it:** Monaco takes over the static example when the user opens it, so pages stay light. **Run** runs the box as the body of an `async` function with `sdk` in scope. What it returns is shown as JSON; a `Resp` shows its status and payload. `console.log` in the box goes to the result panel too (reusing `src/site/console.js`). **Reset** puts the example back.
- **`inspect(x)`**, in every **Try it** box (see "The `inspect` function" below).
- **Search:** filters the nav links already in the page. No extra file.

**Also written by `docs`:** `sitemap.xml` (every page, for Google), `callback.html` (the PKCE return page), and `404.html`.

---

## The `inspect` function

`inspect` is a function every **Try it** box has, next to `sdk`. It prints everything about what it is given into the result panel, and returns it unchanged, so it can wrap any call:

```js
const resp = await inspect(sdk.apis().dszCreateCustomerPortal({
  params: { dataset: "acme" },
  payload: { locale: "en-US", return_url: "https://acme.com" },
}))
```

**What it prints, by what it is given:**

| Given | It prints |
| --- | --- |
| A call (the promise of an SDK method) | Every HTTP request the SDK made for that call, in order: method, full URL, headers, body, then the status, headers, body and time of each response. This includes the requests the SDK makes by itself, such as getting a dataset token. Then the value the call returned, or the error it threw |
| A `Resp` | Its status, headers and payload |
| An error (`I6ApiError`, …) | Its class, message, status and details |
| Anything else | The value in full, as JSON, with nested objects open |

- **Tokens are hidden by default.** `Authorization` headers and token fields are printed as `Bearer eyJh…(hidden)`, so a screenshot or a copied result doesn't leak them. A **Show tokens** toggle on the result panel prints them in full; it is off on every page load.
- **How it sees the requests:** the page wraps the browser's `window.fetch` with a recorder before it creates `sdk`. Wrapping `fetch`, and not using the SDK's `fetcher` config, is needed because `auth.js` and `tokens.js` call `fetch` directly (token exchange, refresh, `me`), so a `fetcher` would miss them. The SDK and the user's config are not touched. `inspect` of a call shows the requests made since the **Run** started or since the previous `inspect` returned, so in code that awaits one call after another, each call shows its own requests.
- **Types:** the page adds `declare function inspect<T>(x: T): T` to Monaco, so it autocompletes and the type of the wrapped call is kept.
- **Explained in the docs:** every **Try it** box has a one-line hint under it: "Wrap a call in `inspect(...)` to see the requests it makes."

---

## Step 1 — TypeScript 5 for `docgen.mjs`

- `sdkweb/package.json`: add `"typescript5": "npm:typescript@5"` (decision 8). TypeScript 7 has no JS compiler API yet, and `docgen.mjs` needs one.
- `sdkweb/build.sh bundle` stays as it is: the shipped `dist/bundle/i6sdk-web.d.ts` is not changed by the docs work. The docs read the per-file `tsc` output in `dist/types/` instead.

---

## Step 2 — `sdkweb/docgen.mjs`: the handwritten modules

A Node script, about 150 lines. It reads every `.d.ts` in `dist/types/` (or one file given with `--dts`) with the TypeScript compiler API and prints `target/sdk.json`. `tsc` has already turned the JSDoc into regular declarations, so the script only walks them: classes, methods, params, return types and typedefs, with their docs.

- **Dependency:** TypeScript 5, through the `typescript5` alias from Step 1 (`import ts from "typescript5"`). See decision 8.
- **What it skips:** `Apis` and `SdkFuncs`, because `docs` gets those from forge, and any member starting with `_` or `#private`.
- **Call paths:** `I6Sdk` is `sdk`. A class reached through a method with no params gets its parent's call path plus `.method()`, for example `sdk.infer()` for `Infer`.
- **Missing docs:** a method, param, typedef or field with no doc is printed as `name: missing doc`, and the script exits 1.
- **Test:** a small fixture `.d.ts` and the expected JSON, run by `go test` from `cmdsdkweb` (it runs the script with `node`).

---

## Step 3 — `go run . docs`: the static pages

A new command in `sdkweb/cmdsdkweb`, next to `generate`:

```bash
go run . docs --sdk target/sdk.json --out target/docs --base-url https://cdn.infinity6.ai/docs
```

1. Parses the APIs and SdkFuncs the same way `generate` does, with the same few calls (`apicollectionz.Apis()`, `apispecz.New(...).ParseApis`, …). `generate` is left untouched.
2. Reads `sdk.json`.
3. Checks the docs: an API, SdkFunc or leaf field with an empty summary is reported (`api id: field: missing doc`). If any are found, it prints them all and exits 1. Today every API field has a summary, so this only guards the future; the fix goes in the `apicollectionz` spec.
4. Writes the pages with `html/template` from templates in `sdkweb/cmdsdkweb/docstpl/` (embedded with `go:embed`): `index.html`, one page per section, one page per method, `sitemap.xml`, `callback.html`, `404.html`. It also copies `src/site/docs/` (the JS and CSS) and `dist/bundle/i6sdk-web.min.js` next to them, and writes `types.json`: every `.d.ts` in `dist/types/` as `{path: content}`, for the editor.
5. Renders the doc text with a small Markdown renderer (`docsmd.go`, about 80 lines), at build time. It covers exactly what the docs use today:

    | Markdown | Uses today | HTML |
    | --- | --- | --- |
    | Paragraphs (blank lines) | everywhere | `<p>` |
    | Inline code `` `x` `` | 161 | `<code>` |
    | Lists (`- item`, `1. item`) | 35 | `<ul>`, `<ol>` |
    | Code blocks (three backticks) | 7 | `<pre><code>` |
    | Bold `**x**` | 1 | `<strong>` |
    | JSDoc links `{@link Auth#handleCallback}` | 9 | a link to that method's page |

    The text is escaped first and the tags are added after, so doc text can't inject HTML. Anything outside the table shows as plain text; if a doc needs more, we add it to the renderer.
6. The output is deterministic: no dates, and the order comes only from the code. The same code always gives the same files.

**Tests:** targeted checks on one API page (`dsz-create-customer-portal.html`) and one handwritten page (`infer-run.html`): title, field rows and example code, not the whole HTML. A table test for the check, one case per rule, and a table test for the Markdown renderer, one case per row of its table (plus one for escaping).

---

## Step 4 — The interactive parts

`sdkweb/src/site/docs/` (handwritten, plain JS, no build step):

| File | What it does |
| --- | --- |
| `docs.css` | Styles (same look as `console.html`) |
| `bar.js` | SDK config bar and account box: creates `sdk` from the saved or default config, **Edit**, **Reset**, **Sign in**, **Sign out** |
| `tryit.js` | Loads Monaco and `types.json` on the first **Try it** (each file under `file:///node_modules/i6sdk-web/`), adds `declare const sdk: I6Sdk`, runs the code, shows the result |
| `inspect.js` | `inspect(x)` and the request recorder that wraps `window.fetch` |
| `search.js` | Filters the nav links in the page |

**Which SDK runs:** the `i6sdk-web.min.js` that `docs` copies next to the pages, so the pages always run the SDK they were built from, with no version to match and nothing to wait for on jsDelivr. Locally it is the same: rerun `build.sh docs` to see an SDK change.

---

## Step 5 — Build wiring

- `sdkweb/build.sh docs` (new): `bundle`, then `node docgen.mjs`, then `go run . docs`. Both doc checks run, so missing docs fail the build.
- `sdkweb/build.sh release` is not changed: the docs are not part of the release.
- **Publishing is by hand:** run `build.sh docs`, then copy `sdkweb/target/docs/` to `i6pages/docs/` and commit there.
- Local preview: the dev server gets a `/docs/*` route that serves `target/docs/` (`http://127.0.0.1:8043/docs/index.html`). The route works, but `server start` panics today (see Status), so use `python3 -m http.server` for now.
- A browser test in `sdkweb_web_test.go` (`TestWebDocs`): opens a few built pages, checks the static content is there and that Monaco types `sdk` as `I6Sdk`, then puts every page's example in the editor and checks it has no type errors. An API whose request has an `authorization` header gets the user's token in its example (`"Bearer " + (await sdk.auth().getValidAccessToken())`): the SDK adds that header only for APIs labeled with `token_types`. Needs `build.sh docs` first.
- One line in `sdkweb/README.md` linking to the docs.

---

## Step 5a — Simplify what Steps 1–4 built

1. Put `sdkweb/build.sh` back as it was on `main`: the `find … -exec cat` line for the `.d.ts` bundle, and no `export GOWORK`. Drop the `overrides` block from `package.json`; only the `typescript5` alias stays.
2. `docgen.mjs` reads `dist/types/` instead of the bundle. `docs` writes `types.json` and no longer copies the bundled `.d.ts`. `tryit.js` adds each file to Monaco under `file:///node_modules/i6sdk-web/`, so `import("i6sdk-web")` resolves without wrapping the file.
3. `cmddocs.go`: one shared flatten function and one shared check function for APIs and SdkFuncs, instead of a copy for each.
4. Replace the two golden HTML files with targeted checks (title, field rows, example code).

What changed in the generated pages: the bundle dropped JSDoc on classes and typedefs, so typedef summaries now show and module summaries come from the class JSDoc. Nested fields now show on API responses and Function inputs too (for example `input.params.min_year_month` on the funnel function). The set of typedefs is the same: only the ones reachable from the documented methods and the API types.

---

## Step 6 — Doc fixes

The build prints the exact list of missing docs. We fix all of them in doc comments only: no names, signatures or behaviour. Today `./build.sh docs` (without `--allow-missing`) reports 32:

| Where | Missing | Fixed in |
| --- | --- | --- |
| `sdk.infer().callModel` | the method, param `inputs`, param `opts` (3) | JSDoc in `sdkweb/src/main/infer/infer.js` |
| `dsz-list-payments` | 12 response fields | field summaries in the `apicollectionz` spec |
| `dsz-list-plans` | 12 response fields | field summaries in the `apicollectionz` spec |
| `dsz-signed-url` | 3 fields | field summaries in the `apicollectionz` spec |
| `dsz-domain-get` | 2 fields | field summaries in the `apicollectionz` spec |

Once the list is empty, `build.sh docs` runs without `--allow-missing`.

---

## Step 7 — Simplify the whole docs code

Same pages, same behaviour, less code. Nothing outside the docs code changes.

**`cmddocs.go`**

1. One `writePage` for every page (index, sections, method pages, callback, 404) instead of a create/execute/close block in each render function.
2. One `g.page(...)` that fills the shared page fields (title, description, section, nav) instead of repeating them in every page.
3. The templates are parsed by one helper with `template.Must`, with a `lower` template function, so `HttpMethodLower` and `MethodLower` go away.
4. Section pages list the nav items they already have, so `MethodSummary` and the loops that built it go away.
5. The request and response groups of an API and a Function are written once and used by the tables, the doc check and the examples.
6. One field walker for the tables and the doc check. List items (`Array<Record>`) are followed in both, so the tables now also show the fields the check asks docs for.
7. `MissingDocs(apis, funcs)` returns the list; the unit test calls it instead of copying the check.
8. `inspect(method)` is removed, so `methods.json` and `MethodCatalogItem` go away.
9. Copy errors are returned instead of ignored.

**`docsmd.go`**: the list regex is compiled once, the `<ul>` and `<ol>` branches are one, and the unused second placeholder pass is removed.

**`docgen.mjs`**: the module accessors are found once and skipped by name, instead of being detected twice.

**`src/site/docs/`**

1. `search.js`: one loop: a nav item is shown when its text matches, a section when one of its items is shown.
2. `inspect.js`: no method lookup, no `methods.json`; errors are printed by the same formatter as other values; `resetInspectLog` moves into `docsInspect`.
3. `tryit.js`: `inspect.js` is always loaded, so the checks for it go away; `bar.js` always creates `sdk`, so `tryit.js` no longer does.
4. `bar.js`: the config editor is a `<dialog>` in the layout instead of being built element by element in JS.
5. `layout.html.tmpl`: the config preview starts empty (`bar.js` fills it), so the page data no longer needs `BaseUrl`.

**What changed in the pages:** list items in responses now show their fields (for example `payload.plans.tier`); a method that two modules share (`logout`, `refresh`, …) is highlighted only in its own module in the nav; a failed **Sign in** shows its error in the Account box instead of a browser alert. The docs code went from about 2,630 lines to about 1,770.

---

## Risks

- **Sign in and CORS.** **Run** only works once the docs origin is allowed by i6userz and the APIs. That is decided outside this plan; the docs and the autocomplete work without it.
- **Running code changes real data.** The page uses the user's own tokens, so it can only do what the user can already do.
- **Two TypeScript versions.** TypeScript 5 will get old. When the TypeScript 7 API is stable, `docgen.mjs` can move to it; only that script changes.
- **Monaco from a CDN.** It is pinned to one version, so it can't change under us. Reading the docs works offline from the cache, but **Try it** needs the network anyway.
