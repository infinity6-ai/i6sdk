import * as meV1Module from "./meV1.js";
import * as signInV1Module from "./signInV1.js";
import * as signOutV1Module from "./signOutV1.js";
import * as signUpV1Module from "./signUpV1.js";
function _wrapCallable(instance) {
  const fn = () => instance;
  Object.setPrototypeOf(fn, instance);
  return fn;
}
export class AuthFuncSamples {
  /**
   * Sample request for meV1
   * @returns {sdkFuncAuthMeReq}
   */
  meV1() {
    return meV1Module.sample();
  }
  /**
   * Sample request for signInV1
   * @returns {sdkFuncAuthSignInReq}
   */
  signInV1() {
    return signInV1Module.sample();
  }
  /**
   * Sample request for signOutV1
   * @returns {sdkFuncAuthSignOutReq}
   */
  signOutV1() {
    return signOutV1Module.sample();
  }
  /**
   * Sample request for signUpV1
   * @returns {sdkFuncAuthSignUpReq}
   */
  signUpV1() {
    return signUpV1Module.sample();
  }
}
export class AuthFuncs {
  /**
   * Constructs a auth client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new AuthFuncSamples());
  }
  /**
   * Auth Me
   * 
   * Retrieves authenticated user profile metadata and identity information.
   * 
   * @param {sdkFuncAuthMeReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncAuthMeOutput>}
   */
  async meV1(req, opts) {
    return meV1Module.call(this._services, req, opts);
  }
  /**
   * Auth Sign In
   * 
   * Authenticates a user with email and password via PKCE and caches credentials.
   * 
   * @param {sdkFuncAuthSignInReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncAuthSignInOutput>}
   */
  async signInV1(req, opts) {
    return signInV1Module.call(this._services, req, opts);
  }
  /**
   * Auth Sign Out
   * 
   * Revokes active user session on the server and removes stored credentials.
   * 
   * @param {sdkFuncAuthSignOutReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncAuthSignOutOutput>}
   */
  async signOutV1(req, opts) {
    return signOutV1Module.call(this._services, req, opts);
  }
  /**
   * Auth Sign Up
   * 
   * Registers a new user account with email and password credentials.
   * 
   * @param {sdkFuncAuthSignUpReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncAuthSignUpOutput>}
   */
  async signUpV1(req, opts) {
    return signUpV1Module.call(this._services, req, opts);
  }
}
export { _wrapCallable };
export default AuthFuncs;
