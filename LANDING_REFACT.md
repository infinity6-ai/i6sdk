# Landing Page & Release Refactoring Steps

## Step 1: Landing Page Redesign (`_build/internal/ghpages/landing.html`)
1. **Repository & GitHub Releases**:
   - Add direct link to the GitHub repository source code (`https://github.com/infinity6-ai/i6sdk`).
   - Add direct link to GitHub Releases (`https://github.com/infinity6-ai/i6sdk/releases`) as the primary distribution channel for packaged binaries and archives.
2. **Documentation Channels**:
   - Remove the legacy root `/sdkdocs` link.
   - Add card for **Latest Documentation**: `https://sdk.lp.infinity6.ai/release/sdkdocs/latest/`.
   - Add card for **Edge Documentation**: `https://sdk.lp.infinity6.ai/release/sdkdocs/edge/`.
3. **SDK Components Subgroup**:
   - **`sdkgo`**: Link to Go module reference (`github.com/infinity6-ai/i6sdk/sdkgo`) and repository directory (`/sdkgo`).
   - **`sdkpy`**: Quickstart for `pip install i6sdkpy` with link to PyPI and GitHub Releases wheel downloads.
   - **`sdkweb`**: Browser bundle CDN links (`https://sdk.lp.infinity6.ai/release/sdkweb/latest/bundle/i6sdkweb.min.js`) and ES module imports.
   - **`i6cli`**: One-liner installer snippet (`curl -fsSL https://sdk.lp.infinity6.ai/install.sh | sh`) and link to prebuilt binaries in GitHub Releases.
4. **CDN Asset Browser**:
   - Maintain a secondary link to browse raw CDN directories under `/release/`.

---

## Step 2: Portable Relative Path Generation for Documentation (`forgez/forgedoc` & `sdkdocs`)
All documentation pages exist at strictly two directory depths:
- **Depth 0 (Root)**: `index.html` (relative prefix to docs root: `""` or `./`)
- **Depth 2**: `docapis/<group>/<id>.html` and `docfuncs/<group>/<id>.html` (relative prefix to docs root: `"../../"`)

1. **Template Root-Relative Tokens (`{{root}}`)**:
   - In `sdkdocs/stzfiles/templates/` (`index.html`, `api.html`, `func.html`) and default string templates in `forgez/forgedoc/forgedocbundle/forgedocbundle.go`:
     - Replace static asset links `/sdkdocs/favicon.png`, `/sdkdocs/docs.css`, `/sdkdocs/docs.js`, `/sdkdocs/search.js`, `/sdkdocs/nav.js` with `{{root}}favicon.png`, `{{root}}docs.css`, etc.
     - Replace header logo image `/sdkdocs/i6creation-stack-logo.png` with `{{root}}i6creation-stack-logo.png`.
     - Replace header home link and breadcrumb `/sdkdocs/index.html` with `{{root}}index.html`.
2. **Navigation Link Relativity (`forgez/forgedoc/forgedocnav/forgedocnav.go`)**:
   - Remove `const Base = "/sdkdocs"`.
   - Store item paths relative to the docs root:
     - `ApiHref`: `docapis/<group>/<id>.html`
     - `FuncHref`: `docfuncs/<group>/<id>.html`
     - `IndexHref`: `index.html`
   - Update `RenderSidebar(active, rootRel)` and `RenderIndex(rootRel)` to prepend `rootRel` (`""` for root `index.html`, `"../../"` for subpages) to generated `<a href="...">` links.
3. **Search Relative Fallback (`sdkdocs/stzfiles/search.js`)**:
   - Update `DOCS_ROOT_URL` fallback from `window.location.origin + "/sdkdocs/"` to `new URL(".", (document.currentScript && document.currentScript.src) || window.location.href).href`.
   - Retain relative URLs stored in `search.json` (`docapis/...`).
4. **Base URL Configuration (`_build/internal/tasks/tasks_bundle_docs.go`)**:
   - Update `PublicDocsBaseUrl` from `https://sdk.lp.infinity6.ai/sdkdocs` to `https://sdk.lp.infinity6.ai/release/sdkdocs/latest` for canonical tags and `sitemap.xml`.

---

## Step 3: GitHub Pages Deployment Pipeline (`_build/internal/ghpages/`)
1. **Remove Root `/sdkdocs` Staging**:
   - In `_build/internal/ghpages/ghpages.go`, remove the block that copies `targetReleaseDir/sdkdocs/latest` to `tmpDir/sdkdocs`.
   - *(Optional)* Add a minimal HTML redirect file at `tmpDir/sdkdocs/index.html` with `<meta http-equiv="refresh" content="0; url=/release/sdkdocs/latest/">` to preserve backwards compatibility for existing external bookmarks.
2. **Update gh-pages Unit Tests**:
   - In `_build/internal/ghpages/ghpages_unit_test.go`, update test assertions to verify documentation in `release/sdkdocs/latest/` without requiring physical `/sdkdocs/` at root.

---

## Step 4: Component Tests & Local Server Adjustments
1. **`forgez/forgedoc` Unit Tests**:
   - Update assertions in `forgedocbundle_unit_test.go`, `forgedocnav_unit_test.go`, and `sitemap_unit_test.go` to match the portable relative paths.
2. **`sdkdocs` Web Test & Local Server**:
   - In `sdkdocs/internal/sdkdocsservice/sdkdocsservice.go`, update or add root redirect to `/sdkdocs/index.html` or relative serving.
   - In `sdkdocs/stzfiles/test/docs-test.js`, update test URLs and assertions to match relative paths.

---

## Step 5: Update References Across Monorepo Documentation
1. Update documentation links in `README.md`, `sdkdocs/README.md`, and component READMEs pointing to `https://sdk.lp.infinity6.ai/sdkdocs/...` to use `https://sdk.lp.infinity6.ai/release/sdkdocs/latest/...`.

---

## Step 6: Verification & Testing
1. Run `ghpages` unit tests:
   ```bash
   go test -v ./_build/internal/ghpages/...
   ```
2. Run documentation bundling tests:
   ```bash
   go test -v ./_build/internal/tasks/... -run TestUnitTasksBundleSdkDocs
   ```
3. Run documentation generator and local server tests:
   ```bash
   go test -v ./forgez/forgedoc/... ./sdkdocs/...
   ```
4. Run web verification tests:
   ```bash
   ./build.sh test-web
   ```
5. Verify local staging output of `landing.html` and release indexes to ensure all links resolve correctly.
