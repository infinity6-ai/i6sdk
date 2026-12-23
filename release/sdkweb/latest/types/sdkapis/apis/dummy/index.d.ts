declare function _wrapCallable(instance: any): () => any;
export declare class DummyApiSamples {
    /**
     * Sample request for sampleFraction
     * @returns {apiSampleFractionReq}
     */
    sampleFraction(): apiSampleFractionReq;
}
export declare class DummyApis {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a dummy client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Sample Fraction
     *
     * Sample API that performs a fraction operation
     *
     * @param {apiSampleFractionReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiSampleFractionResp>>}
     */
    sampleFraction(req?: apiSampleFractionReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiSampleFractionResp>>;
}
export { _wrapCallable };
export default DummyApis;
