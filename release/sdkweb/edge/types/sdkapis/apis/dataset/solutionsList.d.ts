/**
 * List Active Dataset Solutions
 *
 * Lists all active solution domains enabled for a dataset.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiDatasetSolutionsListReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiDatasetSolutionsListResp>>}
 */
export declare function call(services: Services | any, req?: apiDatasetSolutionsListReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiDatasetSolutionsListResp>>;
/**
 * Sample request for solutionsList.
 * @returns {apiDatasetSolutionsListReq}
 */
export declare function sample(): apiDatasetSolutionsListReq;
