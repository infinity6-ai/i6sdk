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
    modelName: req?.input?.model_name || "infer-run",
    params: req.input,
    partitions,
    sessionId: req.input?.session_id,
    userId: req.input?.user_id,
    eventApi: "none",
    serviceOptions: opts
  });
  return results;
}
export function sample() {
  return { "input": { "dataset": "", "limit": 0, "model_name": "", "params": { "key": "" }, "session_id": "", "user_id": "" }, "partitions": { "store_id": "", "version": "" } };
}
