export async function call(services, req, opts) {
  const invoker = typeof services.invoker === "function" ? services.invoker() : services;
  const config = typeof services.config === "function" ? services.config() : services._services ? services._services.config() : {};
  const request = req || {};
  opts = opts || {};
  opts.labels = {
    "servname": "userz",
    ...opts.labels || {}
  };
  return invoker.invokeResult({
    method: "POST",
    url: `${config.servUrls?.["userz"] || ""}/api/userz/refresh-dataset`,
    headers: request.headers,
    json: request.payload,
    opts
  });
}
export function sample() {
  return { "headers": { "x_i6_signature": "" }, "payload": { "dataset": "", "exp_seconds": 0, "newlabels": { "key": "" }, "subgrants": 0, "subsolution": "", "unbound": false } };
}
