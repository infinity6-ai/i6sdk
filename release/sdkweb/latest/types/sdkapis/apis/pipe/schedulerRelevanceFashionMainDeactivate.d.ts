/**
 * Deactivate Relevance Fashion Main Pipeline Scheduler
 *
 * Deactivates a scheduler for the relevance fashion main pipeline on a dataset.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiPipeSchedulerRelevanceFashionMainDeactivateReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiPipeSchedulerRelevanceFashionMainDeactivateResp>>}
 */
export declare function call(services: Services | any, req?: apiPipeSchedulerRelevanceFashionMainDeactivateReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiPipeSchedulerRelevanceFashionMainDeactivateResp>>;
/**
 * Sample request for schedulerRelevanceFashionMainDeactivate.
 * @returns {apiPipeSchedulerRelevanceFashionMainDeactivateReq}
 */
export declare function sample(): apiPipeSchedulerRelevanceFashionMainDeactivateReq;
