export async function call(services, req, opts) {
  const dash = services.dash();
  return await dash.query({
    dataset: req?.input?.dataset,
    dashName: "relevance-fashion-dash-list-showcase-categories",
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
  return { "input": { "dataset": "" }, "partitions": { "store_id": "" } };
}
