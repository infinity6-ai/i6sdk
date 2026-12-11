/**
 * Device Authorization Code Initiation
 *
 * Initiates an RFC 8628 device authorization flow for CLI and remote headless SSH sessions.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiUserAuthDeviceCodeCreateReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiUserAuthDeviceCodeCreateResp>>}
 */
export declare function call(services: Services | any, req?: apiUserAuthDeviceCodeCreateReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiUserAuthDeviceCodeCreateResp>>;
/**
 * Sample request for authDeviceCodeCreate.
 * @returns {apiUserAuthDeviceCodeCreateReq}
 */
export declare function sample(): apiUserAuthDeviceCodeCreateReq;
