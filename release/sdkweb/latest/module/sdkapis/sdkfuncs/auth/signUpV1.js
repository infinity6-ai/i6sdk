export async function call(services, req, opts) {
  const auth = services.auth();
  return await auth.signUp(req?.input?.email || "", req?.input?.password || "");
}
export function sample() {
  return { "input": { "app": "", "email": "", "password": "" } };
}
