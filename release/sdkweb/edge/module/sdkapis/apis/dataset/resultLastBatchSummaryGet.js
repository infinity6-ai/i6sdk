export async function call(invoker, req, opts) {
  const request = req || {};
  const path = "api/ds/dataset/{dataset}/results/last-batch-summary";
  return invoker.invoke({
    method: "GET",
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
    "query": {
      "store_id": "",
      "table": ""
    }
  };
}
