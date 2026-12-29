/**
 * List Datasets
 *
 * Lists all datasets available to the user.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiDatasetDatasetsListReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiDatasetDatasetsListResp>>}
 */
export declare function call(services: Services | any, req?: apiDatasetDatasetsListReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiDatasetDatasetsListResp>>;
/**
 * Sample request for datasetsList.
 * @returns {apiDatasetDatasetsListReq}
 */
export declare function sample(): apiDatasetDatasetsListReq;
