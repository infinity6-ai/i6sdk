/**
 * Create Dataset Access Token
 *
 * Mints a short-lived dataset access token for an authenticated user.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiUserDatasetTokenAccessCreateReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiUserDatasetTokenAccessCreateResp>>}
 */
export declare function call(services: Services | any, req?: apiUserDatasetTokenAccessCreateReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiUserDatasetTokenAccessCreateResp>>;
/**
 * Sample request for datasetTokenAccessCreate.
 * @returns {apiUserDatasetTokenAccessCreateReq}
 */
export declare function sample(): apiUserDatasetTokenAccessCreateReq;
