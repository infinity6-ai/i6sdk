export async function call(invoker, req, opts) {
  const request = req || {};
  const path = "api/userz/auth/google";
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
      "app": "",
      "code_challenge": "",
      "id_token": ""
    }
  };
}
