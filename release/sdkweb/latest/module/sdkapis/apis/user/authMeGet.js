export async function call(invoker, req, opts) {
  const request = req || {};
  const path = "api/userz/auth/me";
  return invoker.invoke({
    method: "GET",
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
    }
  };
}
