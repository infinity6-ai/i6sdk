/**
 * List Pipeline Schedulers
 *
 * Lists all pipeline schedulers configured for a dataset.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiPipeSchedulerListReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiPipeSchedulerListResp>>}
 */
export declare function call(services: Services | any, req?: apiPipeSchedulerListReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiPipeSchedulerListResp>>;
/**
 * Sample request for schedulerList.
 * @returns {apiPipeSchedulerListReq}
 */
export declare function sample(): apiPipeSchedulerListReq;
