export async function call(services, opts) {
  const invoker = typeof services.invoker === "function" ? services.invoker() : services;
  const config = typeof services.config === "function" ? services.config() : services._services ? services._services.config() : {};
  opts = opts || {};
  opts.labels = {
    "servname": "userz",
    ...opts.labels || {}
  };
  return invoker.invokeResult({
    method: "GET",
    url: `${config.servUrls?.["userz"] || ""}/api/userz/conf/settings.json`,
    opts
  });
}
export function sample() {
  return {};
}
