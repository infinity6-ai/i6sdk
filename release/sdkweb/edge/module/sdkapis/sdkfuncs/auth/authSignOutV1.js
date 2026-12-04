export async function call(services, req, opts) {
  const request = req || {};
  return services.auth().signOut();
}
export function sample() {
  return {
    "input": {
      "refresh_token": ""
    }
  };
}
