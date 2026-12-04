# Docs Design Plan

Restyle the `sdkdocs` pages with the design of the `feat/superdoc` branch (`sdkweb/src/site/docs/docs.css` and `sdkweb/internal/sdkwebdocs/docstpl/layout.html.tmpl`). That design follows stack.infinity6.ai: warm light colors, the orange product accent, Manrope/Sora/JetBrains Mono, rounded cards, and Lucide icons.

Only two things are added besides the look: the **Support** box and the **search**. Everything else on that branch stays out:

- the SDK config panel and the account panel;
- "See the requests" (the help dialog);
- Try-It;
- the Types page, module overview pages and cards;
- previous/next links;
- share buttons and copy buttons on `pre`.

## What the superdoc design has, and what we take

| Part | Take it? | Notes |
|---|---|---|
| Design tokens (colors, fonts, radius, shadows) | yes | `:root` block, copied as is |
| Top bar: logo, divider, product name, search box | yes | Logo `i6creation-stack-logo.png` copied from the branch; product name "Reference" |
| Second header bar (config / account / help panels) | no | features |
| Sidebar: section titles, collapsible groups with icon, count and chevron, sub-links with HTTP method badges, active mark | yes | Our sections (APIs, Functions) and groups; link text stays the item id |
| Mobile drawer (menu button, backdrop) | yes | `nav.js` |
| Page rail on the right with Support | yes | Support also shown under the content on narrower screens, as on the branch |
| "On this page" in the rail | yes | `nav.js` |
| Content: page header, section headings, field tables, `pre` blocks | yes | Restyled through CSS on our current markup, with small class additions |
| Dark code blocks (`--code`) | yes | Monaco uses `vs-dark` |
| Footer | yes | "© infinity6" / "i6 SDK reference" |
| Search: `search.json` + `search.js`, results list, sidebar filter, `/` and Ctrl/Cmd+K | yes | |

## Design

### Assets (`sdkdocs/stzfiles`)

- `docs.css` is replaced by the superdoc stylesheet, cut down to the parts above. Our existing rules are kept and restyled: code sample tabs, the editor box, and the `pre` fallback.
- New `search.js`, copied from the branch. Its only change: `DOCS_ROOT_URL` is fixed to `/sdkdocs/`, since our pages use absolute links.
- New `i6creation-stack-logo.png`, copied from the branch.
- The favicon stays ours.

### Templates (`templates/{api,func,index}.html` and the defaults in `forgedocbundle`)

- **Header:** logo, product name, and the search box (with its results list).
- **Body:** `#container` holds `{{sidebar}}`, `<main id="content">` (page header, content, the support box under it, footer), and `<aside id="page-rail">` with the support box.
- The support box is a fixed HTML block, the same as on the branch: email `suporte@infinity6.ai` and WhatsApp `https://wa.me/5519971272931`.
- **Icons:** inline SVG, from the branch's Lucide set.

### Sidebar (`forgedocnav`)

- `RenderSidebar` writes the superdoc markup:
  - one `nav-section` per section (APIs, Functions);
  - per group, a `<details class="nav-group">` (open when it holds the current page) with a `<summary class="nav-group-btn">`: group icon, group name, item count, chevron;
  - a `nav-sublist` of `nav-sublink`s, each with a method badge on API items.
- **HTTP method:** comes from a new `Item.Method`, set from `api.Spec.Method` in `BuildNav`. Functions have none.
- **Group icons:** one map, taken from the branch's `navIcons` / `apiGroupInfos`, with braces for anything not in the map:
  - APIs: dataset → database, ingest → upload, pipe → workflow, tf → box, user → user;
  - functions: auth → file-code-corner, dash → chart-line, infer → sparkles, ingest → upload, relevance → target, tokens → tags.
- **Home:** the home link stays at the top, styled like a group button.
- `RenderIndex` keeps its tables, now with the `field-table` class.

### Search index (`search.json`)

- Written by `forgedocbundle.WriteFiles` next to `index.html`, in the branch's format (`t`, `k`, `u`, `c`, `d`).
- **Entries:**
  - one per page: kind `API` or `Function`, the id, the group as context, and the summary;
  - one per field of its tables: kind `Field`, the dotted path, the page id as context, a link to the page section (`#parameters`, `#request-body`, `#response-body`, `#input`, `#partitions`, `#output`), and the field summary.
- Generated, so it's git-ignored like the pages.

### Code samples and Monaco

- The tabs and the editor box get the superdoc code-box look: dark header bar with the tabs, rounded box, shadow.
- Monaco switches to `vs-dark`.

## Steps

1. ✅ **Assets:** `docs.css` (the branch's design sections plus our parts in the same style), `search.js`, `nav.js` and the logo.
2. ✅ **Templates:** header, container, rail, support box and footer, generated from one frame for the three templates and their defaults.
3. ✅ **Sidebar:** new `RenderSidebar` markup, `Item.Method`, group icons, and ids on the index sections (for "On this page"). The tables already had `class="fields"`, which the CSS styles as field tables. `forgedocnav` and bundle tests updated.
4. ✅ **Search index:** `forgedocbundle/search.go` (`SearchIndex`), `search.json` in `WriteFiles`, `.gitignore`, and tests.
5. ✅ **Code sample look:** `RenderSection` writes a `code-box-wrapper` with the tabs in its header. Monaco uses an `i6-dark` theme (`vs-dark` on the `--code` background).
6. ✅ **Web test:** `docs-test.js` checks that the search finds a page and a field, the sidebar filter, the sidebar icons/counts/badges, support inline and in the rail, "On this page", and the mobile drawer.
7. **Run it:** `go generate`, start the server, then check the pages in the browser.

## Decisions

- **"On this page" is taken.** The rail lists the page's section headings (from `nav.js`) above Support.
- **The mobile drawer is taken:** below 1024px a menu button opens the sidebar, with a backdrop.
- **Code is dark:** `pre` blocks and Monaco (`vs-dark`) use the branch's code colors.
- **Product name:** "Reference".
- `nav.js` is taken from the branch for the header height, the drawer, the active-link scroll and "On this page". Its share buttons and copy buttons are left out (features).
