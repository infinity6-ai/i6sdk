/**
 * OAuth 2.0 PKCE Code Exchange
 *
 * Exchanges an authorization code and PKCE code_verifier for authenticated user tokens.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiUserAuthExchangeReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiUserAuthExchangeResp>>}
 */
export declare function call(services: Services | any, req?: apiUserAuthExchangeReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiUserAuthExchangeResp>>;
/**
 * Sample request for authExchange.
 * @returns {apiUserAuthExchangeReq}
 */
export declare function sample(): apiUserAuthExchangeReq;
