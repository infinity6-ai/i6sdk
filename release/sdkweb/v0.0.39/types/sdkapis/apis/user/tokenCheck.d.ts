/**
 * Auto-detects, validates, and diagnoses any credential supported by authz.Filter without state side-effects..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for tokenCheck.
 * @returns {Object}
 */
export declare function sample(): Object;
