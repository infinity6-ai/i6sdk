/**
 * Dash Query
 *
 * Executes pre-aggregated analytical SQL queries against local SQLite dashboard bundles.
 *
 * @param {Services|*} services - The services container.
 * @param {sdkFuncDashQueryReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<sdkFuncDashQueryOutput>}
 */
export declare function call(services: Services | any, req?: sdkFuncDashQueryReq, opts?: ServiceOptions): Promise<sdkFuncDashQueryOutput>;
/**
 * Sample request for queryV1.
 * @returns {sdkFuncDashQueryReq}
 */
export declare function sample(): sdkFuncDashQueryReq;
