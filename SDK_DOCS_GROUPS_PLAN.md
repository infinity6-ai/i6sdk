# SDK Docs — Grouped calls

The SDK now groups its APIs and functions by product (`apicollectionz.ApiGroup` / `FuncGroup`):

```js
await sdk.apis().dataset().createStore({ ... })
await sdk.funcs().relevance().fashionFbtV1({ ... })
```

The flat names (`sdk.apis().dszCreateStore`, `sdk.funcs().productRelevanceFashionFbtV1`) still work, but the docs site shows only the grouped calls.

## What the site shows

| Where | Before | After |
| --- | --- | --- |
| Sidebar, API Reference | one "APIs" list with 55 methods | one collapsible list per group: Dataset, Ingest, Pipe, Tf, User |
| Sidebar, Functions | one "Functions" list | one collapsible list per group: Relevance |
| `apis.html`, `functions.html` | cards for every method | one card per group (call, summary, method count), then each group's methods under a heading |
| Group page (new) | — | `apis/dataset.html`: call `sdk.apis().dataset()`, summary, method cards |
| Method page | `apis/dsz-create-store.html`, call `sdk.apis().dszCreateStore` | `apis/dataset-create-store.html`, call `sdk.apis().dataset().createStore` |
| Function page | `functions/product-relevance-fashion-fbt.html` | `functions/relevance-fashion-fbt-v1.html`, call `sdk.funcs().relevance().fashionFbtV1` |
| Try it code | flat call | grouped call |
| Try it autocomplete | — | completes `sdk.apis().dataset().` (the group accessors were typed `() => any`) |
| Search | method title, flat call | method title, grouped call as context; groups are results too |
| Prev / Next | across all APIs | across all APIs, in sidebar order (group by group) |

URLs and names on the site have no `z` (`dsz`, `ingestz`, ...).

## Steps

All done; `go test ./internal/... ./cmdsdkweb/...` passes and `build.sh docs --allow-missing` builds the site.

1. Group model in `sdkwebdocs`: group of each API / function, method name without the group prefix (the same rule as `forgejsapi` / `forgejssdkfunc`), group title, summary and icon. A group with no summary is a missing doc.
2. Pages: group pages, overviews by group, method pages at the new slugs with the grouped call path, prev / next within the group.
3. Sidebar: one collapsible group per API / function group, opened on its pages.
4. Search entries for groups; method context is the grouped call.
5. Autocomplete: type `_wrapCallable` in the generated JS so the group accessors keep their class type in the `.d.ts`.
6. Tests: update the page test; check that every call path the docs print exists in the generated `sdkapis.js`.
7. Build `./build.sh docs --allow-missing` and check the pages.

## Notes

- `_wrapCallable` is typed in `forgez/forgejs/forgejsapi/forgejsapi.go`. sdkweb's `go.mod` pins the released `forgez`, so outside the `go.work` the autocomplete fix lands with the next `forgez` release.
- The infer demo (`src/site/infer-demo`) uses `sdk.funcs().relevance()` too.

## Decisions

- Old method URLs: no redirects.
- Try it autocomplete: the flat names stay listed next to the groups.
- Infer demo: switched to the grouped calls.
