/**
 * Get Model Signed URLs
 *
 * Generates presigned URLs for accessing model files in the specified dataset.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiDatasetModelGetReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiDatasetModelGetResp>>}
 */
export declare function call(services: Services | any, req?: apiDatasetModelGetReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiDatasetModelGetResp>>;
/**
 * Sample request for modelGet.
 * @returns {apiDatasetModelGetReq}
 */
export declare function sample(): apiDatasetModelGetReq;
