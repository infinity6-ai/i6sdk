export async function call(invoker, req, opts) {
  const request = req || {};
  const path = "api/userz/token/check";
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
      "authorization": "",
      "x_i6_signature": ""
    },
    "payload": {
      "body": "",
      "method": "",
      "path": "",
      "query": "",
      "signature": "",
      "token": ""
    }
  };
}
