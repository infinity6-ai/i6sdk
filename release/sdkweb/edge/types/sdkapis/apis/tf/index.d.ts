declare function _wrapCallable(instance: any): () => any;
export declare class TfApiSamples {
    /**
     * Sample request for modelMetadataGet
     * @returns {apiTfModelMetadataGetReq}
     */
    modelMetadataGet(): apiTfModelMetadataGetReq;
    /**
     * Sample request for modelPredict
     * @returns {apiTfModelPredictReq}
     */
    modelPredict(): apiTfModelPredictReq;
}
export declare class TfApis {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a tf client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Get Model Metadata
     *
     * Gets the input and output tensors of a model version.
     *
     * @param {apiTfModelMetadataGetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiTfModelMetadataGetResp>>}
     */
    modelMetadataGet(req?: apiTfModelMetadataGetReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiTfModelMetadataGetResp>>;
    /**
     * Model Predict
     *
     * Runs a prediction of a dataset model version on the inference service (tfinfer), sending the model inputs and the model partitions and returning the model outputs.
     *
     * @param {apiTfModelPredictReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiTfModelPredictResp>>}
     */
    modelPredict(req?: apiTfModelPredictReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiTfModelPredictResp>>;
}
export { _wrapCallable };
export default TfApis;
