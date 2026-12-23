/**
 * List Subscription Plans
 *
 * Lists all available subscription pricing plans for a solution product.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiDatasetPlansListReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiDatasetPlansListResp>>}
 */
export declare function call(services: Services | any, req?: apiDatasetPlansListReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiDatasetPlansListResp>>;
/**
 * Sample request for plansList.
 * @returns {apiDatasetPlansListReq}
 */
export declare function sample(): apiDatasetPlansListReq;
