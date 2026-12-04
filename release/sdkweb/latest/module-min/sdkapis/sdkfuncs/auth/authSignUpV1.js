export async function call(n,p,u){const t=p||{};return n.auth().signUp(t.input&&t.input.email||"",t.input&&t.input.password||"")}export function sample(){return{input:{app:"",email:"",password:""}}}
