export async function call(services, req, selectResults, opts) {
  if (typeof selectResults === "object" && opts === void 0) {
    opts = selectResults;
    selectResults = void 0;
  }
  const infer = services._infer();
  const partitions = {
    version: "v1",
    ...req?.partitions || {}
  };
  const results = await infer.run({
    dataset: req?.input?.dataset,
    modelName: "relevance-fashion-fbt",
    params: req?.params || req?.input?.params || req?.input,
    partitions,
    eventTable: "relevance-fashion-infer-event-fbt",
    serviceOptions: opts
  });
  return await infer.selectResults({
    dataset: req?.input?.dataset,
    modelName: "relevance-fashion-fbt",
    partitions,
    params: req?.params || req?.input?.params || req?.input,
    req,
    results,
    recId: results.rec_id,
    eventTable: "relevance-fashion-infer-event-fbt",
    selectResults,
    serviceOptions: opts
  });
}
export function sample() {
  return { "input": { "dataset": "" }, "params": { "display_id": "", "max_results": 0, "session_id": "", "skus": [{ "sku_id": "" }], "user_id": "" }, "partitions": { "store_id": "", "version": "" } };
}
