export async function call(invoker, req, opts) {
  const request = req || {};
  const path = "api/userz/refresh-dataset";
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
      "x_i6_signature": ""
    },
    "payload": {
      "dataset": "",
      "exp_seconds": 0,
      "newlabels": {
        "key": ""
      },
      "subgrants": 0,
      "subsolution": "",
      "unbound": false
    }
  };
}
