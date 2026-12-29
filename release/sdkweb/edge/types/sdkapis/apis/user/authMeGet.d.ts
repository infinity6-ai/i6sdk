/**
 * Current User Profile
 *
 * Retrieves current authenticated user identity profile metadata.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiUserAuthMeGetReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiUserAuthMeGetResp>>}
 */
export declare function call(services: Services | any, req?: apiUserAuthMeGetReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiUserAuthMeGetResp>>;
/**
 * Sample request for authMeGet.
 * @returns {apiUserAuthMeGetReq}
 */
export declare function sample(): apiUserAuthMeGetReq;
