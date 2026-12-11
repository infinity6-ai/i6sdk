export async function call(services, req, opts) {
  const auth = services.auth();
  return await auth.signIn(req?.input?.email || "", req?.input?.password || "");
}
export function sample() {
  return { "input": { "app": "", "email": "", "password": "" } };
}
