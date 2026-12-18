/**
 * Create Stripe Checkout
 *
 * Creates a Stripe checkout session for a subscription and returns its ID and URL.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiDatasetStripeCheckoutCreateReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiDatasetStripeCheckoutCreateResp>>}
 */
export declare function call(services: Services | any, req?: apiDatasetStripeCheckoutCreateReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiDatasetStripeCheckoutCreateResp>>;
/**
 * Sample request for stripeCheckoutCreate.
 * @returns {apiDatasetStripeCheckoutCreateReq}
 */
export declare function sample(): apiDatasetStripeCheckoutCreateReq;
