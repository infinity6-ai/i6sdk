/**
 * Deactivate Relevance Fashion Main Pipeline Scheduler
 *
 * Deactivates a scheduler for the relevance fashion main pipeline on a dataset.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiRelevanceFashionSchedulerMainDeactivateReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiRelevanceFashionSchedulerMainDeactivateResp>>}
 */
export declare function call(services: Services | any, req?: apiRelevanceFashionSchedulerMainDeactivateReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiRelevanceFashionSchedulerMainDeactivateResp>>;
/**
 * Sample request for fashionSchedulerMainDeactivate.
 * @returns {apiRelevanceFashionSchedulerMainDeactivateReq}
 */
export declare function sample(): apiRelevanceFashionSchedulerMainDeactivateReq;
