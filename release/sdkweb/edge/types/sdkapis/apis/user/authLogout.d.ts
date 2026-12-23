/**
 * User Logout
 *
 * Revokes an active human user refresh token and terminates session.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiUserAuthLogoutReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiUserAuthLogoutResp>>}
 */
export declare function call(services: Services | any, req?: apiUserAuthLogoutReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiUserAuthLogoutResp>>;
/**
 * Sample request for authLogout.
 * @returns {apiUserAuthLogoutReq}
 */
export declare function sample(): apiUserAuthLogoutReq;
