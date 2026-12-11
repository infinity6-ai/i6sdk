/**
 * Get Ingestion Upload URLs
 *
 * Generates presigned PUT URLs and an ingestion token for uploading files into a target dataset table and partitions.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiIngestUrlGetReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiIngestUrlGetResp>>}
 */
export declare function call(services: Services | any, req?: apiIngestUrlGetReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiIngestUrlGetResp>>;
/**
 * Sample request for urlGet.
 * @returns {apiIngestUrlGetReq}
 */
export declare function sample(): apiIngestUrlGetReq;
