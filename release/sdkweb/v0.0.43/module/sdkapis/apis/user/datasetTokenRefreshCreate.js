export async function call(invoker, req, opts) {
  const request = req || {};
  const path = "api/userz/dataset-refresh-token/{dataset}";
  return invoker.invoke({
    method: "POST",
    servname: "userz",
    path,
    query: request.query,
    headers: request.headers,
    body: request.payload,
    opts
  });
}
export function sample() {
  return {
    "headers": {
      "authorization": ""
    },
    "params": {
      "dataset": ""
    },
    "payload": {
      "annotation": "",
      "exp_seconds": 0,
      "grants": 0,
      "labels": {
        "key": ""
      },
      "solution": ""
    }
  };
}
