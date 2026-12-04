export async function call(invoker, req, opts) {
  const request = req || {};
  const path = "api/userz/auth/device/token";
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
      "device_code": ""
    }
  };
}
