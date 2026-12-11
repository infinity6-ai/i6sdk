export async function call(services, req, opts) {
  const tokens = services.tokens();
  const token = await tokens.getValidDatasetAccessToken(req?.input?.dataset || "");
  return { ingest_token: token, dataset: req?.input?.dataset || "" };
}
export function sample() {
  return { "input": { "dataset": "", "offline": false, "token": "" } };
}
