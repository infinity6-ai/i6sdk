export async function call(t,p,u){const n=p||{};return t.auth().signIn(n.input&&n.input.email||"",n.input&&n.input.password||"")}export function sample(){return{input:{app:"",email:"",password:""}}}
