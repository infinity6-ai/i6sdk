declare function _wrapCallable(instance: any): () => any;
export declare class IngestApiSamples {
    /**
     * Sample request for lastBatchSummaryGet
     * @returns {apiIngestLastBatchSummaryGetReq}
     */
    lastBatchSummaryGet(): apiIngestLastBatchSummaryGetReq;
    /**
     * Sample request for streamRelevanceFashionEvent
     * @returns {apiIngestStreamRelevanceFashionEventReq}
     */
    streamRelevanceFashionEvent(): apiIngestStreamRelevanceFashionEventReq;
    /**
     * Sample request for urlGet
     * @returns {apiIngestUrlGetReq}
     */
    urlGet(): apiIngestUrlGetReq;
}
export declare class IngestApis {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a ingest client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Get Last Successful Ingestion Data Summary
     *
     * Returns the date of ingestion, rows count and distinct and null columns count.
     *
     * @param {apiIngestLastBatchSummaryGetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiIngestLastBatchSummaryGetResp>>}
     */
    lastBatchSummaryGet(req?: apiIngestLastBatchSummaryGetReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiIngestLastBatchSummaryGetResp>>;
    /**
     * Ingest Relevance Fashion Event Stream
     *
     * Ingests a batch of telemetry events into the dataset event table.
     *
     * @param {apiIngestStreamRelevanceFashionEventReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionEventResp>>}
     */
    streamRelevanceFashionEvent(req?: apiIngestStreamRelevanceFashionEventReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionEventResp>>;
    /**
     * Get Ingestion Upload URLs
     *
     * Generates presigned PUT URLs and an ingestion token for uploading files into a target dataset table and partitions.
     *
     * @param {apiIngestUrlGetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiIngestUrlGetResp>>}
     */
    urlGet(req?: apiIngestUrlGetReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiIngestUrlGetResp>>;
}
export { _wrapCallable };
export default IngestApis;
