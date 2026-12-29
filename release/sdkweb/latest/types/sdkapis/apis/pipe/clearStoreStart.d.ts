/**
 * Start Clear Store Pipeline
 *
 * Platform pipe for any solution: deletes all lake data of one store (keeping its registration) and returns the pipeline run id.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiPipeClearStoreStartReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiPipeClearStoreStartResp>>}
 */
export declare function call(services: Services | any, req?: apiPipeClearStoreStartReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiPipeClearStoreStartResp>>;
/**
 * Sample request for clearStoreStart.
 * @returns {apiPipeClearStoreStartReq}
 */
export declare function sample(): apiPipeClearStoreStartReq;
