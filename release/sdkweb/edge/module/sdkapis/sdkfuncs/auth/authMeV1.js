export async function call(services, req, opts) {
  const request = req || {};
  return services.auth().me();
}
export function sample() {
  return {
    "input": {
      "access_token": ""
    }
  };
}
