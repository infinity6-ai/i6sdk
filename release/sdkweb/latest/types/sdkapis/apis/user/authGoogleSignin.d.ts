/**
 * Google One-Tap / ID Token Sign-In
 *
 * Authenticates a user via verified Google ID token / GIS One-Tap credentials.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiUserAuthGoogleSigninReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiUserAuthGoogleSigninResp>>}
 */
export declare function call(services: Services | any, req?: apiUserAuthGoogleSigninReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiUserAuthGoogleSigninResp>>;
/**
 * Sample request for authGoogleSignin.
 * @returns {apiUserAuthGoogleSigninReq}
 */
export declare function sample(): apiUserAuthGoogleSigninReq;
