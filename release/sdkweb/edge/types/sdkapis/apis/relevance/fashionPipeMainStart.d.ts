/**
 * Start Main Pipeline
 *
 * Starts the main relevance fashion pipeline on a dataset and returns its id.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiRelevanceFashionPipeMainStartReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiRelevanceFashionPipeMainStartResp>>}
 */
export declare function call(services: Services | any, req?: apiRelevanceFashionPipeMainStartReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiRelevanceFashionPipeMainStartResp>>;
/**
 * Sample request for fashionPipeMainStart.
 * @returns {apiRelevanceFashionPipeMainStartReq}
 */
export declare function sample(): apiRelevanceFashionPipeMainStartReq;
