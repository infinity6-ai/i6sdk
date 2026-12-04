export async function call(services, req, opts) {
  const request = req || {};
  const dataset = request.input && request.input.dataset || "";
  const partitions = request.partitions || {};
  const dashName = "relevance-fashion-dash-list-showcase-categories";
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
      "dataset": ""
    },
    "partitions": {
      "store_id": ""
    }
  };
}
