/**
 * List Pipelines
 *
 * Lists the pipelines of a dataset, optionally filtered, with cursor pagination.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiPipeListReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiPipeListResp>>}
 */
export declare function call(services: Services | any, req?: apiPipeListReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiPipeListResp>>;
/**
 * Sample request for list.
 * @returns {apiPipeListReq}
 */
export declare function sample(): apiPipeListReq;
