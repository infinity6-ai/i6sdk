export async function call(invoker, req, opts) {
  const request = req || {};
  const path = "api/userz/dataset-refresh-token/{dataset}/jti/{jti}";
  return invoker.invoke({
    method: "DELETE",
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
      "dataset": "",
      "jti": ""
    }
  };
}
