import * as uploadV1Module from "./uploadV1.js";
function _wrapCallable(instance) {
  const fn = () => instance;
  Object.setPrototypeOf(fn, instance);
  return fn;
}
export class IngestFuncSamples {
  /**
   * Sample request for uploadV1
   * @returns {sdkFuncIngestUploadReq}
   */
  uploadV1() {
    return uploadV1Module.sample();
  }
}
export class IngestFuncs {
  /**
   * Constructs a ingest client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new IngestFuncSamples());
  }
  /**
   * Ingest Upload
   * 
   * Streams records or NDJSON files into the platform data lake.
   * 
   * @param {sdkFuncIngestUploadReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncIngestUploadOutput>}
   */
  async uploadV1(req, opts) {
    return uploadV1Module.call(this._services, req, opts);
  }
}
export { _wrapCallable };
export default IngestFuncs;
