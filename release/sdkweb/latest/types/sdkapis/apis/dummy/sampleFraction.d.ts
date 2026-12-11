/**
 * Sample Fraction
 *
 * Sample API that performs a fraction operation
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiSampleFractionReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiSampleFractionResp>>}
 */
export declare function call(services: Services | any, req?: apiSampleFractionReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiSampleFractionResp>>;
/**
 * Sample request for sampleFraction.
 * @returns {apiSampleFractionReq}
 */
export declare function sample(): apiSampleFractionReq;
