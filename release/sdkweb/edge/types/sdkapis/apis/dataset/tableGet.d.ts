/**
 * Get Dataset Table File
 *
 * Get table file by redirecting to its signed URL.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiDatasetTableGetReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiDatasetTableGetResp>>}
 */
export declare function call(services: Services | any, req?: apiDatasetTableGetReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiDatasetTableGetResp>>;
/**
 * Sample request for tableGet.
 * @returns {apiDatasetTableGetReq}
 */
export declare function sample(): apiDatasetTableGetReq;
