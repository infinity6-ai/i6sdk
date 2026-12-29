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
    url: `${config.servUrls?.["decsuite"] || ""}/api/statecache/dataset/${encodeURIComponent(String((request.params || {}).dataset))}/statecache/${encodeURIComponent(String((request.params || {}).name))}/init`,
    query: request.query,
    json: request.payload,
    opts
  });
}
export function sample() {
  return { "params": { "dataset": "", "name": "" }, "payload": { "max_row_size": 0, "max_rows": 0 }, "query": { "store_id": "" } };
}
