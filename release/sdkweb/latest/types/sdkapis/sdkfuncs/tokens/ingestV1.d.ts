/**
 * Tokens Ingest
 *
 * Retrieves and caches a signed ingest token for a target dataset.
 *
 * @param {Services|*} services - The services container.
 * @param {sdkFuncTokensIngestReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<sdkFuncTokensIngestOutput>}
 */
export declare function call(services: Services | any, req?: sdkFuncTokensIngestReq, opts?: ServiceOptions): Promise<sdkFuncTokensIngestOutput>;
/**
 * Sample request for ingestV1.
 * @returns {sdkFuncTokensIngestReq}
 */
export declare function sample(): sdkFuncTokensIngestReq;
