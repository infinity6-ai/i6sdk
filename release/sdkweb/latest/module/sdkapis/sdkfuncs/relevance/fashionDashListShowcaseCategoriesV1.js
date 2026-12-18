export async function call(services, req, opts) {
  const dash = services._dash();
  const partitions = {
    version: "v1",
    ...req?.partitions || {}
  };
  const result = await dash.query({
    dataset: req?.input?.dataset,
    dashName: "relevance-fashion-dash-list-showcase-categories",
    table: "results.relevance-fashion-store-dash",
    partitions,
    serviceOptions: opts
  });
  if (result && typeof result === "object" && !("results" in result) && "rows" in result) {
    return { results: result };
  }
  return result;
}
export function sample() {
  return { "input": { "dataset": "" }, "partitions": { "store_id": "" } };
}
