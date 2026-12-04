export async function call(invoker, req, opts) {
  const request = req || {};
  const path = "api/model/dataset/{dataset}/{model_name}/{version}/predict";
  return invoker.invoke({
    method: "POST",
    servname: "tfinfer",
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
      "dataset": "",
      "model_name": "",
      "version": ""
    },
    "payload": {
      "inputs": "",
      "model_partitions": {
        "key": ""
      }
    }
  };
}
