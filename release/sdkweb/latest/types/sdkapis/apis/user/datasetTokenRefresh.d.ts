/**
 * Refresh Dataset Access Token
 *
 * Refreshes and attenuates a dataset access token using an Ed25519 signature assertion.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiUserDatasetTokenRefreshReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshResp>>}
 */
export declare function call(services: Services | any, req?: apiUserDatasetTokenRefreshReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshResp>>;
/**
 * Sample request for datasetTokenRefresh.
 * @returns {apiUserDatasetTokenRefreshReq}
 */
export declare function sample(): apiUserDatasetTokenRefreshReq;
