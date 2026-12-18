/**
 * Activate Relevance Fashion Main Pipeline Scheduler
 *
 * Activates a scheduler for the relevance fashion main pipeline on a dataset.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiRelevanceFashionSchedulerMainActivateReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiRelevanceFashionSchedulerMainActivateResp>>}
 */
export declare function call(services: Services | any, req?: apiRelevanceFashionSchedulerMainActivateReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiRelevanceFashionSchedulerMainActivateResp>>;
/**
 * Sample request for fashionSchedulerMainActivate.
 * @returns {apiRelevanceFashionSchedulerMainActivateReq}
 */
export declare function sample(): apiRelevanceFashionSchedulerMainActivateReq;
