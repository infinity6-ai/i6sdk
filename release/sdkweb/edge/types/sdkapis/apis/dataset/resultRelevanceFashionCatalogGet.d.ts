/**
 * Load Relevance Fashion Catalog Result
 *
 * Load a table file from the datalake as JSON and return it.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiDatasetResultRelevanceFashionCatalogGetReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiDatasetResultRelevanceFashionCatalogGetResp>>}
 */
export declare function call(services: Services | any, req?: apiDatasetResultRelevanceFashionCatalogGetReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiDatasetResultRelevanceFashionCatalogGetResp>>;
/**
 * Sample request for resultRelevanceFashionCatalogGet.
 * @returns {apiDatasetResultRelevanceFashionCatalogGetReq}
 */
export declare function sample(): apiDatasetResultRelevanceFashionCatalogGetReq;
