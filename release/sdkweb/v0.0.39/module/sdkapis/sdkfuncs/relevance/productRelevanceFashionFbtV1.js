export async function call(services, req, opts) {
  const request = req || {};
  const dataset = request.input && request.input.dataset || "";
  const partitions = request.partitions || {};
  const modelName = "fashion-fbt";
  return services.infer().run({
    dataset,
    model_name: modelName,
    partitions,
    params: request.input,
    service_options: opts
  });
}
export function sample() {
  return {
    "input": {
      "dataset": "",
      "session_id": "",
      "skus": [
        {
          "sku_id": ""
        }
      ],
      "user_id": ""
    },
    "partitions": {
      "store_id": ""
    }
  };
}
