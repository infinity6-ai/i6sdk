/**
 * Email/Password Registration
 *
 * Registers a new user account with email and password credentials.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiUserAuthPasswordSignupReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiUserAuthPasswordSignupResp>>}
 */
export declare function call(services: Services | any, req?: apiUserAuthPasswordSignupReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiUserAuthPasswordSignupResp>>;
/**
 * Sample request for authPasswordSignup.
 * @returns {apiUserAuthPasswordSignupReq}
 */
export declare function sample(): apiUserAuthPasswordSignupReq;
