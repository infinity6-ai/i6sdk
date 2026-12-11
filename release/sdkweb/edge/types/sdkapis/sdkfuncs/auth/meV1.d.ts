/**
 * Auth Me
 *
 * Retrieves authenticated user profile metadata and identity information.
 *
 * @param {Services|*} services - The services container.
 * @param {sdkFuncAuthMeReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<sdkFuncAuthMeOutput>}
 */
export declare function call(services: Services | any, req?: sdkFuncAuthMeReq, opts?: ServiceOptions): Promise<sdkFuncAuthMeOutput>;
/**
 * Sample request for meV1.
 * @returns {sdkFuncAuthMeReq}
 */
export declare function sample(): sdkFuncAuthMeReq;
