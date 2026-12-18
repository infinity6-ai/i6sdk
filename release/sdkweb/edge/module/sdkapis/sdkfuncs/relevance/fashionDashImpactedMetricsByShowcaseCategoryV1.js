export async function call(services, req, opts) {
  const dash = services._dash();
  const partitions = {
    version: "v1",
    ...req?.partitions || {}
  };
  const result = await dash.query({
    dataset: req?.input?.dataset,
    dashName: "relevance-fashion-dash-impacted-metrics-by-showcase-category",
    table: "results.relevance-fashion-store-dash",
    partitions,
    params: {
      dataset: req?.input?.dataset,
      partitions,
      params: req?.input?.params || req?.input
    },
    serviceOptions: opts
  });
  if (result && typeof result === "object" && !("results" in result) && "rows" in result) {
    return { results: result };
  }
  return result;
}
export function sample() {
  return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
}
