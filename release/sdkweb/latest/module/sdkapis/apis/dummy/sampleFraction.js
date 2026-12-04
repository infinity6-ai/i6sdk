export async function call(invoker, req, opts) {
  const request = req || {};
  const path = "api/gox/routez/sample/fraction/{numerator}/{denominator}";
  return invoker.invoke({
    method: "POST",
    servname: "decsuite",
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
      "x_i6_trace_id": ""
    },
    "params": {
      "denominator": 0,
      "numerator": 0
    },
    "payload": {
      "messages": [
        {
          "message": ""
        }
      ],
      "reason": ""
    },
    "query": {
      "precision": 0,
      "smsg": {
        "message": ""
      }
    }
  };
}
