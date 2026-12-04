export async function call(invoker, req, opts) {
  const request = req || {};
  const path = "api/userz/attenuate";
  return invoker.invoke({
    method: "POST",
    servname: "userz",
    path,
    query: request.query,
    headers: request.headers,
    body: request.payload,
    opts
  });
}
export function sample() {
  return {
    "headers": {
      "authorization": ""
    },
    "payload": {
      "exp_seconds": 0,
      "newlabels": {
        "key": ""
      },
      "subgrants": 0,
      "subsolution": ""
    }
  };
}
