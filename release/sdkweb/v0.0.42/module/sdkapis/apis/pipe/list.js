export async function call(invoker, req, opts) {
  const request = req || {};
  const path = "api/pipe/dataset/{dataset}/list";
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
      "cursor": "",
      "limit": 0,
      "name": "",
      "solution_domain": "",
      "status": ""
    }
  };
}
