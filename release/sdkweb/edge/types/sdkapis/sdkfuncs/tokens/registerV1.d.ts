/**
 * Tokens Register
 *
 * Registers and activates an authentication token or machine key into the client token store.
 *
 * @param {Services|*} services - The services container.
 * @param {sdkFuncTokensRegisterReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<sdkFuncTokensRegisterOutput>}
 */
export declare function call(services: Services | any, req?: sdkFuncTokensRegisterReq, opts?: ServiceOptions): Promise<sdkFuncTokensRegisterOutput>;
/**
 * Sample request for registerV1.
 * @returns {sdkFuncTokensRegisterReq}
 */
export declare function sample(): sdkFuncTokensRegisterReq;
