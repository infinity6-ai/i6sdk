/**
 * Auth Sign In
 *
 * Authenticates a user with email and password via PKCE and caches credentials.
 *
 * @param {Services|*} services - The services container.
 * @param {sdkFuncAuthSignInReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<sdkFuncAuthSignInOutput>}
 */
export declare function call(services: Services | any, req?: sdkFuncAuthSignInReq, opts?: ServiceOptions): Promise<sdkFuncAuthSignInOutput>;
/**
 * Sample request for signInV1.
 * @returns {sdkFuncAuthSignInReq}
 */
export declare function sample(): sdkFuncAuthSignInReq;
