declare function _wrapCallable(instance: any): () => any;
export declare class PipeApiSamples {
    /**
     * Sample request for clearStoreStart
     * @returns {apiPipeClearStoreStartReq}
     */
    clearStoreStart(): apiPipeClearStoreStartReq;
    /**
     * Sample request for get
     * @returns {apiPipeGetReq}
     */
    get(): apiPipeGetReq;
    /**
     * Sample request for list
     * @returns {apiPipeListReq}
     */
    list(): apiPipeListReq;
    /**
     * Sample request for schedulerList
     * @returns {apiPipeSchedulerListReq}
     */
    schedulerList(): apiPipeSchedulerListReq;
}
export declare class PipeApis {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a pipe client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Start Clear Store Pipeline
     *
     * Platform pipe for any solution: deletes all lake data of one store (keeping its registration) and returns the pipeline run id.
     *
     * @param {apiPipeClearStoreStartReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiPipeClearStoreStartResp>>}
     */
    clearStoreStart(req?: apiPipeClearStoreStartReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiPipeClearStoreStartResp>>;
    /**
     * Get Pipeline
     *
     * Gets a pipeline of a dataset by its id.
     *
     * @param {apiPipeGetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiPipeGetResp>>}
     */
    get(req?: apiPipeGetReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiPipeGetResp>>;
    /**
     * List Pipelines
     *
     * Lists the pipelines of a dataset, optionally filtered, with cursor pagination.
     *
     * @param {apiPipeListReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiPipeListResp>>}
     */
    list(req?: apiPipeListReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiPipeListResp>>;
    /**
     * List Pipeline Schedulers
     *
     * Lists all pipeline schedulers configured for a dataset.
     *
     * @param {apiPipeSchedulerListReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiPipeSchedulerListResp>>}
     */
    schedulerList(req?: apiPipeSchedulerListReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiPipeSchedulerListResp>>;
}
export { _wrapCallable };
export default PipeApis;
