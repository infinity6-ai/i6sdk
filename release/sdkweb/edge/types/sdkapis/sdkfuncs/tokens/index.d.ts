declare function _wrapCallable(instance: any): () => any;
export declare class TokensFuncSamples {
    /**
     * Sample request for accessV1
     * @returns {sdkFuncTokensAccessReq}
     */
    accessV1(): sdkFuncTokensAccessReq;
    /**
     * Sample request for ingestV1
     * @returns {sdkFuncTokensIngestReq}
     */
    ingestV1(): sdkFuncTokensIngestReq;
    /**
     * Sample request for registerV1
     * @returns {sdkFuncTokensRegisterReq}
     */
    registerV1(): sdkFuncTokensRegisterReq;
}
export declare class TokensFuncs {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a tokens client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Tokens Access
     *
     * Retrieves a guaranteed-valid user access token string, silently refreshing if expired.
     *
     * @param {sdkFuncTokensAccessReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncTokensAccessOutput>}
     */
    accessV1(req?: sdkFuncTokensAccessReq, opts?: ServiceOptions): Promise<sdkFuncTokensAccessOutput>;
    /**
     * Tokens Ingest
     *
     * Retrieves and caches a signed ingest token for a target dataset.
     *
     * @param {sdkFuncTokensIngestReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncTokensIngestOutput>}
     */
    ingestV1(req?: sdkFuncTokensIngestReq, opts?: ServiceOptions): Promise<sdkFuncTokensIngestOutput>;
    /**
     * Tokens Register
     *
     * Registers and activates an authentication token or machine key into the client token store.
     *
     * @param {sdkFuncTokensRegisterReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncTokensRegisterOutput>}
     */
    registerV1(req?: sdkFuncTokensRegisterReq, opts?: ServiceOptions): Promise<sdkFuncTokensRegisterOutput>;
}
export { _wrapCallable };
export default TokensFuncs;
