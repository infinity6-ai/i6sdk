declare function _wrapCallable(instance: any): () => any;
export declare class RelevanceApiSamples {
    /**
     * Sample request for fashionPipeBatchIngestStart
     * @returns {apiRelevanceFashionPipeBatchIngestStartReq}
     */
    fashionPipeBatchIngestStart(): apiRelevanceFashionPipeBatchIngestStartReq;
    /**
     * Sample request for fashionPipeMainStart
     * @returns {apiRelevanceFashionPipeMainStartReq}
     */
    fashionPipeMainStart(): apiRelevanceFashionPipeMainStartReq;
    /**
     * Sample request for fashionSchedulerMainActivate
     * @returns {apiRelevanceFashionSchedulerMainActivateReq}
     */
    fashionSchedulerMainActivate(): apiRelevanceFashionSchedulerMainActivateReq;
    /**
     * Sample request for fashionSchedulerMainDeactivate
     * @returns {apiRelevanceFashionSchedulerMainDeactivateReq}
     */
    fashionSchedulerMainDeactivate(): apiRelevanceFashionSchedulerMainDeactivateReq;
}
export declare class RelevanceApis {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a relevance client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Start Batch Ingestion Pipeline
     *
     * Starts a batch ingestion pipeline on a dataset with the given params and returns its id.
     *
     * @param {apiRelevanceFashionPipeBatchIngestStartReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiRelevanceFashionPipeBatchIngestStartResp>>}
     */
    fashionPipeBatchIngestStart(req?: apiRelevanceFashionPipeBatchIngestStartReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiRelevanceFashionPipeBatchIngestStartResp>>;
    /**
     * Start Main Pipeline
     *
     * Starts the main relevance fashion pipeline on a dataset and returns its id.
     *
     * @param {apiRelevanceFashionPipeMainStartReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiRelevanceFashionPipeMainStartResp>>}
     */
    fashionPipeMainStart(req?: apiRelevanceFashionPipeMainStartReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiRelevanceFashionPipeMainStartResp>>;
    /**
     * Activate Relevance Fashion Main Pipeline Scheduler
     *
     * Activates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiRelevanceFashionSchedulerMainActivateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiRelevanceFashionSchedulerMainActivateResp>>}
     */
    fashionSchedulerMainActivate(req?: apiRelevanceFashionSchedulerMainActivateReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiRelevanceFashionSchedulerMainActivateResp>>;
    /**
     * Deactivate Relevance Fashion Main Pipeline Scheduler
     *
     * Deactivates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiRelevanceFashionSchedulerMainDeactivateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiRelevanceFashionSchedulerMainDeactivateResp>>}
     */
    fashionSchedulerMainDeactivate(req?: apiRelevanceFashionSchedulerMainDeactivateReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiRelevanceFashionSchedulerMainDeactivateResp>>;
}
export { _wrapCallable };
export default RelevanceApis;
