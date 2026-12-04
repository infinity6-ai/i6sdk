export async function call(services, req, opts) {
  const request = req || {};
  const dataset = request.input && request.input.dataset || "";
  const partitions = request.partitions || {};
  const dashName = "relevance-fashion-dash-impacted-metrics-by-showcase-category";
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
      "dataset": "",
      "params": {
        "max_year_month": "",
        "min_year_month": ""
      }
    },
    "partitions": {
      "store_id": ""
    }
  };
}
