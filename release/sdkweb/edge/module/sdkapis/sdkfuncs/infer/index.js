import * as metadataV1Module from "./metadataV1.js";
import * as runV1Module from "./runV1.js";
function _wrapCallable(instance) {
  const fn = () => instance;
  Object.setPrototypeOf(fn, instance);
  return fn;
}
export class InferFuncSamples {
  /**
   * Sample request for metadataV1
   * @returns {sdkFuncInferMetadataReq}
   */
  metadataV1() {
    return metadataV1Module.sample();
  }
  /**
   * Sample request for runV1
   * @returns {sdkFuncInferRunReq}
   */
  runV1() {
    return runV1Module.sample();
  }
}
export class InferFuncs {
  /**
   * Constructs a infer client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new InferFuncSamples());
  }
  /**
   * Infer Metadata
   * 
   * Inspects tensor signatures and input/output shapes of registered ML models.
   * 
   * @param {sdkFuncInferMetadataReq} [req]
   * @param {(req: sdkFuncInferMetadataReq, results: sdkFuncInferMetadataOutput) => Promise<sdkFuncInferMetadataSelected>} [selectResults]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncInferMetadataSelected>}
   */
  async metadataV1(req, selectResults, opts) {
    return metadataV1Module.call(this._services, req, selectResults, opts);
  }
  /**
   * Infer Run
   * 
   * Executes model scoring pipeline against local SQLite models.
   * 
   * @param {sdkFuncInferRunReq} [req]
   * @param {(req: sdkFuncInferRunReq, results: sdkFuncInferRunOutput) => Promise<sdkFuncInferRunSelected>} [selectResults]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncInferRunSelected>}
   */
  async runV1(req, selectResults, opts) {
    return runV1Module.call(this._services, req, selectResults, opts);
  }
}
export { _wrapCallable };
export default InferFuncs;
