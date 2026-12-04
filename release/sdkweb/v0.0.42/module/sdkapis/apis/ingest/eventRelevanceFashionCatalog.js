export async function call(invoker, req, opts) {
  const request = req || {};
  const path = "api/ingest/dataset/{dataset}/event/relevance-fashion-catalog/text.txt";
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
      "id": "",
      "inactive": false,
      "product_id": "",
      "sku_ds": "",
      "sku_id": "",
      "store_id": ""
    }
  };
}
