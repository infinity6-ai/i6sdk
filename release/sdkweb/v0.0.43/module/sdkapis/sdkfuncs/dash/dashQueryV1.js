export async function call(services, req, opts) {
  const request = req || {};
  const dataset = request.input && request.input.dataset || "";
  const partitions = request.partitions || {};
  const dashName = request.input && request.input.dash_name || "dash-query";
  return services.dash().query({
    dataset,
    dashName,
    partitions,
    params: request.input,
    service_options: opts
  });
}
export function sample() {
  return {
    "input": {
      "dash_name": "",
      "dataset": "",
      "params": {
        "key": ""
      }
    },
    "partitions": {
      "partitions": {
        "key": ""
      },
      "store_id": ""
    }
  };
}
