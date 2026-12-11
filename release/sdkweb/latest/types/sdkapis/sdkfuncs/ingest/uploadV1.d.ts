/**
 * Ingest Upload
 *
 * Streams records or NDJSON files into the platform data lake.
 *
 * @param {Services|*} services - The services container.
 * @param {sdkFuncIngestUploadReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<sdkFuncIngestUploadOutput>}
 */
export declare function call(services: Services | any, req?: sdkFuncIngestUploadReq, opts?: ServiceOptions): Promise<sdkFuncIngestUploadOutput>;
/**
 * Sample request for uploadV1.
 * @returns {sdkFuncIngestUploadReq}
 */
export declare function sample(): sdkFuncIngestUploadReq;
