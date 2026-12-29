/**
 * List State Caches
 *
 * Lists metadata for state caches matching the dataset and store ID.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiStatecacheListReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiStatecacheListResp>>}
 */
export declare function call(services: Services | any, req?: apiStatecacheListReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiStatecacheListResp>>;
/**
 * Sample request for list.
 * @returns {apiStatecacheListReq}
 */
export declare function sample(): apiStatecacheListReq;
