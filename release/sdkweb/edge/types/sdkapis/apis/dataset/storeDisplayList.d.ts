/**
 * List Store Displays
 *
 * Lists displays configured for a store in a dataset.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiDatasetStoreDisplayListReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiDatasetStoreDisplayListResp>>}
 */
export declare function call(services: Services | any, req?: apiDatasetStoreDisplayListReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiDatasetStoreDisplayListResp>>;
/**
 * Sample request for storeDisplayList.
 * @returns {apiDatasetStoreDisplayListReq}
 */
export declare function sample(): apiDatasetStoreDisplayListReq;
