/**
 * Get Store Solution Domain
 *
 * Retrieves the solution domain for a store within a dataset.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiDatasetDomainGetReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiDatasetDomainGetResp>>}
 */
export declare function call(services: Services | any, req?: apiDatasetDomainGetReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiDatasetDomainGetResp>>;
/**
 * Sample request for domainGet.
 * @returns {apiDatasetDomainGetReq}
 */
export declare function sample(): apiDatasetDomainGetReq;
