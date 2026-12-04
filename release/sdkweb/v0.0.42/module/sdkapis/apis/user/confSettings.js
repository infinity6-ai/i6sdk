export async function call(invoker, req, opts) {
  const request = req || {};
  const path = "api/userz/conf/settings.json";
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
  return {};
}
