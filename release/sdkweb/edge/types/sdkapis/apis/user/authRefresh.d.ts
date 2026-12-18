/**
 * Human User Session Refresh
 *
 * Exchanges a human user refresh token for fresh access and rotated refresh tokens.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiUserAuthRefreshReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiUserAuthRefreshResp>>}
 */
export declare function call(services: Services | any, req?: apiUserAuthRefreshReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiUserAuthRefreshResp>>;
/**
 * Sample request for authRefresh.
 * @returns {apiUserAuthRefreshReq}
 */
export declare function sample(): apiUserAuthRefreshReq;
