/**
 * List Payments
 *
 * Lists all Stripe payment records for a dataset.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiDatasetPaymentsListReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiDatasetPaymentsListResp>>}
 */
export declare function call(services: Services | any, req?: apiDatasetPaymentsListReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiDatasetPaymentsListResp>>;
/**
 * Sample request for paymentsList.
 * @returns {apiDatasetPaymentsListReq}
 */
export declare function sample(): apiDatasetPaymentsListReq;
