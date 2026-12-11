/**
 * Start Main Pipeline
 *
 * Starts the main relevance fashion pipeline on a dataset and returns its id.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiPipeRelevanceFashionMainStartReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiPipeRelevanceFashionMainStartResp>>}
 */
export declare function call(services: Services | any, req?: apiPipeRelevanceFashionMainStartReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiPipeRelevanceFashionMainStartResp>>;
/**
 * Sample request for relevanceFashionMainStart.
 * @returns {apiPipeRelevanceFashionMainStartReq}
 */
export declare function sample(): apiPipeRelevanceFashionMainStartReq;
