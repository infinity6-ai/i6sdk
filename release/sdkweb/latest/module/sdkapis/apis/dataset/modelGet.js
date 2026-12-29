export async function call(services, req, opts) {
  const invoker = typeof services._invoker === "function" ? services._invoker() : typeof services.invoker === "function" ? services.invoker() : services;
  const config = typeof services.config === "function" ? services.config() : services._services ? services._services.config() : {};
  const request = req || {};
  opts = opts || {};
  opts.labels = {
    "token_types": "dataset",
    ...opts.labels || {}
  };
  return invoker.invokeResult({
    method: "POST",
    url: `${config.servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String((request.params || {}).dataset))}/model-signed-get/${encodeURIComponent(String((request.params || {}).model_name))}`,
    json: request.payload,
    opts
  });
}
export function sample() {
  return { "params": { "dataset": "", "model_name": "" }, "payload": { "model_partitions": { "key": "" }, "model_version": "" } };
}
