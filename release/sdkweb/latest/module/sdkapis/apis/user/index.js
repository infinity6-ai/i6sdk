import * as authDeviceCodeCreateModule from "./authDeviceCodeCreate.js";
import * as authDeviceTokenCreateModule from "./authDeviceTokenCreate.js";
import * as authExchangeModule from "./authExchange.js";
import * as authGoogleSigninModule from "./authGoogleSignin.js";
import * as authLogoutModule from "./authLogout.js";
import * as authMeGetModule from "./authMeGet.js";
import * as authPasswordResetModule from "./authPasswordReset.js";
import * as authPasswordSigninModule from "./authPasswordSignin.js";
import * as authPasswordSignupModule from "./authPasswordSignup.js";
import * as authRefreshModule from "./authRefresh.js";
import * as confSettingsGetModule from "./confSettingsGet.js";
import * as datasetTokenAccessAttenuateModule from "./datasetTokenAccessAttenuate.js";
import * as datasetTokenAccessCreateModule from "./datasetTokenAccessCreate.js";
import * as datasetTokenRefreshModule from "./datasetTokenRefresh.js";
import * as datasetTokenRefreshCreateModule from "./datasetTokenRefreshCreate.js";
import * as datasetTokenRefreshDeleteModule from "./datasetTokenRefreshDelete.js";
import * as datasetTokenRefreshListModule from "./datasetTokenRefreshList.js";
import * as tokenCheckModule from "./tokenCheck.js";
function _wrapCallable(instance) {
  const fn = () => instance;
  Object.setPrototypeOf(fn, instance);
  return fn;
}
export class UserApiSamples {
  /**
   * Sample request for authDeviceCodeCreate
   * @returns {apiUserAuthDeviceCodeCreateReq}
   */
  authDeviceCodeCreate() {
    return authDeviceCodeCreateModule.sample();
  }
  /**
   * Sample request for authDeviceTokenCreate
   * @returns {apiUserAuthDeviceTokenCreateReq}
   */
  authDeviceTokenCreate() {
    return authDeviceTokenCreateModule.sample();
  }
  /**
   * Sample request for authExchange
   * @returns {apiUserAuthExchangeReq}
   */
  authExchange() {
    return authExchangeModule.sample();
  }
  /**
   * Sample request for authGoogleSignin
   * @returns {apiUserAuthGoogleSigninReq}
   */
  authGoogleSignin() {
    return authGoogleSigninModule.sample();
  }
  /**
   * Sample request for authLogout
   * @returns {apiUserAuthLogoutReq}
   */
  authLogout() {
    return authLogoutModule.sample();
  }
  /**
   * Sample request for authMeGet
   * @returns {apiUserAuthMeGetReq}
   */
  authMeGet() {
    return authMeGetModule.sample();
  }
  /**
   * Sample request for authPasswordReset
   * @returns {apiUserAuthPasswordResetReq}
   */
  authPasswordReset() {
    return authPasswordResetModule.sample();
  }
  /**
   * Sample request for authPasswordSignin
   * @returns {apiUserAuthPasswordSigninReq}
   */
  authPasswordSignin() {
    return authPasswordSigninModule.sample();
  }
  /**
   * Sample request for authPasswordSignup
   * @returns {apiUserAuthPasswordSignupReq}
   */
  authPasswordSignup() {
    return authPasswordSignupModule.sample();
  }
  /**
   * Sample request for authRefresh
   * @returns {apiUserAuthRefreshReq}
   */
  authRefresh() {
    return authRefreshModule.sample();
  }
  /**
   * Sample request for confSettingsGet
   * @returns {apiUserConfSettingsGetReq}
   */
  confSettingsGet() {
    return confSettingsGetModule.sample();
  }
  /**
   * Sample request for datasetTokenAccessAttenuate
   * @returns {apiUserDatasetTokenAccessAttenuateReq}
   */
  datasetTokenAccessAttenuate() {
    return datasetTokenAccessAttenuateModule.sample();
  }
  /**
   * Sample request for datasetTokenAccessCreate
   * @returns {apiUserDatasetTokenAccessCreateReq}
   */
  datasetTokenAccessCreate() {
    return datasetTokenAccessCreateModule.sample();
  }
  /**
   * Sample request for datasetTokenRefresh
   * @returns {apiUserDatasetTokenRefreshReq}
   */
  datasetTokenRefresh() {
    return datasetTokenRefreshModule.sample();
  }
  /**
   * Sample request for datasetTokenRefreshCreate
   * @returns {apiUserDatasetTokenRefreshCreateReq}
   */
  datasetTokenRefreshCreate() {
    return datasetTokenRefreshCreateModule.sample();
  }
  /**
   * Sample request for datasetTokenRefreshDelete
   * @returns {apiUserDatasetTokenRefreshDeleteReq}
   */
  datasetTokenRefreshDelete() {
    return datasetTokenRefreshDeleteModule.sample();
  }
  /**
   * Sample request for datasetTokenRefreshList
   * @returns {apiUserDatasetTokenRefreshListReq}
   */
  datasetTokenRefreshList() {
    return datasetTokenRefreshListModule.sample();
  }
  /**
   * Sample request for tokenCheck
   * @returns {apiUserTokenCheckReq}
   */
  tokenCheck() {
    return tokenCheckModule.sample();
  }
}
export class UserApis {
  /**
   * Constructs a user client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new UserApiSamples());
  }
  /**
   * Device Authorization Code Initiation
   * 
   * Initiates an RFC 8628 device authorization flow for CLI and remote headless SSH sessions.
   * 
   * @param {apiUserAuthDeviceCodeCreateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserAuthDeviceCodeCreateResp>>}
   */
  async authDeviceCodeCreate(req, opts) {
    return authDeviceCodeCreateModule.call(this._services, req, opts);
  }
  /**
   * Device Token Polling & Exchange
   * 
   * Polled by CLI clients to check status and exchange an authorized device code for active user tokens.
   * 
   * @param {apiUserAuthDeviceTokenCreateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserAuthDeviceTokenCreateResp>>}
   */
  async authDeviceTokenCreate(req, opts) {
    return authDeviceTokenCreateModule.call(this._services, req, opts);
  }
  /**
   * OAuth 2.0 PKCE Code Exchange
   * 
   * Exchanges an authorization code and PKCE code_verifier for authenticated user tokens.
   * 
   * @param {apiUserAuthExchangeReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserAuthExchangeResp>>}
   */
  async authExchange(req, opts) {
    return authExchangeModule.call(this._services, req, opts);
  }
  /**
   * Google One-Tap / ID Token Sign-In
   * 
   * Authenticates a user via verified Google ID token / GIS One-Tap credentials.
   * 
   * @param {apiUserAuthGoogleSigninReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserAuthGoogleSigninResp>>}
   */
  async authGoogleSignin(req, opts) {
    return authGoogleSigninModule.call(this._services, req, opts);
  }
  /**
   * User Logout
   * 
   * Revokes an active human user refresh token and terminates session.
   * 
   * @param {apiUserAuthLogoutReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserAuthLogoutResp>>}
   */
  async authLogout(req, opts) {
    return authLogoutModule.call(this._services, req, opts);
  }
  /**
   * Current User Profile
   * 
   * Retrieves current authenticated user identity profile metadata.
   * 
   * @param {apiUserAuthMeGetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserAuthMeGetResp>>}
   */
  async authMeGet(req, opts) {
    return authMeGetModule.call(this._services, req, opts);
  }
  /**
   * Password Reset Initiation
   * 
   * Initiates an out-of-band password reset email delivery.
   * 
   * @param {apiUserAuthPasswordResetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserAuthPasswordResetResp>>}
   */
  async authPasswordReset(req, opts) {
    return authPasswordResetModule.call(this._services, req, opts);
  }
  /**
   * Email/Password Sign-In
   * 
   * Authenticates a user via email and password credentials.
   * 
   * @param {apiUserAuthPasswordSigninReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserAuthPasswordSigninResp>>}
   */
  async authPasswordSignin(req, opts) {
    return authPasswordSigninModule.call(this._services, req, opts);
  }
  /**
   * Email/Password Registration
   * 
   * Registers a new user account with email and password credentials.
   * 
   * @param {apiUserAuthPasswordSignupReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserAuthPasswordSignupResp>>}
   */
  async authPasswordSignup(req, opts) {
    return authPasswordSignupModule.call(this._services, req, opts);
  }
  /**
   * Human User Session Refresh
   * 
   * Exchanges a human user refresh token for fresh access and rotated refresh tokens.
   * 
   * @param {apiUserAuthRefreshReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserAuthRefreshResp>>}
   */
  async authRefresh(req, opts) {
    return authRefreshModule.call(this._services, req, opts);
  }
  /**
   * Public Settings Discovery
   * 
   * Retrieves public operational policies and token expiration parameters.
   * 
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserConfSettingsGetResp>>}
   */
  async confSettingsGet(opts) {
    return confSettingsGetModule.call(this._services, opts);
  }
  /**
   * Attenuate Dataset Access Token
   * 
   * Derives an in-flight attenuated child access token with dropped privileges from an active access token.
   * 
   * @param {apiUserDatasetTokenAccessAttenuateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserDatasetTokenAccessAttenuateResp>>}
   */
  async datasetTokenAccessAttenuate(req, opts) {
    return datasetTokenAccessAttenuateModule.call(this._services, req, opts);
  }
  /**
   * Create Dataset Access Token
   * 
   * Mints a short-lived dataset access token for an authenticated user.
   * 
   * @param {apiUserDatasetTokenAccessCreateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserDatasetTokenAccessCreateResp>>}
   */
  async datasetTokenAccessCreate(req, opts) {
    return datasetTokenAccessCreateModule.call(this._services, req, opts);
  }
  /**
   * Refresh Dataset Access Token
   * 
   * Refreshes and attenuates a dataset access token using an Ed25519 signature assertion.
   * 
   * @param {apiUserDatasetTokenRefreshReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshResp>>}
   */
  async datasetTokenRefresh(req, opts) {
    return datasetTokenRefreshModule.call(this._services, req, opts);
  }
  /**
   * Provision Dataset Refresh Token
   * 
   * Provisions a long-lived machine dataset refresh token.
   * 
   * @param {apiUserDatasetTokenRefreshCreateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshCreateResp>>}
   */
  async datasetTokenRefreshCreate(req, opts) {
    return datasetTokenRefreshCreateModule.call(this._services, req, opts);
  }
  /**
   * Revoke Dataset Refresh Token
   * 
   * Instantly revokes a machine dataset refresh token by JTI.
   * 
   * @param {apiUserDatasetTokenRefreshDeleteReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshDeleteResp>>}
   */
  async datasetTokenRefreshDelete(req, opts) {
    return datasetTokenRefreshDeleteModule.call(this._services, req, opts);
  }
  /**
   * List Dataset Refresh Tokens
   * 
   * Lists all active machine refresh tokens provisioned for a dataset.
   * 
   * @param {apiUserDatasetTokenRefreshListReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshListResp>>}
   */
  async datasetTokenRefreshList(req, opts) {
    return datasetTokenRefreshListModule.call(this._services, req, opts);
  }
  /**
   * Universal Token & Signature Diagnostics
   * 
   * Auto-detects, validates, and diagnoses any credential supported by authz.Filter without state side-effects.
   * 
   * @param {apiUserTokenCheckReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiUserTokenCheckResp>>}
   */
  async tokenCheck(req, opts) {
    return tokenCheckModule.call(this._services, req, opts);
  }
}
export { _wrapCallable };
export default UserApis;
