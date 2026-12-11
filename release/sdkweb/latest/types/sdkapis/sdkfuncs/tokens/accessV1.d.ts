/**
 * Tokens Access
 *
 * Retrieves a guaranteed-valid user access token string, silently refreshing if expired.
 *
 * @param {Services|*} services - The services container.
 * @param {sdkFuncTokensAccessReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<sdkFuncTokensAccessOutput>}
 */
export declare function call(services: Services | any, req?: sdkFuncTokensAccessReq, opts?: ServiceOptions): Promise<sdkFuncTokensAccessOutput>;
/**
 * Sample request for accessV1.
 * @returns {sdkFuncTokensAccessReq}
 */
export declare function sample(): sdkFuncTokensAccessReq;
