export async function call(invoker, req, opts) {
  const request = req || {};
  const path = "api/userz/auth/signup/password";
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
      "email": "",
      "password": ""
    }
  };
}
