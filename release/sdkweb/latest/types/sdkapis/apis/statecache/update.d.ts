/**
 * Update State Cache
 *
 * Updates the state cache by inserting/updating rows (puts) and deleting rows (deletes).
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiStatecacheUpdateReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiStatecacheUpdateResp>>}
 */
export declare function call(services: Services | any, req?: apiStatecacheUpdateReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiStatecacheUpdateResp>>;
/**
 * Sample request for update.
 * @returns {apiStatecacheUpdateReq}
 */
export declare function sample(): apiStatecacheUpdateReq;
