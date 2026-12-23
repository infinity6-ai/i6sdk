/**
 * Password Reset Initiation
 *
 * Initiates an out-of-band password reset email delivery.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiUserAuthPasswordResetReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiUserAuthPasswordResetResp>>}
 */
export declare function call(services: Services | any, req?: apiUserAuthPasswordResetReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiUserAuthPasswordResetResp>>;
/**
 * Sample request for authPasswordReset.
 * @returns {apiUserAuthPasswordResetReq}
 */
export declare function sample(): apiUserAuthPasswordResetReq;
