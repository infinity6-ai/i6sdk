/**
 * Public Settings Discovery
 *
 * Retrieves public operational policies and token expiration parameters.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiUserConfSettingsGetResp>>}
 */
export declare function call(services: Services | any, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiUserConfSettingsGetResp>>;
/**
 * Sample request for confSettingsGet.
 * @returns {apiUserConfSettingsGetReq}
 */
export declare function sample(): apiUserConfSettingsGetReq;
