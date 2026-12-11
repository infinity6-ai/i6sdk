export async function call(services, req, opts) {
  const ingest = services.ingest();
  return await ingest.upload(req?.input || {});
}
export function sample() {
  return { "input": { "dataset": "", "file": "", "records": [""], "table": "" }, "partitions": { "partitions": { "key": "" } } };
}
