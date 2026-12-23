import * as deleteCacheModule from "./deleteCache.js";
import * as getModule from "./get.js";
import * as getSqliteModule from "./getSqlite.js";
import * as initModule from "./init.js";
import * as listModule from "./list.js";
import * as updateModule from "./update.js";
function _wrapCallable(instance) {
  const fn = () => instance;
  Object.setPrototypeOf(fn, instance);
  return fn;
}
export class StatecacheApiSamples {
  /**
   * Sample request for deleteCache
   * @returns {apiStatecacheDeleteCacheReq}
   */
  deleteCache() {
    return deleteCacheModule.sample();
  }
  /**
   * Sample request for get
   * @returns {apiStatecacheGetReq}
   */
  get() {
    return getModule.sample();
  }
  /**
   * Sample request for getSqlite
   * @returns {apiStatecacheGetSqliteReq}
   */
  getSqlite() {
    return getSqliteModule.sample();
  }
  /**
   * Sample request for init
   * @returns {apiStatecacheInitReq}
   */
  init() {
    return initModule.sample();
  }
  /**
   * Sample request for list
   * @returns {apiStatecacheListReq}
   */
  list() {
    return listModule.sample();
  }
  /**
   * Sample request for update
   * @returns {apiStatecacheUpdateReq}
   */
  update() {
    return updateModule.sample();
  }
}
export class StatecacheApis {
  /**
   * Constructs a statecache client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new StatecacheApiSamples());
  }
  /**
   * Delete State Cache
   * 
   * Deletes an entire state cache entity.
   * 
   * @param {apiStatecacheDeleteCacheReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiStatecacheDeleteCacheResp>>}
   */
  async deleteCache(req, opts) {
    return deleteCacheModule.call(this._services, req, opts);
  }
  /**
   * Get State Cache
   * 
   * Retrieves active rows from the state cache with ETag validation support.
   * 
   * @param {apiStatecacheGetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiStatecacheGetResp>>}
   */
  async get(req, opts) {
    return getModule.call(this._services, req, opts);
  }
  /**
   * Get State Cache as SQLite
   * 
   * Retrieves active rows from the state cache as a SQLite database file download with ETag validation support.
   * 
   * @param {apiStatecacheGetSqliteReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiStatecacheGetSqliteResp>>}
   */
  async getSqlite(req, opts) {
    return getSqliteModule.call(this._services, req, opts);
  }
  /**
   * Initialize State Cache
   * 
   * Initializes a state cache line with max rows capacity and empty data.
   * 
   * @param {apiStatecacheInitReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiStatecacheInitResp>>}
   */
  async init(req, opts) {
    return initModule.call(this._services, req, opts);
  }
  /**
   * List State Caches
   * 
   * Lists metadata for state caches matching the dataset and store ID.
   * 
   * @param {apiStatecacheListReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiStatecacheListResp>>}
   */
  async list(req, opts) {
    return listModule.call(this._services, req, opts);
  }
  /**
   * Update State Cache
   * 
   * Updates the state cache by inserting/updating rows (puts) and deleting rows (deletes).
   * 
   * @param {apiStatecacheUpdateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiStatecacheUpdateResp>>}
   */
  async update(req, opts) {
    return updateModule.call(this._services, req, opts);
  }
}
export { _wrapCallable };
export default StatecacheApis;
