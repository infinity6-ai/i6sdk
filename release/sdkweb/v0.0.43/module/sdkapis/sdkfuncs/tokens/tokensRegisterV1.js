export async function call(services, req, opts) {
  const request = req || {};
  const token = await services.tokens().getValidDatasetAccessToken(request.input && request.input.dataset || "");
  return { ingest_token: token, dataset: request.input && request.input.dataset || "" };
}
export function sample() {
  return {
    "input": {
      "dataset": "",
      "offline": false,
      "token": ""
    }
  };
}
