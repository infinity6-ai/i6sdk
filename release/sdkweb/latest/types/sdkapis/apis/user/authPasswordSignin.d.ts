/**
 * Email/Password Sign-In
 *
 * Authenticates a user via email and password credentials.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiUserAuthPasswordSigninReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiUserAuthPasswordSigninResp>>}
 */
export declare function call(services: Services | any, req?: apiUserAuthPasswordSigninReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiUserAuthPasswordSigninResp>>;
/**
 * Sample request for authPasswordSignin.
 * @returns {apiUserAuthPasswordSigninReq}
 */
export declare function sample(): apiUserAuthPasswordSigninReq;
