import * as clearStoreStartModule from "./clearStoreStart.js";
import * as getModule from "./get.js";
import * as listModule from "./list.js";
import * as schedulerListModule from "./schedulerList.js";
function _wrapCallable(instance) {
  const fn = () => instance;
  Object.setPrototypeOf(fn, instance);
  return fn;
}
export class PipeApiSamples {
  /**
   * Sample request for clearStoreStart
   * @returns {apiPipeClearStoreStartReq}
   */
  clearStoreStart() {
    return clearStoreStartModule.sample();
  }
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
   * Sample request for schedulerList
   * @returns {apiPipeSchedulerListReq}
   */
  schedulerList() {
    return schedulerListModule.sample();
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
   * Start Clear Store Pipeline
   * 
   * Platform pipe for any solution: deletes all lake data of one store (keeping its registration) and returns the pipeline run id.
   * 
   * @param {apiPipeClearStoreStartReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiPipeClearStoreStartResp>>}
   */
  async clearStoreStart(req, opts) {
    return clearStoreStartModule.call(this._services, req, opts);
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
}
export { _wrapCallable };
export default PipeApis;
