export async function call(invoker, req, opts) {
  const request = req || {};
  const path = "api/pipe/dataset/{dataset}/start/relevance_fashion/relevance-fashion-batch-ingest";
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
      "ingest_id": "",
      "table": ""
    }
  };
}
