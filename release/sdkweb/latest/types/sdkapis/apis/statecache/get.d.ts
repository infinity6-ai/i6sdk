/**
 * Get State Cache
 *
 * Retrieves active rows from the state cache with ETag validation support.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiStatecacheGetReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiStatecacheGetResp>>}
 */
export declare function call(services: Services | any, req?: apiStatecacheGetReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiStatecacheGetResp>>;
/**
 * Sample request for get.
 * @returns {apiStatecacheGetReq}
 */
export declare function sample(): apiStatecacheGetReq;
