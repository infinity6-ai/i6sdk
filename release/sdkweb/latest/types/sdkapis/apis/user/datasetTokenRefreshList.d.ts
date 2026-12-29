/**
 * List Dataset Refresh Tokens
 *
 * Lists all active machine refresh tokens provisioned for a dataset.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiUserDatasetTokenRefreshListReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshListResp>>}
 */
export declare function call(services: Services | any, req?: apiUserDatasetTokenRefreshListReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshListResp>>;
/**
 * Sample request for datasetTokenRefreshList.
 * @returns {apiUserDatasetTokenRefreshListReq}
 */
export declare function sample(): apiUserDatasetTokenRefreshListReq;
