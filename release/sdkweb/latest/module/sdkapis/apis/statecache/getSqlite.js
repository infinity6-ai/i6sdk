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
    method: "GET",
    url: `${config.servUrls?.["decsuite"] || ""}/api/statecache/dataset/${encodeURIComponent(String((request.params || {}).dataset))}/statecache/${encodeURIComponent(String((request.params || {}).name))}/sqlite`,
    query: request.query,
    headers: request.headers,
    opts
  });
}
export function sample() {
  return { "headers": { "if_none_match": "" }, "params": { "dataset": "", "name": "" }, "query": { "etag": "", "if_none_match": "", "store_id": "" } };
}
