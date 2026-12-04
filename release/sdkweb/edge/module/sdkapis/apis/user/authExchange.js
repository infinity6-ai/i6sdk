export async function call(invoker, req, opts) {
  const request = req || {};
  const path = "api/userz/auth/exchange";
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
    "payload": {
      "code": "",
      "code_verifier": "",
      "ext": ""
    }
  };
}
