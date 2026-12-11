/**
 * Create Store
 *
 * Registers a new store in a dataset.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiDatasetStoreCreateReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiDatasetStoreCreateResp>>}
 */
export declare function call(services: Services | any, req?: apiDatasetStoreCreateReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiDatasetStoreCreateResp>>;
/**
 * Sample request for storeCreate.
 * @returns {apiDatasetStoreCreateReq}
 */
export declare function sample(): apiDatasetStoreCreateReq;
