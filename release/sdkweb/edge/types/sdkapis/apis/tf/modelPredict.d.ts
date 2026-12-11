/**
 * Model Predict
 *
 * Runs a prediction of a dataset model version on the inference service (tfinfer), sending the model inputs and the model partitions and returning the model outputs.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiTfModelPredictReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiTfModelPredictResp>>}
 */
export declare function call(services: Services | any, req?: apiTfModelPredictReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiTfModelPredictResp>>;
/**
 * Sample request for modelPredict.
 * @returns {apiTfModelPredictReq}
 */
export declare function sample(): apiTfModelPredictReq;
