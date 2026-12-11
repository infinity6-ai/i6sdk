/**
 * Infer Run
 *
 * Executes model scoring pipeline against local SQLite models.
 *
 * @param {Services|*} services - The services container.
 * @param {sdkFuncInferRunReq} [req]
 * @param {(req: sdkFuncInferRunReq, results: sdkFuncInferRunOutput) => Promise<sdkFuncInferRunSelected>} [selectResults]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<sdkFuncInferRunSelected>}
 */
export declare function call(services: Services | any, req?: sdkFuncInferRunReq, selectResults?: (req: sdkFuncInferRunReq, results: sdkFuncInferRunOutput) => Promise<sdkFuncInferRunSelected>, opts?: ServiceOptions): Promise<sdkFuncInferRunSelected>;
/**
 * Sample request for runV1.
 * @returns {sdkFuncInferRunReq}
 */
export declare function sample(): sdkFuncInferRunReq;
