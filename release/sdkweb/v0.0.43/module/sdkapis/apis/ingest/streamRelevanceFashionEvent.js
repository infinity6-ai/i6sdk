export async function call(invoker, req, opts) {
  const request = req || {};
  const path = "api/ingest/dataset/{dataset}/stream/relevance-fashion-event";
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
          "add_to_cart": {
            "price": 0,
            "sku_id": ""
          },
          "click": {
            "price": 0,
            "sku_id": ""
          },
          "created_at": "",
          "dataset": "",
          "display_id": "",
          "id": "",
          "ingested_at": "",
          "purchase": {
            "order_id": "",
            "skus": [
              {
                "qtty": 0,
                "sku_id": "",
                "unit_price": 0
              }
            ]
          },
          "recraw": {
            "model_id": "",
            "model_version": "",
            "payload": "",
            "rec_id": ""
          },
          "recshow": {
            "model_id": "",
            "model_version": "",
            "payload": "",
            "rec_id": ""
          },
          "remove_from_cart": {
            "price": 0,
            "sku_id": ""
          },
          "search": {
            "text": ""
          },
          "session_id": "",
          "store_id": "",
          "user_id": ""
        }
      ]
    }
  };
}
