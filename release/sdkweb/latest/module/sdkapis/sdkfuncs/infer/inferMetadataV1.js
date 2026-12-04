export async function call(services, req, opts) {
  const request = req || {};
  const modelName = request.input && request.input.model_name || "";
  const version = request.partitions && request.partitions.version || "v1";
  return services.infer().metadata(modelName, version);
}
export function sample() {
  return {
    "input": {
      "dataset": "",
      "model_name": ""
    },
    "partitions": {
      "version": ""
    }
  };
}
