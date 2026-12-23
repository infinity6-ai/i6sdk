/**
 * Revoke Dataset Refresh Token
 *
 * Instantly revokes a machine dataset refresh token by JTI.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiUserDatasetTokenRefreshDeleteReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshDeleteResp>>}
 */
export declare function call(services: Services | any, req?: apiUserDatasetTokenRefreshDeleteReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshDeleteResp>>;
/**
 * Sample request for datasetTokenRefreshDelete.
 * @returns {apiUserDatasetTokenRefreshDeleteReq}
 */
export declare function sample(): apiUserDatasetTokenRefreshDeleteReq;
