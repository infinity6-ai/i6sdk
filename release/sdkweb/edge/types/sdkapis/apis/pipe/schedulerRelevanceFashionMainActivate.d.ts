/**
 * Activate Relevance Fashion Main Pipeline Scheduler
 *
 * Activates a scheduler for the relevance fashion main pipeline on a dataset.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiPipeSchedulerRelevanceFashionMainActivateReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiPipeSchedulerRelevanceFashionMainActivateResp>>}
 */
export declare function call(services: Services | any, req?: apiPipeSchedulerRelevanceFashionMainActivateReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiPipeSchedulerRelevanceFashionMainActivateResp>>;
/**
 * Sample request for schedulerRelevanceFashionMainActivate.
 * @returns {apiPipeSchedulerRelevanceFashionMainActivateReq}
 */
export declare function sample(): apiPipeSchedulerRelevanceFashionMainActivateReq;
