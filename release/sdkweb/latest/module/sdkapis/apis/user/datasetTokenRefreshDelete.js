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
    method: "DELETE",
    url: `${config.servUrls?.["userz"] || ""}/api/userz/dataset-refresh-token/${encodeURIComponent(String((request.params || {}).dataset))}/jti/${encodeURIComponent(String((request.params || {}).jti))}`,
    headers: request.headers,
    opts
  });
}
export function sample() {
  return { "headers": { "authorization": "" }, "params": { "dataset": "", "jti": "" } };
}
