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
    url: `${config.servUrls?.["userz"] || ""}/api/userz/auth/signin/password`,
    json: request.payload,
    opts
  });
}
export function sample() {
  return { "payload": { "app": "", "code_challenge": "", "email": "", "password": "" } };
}
