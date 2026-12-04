export async function call(invoker, req, opts) {
  const request = req || {};
  const path = "api/ingest/dataset/{dataset}/stream/relevance-fashion-catalog";
  return invoker.invoke({
    method: "POST",
    servname: "decsuite",
    path,
    query: request.query,
    headers: request.headers,
    body: request.payload,
    opts
  });
}
export function sample() {
  return {
    "params": {
      "dataset": ""
    },
    "payload": {
      "data": [
        {
          "id": "",
          "inactive": false,
          "product_id": "",
          "sku_ds": "",
          "sku_id": "",
          "store_id": ""
        }
      ]
    }
  };
}
