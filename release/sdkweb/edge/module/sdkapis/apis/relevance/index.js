import * as fashionPipeBatchIngestStartModule from "./fashionPipeBatchIngestStart.js";
import * as fashionPipeMainStartModule from "./fashionPipeMainStart.js";
import * as fashionSchedulerMainActivateModule from "./fashionSchedulerMainActivate.js";
import * as fashionSchedulerMainDeactivateModule from "./fashionSchedulerMainDeactivate.js";
function _wrapCallable(instance) {
  const fn = () => instance;
  Object.setPrototypeOf(fn, instance);
  return fn;
}
export class RelevanceApiSamples {
  /**
   * Sample request for fashionPipeBatchIngestStart
   * @returns {apiRelevanceFashionPipeBatchIngestStartReq}
   */
  fashionPipeBatchIngestStart() {
    return fashionPipeBatchIngestStartModule.sample();
  }
  /**
   * Sample request for fashionPipeMainStart
   * @returns {apiRelevanceFashionPipeMainStartReq}
   */
  fashionPipeMainStart() {
    return fashionPipeMainStartModule.sample();
  }
  /**
   * Sample request for fashionSchedulerMainActivate
   * @returns {apiRelevanceFashionSchedulerMainActivateReq}
   */
  fashionSchedulerMainActivate() {
    return fashionSchedulerMainActivateModule.sample();
  }
  /**
   * Sample request for fashionSchedulerMainDeactivate
   * @returns {apiRelevanceFashionSchedulerMainDeactivateReq}
   */
  fashionSchedulerMainDeactivate() {
    return fashionSchedulerMainDeactivateModule.sample();
  }
}
export class RelevanceApis {
  /**
   * Constructs a relevance client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new RelevanceApiSamples());
  }
  /**
   * Start Batch Ingestion Pipeline
   * 
   * Starts a batch ingestion pipeline on a dataset with the given params and returns its id.
   * 
   * @param {apiRelevanceFashionPipeBatchIngestStartReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiRelevanceFashionPipeBatchIngestStartResp>>}
   */
  async fashionPipeBatchIngestStart(req, opts) {
    return fashionPipeBatchIngestStartModule.call(this._services, req, opts);
  }
  /**
   * Start Main Pipeline
   * 
   * Starts the main relevance fashion pipeline on a dataset and returns its id.
   * 
   * @param {apiRelevanceFashionPipeMainStartReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiRelevanceFashionPipeMainStartResp>>}
   */
  async fashionPipeMainStart(req, opts) {
    return fashionPipeMainStartModule.call(this._services, req, opts);
  }
  /**
   * Activate Relevance Fashion Main Pipeline Scheduler
   * 
   * Activates a scheduler for the relevance fashion main pipeline on a dataset.
   * 
   * @param {apiRelevanceFashionSchedulerMainActivateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiRelevanceFashionSchedulerMainActivateResp>>}
   */
  async fashionSchedulerMainActivate(req, opts) {
    return fashionSchedulerMainActivateModule.call(this._services, req, opts);
  }
  /**
   * Deactivate Relevance Fashion Main Pipeline Scheduler
   * 
   * Deactivates a scheduler for the relevance fashion main pipeline on a dataset.
   * 
   * @param {apiRelevanceFashionSchedulerMainDeactivateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiRelevanceFashionSchedulerMainDeactivateResp>>}
   */
  async fashionSchedulerMainDeactivate(req, opts) {
    return fashionSchedulerMainDeactivateModule.call(this._services, req, opts);
  }
}
export { _wrapCallable };
export default RelevanceApis;
