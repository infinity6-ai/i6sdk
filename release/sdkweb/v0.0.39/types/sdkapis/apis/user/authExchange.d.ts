/**
 * Exchanges an authorization code and PKCE code_verifier for authenticated user tokens..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for authExchange.
 * @returns {Object}
 */
export declare function sample(): Object;
