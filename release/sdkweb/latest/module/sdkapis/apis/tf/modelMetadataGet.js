export async function call(services, req, opts) {
  const invoker = typeof services._invoker === "function" ? services._invoker() : typeof services.invoker === "function" ? services.invoker() : services;
  const config = typeof services.config === "function" ? services.config() : services._services ? services._services.config() : {};
  const request = req || {};
  opts = opts || {};
  opts.labels = {
    "servname": "tfinfer",
    ...opts.labels || {}
  };
  return invoker.invokeResult({
    method: "GET",
    url: `${config.servUrls?.["tfinfer"] || ""}/api/model/metadata/${encodeURIComponent(String((request.params || {}).model_name))}/${encodeURIComponent(String((request.params || {}).version))}`,
    opts
  });
}
export function sample() {
  return { "params": { "model_name": "", "version": "" } };
}
