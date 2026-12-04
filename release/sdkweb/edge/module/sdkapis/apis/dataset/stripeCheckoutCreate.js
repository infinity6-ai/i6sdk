export async function call(invoker, req, opts) {
  const request = req || {};
  const path = "api/stripe/checkout";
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
    "payload": {
      "campaign_state": "",
      "cancel_url": "",
      "dataset_name": "",
      "document": "",
      "payment_email": "",
      "payment_phone": "",
      "plan": "",
      "success_url": "",
      "user_exchange_callback_url": ""
    }
  };
}
