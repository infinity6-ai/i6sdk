export async function call(services, req, opts) {
  const request = req || {};
  return services.auth().signUp(request.input && request.input.email || "", request.input && request.input.password || "");
}
export function sample() {
  return {
    "input": {
      "app": "",
      "email": "",
      "password": ""
    }
  };
}
