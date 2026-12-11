declare function _wrapCallable(instance: any): () => any;
export declare class AuthFuncSamples {
    /**
     * Sample request for meV1
     * @returns {sdkFuncAuthMeReq}
     */
    meV1(): sdkFuncAuthMeReq;
    /**
     * Sample request for signInV1
     * @returns {sdkFuncAuthSignInReq}
     */
    signInV1(): sdkFuncAuthSignInReq;
    /**
     * Sample request for signOutV1
     * @returns {sdkFuncAuthSignOutReq}
     */
    signOutV1(): sdkFuncAuthSignOutReq;
    /**
     * Sample request for signUpV1
     * @returns {sdkFuncAuthSignUpReq}
     */
    signUpV1(): sdkFuncAuthSignUpReq;
}
export declare class AuthFuncs {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a auth client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Auth Me
     *
     * Retrieves authenticated user profile metadata and identity information.
     *
     * @param {sdkFuncAuthMeReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthMeOutput>}
     */
    meV1(req?: sdkFuncAuthMeReq, opts?: ServiceOptions): Promise<sdkFuncAuthMeOutput>;
    /**
     * Auth Sign In
     *
     * Authenticates a user with email and password via PKCE and caches credentials.
     *
     * @param {sdkFuncAuthSignInReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthSignInOutput>}
     */
    signInV1(req?: sdkFuncAuthSignInReq, opts?: ServiceOptions): Promise<sdkFuncAuthSignInOutput>;
    /**
     * Auth Sign Out
     *
     * Revokes active user session on the server and removes stored credentials.
     *
     * @param {sdkFuncAuthSignOutReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthSignOutOutput>}
     */
    signOutV1(req?: sdkFuncAuthSignOutReq, opts?: ServiceOptions): Promise<sdkFuncAuthSignOutOutput>;
    /**
     * Auth Sign Up
     *
     * Registers a new user account with email and password credentials.
     *
     * @param {sdkFuncAuthSignUpReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthSignUpOutput>}
     */
    signUpV1(req?: sdkFuncAuthSignUpReq, opts?: ServiceOptions): Promise<sdkFuncAuthSignUpOutput>;
}
export { _wrapCallable };
export default AuthFuncs;
