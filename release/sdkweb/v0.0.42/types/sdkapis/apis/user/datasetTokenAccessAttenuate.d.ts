/**
 * Derives an in-flight attenuated child access token with dropped privileges from an active access token..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for datasetTokenAccessAttenuate.
 * @returns {Object}
 */
export declare function sample(): Object;
