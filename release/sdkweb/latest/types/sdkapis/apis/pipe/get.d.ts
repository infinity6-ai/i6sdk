/**
 * Get Pipeline
 *
 * Gets a pipeline of a dataset by its id.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiPipeGetReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiPipeGetResp>>}
 */
export declare function call(services: Services | any, req?: apiPipeGetReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiPipeGetResp>>;
/**
 * Sample request for get.
 * @returns {apiPipeGetReq}
 */
export declare function sample(): apiPipeGetReq;
