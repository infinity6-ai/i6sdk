/**
 * Start Batch Ingestion Pipeline
 *
 * Starts a batch ingestion pipeline on a dataset with the given params and returns its id.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiPipeRelevanceFashionBatchIngestStartReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiPipeRelevanceFashionBatchIngestStartResp>>}
 */
export declare function call(services: Services | any, req?: apiPipeRelevanceFashionBatchIngestStartReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiPipeRelevanceFashionBatchIngestStartResp>>;
/**
 * Sample request for relevanceFashionBatchIngestStart.
 * @returns {apiPipeRelevanceFashionBatchIngestStartReq}
 */
export declare function sample(): apiPipeRelevanceFashionBatchIngestStartReq;
