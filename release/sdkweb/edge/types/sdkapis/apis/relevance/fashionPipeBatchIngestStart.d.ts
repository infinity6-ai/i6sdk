/**
 * Start Batch Ingestion Pipeline
 *
 * Starts a batch ingestion pipeline on a dataset with the given params and returns its id.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiRelevanceFashionPipeBatchIngestStartReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiRelevanceFashionPipeBatchIngestStartResp>>}
 */
export declare function call(services: Services | any, req?: apiRelevanceFashionPipeBatchIngestStartReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiRelevanceFashionPipeBatchIngestStartResp>>;
/**
 * Sample request for fashionPipeBatchIngestStart.
 * @returns {apiRelevanceFashionPipeBatchIngestStartReq}
 */
export declare function sample(): apiRelevanceFashionPipeBatchIngestStartReq;
