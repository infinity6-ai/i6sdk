export async function call(services, req, opts) {
  const invoker = typeof services._invoker === "function" ? services._invoker() : typeof services.invoker === "function" ? services.invoker() : services;
  const config = typeof services.config === "function" ? services.config() : services._services ? services._services.config() : {};
  const request = req || {};
  opts = opts || {};
  opts.labels = {
    "token_types": "user",
    ...opts.labels || {}
  };
  return invoker.invokeResult({
    method: "GET",
    url: `${config.servUrls?.["decsuite"] || ""}/api/ds/solution/${encodeURIComponent(String((request.params || {}).solution))}/plans`,
    opts
  });
}
export function sample() {
  return { "params": { "solution": "" } };
}
