/**
 * List Dataset Tables
 *
 * Lists files and tables in the specified dataset.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiDatasetTableListReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiDatasetTableListResp>>}
 */
export declare function call(services: Services | any, req?: apiDatasetTableListReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiDatasetTableListResp>>;
/**
 * Sample request for tableList.
 * @returns {apiDatasetTableListReq}
 */
export declare function sample(): apiDatasetTableListReq;
