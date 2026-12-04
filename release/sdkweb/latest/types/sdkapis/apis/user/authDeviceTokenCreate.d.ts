/**
 * Polled by CLI clients to check status and exchange an authorized device code for active user tokens..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for authDeviceTokenCreate.
 * @returns {Object}
 */
export declare function sample(): Object;
