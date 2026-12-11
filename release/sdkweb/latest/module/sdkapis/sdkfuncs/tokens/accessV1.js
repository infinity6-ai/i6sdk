export async function call(services, req, opts) {
  const tokens = services.tokens();
  const token = await tokens.getValidAccessToken();
  return { access_token: token };
}
export function sample() {
  return { "input": { "skew_seconds": 0 } };
}
