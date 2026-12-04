export async function call(invoker, req, opts) {
  const request = req || {};
  const path = "api/ds/dataset/{dataset}/model-signed-get/{model_name}";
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
      "dataset": "",
      "model_name": ""
    },
    "payload": {
      "model_partitions": {
        "key": ""
      },
      "model_version": ""
    }
  };
}
