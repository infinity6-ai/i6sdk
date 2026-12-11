declare function _wrapCallable(instance: any): () => any;
export declare class PipeApiSamples {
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
     * Sample request for relevanceFashionBatchIngestStart
     * @returns {apiPipeRelevanceFashionBatchIngestStartReq}
     */
    relevanceFashionBatchIngestStart(): apiPipeRelevanceFashionBatchIngestStartReq;
    /**
     * Sample request for relevanceFashionMainStart
     * @returns {apiPipeRelevanceFashionMainStartReq}
     */
    relevanceFashionMainStart(): apiPipeRelevanceFashionMainStartReq;
    /**
     * Sample request for schedulerList
     * @returns {apiPipeSchedulerListReq}
     */
    schedulerList(): apiPipeSchedulerListReq;
    /**
     * Sample request for schedulerRelevanceFashionMainActivate
     * @returns {apiPipeSchedulerRelevanceFashionMainActivateReq}
     */
    schedulerRelevanceFashionMainActivate(): apiPipeSchedulerRelevanceFashionMainActivateReq;
    /**
     * Sample request for schedulerRelevanceFashionMainDeactivate
     * @returns {apiPipeSchedulerRelevanceFashionMainDeactivateReq}
     */
    schedulerRelevanceFashionMainDeactivate(): apiPipeSchedulerRelevanceFashionMainDeactivateReq;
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
     * Start Batch Ingestion Pipeline
     *
     * Starts a batch ingestion pipeline on a dataset with the given params and returns its id.
     *
     * @param {apiPipeRelevanceFashionBatchIngestStartReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiPipeRelevanceFashionBatchIngestStartResp>>}
     */
    relevanceFashionBatchIngestStart(req?: apiPipeRelevanceFashionBatchIngestStartReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiPipeRelevanceFashionBatchIngestStartResp>>;
    /**
     * Start Main Pipeline
     *
     * Starts the main relevance fashion pipeline on a dataset and returns its id.
     *
     * @param {apiPipeRelevanceFashionMainStartReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiPipeRelevanceFashionMainStartResp>>}
     */
    relevanceFashionMainStart(req?: apiPipeRelevanceFashionMainStartReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiPipeRelevanceFashionMainStartResp>>;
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
    /**
     * Activate Relevance Fashion Main Pipeline Scheduler
     *
     * Activates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiPipeSchedulerRelevanceFashionMainActivateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiPipeSchedulerRelevanceFashionMainActivateResp>>}
     */
    schedulerRelevanceFashionMainActivate(req?: apiPipeSchedulerRelevanceFashionMainActivateReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiPipeSchedulerRelevanceFashionMainActivateResp>>;
    /**
     * Deactivate Relevance Fashion Main Pipeline Scheduler
     *
     * Deactivates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiPipeSchedulerRelevanceFashionMainDeactivateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiPipeSchedulerRelevanceFashionMainDeactivateResp>>}
     */
    schedulerRelevanceFashionMainDeactivate(req?: apiPipeSchedulerRelevanceFashionMainDeactivateReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiPipeSchedulerRelevanceFashionMainDeactivateResp>>;
}
export { _wrapCallable };
export default PipeApis;
