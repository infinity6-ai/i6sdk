export async function call(services, req, opts) {
  const request = req || {};
  return services.ingest().upload(request.input || {});
}
export function sample() {
  return {
    "input": {
      "dataset": "",
      "file": "",
      "records": [
        ""
      ],
      "table": ""
    },
    "partitions": {
      "partitions": {
        "key": ""
      }
    }
  };
}
