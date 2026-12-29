export async function call(services, req, opts) {
  const invoker = typeof services._invoker === "function" ? services._invoker() : typeof services.invoker === "function" ? services.invoker() : services;
  const config = typeof services.config === "function" ? services.config() : services._services ? services._services.config() : {};
  const request = req || {};
  return invoker.invokeResult({
    method: "POST",
    url: `${config.servUrls?.["decsuite"] || ""}/api/gox/routez/sample/fraction/${encodeURIComponent(String((request.params || {}).numerator))}/${encodeURIComponent(String((request.params || {}).denominator))}`,
    query: request.query,
    headers: request.headers,
    json: request.payload,
    opts
  });
}
export function sample() {
  return { "headers": { "x_i6_trace_id": "" }, "params": { "denominator": 0, "numerator": 0 }, "payload": { "messages": [{ "message": "" }], "reason": "" }, "query": { "precision": 0, "smsg": { "message": "" } } };
}
