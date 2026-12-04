export async function call(services, req, opts) {
  const request = req || {};
  const dataset = request.input && request.input.dataset || "";
  const partitions = request.partitions || {};
  const modelName = request.input && request.input.model_name || "";
  return services.infer().run({
    dataset,
    modelName,
    partitions,
    params: request.input,
    service_options: opts
  });
}
export function sample() {
  return {
    "input": {
      "dataset": "",
      "limit": 0,
      "model_name": "",
      "params": {
        "key": ""
      },
      "session_id": "",
      "user_id": ""
    },
    "partitions": {
      "store_id": "",
      "version": ""
    }
  };
}
