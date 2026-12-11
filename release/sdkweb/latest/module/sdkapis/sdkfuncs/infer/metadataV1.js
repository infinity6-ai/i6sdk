export async function call(services, req, selectResults, opts) {
  if (typeof selectResults === "object" && opts === void 0) {
    opts = selectResults;
    selectResults = void 0;
  }
  const infer = services.infer();
  return await infer.metadata(req?.input?.model_name, req?.partitions?.version || "v1");
}
export function sample() {
  return { "input": { "dataset": "", "model_name": "" }, "partitions": { "version": "" } };
}
