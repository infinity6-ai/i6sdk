export async function call(services, req, opts) {
  const invoker = typeof services._invoker === "function" ? services._invoker() : typeof services.invoker === "function" ? services.invoker() : services;
  const config = typeof services.config === "function" ? services.config() : services._services ? services._services.config() : {};
  const request = req || {};
  opts = opts || {};
  opts.labels = {
    "servname": "userz",
    "token_types": "user",
    ...opts.labels || {}
  };
  return invoker.invokeResult({
    method: "POST",
    url: `${config.servUrls?.["userz"] || ""}/api/userz/dataset-access-token/${encodeURIComponent(String((request.params || {}).dataset))}`,
    headers: request.headers,
    json: request.payload,
    opts
  });
}
export function sample() {
  return { "headers": { "authorization": "" }, "params": { "dataset": "" }, "payload": { "client_pub_key": "", "exp_seconds": 0, "grants": 0, "labels": { "key": "" }, "solution": "" } };
}
