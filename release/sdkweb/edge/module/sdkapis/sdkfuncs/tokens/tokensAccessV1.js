export async function call(services, req, opts) {
  const request = req || {};
  const token = await services.tokens().getValidAccessToken();
  return { access_token: token };
}
export function sample() {
  return {
    "input": {
      "skew_seconds": 0
    }
  };
}
