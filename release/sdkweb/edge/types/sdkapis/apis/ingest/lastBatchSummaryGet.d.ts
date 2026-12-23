/**
 * Get Last Successful Ingestion Data Summary
 *
 * Returns the date of ingestion, rows count and distinct and null columns count.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiIngestLastBatchSummaryGetReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiIngestLastBatchSummaryGetResp>>}
 */
export declare function call(services: Services | any, req?: apiIngestLastBatchSummaryGetReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiIngestLastBatchSummaryGetResp>>;
/**
 * Sample request for lastBatchSummaryGet.
 * @returns {apiIngestLastBatchSummaryGetReq}
 */
export declare function sample(): apiIngestLastBatchSummaryGetReq;
