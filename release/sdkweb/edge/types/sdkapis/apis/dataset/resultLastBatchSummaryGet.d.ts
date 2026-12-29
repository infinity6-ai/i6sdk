/**
 * Load Last Batch Summary Result
 *
 * Load a table file from the datalake as JSON and return it.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiDatasetResultLastBatchSummaryGetReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiDatasetResultLastBatchSummaryGetResp>>}
 */
export declare function call(services: Services | any, req?: apiDatasetResultLastBatchSummaryGetReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiDatasetResultLastBatchSummaryGetResp>>;
/**
 * Sample request for resultLastBatchSummaryGet.
 * @returns {apiDatasetResultLastBatchSummaryGetReq}
 */
export declare function sample(): apiDatasetResultLastBatchSummaryGetReq;
