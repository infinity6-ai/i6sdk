# Infinity6 SDK Docs (`sdkdocs`)

Reference docs for every SDK API and SDK function, served as static pages.

The pages are generated from the SDK model (`sdkspecz`) by `forgez doc`, embedded with `staticz`, and served by the `sdkdocs` binary under `/sdkdocs/`.

## Public Reference (CDN)

The interactive reference documentation is hosted live on GitHub Pages:

- **Online Docs (Latest)**: [https://sdk.lp.infinity6.ai/release/sdkdocs/latest/](https://sdk.lp.infinity6.ai/release/sdkdocs/latest/)
- **Online Docs (Edge)**: [https://sdk.lp.infinity6.ai/release/sdkdocs/edge/](https://sdk.lp.infinity6.ai/release/sdkdocs/edge/)
- **API Reference**: `https://sdk.lp.infinity6.ai/release/sdkdocs/latest/docapis/<group>/<id>.html`
- **Function Reference**: `https://sdk.lp.infinity6.ai/release/sdkdocs/latest/docfuncs/<group>/<id>.html`

## Local Development & Commands

```bash
./build.sh codegen     # forgez doc + staticz generate (go generate ./...)
./build.sh run server start
./build.sh test_unit
./build.sh test_web    # headless Chrome, QUnit tests in stzfiles/test/*-test.js
```

The server listens on `127.0.0.1:8044` by default. Set `I6_SDK_DOCS_SERVER_LOCAL_ADDRESS` to change it.

- Index: http://127.0.0.1:8044/sdkdocs/index.html
- API page: `/sdkdocs/docapis/<group>/<id>.html`
- Function page: `/sdkdocs/docfuncs/<group>/<id>.html`

## Layout

| Path | What it is |
|---|---|
| `stzfiles/templates/{api,func,index}.html` | Page templates, filled by `forgez doc` |
| `stzfiles/docapis/`, `stzfiles/docfuncs/`, `stzfiles/index.html` | Generated pages (git-ignored) |
| `stzfiles/docs.css` | The only stylesheet, in the stack.infinity6.ai design (from the `feat/superdoc` docs) |
| `stzfiles/docs.js` | Code sample tabs and the Monaco editor |
| `stzfiles/search.js` | Header search over `search.json`; also filters the sidebar (`/` or Ctrl/Cmd+K) |
| `stzfiles/nav.js` | Header height, mobile drawer, "On this page" |
| `stzfiles/search.json` | Generated search index (git-ignored): every page and every field of its tables |
| `stzfiles/sitemap.xml` | Generated sitemap (git-ignored): the index and every page, with their public URLs |
| `stzfiles/test/*-test.js` | Browser tests, run by `TestWebSdkDocs` |
| `../forgez/forgedoc/` | The generator: `forgedocbundle` (pages), `forgedocapi` / `forgedocfunc` (sections), `forgedocfields` (field tables), `forgedocnav` (sidebar and index), `forgedocsnippet` (code samples) |

### Template placeholders

- **API and function pages:** `{{title}}`, `{{sidebar}}`, `{{id}}`, `{{group}}`, `{{summary}}` and `{{content}}`, plus single sections such as `{{code_sample}}`.
- **Index:** `{{title}}`, `{{sidebar}}`, `{{setup_sample}}` and `{{content}}`.

## Search engines

- **Page head:** every page has a `<title>` built from the readable name (`Get Store Solution Domain – dataset API | infinity6 SDK Reference`), a `<meta name="description">` from the summary, and a `<link rel="canonical">`.
- **Heading:** the `<h1>` is the readable name, with the id shown above it.
- **Sitemap:** `sitemap.xml` lists the index and every page.
- **Public URL:** canonical links and the sitemap start with the placeholder `__i6_docsbaseurl__`, the public URL of the docs root (what `/sdkdocs/` is served as), with no trailing slash. It is replaced when the site is published (`forgedocnav.PublicBaseUrl`).
- **`robots.txt`:** not part of this site; the host serves it.

## Code samples

Every API and function page has a **Code Sample** section after the description. The index has a **Quickstart** section with the client setup.

| Tab | Shown on | Written from |
|---|---|---|
| JavaScript | all pages | `sdk.apis.<group>.<name>(req)` / `sdk.<domain>.<name>(req)`, with the method names from `forgejsapi` / `forgejssdkfunc` |
| Python | all pages | `client.apis.<group>.<name>(req)` / `client.<domain>.<name>(req)`, with the method names from `forgepyapi` / `forgepysdkfunc` |
| curl | API pages | method, path, query, headers and body, against the production URLs in `sdkspecz.DefaultConfig()` |
| HTTP | API pages | the same request as raw HTTP/1.1 |

- **Request values:** taken from the `forgesample` samples.
- **Empty values:** an empty path param or header value shows as `<name>`.
- **Auth:** the `token_types` label picks the token placeholder (`$I6_USER_TOKEN`, `$I6_DATASET_TOKEN`, or `$I6_TOKEN`).
- **Header names:** written with dashes, the way gox maps schema keys to headers (`x_i6_trace_id` becomes `x-i6-trace-id`).

Each snippet is also in the page as a `<pre data-lang>` block:

- **Without JS:** every block shows.
- **With JS:** the tabs pick one block. Once Monaco loads, the read-only editor replaces the blocks.
- **Saved choice:** the chosen tab is saved in `localStorage` (`sdkdocs.lang`) and used on every page that has that tab.

Monaco is loaded from jsDelivr only once a code sample comes within 400px of the viewport, pinned to `monaco-editor@0.58.0`, by `docs.js` (`MONACO_BASE`), with a dark theme (`i6-dark`) on the code box background. Without network access the `<pre>` blocks stay.

## Gaps and warnings

`forgez doc` fails when the model has a gap:

- a field type that is neither basic nor a typedef in the model;
- an API or function with no group in `sdkspecz`;
- an API whose `servname` has no default URL.

A field without a summary is only a warning, and the run lists them all at the end.

The warnings left today all come from types defined in gox, so they need comments there:

- `fsz.FileStat`, used by `dataset-table-list`;
- the `sample-fraction` sample API.

## Notes

- **Running the web test:** `TestWebSdkDocs` runs from an empty temp dir. From `sdkdocs/`, gox `staticzlocal` finds `stzfiles/stzfiles.txt` (`sdkdocs`), fails the name check for brwjsz's own embedded files, and the browser controller page returns 404.
- **Monaco tests:** the tests that need Monaco reach jsDelivr, so they need network access.
