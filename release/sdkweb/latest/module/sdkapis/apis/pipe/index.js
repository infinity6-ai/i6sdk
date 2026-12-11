import * as getModule from "./get.js";
import * as listModule from "./list.js";
import * as relevanceFashionBatchIngestStartModule from "./relevanceFashionBatchIngestStart.js";
import * as relevanceFashionMainStartModule from "./relevanceFashionMainStart.js";
import * as schedulerListModule from "./schedulerList.js";
import * as schedulerRelevanceFashionMainActivateModule from "./schedulerRelevanceFashionMainActivate.js";
import * as schedulerRelevanceFashionMainDeactivateModule from "./schedulerRelevanceFashionMainDeactivate.js";
function _wrapCallable(instance) {
  const fn = () => instance;
  Object.setPrototypeOf(fn, instance);
  return fn;
}
export class PipeApiSamples {
  /**
   * Sample request for get
   * @returns {apiPipeGetReq}
   */
  get() {
    return getModule.sample();
  }
  /**
   * Sample request for list
   * @returns {apiPipeListReq}
   */
  list() {
    return listModule.sample();
  }
  /**
   * Sample request for relevanceFashionBatchIngestStart
   * @returns {apiPipeRelevanceFashionBatchIngestStartReq}
   */
  relevanceFashionBatchIngestStart() {
    return relevanceFashionBatchIngestStartModule.sample();
  }
  /**
   * Sample request for relevanceFashionMainStart
   * @returns {apiPipeRelevanceFashionMainStartReq}
   */
  relevanceFashionMainStart() {
    return relevanceFashionMainStartModule.sample();
  }
  /**
   * Sample request for schedulerList
   * @returns {apiPipeSchedulerListReq}
   */
  schedulerList() {
    return schedulerListModule.sample();
  }
  /**
   * Sample request for schedulerRelevanceFashionMainActivate
   * @returns {apiPipeSchedulerRelevanceFashionMainActivateReq}
   */
  schedulerRelevanceFashionMainActivate() {
    return schedulerRelevanceFashionMainActivateModule.sample();
  }
  /**
   * Sample request for schedulerRelevanceFashionMainDeactivate
   * @returns {apiPipeSchedulerRelevanceFashionMainDeactivateReq}
   */
  schedulerRelevanceFashionMainDeactivate() {
    return schedulerRelevanceFashionMainDeactivateModule.sample();
  }
}
export class PipeApis {
  /**
   * Constructs a pipe client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new PipeApiSamples());
  }
  /**
   * Get Pipeline
   * 
   * Gets a pipeline of a dataset by its id.
   * 
   * @param {apiPipeGetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiPipeGetResp>>}
   */
  async get(req, opts) {
    return getModule.call(this._services, req, opts);
  }
  /**
   * List Pipelines
   * 
   * Lists the pipelines of a dataset, optionally filtered, with cursor pagination.
   * 
   * @param {apiPipeListReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiPipeListResp>>}
   */
  async list(req, opts) {
    return listModule.call(this._services, req, opts);
  }
  /**
   * Start Batch Ingestion Pipeline
   * 
   * Starts a batch ingestion pipeline on a dataset with the given params and returns its id.
   * 
   * @param {apiPipeRelevanceFashionBatchIngestStartReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiPipeRelevanceFashionBatchIngestStartResp>>}
   */
  async relevanceFashionBatchIngestStart(req, opts) {
    return relevanceFashionBatchIngestStartModule.call(this._services, req, opts);
  }
  /**
   * Start Main Pipeline
   * 
   * Starts the main relevance fashion pipeline on a dataset and returns its id.
   * 
   * @param {apiPipeRelevanceFashionMainStartReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiPipeRelevanceFashionMainStartResp>>}
   */
  async relevanceFashionMainStart(req, opts) {
    return relevanceFashionMainStartModule.call(this._services, req, opts);
  }
  /**
   * List Pipeline Schedulers
   * 
   * Lists all pipeline schedulers configured for a dataset.
   * 
   * @param {apiPipeSchedulerListReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiPipeSchedulerListResp>>}
   */
  async schedulerList(req, opts) {
    return schedulerListModule.call(this._services, req, opts);
  }
  /**
   * Activate Relevance Fashion Main Pipeline Scheduler
   * 
   * Activates a scheduler for the relevance fashion main pipeline on a dataset.
   * 
   * @param {apiPipeSchedulerRelevanceFashionMainActivateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiPipeSchedulerRelevanceFashionMainActivateResp>>}
   */
  async schedulerRelevanceFashionMainActivate(req, opts) {
    return schedulerRelevanceFashionMainActivateModule.call(this._services, req, opts);
  }
  /**
   * Deactivate Relevance Fashion Main Pipeline Scheduler
   * 
   * Deactivates a scheduler for the relevance fashion main pipeline on a dataset.
   * 
   * @param {apiPipeSchedulerRelevanceFashionMainDeactivateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiPipeSchedulerRelevanceFashionMainDeactivateResp>>}
   */
  async schedulerRelevanceFashionMainDeactivate(req, opts) {
    return schedulerRelevanceFashionMainDeactivateModule.call(this._services, req, opts);
  }
}
export { _wrapCallable };
export default PipeApis;
