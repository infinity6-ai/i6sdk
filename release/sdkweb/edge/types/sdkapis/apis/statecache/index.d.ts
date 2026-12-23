declare function _wrapCallable(instance: any): () => any;
export declare class StatecacheApiSamples {
    /**
     * Sample request for deleteCache
     * @returns {apiStatecacheDeleteCacheReq}
     */
    deleteCache(): apiStatecacheDeleteCacheReq;
    /**
     * Sample request for get
     * @returns {apiStatecacheGetReq}
     */
    get(): apiStatecacheGetReq;
    /**
     * Sample request for getSqlite
     * @returns {apiStatecacheGetSqliteReq}
     */
    getSqlite(): apiStatecacheGetSqliteReq;
    /**
     * Sample request for init
     * @returns {apiStatecacheInitReq}
     */
    init(): apiStatecacheInitReq;
    /**
     * Sample request for list
     * @returns {apiStatecacheListReq}
     */
    list(): apiStatecacheListReq;
    /**
     * Sample request for update
     * @returns {apiStatecacheUpdateReq}
     */
    update(): apiStatecacheUpdateReq;
}
export declare class StatecacheApis {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a statecache client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Delete State Cache
     *
     * Deletes an entire state cache entity.
     *
     * @param {apiStatecacheDeleteCacheReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiStatecacheDeleteCacheResp>>}
     */
    deleteCache(req?: apiStatecacheDeleteCacheReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiStatecacheDeleteCacheResp>>;
    /**
     * Get State Cache
     *
     * Retrieves active rows from the state cache with ETag validation support.
     *
     * @param {apiStatecacheGetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiStatecacheGetResp>>}
     */
    get(req?: apiStatecacheGetReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiStatecacheGetResp>>;
    /**
     * Get State Cache as SQLite
     *
     * Retrieves active rows from the state cache as a SQLite database file download with ETag validation support.
     *
     * @param {apiStatecacheGetSqliteReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiStatecacheGetSqliteResp>>}
     */
    getSqlite(req?: apiStatecacheGetSqliteReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiStatecacheGetSqliteResp>>;
    /**
     * Initialize State Cache
     *
     * Initializes a state cache line with max rows capacity and empty data.
     *
     * @param {apiStatecacheInitReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiStatecacheInitResp>>}
     */
    init(req?: apiStatecacheInitReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiStatecacheInitResp>>;
    /**
     * List State Caches
     *
     * Lists metadata for state caches matching the dataset and store ID.
     *
     * @param {apiStatecacheListReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiStatecacheListResp>>}
     */
    list(req?: apiStatecacheListReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiStatecacheListResp>>;
    /**
     * Update State Cache
     *
     * Updates the state cache by inserting/updating rows (puts) and deleting rows (deletes).
     *
     * @param {apiStatecacheUpdateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiStatecacheUpdateResp>>}
     */
    update(req?: apiStatecacheUpdateReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiStatecacheUpdateResp>>;
}
export { _wrapCallable };
export default StatecacheApis;
