export async function call(services, req, opts) {
  const dash = services.dash();
  return await dash.query({
    dataset: req?.input?.dataset,
    dashName: "relevance-fashion-dash-impacted-metrics-by-showcase-category",
    table: "results.relevance-fashion-store-dash",
    partitions: {
      version: "v1",
      ...req?.partitions || {}
    },
    params: req?.input,
    serviceOptions: opts
  });
}
export function sample() {
  return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
}
