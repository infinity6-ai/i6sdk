export async function call(a,t,n){return await a.auth().signUp(t?.input?.email||"",t?.input?.password||"")}export function sample(){return{input:{app:"",email:"",password:""}}}
