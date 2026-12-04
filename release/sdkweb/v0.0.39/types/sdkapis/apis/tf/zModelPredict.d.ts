/**
 * Runs a prediction of a dataset model version on the inference service (tfinfer), sending the model inputs and the model partitions and returning the model outputs..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for zModelPredict.
 * @returns {Object}
 */
export declare function sample(): Object;
