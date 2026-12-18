import * as modelMetadataGetModule from "./modelMetadataGet.js";
import * as modelPredictModule from "./modelPredict.js";
function _wrapCallable(instance) {
  const fn = () => instance;
  Object.setPrototypeOf(fn, instance);
  return fn;
}
export class TfApiSamples {
  /**
   * Sample request for modelMetadataGet
   * @returns {apiTfModelMetadataGetReq}
   */
  modelMetadataGet() {
    return modelMetadataGetModule.sample();
  }
  /**
   * Sample request for modelPredict
   * @returns {apiTfModelPredictReq}
   */
  modelPredict() {
    return modelPredictModule.sample();
  }
}
export class TfApis {
  /**
   * Constructs a tf client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new TfApiSamples());
  }
  /**
   * Get Model Metadata
   * 
   * Gets the input and output tensors of a model version.
   * 
   * @param {apiTfModelMetadataGetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiTfModelMetadataGetResp>>}
   */
  async modelMetadataGet(req, opts) {
    return modelMetadataGetModule.call(this._services, req, opts);
  }
  /**
   * Model Predict
   * 
   * Runs a prediction of a dataset model version on the inference service (tfinfer), sending the model inputs and the model partitions and returning the model outputs.
   * 
   * @param {apiTfModelPredictReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiTfModelPredictResp>>}
   */
  async modelPredict(req, opts) {
    return modelPredictModule.call(this._services, req, opts);
  }
}
export { _wrapCallable };
export default TfApis;
