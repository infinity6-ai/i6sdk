declare function _wrapCallable(instance: any): () => any;
export declare class UserApiSamples {
    /**
     * Sample request for authDeviceCodeCreate
     * @returns {apiUserAuthDeviceCodeCreateReq}
     */
    authDeviceCodeCreate(): apiUserAuthDeviceCodeCreateReq;
    /**
     * Sample request for authDeviceTokenCreate
     * @returns {apiUserAuthDeviceTokenCreateReq}
     */
    authDeviceTokenCreate(): apiUserAuthDeviceTokenCreateReq;
    /**
     * Sample request for authExchange
     * @returns {apiUserAuthExchangeReq}
     */
    authExchange(): apiUserAuthExchangeReq;
    /**
     * Sample request for authGoogleSignin
     * @returns {apiUserAuthGoogleSigninReq}
     */
    authGoogleSignin(): apiUserAuthGoogleSigninReq;
    /**
     * Sample request for authLogout
     * @returns {apiUserAuthLogoutReq}
     */
    authLogout(): apiUserAuthLogoutReq;
    /**
     * Sample request for authMeGet
     * @returns {apiUserAuthMeGetReq}
     */
    authMeGet(): apiUserAuthMeGetReq;
    /**
     * Sample request for authPasswordReset
     * @returns {apiUserAuthPasswordResetReq}
     */
    authPasswordReset(): apiUserAuthPasswordResetReq;
    /**
     * Sample request for authPasswordSignin
     * @returns {apiUserAuthPasswordSigninReq}
     */
    authPasswordSignin(): apiUserAuthPasswordSigninReq;
    /**
     * Sample request for authPasswordSignup
     * @returns {apiUserAuthPasswordSignupReq}
     */
    authPasswordSignup(): apiUserAuthPasswordSignupReq;
    /**
     * Sample request for authRefresh
     * @returns {apiUserAuthRefreshReq}
     */
    authRefresh(): apiUserAuthRefreshReq;
    /**
     * Sample request for confSettingsGet
     * @returns {apiUserConfSettingsGetReq}
     */
    confSettingsGet(): apiUserConfSettingsGetReq;
    /**
     * Sample request for datasetTokenAccessAttenuate
     * @returns {apiUserDatasetTokenAccessAttenuateReq}
     */
    datasetTokenAccessAttenuate(): apiUserDatasetTokenAccessAttenuateReq;
    /**
     * Sample request for datasetTokenAccessCreate
     * @returns {apiUserDatasetTokenAccessCreateReq}
     */
    datasetTokenAccessCreate(): apiUserDatasetTokenAccessCreateReq;
    /**
     * Sample request for datasetTokenRefresh
     * @returns {apiUserDatasetTokenRefreshReq}
     */
    datasetTokenRefresh(): apiUserDatasetTokenRefreshReq;
    /**
     * Sample request for datasetTokenRefreshCreate
     * @returns {apiUserDatasetTokenRefreshCreateReq}
     */
    datasetTokenRefreshCreate(): apiUserDatasetTokenRefreshCreateReq;
    /**
     * Sample request for datasetTokenRefreshDelete
     * @returns {apiUserDatasetTokenRefreshDeleteReq}
     */
    datasetTokenRefreshDelete(): apiUserDatasetTokenRefreshDeleteReq;
    /**
     * Sample request for datasetTokenRefreshList
     * @returns {apiUserDatasetTokenRefreshListReq}
     */
    datasetTokenRefreshList(): apiUserDatasetTokenRefreshListReq;
    /**
     * Sample request for tokenCheck
     * @returns {apiUserTokenCheckReq}
     */
    tokenCheck(): apiUserTokenCheckReq;
}
export declare class UserApis {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a user client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Device Authorization Code Initiation
     *
     * Initiates an RFC 8628 device authorization flow for CLI and remote headless SSH sessions.
     *
     * @param {apiUserAuthDeviceCodeCreateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserAuthDeviceCodeCreateResp>>}
     */
    authDeviceCodeCreate(req?: apiUserAuthDeviceCodeCreateReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiUserAuthDeviceCodeCreateResp>>;
    /**
     * Device Token Polling & Exchange
     *
     * Polled by CLI clients to check status and exchange an authorized device code for active user tokens.
     *
     * @param {apiUserAuthDeviceTokenCreateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserAuthDeviceTokenCreateResp>>}
     */
    authDeviceTokenCreate(req?: apiUserAuthDeviceTokenCreateReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiUserAuthDeviceTokenCreateResp>>;
    /**
     * OAuth 2.0 PKCE Code Exchange
     *
     * Exchanges an authorization code and PKCE code_verifier for authenticated user tokens.
     *
     * @param {apiUserAuthExchangeReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserAuthExchangeResp>>}
     */
    authExchange(req?: apiUserAuthExchangeReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiUserAuthExchangeResp>>;
    /**
     * Google One-Tap / ID Token Sign-In
     *
     * Authenticates a user via verified Google ID token / GIS One-Tap credentials.
     *
     * @param {apiUserAuthGoogleSigninReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserAuthGoogleSigninResp>>}
     */
    authGoogleSignin(req?: apiUserAuthGoogleSigninReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiUserAuthGoogleSigninResp>>;
    /**
     * User Logout
     *
     * Revokes an active human user refresh token and terminates session.
     *
     * @param {apiUserAuthLogoutReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserAuthLogoutResp>>}
     */
    authLogout(req?: apiUserAuthLogoutReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiUserAuthLogoutResp>>;
    /**
     * Current User Profile
     *
     * Retrieves current authenticated user identity profile metadata.
     *
     * @param {apiUserAuthMeGetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserAuthMeGetResp>>}
     */
    authMeGet(req?: apiUserAuthMeGetReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiUserAuthMeGetResp>>;
    /**
     * Password Reset Initiation
     *
     * Initiates an out-of-band password reset email delivery.
     *
     * @param {apiUserAuthPasswordResetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserAuthPasswordResetResp>>}
     */
    authPasswordReset(req?: apiUserAuthPasswordResetReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiUserAuthPasswordResetResp>>;
    /**
     * Email/Password Sign-In
     *
     * Authenticates a user via email and password credentials.
     *
     * @param {apiUserAuthPasswordSigninReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserAuthPasswordSigninResp>>}
     */
    authPasswordSignin(req?: apiUserAuthPasswordSigninReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiUserAuthPasswordSigninResp>>;
    /**
     * Email/Password Registration
     *
     * Registers a new user account with email and password credentials.
     *
     * @param {apiUserAuthPasswordSignupReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserAuthPasswordSignupResp>>}
     */
    authPasswordSignup(req?: apiUserAuthPasswordSignupReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiUserAuthPasswordSignupResp>>;
    /**
     * Human User Session Refresh
     *
     * Exchanges a human user refresh token for fresh access and rotated refresh tokens.
     *
     * @param {apiUserAuthRefreshReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserAuthRefreshResp>>}
     */
    authRefresh(req?: apiUserAuthRefreshReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiUserAuthRefreshResp>>;
    /**
     * Public Settings Discovery
     *
     * Retrieves public operational policies and token expiration parameters.
     *
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserConfSettingsGetResp>>}
     */
    confSettingsGet(opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiUserConfSettingsGetResp>>;
    /**
     * Attenuate Dataset Access Token
     *
     * Derives an in-flight attenuated child access token with dropped privileges from an active access token.
     *
     * @param {apiUserDatasetTokenAccessAttenuateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserDatasetTokenAccessAttenuateResp>>}
     */
    datasetTokenAccessAttenuate(req?: apiUserDatasetTokenAccessAttenuateReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiUserDatasetTokenAccessAttenuateResp>>;
    /**
     * Create Dataset Access Token
     *
     * Mints a short-lived dataset access token for an authenticated user.
     *
     * @param {apiUserDatasetTokenAccessCreateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserDatasetTokenAccessCreateResp>>}
     */
    datasetTokenAccessCreate(req?: apiUserDatasetTokenAccessCreateReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiUserDatasetTokenAccessCreateResp>>;
    /**
     * Refresh Dataset Access Token
     *
     * Refreshes and attenuates a dataset access token using an Ed25519 signature assertion.
     *
     * @param {apiUserDatasetTokenRefreshReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshResp>>}
     */
    datasetTokenRefresh(req?: apiUserDatasetTokenRefreshReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshResp>>;
    /**
     * Provision Dataset Refresh Token
     *
     * Provisions a long-lived machine dataset refresh token.
     *
     * @param {apiUserDatasetTokenRefreshCreateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshCreateResp>>}
     */
    datasetTokenRefreshCreate(req?: apiUserDatasetTokenRefreshCreateReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshCreateResp>>;
    /**
     * Revoke Dataset Refresh Token
     *
     * Instantly revokes a machine dataset refresh token by JTI.
     *
     * @param {apiUserDatasetTokenRefreshDeleteReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshDeleteResp>>}
     */
    datasetTokenRefreshDelete(req?: apiUserDatasetTokenRefreshDeleteReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshDeleteResp>>;
    /**
     * List Dataset Refresh Tokens
     *
     * Lists all active machine refresh tokens provisioned for a dataset.
     *
     * @param {apiUserDatasetTokenRefreshListReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshListResp>>}
     */
    datasetTokenRefreshList(req?: apiUserDatasetTokenRefreshListReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshListResp>>;
    /**
     * Universal Token & Signature Diagnostics
     *
     * Auto-detects, validates, and diagnoses any credential supported by authz.Filter without state side-effects.
     *
     * @param {apiUserTokenCheckReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserTokenCheckResp>>}
     */
    tokenCheck(req?: apiUserTokenCheckReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiUserTokenCheckResp>>;
}
export { _wrapCallable };
export default UserApis;
