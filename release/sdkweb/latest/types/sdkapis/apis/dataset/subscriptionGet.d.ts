/**
 * Get Subscription
 *
 * Gets the plan and status of the Stripe subscription for a dataset solution.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiDatasetSubscriptionGetReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiDatasetSubscriptionGetResp>>}
 */
export declare function call(services: Services | any, req?: apiDatasetSubscriptionGetReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiDatasetSubscriptionGetResp>>;
/**
 * Sample request for subscriptionGet.
 * @returns {apiDatasetSubscriptionGetReq}
 */
export declare function sample(): apiDatasetSubscriptionGetReq;
