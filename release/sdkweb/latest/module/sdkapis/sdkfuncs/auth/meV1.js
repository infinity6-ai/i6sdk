export async function call(services, req, opts) {
  const auth = services.auth();
  return await auth.me();
}
export function sample() {
  return { "input": { "access_token": "" } };
}
