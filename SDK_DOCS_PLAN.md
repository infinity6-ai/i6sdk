# SDK Docs — Missing docs

The build prints the exact list of missing docs. We fix all of them in doc comments only: no names, signatures or behaviour. Today `./build.sh docs` (without `--allow-missing`) reports 32:

| Where | Missing | Fixed in |
| --- | --- | --- |
| `sdk.infer().callModel` | the method, param `inputs`, param `opts` (3) | JSDoc in `sdkweb/src/main/infer/infer.js` |
| `dsz-list-payments` | 12 response fields | field summaries in the `apicollectionz` spec |
| `dsz-list-plans` | 12 response fields | field summaries in the `apicollectionz` spec |
| `dsz-signed-url` | 3 fields | field summaries in the `apicollectionz` spec |
| `dsz-domain-get` | 2 fields | field summaries in the `apicollectionz` spec |

Once the list is empty, `build.sh docs` runs without `--allow-missing`.
