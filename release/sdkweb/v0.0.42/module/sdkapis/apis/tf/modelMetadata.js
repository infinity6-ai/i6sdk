export async function call(invoker, req, opts) {
  const request = req || {};
  const path = "api/model/metadata/{model_name}/{version}";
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
      "model_name": "",
      "version": ""
    }
  };
}
