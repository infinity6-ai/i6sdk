export async function call(services, req, selectResults, opts) {
  if (typeof selectResults === "object" && opts === void 0) {
    opts = selectResults;
    selectResults = void 0;
  }
  const infer = services.infer();
  const partitions = {
    version: "v1",
    ...req?.partitions || {}
  };
  const results = await infer.run({
    dataset: req.input.dataset,
    modelName: "relevance-fashion-fbt",
    params: req.input,
    partitions,
    sessionId: req.input?.session_id,
    userId: req.input?.user_id,
    eventApi: "ingestStreamRelevanceFashionEvent",
    serviceOptions: opts
  });
  return await infer.selectResults({
    dataset: req.input.dataset,
    modelName: "relevance-fashion-fbt",
    partitions,
    req,
    results,
    recId: results.rec_id,
    sessionId: req.input?.session_id,
    userId: req.input?.user_id,
    eventApi: "ingestStreamRelevanceFashionEvent",
    selectResults,
    serviceOptions: opts
  });
}
export function sample() {
  return { "input": { "dataset": "", "session_id": "", "skus": [{ "sku_id": "" }], "user_id": "" }, "partitions": { "store_id": "" } };
}
