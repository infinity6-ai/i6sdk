/**
 * List Stores
 *
 * Lists all stores configured for a dataset.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiDatasetStoreListReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiDatasetStoreListResp>>}
 */
export declare function call(services: Services | any, req?: apiDatasetStoreListReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiDatasetStoreListResp>>;
/**
 * Sample request for storeList.
 * @returns {apiDatasetStoreListReq}
 */
export declare function sample(): apiDatasetStoreListReq;
