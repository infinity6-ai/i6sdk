export async function call(services, req, opts) {
  const dash = services.dash();
  return await dash.query({
    dataset: req?.input?.dataset,
    dashName: req?.input?.dash_name || "dash-query",
    partitions: {
      version: "v1",
      ...req?.partitions || {}
    },
    params: req?.input,
    serviceOptions: opts
  });
}
export function sample() {
  return { "input": { "dash_name": "", "dataset": "", "params": { "key": "" } }, "partitions": { "partitions": { "key": "" }, "store_id": "" } };
}
