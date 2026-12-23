/**
 * Update Payment Auto-Renew
 *
 * Updates the auto-renewal status for a dataset subscription solution.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiDatasetPaymentAutoRenewUpdateReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiDatasetPaymentAutoRenewUpdateResp>>}
 */
export declare function call(services: Services | any, req?: apiDatasetPaymentAutoRenewUpdateReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiDatasetPaymentAutoRenewUpdateResp>>;
/**
 * Sample request for paymentAutoRenewUpdate.
 * @returns {apiDatasetPaymentAutoRenewUpdateReq}
 */
export declare function sample(): apiDatasetPaymentAutoRenewUpdateReq;
