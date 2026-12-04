export async function call(invoker, req, opts) {
  const request = req || {};
  const path = "api/ingest/dataset/{dataset}/get-url";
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
      "amount": 0,
      "partitions": {
        "key": ""
      },
      "table": ""
    }
  };
}
