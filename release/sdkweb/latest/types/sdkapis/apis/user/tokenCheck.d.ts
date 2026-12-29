/**
 * Universal Token & Signature Diagnostics
 *
 * Auto-detects, validates, and diagnoses any credential supported by authz.Filter without state side-effects.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiUserTokenCheckReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiUserTokenCheckResp>>}
 */
export declare function call(services: Services | any, req?: apiUserTokenCheckReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiUserTokenCheckResp>>;
/**
 * Sample request for tokenCheck.
 * @returns {apiUserTokenCheckReq}
 */
export declare function sample(): apiUserTokenCheckReq;
