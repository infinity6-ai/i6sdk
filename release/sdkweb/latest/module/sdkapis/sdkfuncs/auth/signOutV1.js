export async function call(services, req, opts) {
  const auth = services.auth();
  return await auth.signOut();
}
export function sample() {
  return { "input": { "refresh_token": "" } };
}
