/**
 * Infer Metadata
 *
 * Inspects tensor signatures and input/output shapes of registered ML models.
 *
 * @param {Services|*} services - The services container.
 * @param {sdkFuncInferMetadataReq} [req]
 * @param {(req: sdkFuncInferMetadataReq, results: sdkFuncInferMetadataOutput) => Promise<sdkFuncInferMetadataSelected>} [selectResults]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<sdkFuncInferMetadataSelected>}
 */
export declare function call(services: Services | any, req?: sdkFuncInferMetadataReq, selectResults?: (req: sdkFuncInferMetadataReq, results: sdkFuncInferMetadataOutput) => Promise<sdkFuncInferMetadataSelected>, opts?: ServiceOptions): Promise<sdkFuncInferMetadataSelected>;
/**
 * Sample request for metadataV1.
 * @returns {sdkFuncInferMetadataReq}
 */
export declare function sample(): sdkFuncInferMetadataReq;
