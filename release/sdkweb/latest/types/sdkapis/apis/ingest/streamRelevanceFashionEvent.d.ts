/**
 * Ingest Relevance Fashion Event Stream
 *
 * Ingests a batch of telemetry events into the dataset event table.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiIngestStreamRelevanceFashionEventReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionEventResp>>}
 */
export declare function call(services: Services | any, req?: apiIngestStreamRelevanceFashionEventReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionEventResp>>;
/**
 * Sample request for streamRelevanceFashionEvent.
 * @returns {apiIngestStreamRelevanceFashionEventReq}
 */
export declare function sample(): apiIngestStreamRelevanceFashionEventReq;
