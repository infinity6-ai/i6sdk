/**
 * Create Customer Portal
 *
 * Creates a customer portal session for managing subscription and billing.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiDatasetCustomerPortalCreateReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiDatasetCustomerPortalCreateResp>>}
 */
export declare function call(services: Services | any, req?: apiDatasetCustomerPortalCreateReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiDatasetCustomerPortalCreateResp>>;
/**
 * Sample request for customerPortalCreate.
 * @returns {apiDatasetCustomerPortalCreateReq}
 */
export declare function sample(): apiDatasetCustomerPortalCreateReq;
