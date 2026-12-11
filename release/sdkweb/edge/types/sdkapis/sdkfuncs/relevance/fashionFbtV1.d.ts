/**
 * Get Bought Together
 *
 * Infers the SKUs frequently bought together with the given SKUs for a store.
 *
 * @param {Services|*} services - The services container.
 * @param {sdkFuncRelevanceFashionFbtReq} [req]
 * @param {(req: sdkFuncRelevanceFashionFbtReq, results: sdkFuncRelevanceFashionFbtOutput) => Promise<sdkFuncRelevanceFashionFbtSelected>} [selectResults]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<sdkFuncRelevanceFashionFbtSelected>}
 */
export declare function call(services: Services | any, req?: sdkFuncRelevanceFashionFbtReq, selectResults?: (req: sdkFuncRelevanceFashionFbtReq, results: sdkFuncRelevanceFashionFbtOutput) => Promise<sdkFuncRelevanceFashionFbtSelected>, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionFbtSelected>;
/**
 * Sample request for fashionFbtV1.
 * @returns {sdkFuncRelevanceFashionFbtReq}
 */
export declare function sample(): sdkFuncRelevanceFashionFbtReq;
