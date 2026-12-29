/**
 * Initialize State Cache
 *
 * Initializes a state cache line with max rows capacity and empty data.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiStatecacheInitReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiStatecacheInitResp>>}
 */
export declare function call(services: Services | any, req?: apiStatecacheInitReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiStatecacheInitResp>>;
/**
 * Sample request for init.
 * @returns {apiStatecacheInitReq}
 */
export declare function sample(): apiStatecacheInitReq;
