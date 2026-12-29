/**
 * Provision Dataset Refresh Token
 *
 * Provisions a long-lived machine dataset refresh token.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiUserDatasetTokenRefreshCreateReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshCreateResp>>}
 */
export declare function call(services: Services | any, req?: apiUserDatasetTokenRefreshCreateReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshCreateResp>>;
/**
 * Sample request for datasetTokenRefreshCreate.
 * @returns {apiUserDatasetTokenRefreshCreateReq}
 */
export declare function sample(): apiUserDatasetTokenRefreshCreateReq;
