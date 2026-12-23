/**
 * Get Model Metadata
 *
 * Gets the input and output tensors of a model version.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiTfModelMetadataGetReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiTfModelMetadataGetResp>>}
 */
export declare function call(services: Services | any, req?: apiTfModelMetadataGetReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiTfModelMetadataGetResp>>;
/**
 * Sample request for modelMetadataGet.
 * @returns {apiTfModelMetadataGetReq}
 */
export declare function sample(): apiTfModelMetadataGetReq;
