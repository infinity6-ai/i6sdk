export async function call(services, req, opts) {
  const invoker = typeof services.invoker === "function" ? services.invoker() : services;
  const config = typeof services.config === "function" ? services.config() : services._services ? services._services.config() : {};
  const request = req || {};
  opts = opts || {};
  opts.labels = {
    "token_types": "dataset",
    ...opts.labels || {}
  };
  return invoker.invokeResult({
    method: "POST",
    url: `${config.servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String((request.params || {}).dataset))}/stream/relevance-fashion-event`,
    json: request.payload,
    opts
  });
}
export function sample() {
  return { "params": { "dataset": "" }, "payload": { "data": [{ "add_to_cart": { "price": 0, "sku_id": "" }, "click": { "price": 0, "sku_id": "" }, "created_at": "", "dataset": "", "display_id": "", "id": "", "ingested_at": "", "purchase": { "order_id": "", "skus": [{ "qtty": 0, "sku_id": "", "unit_price": 0 }] }, "recraw": { "model_id": "", "model_version": "", "payload": "", "rec_id": "" }, "recshow": { "model_id": "", "model_version": "", "payload": "", "rec_id": "" }, "remove_from_cart": { "price": 0, "sku_id": "" }, "search": { "text": "" }, "session_id": "", "store_id": "", "user_id": "" }] } };
}
