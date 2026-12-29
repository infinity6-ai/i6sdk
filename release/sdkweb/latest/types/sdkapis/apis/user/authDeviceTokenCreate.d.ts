/**
 * Device Token Polling & Exchange
 *
 * Polled by CLI clients to check status and exchange an authorized device code for active user tokens.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiUserAuthDeviceTokenCreateReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiUserAuthDeviceTokenCreateResp>>}
 */
export declare function call(services: Services | any, req?: apiUserAuthDeviceTokenCreateReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiUserAuthDeviceTokenCreateResp>>;
/**
 * Sample request for authDeviceTokenCreate.
 * @returns {apiUserAuthDeviceTokenCreateReq}
 */
export declare function sample(): apiUserAuthDeviceTokenCreateReq;
