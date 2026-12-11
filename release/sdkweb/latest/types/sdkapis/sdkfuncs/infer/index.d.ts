declare function _wrapCallable(instance: any): () => any;
export declare class InferFuncSamples {
    /**
     * Sample request for metadataV1
     * @returns {sdkFuncInferMetadataReq}
     */
    metadataV1(): sdkFuncInferMetadataReq;
    /**
     * Sample request for runV1
     * @returns {sdkFuncInferRunReq}
     */
    runV1(): sdkFuncInferRunReq;
}
export declare class InferFuncs {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a infer client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Infer Metadata
     *
     * Inspects tensor signatures and input/output shapes of registered ML models.
     *
     * @param {sdkFuncInferMetadataReq} [req]
     * @param {(req: sdkFuncInferMetadataReq, results: sdkFuncInferMetadataOutput) => Promise<sdkFuncInferMetadataSelected>} [selectResults]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncInferMetadataSelected>}
     */
    metadataV1(req?: sdkFuncInferMetadataReq, selectResults?: (req: sdkFuncInferMetadataReq, results: sdkFuncInferMetadataOutput) => Promise<sdkFuncInferMetadataSelected>, opts?: ServiceOptions): Promise<sdkFuncInferMetadataSelected>;
    /**
     * Infer Run
     *
     * Executes model scoring pipeline against local SQLite models.
     *
     * @param {sdkFuncInferRunReq} [req]
     * @param {(req: sdkFuncInferRunReq, results: sdkFuncInferRunOutput) => Promise<sdkFuncInferRunSelected>} [selectResults]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncInferRunSelected>}
     */
    runV1(req?: sdkFuncInferRunReq, selectResults?: (req: sdkFuncInferRunReq, results: sdkFuncInferRunOutput) => Promise<sdkFuncInferRunSelected>, opts?: ServiceOptions): Promise<sdkFuncInferRunSelected>;
}
export { _wrapCallable };
export default InferFuncs;
