/**
 * Update Subscription Plan
 *
 * Updates the plan (price) of the Stripe subscription for a dataset product/solution.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiDatasetSubscriptionPlanUpdateReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiDatasetSubscriptionPlanUpdateResp>>}
 */
export declare function call(services: Services | any, req?: apiDatasetSubscriptionPlanUpdateReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiDatasetSubscriptionPlanUpdateResp>>;
/**
 * Sample request for subscriptionPlanUpdate.
 * @returns {apiDatasetSubscriptionPlanUpdateReq}
 */
export declare function sample(): apiDatasetSubscriptionPlanUpdateReq;
