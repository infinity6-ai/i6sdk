/**
 * Generate Signed URLs
 *
 * Generates pre-signed storage URLs for dataset lake table paths.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiDatasetSignedUrlCreateReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiDatasetSignedUrlCreateResp>>}
 */
export declare function call(services: Services | any, req?: apiDatasetSignedUrlCreateReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiDatasetSignedUrlCreateResp>>;
/**
 * Sample request for signedUrlCreate.
 * @returns {apiDatasetSignedUrlCreateReq}
 */
export declare function sample(): apiDatasetSignedUrlCreateReq;
