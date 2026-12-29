/**
 * Create Store Display
 *
 * Creates or updates a store display configuration.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiDatasetStoreDisplayCreateReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiDatasetStoreDisplayCreateResp>>}
 */
export declare function call(services: Services | any, req?: apiDatasetStoreDisplayCreateReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiDatasetStoreDisplayCreateResp>>;
/**
 * Sample request for storeDisplayCreate.
 * @returns {apiDatasetStoreDisplayCreateReq}
 */
export declare function sample(): apiDatasetStoreDisplayCreateReq;
