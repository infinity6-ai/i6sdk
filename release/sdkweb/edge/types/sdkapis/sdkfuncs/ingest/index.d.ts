declare function _wrapCallable(instance: any): () => any;
export declare class IngestFuncSamples {
    /**
     * Sample request for uploadV1
     * @returns {sdkFuncIngestUploadReq}
     */
    uploadV1(): sdkFuncIngestUploadReq;
}
export declare class IngestFuncs {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a ingest client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Ingest Upload
     *
     * Streams records or NDJSON files into the platform data lake.
     *
     * @param {sdkFuncIngestUploadReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncIngestUploadOutput>}
     */
    uploadV1(req?: sdkFuncIngestUploadReq, opts?: ServiceOptions): Promise<sdkFuncIngestUploadOutput>;
}
export { _wrapCallable };
export default IngestFuncs;
