# SDK Docs Design — Plan

The SDK docs will be hosted on **stack.infinity6.ai**, so they get that site's look: the same logo, favicon, colors, fonts, icons and layout. A reader moving between the stack pages and the SDK reference should not notice a change of site.

**The content does not change.** Page text, method docs, field tables, examples and Try it stay as they are; we maintain them. Only the look (CSS, layout template, images) changes, and we add a **Support** box.

**Everything is in English**, including the new labels (the stack site's English version, `stack.infinity6.ai/en`, is the reference for wording).

- **Scope:** `sdkweb/src/site/docs/*` (CSS, JS, images) and `sdkweb/cmdsdkweb/docstpl/*` (HTML templates). No Go logic changes beyond what a template needs.
- **Out of scope:** the stack site's own pages (Getting started, Guides, Decision engines, ...), the "Ask the docs" chat assistant, translations.

## Decisions

- **Light only.** The stack site has no dark mode, so ours is dropped.
- **No Console button, GitHub icon, language picker or status line** in the header.
- **Header label stays ours:** logo · divider · "Web SDK".
- **Second bar starts with "Back to stack.infinity6.ai"**, a link to the stack home (no language switch).
- **Our How / SDK config / Account panels stay**, in the second bar under the header.
- **Fonts exactly as the stack site:** same font lists, nothing loaded.
- **Support box without the Assistant row** (we have no chat).

---

## What we take from stack.infinity6.ai

| Part | stack.infinity6.ai | Our docs today |
| --- | --- | --- |
| Logo | `i6Creation Stack` image (463×69), 24px high | infinity6 logo + "Web SDK" |
| Favicon | `favicon.png` (64×64 infinity mark) | infinity6 favicon |
| Colors | Warm light palette: background `oklch(98.8% .004 70)`, text `oklch(32% .014 55)`, accent orange `oklch(67% .13 40)`, borders `oklch(92.5% .011 70)`, dark code boxes `oklch(19% .025 255)` | Blue/navy palette, light and dark |
| Fonts | Text `Manrope`, headings `Sora`, code `JetBrains Mono` (with system fallbacks) | `Inter`, system mono |
| Icons | Lucide line icons (inline SVG) | none |
| Header | 64px, sticky, blurred; logo · divider · label; search with `⌘ K`; a 40px second bar under it | 72px, logo, search, SDK panels |
| Left sidebar | 15rem; uppercase group labels (`START HERE`, `BUILD`); collapsible items with an icon and a chevron; sub-links on a thin left line | 296px, flat lists |
| Right rail | `ON THIS PAGE` links + **Support** box (shown from 1280px wide) | none |
| Cards | Rounded, thin border, small shadow, lift and accent border on hover, round accent icon | Plain cards |
| Code boxes | Dark box with three dots, a file name and a copy button | Dark box |
| Section labels | Small orange uppercase "kicker" above headings | none |

## Support box

Copied from the stack site's right rail, in English:

> **SUPPORT** — Implementation support
> Official channels for questions during integration.
>
> - **Email** — Response within 1 business day — *Send email* (`suporte@infinity6.ai`)
> - **WhatsApp** — Response according to the support queue — *Open WhatsApp* (`+55 19 97127-2931`, opens `wa.me/5519971272931`)

On screens under 1280px the right rail is hidden, so the box is also shown at the bottom of the page content.

## Steps

| Step | What | State |
| --- | --- | --- |
| 1 | **Assets:** copy the stack logo and favicon into `src/site/docs/`, use them in the layout | done |
| 2 | **Theme:** replace the CSS color, font, radius and shadow values with the stack ones; remove the dark theme | done |
| 3 | **Header:** stack header row and second bar; our How / SDK config / Account panels move into the second bar | done |
| 4 | **Left sidebar:** group labels, Lucide icons, collapsible groups, sub-link line, active state in accent | done |
| 5 | **Content:** cards, headings, kickers, field tables and code boxes (Try it included) in the stack style | done |
| 6 | **Right rail:** `ON THIS PAGE` built from the page's `h2` sections, plus the Support box | done |
| 7 | **Support at the bottom** of the content for narrow screens | done |
| 8 | **Check:** unit tests, rebuild, look at every page type (home, section, method, types, 404) | done, except the look in a browser |

## How it was built

- **Icons:** `cmdsdkweb/docsicons.go` holds the Lucide icons as SVG paths, with one icon per module (`navIcons`). Templates call `{{icon "name"}}` and `{{navIcon .Id}}`.
- **Sidebar groups** are `<details>`: the group of the current page is open when the page is built, so the sidebar works without JavaScript. Each group starts with an **Overview** link to its section page.
- **`nav.js`** (new): menu button and drawer on narrow screens, header height for the sticky columns, `ON THIS PAGE` links with the current section marked, copy buttons on code blocks.
- **Method page sections** have ids (`description`, `request`, `response`, `try-it`, `example`), so they can be linked and listed in `ON THIS PAGE`.
- **Content width:** the stack site caps its text column at 48rem; ours keeps the full width, so field tables and code boxes use the space.

## After the redesign

- **Search results:** the header search lists methods, APIs, functions, modules, types and fields from `search.json` (written by the docs build), with arrow keys and Enter. The sidebar is still filtered as you type.
- **Response example:** method pages show a sample of the response (`response.json`) after the response table: the payload for APIs, the output for functions, the returned object for module methods. It comes from the same sample generator as Try it.
- **Previous / Next** links at the end of every method page, in sidebar order.
- **Hosting:** the docs are built for the root of `stack.infinity6.ai` (`--base-url` default, used by the sitemap). Where they are published is decided outside this PR.

## Before the PR

- **Missing docs:** the 32 missing summaries are written after this PR; until then the docs build with `--allow-missing`.
- **Page titles:** the home page title is `i6 Web SDK Reference`; every other page ends with `— i6 Web SDK`, the name in the header.
- **Types page:** no empty Methods section; type and field docs are rendered as Markdown, like on the other pages.
- **Optional fields:** a field is marked optional only when its type says so (`?`); the wording of its doc is never used.
- **404 page:** links its CSS, logo and home from the docs root (the path of `--base-url`), so it is styled at any missing path.
- **Sitemap:** a `--base-url` ending with `/` gives no `//` in the URLs.

## Notes

- The stack site names its fonts but does not load them, so a visitor without them installed sees the system fonts. We use the same font lists, so both sites look the same on any machine.
- Lucide icons are copied as inline SVG (ISC license); no icon library is added.
- The search box keeps the `/` shortcut and adds `⌘ K` / `Ctrl K`, like the stack site. It shows no shortcut hint.
