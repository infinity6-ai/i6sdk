/**
 * Delete State Cache
 *
 * Deletes an entire state cache entity.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiStatecacheDeleteCacheReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiStatecacheDeleteCacheResp>>}
 */
export declare function call(services: Services | any, req?: apiStatecacheDeleteCacheReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiStatecacheDeleteCacheResp>>;
/**
 * Sample request for deleteCache.
 * @returns {apiStatecacheDeleteCacheReq}
 */
export declare function sample(): apiStatecacheDeleteCacheReq;
