declare function _wrapCallable(instance: any): () => any;
export declare class DashFuncSamples {
    /**
     * Sample request for queryV1
     * @returns {sdkFuncDashQueryReq}
     */
    queryV1(): sdkFuncDashQueryReq;
}
export declare class DashFuncs {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a dash client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Dash Query
     *
     * Executes pre-aggregated analytical SQL queries against local SQLite dashboard bundles.
     *
     * @param {sdkFuncDashQueryReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncDashQueryOutput>}
     */
    queryV1(req?: sdkFuncDashQueryReq, opts?: ServiceOptions): Promise<sdkFuncDashQueryOutput>;
}
export { _wrapCallable };
export default DashFuncs;
