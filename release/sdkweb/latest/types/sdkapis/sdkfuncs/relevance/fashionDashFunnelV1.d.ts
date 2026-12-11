/**
 * Get Funnel
 *
 * Gets the event counts of the recommendation funnel for a store and period.
 *
 * @param {Services|*} services - The services container.
 * @param {sdkFuncRelevanceFashionDashFunnelReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<sdkFuncRelevanceFashionDashFunnelOutput>}
 */
export declare function call(services: Services | any, req?: sdkFuncRelevanceFashionDashFunnelReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashFunnelOutput>;
/**
 * Sample request for fashionDashFunnelV1.
 * @returns {sdkFuncRelevanceFashionDashFunnelReq}
 */
export declare function sample(): sdkFuncRelevanceFashionDashFunnelReq;
