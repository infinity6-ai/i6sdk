import * as accessV1Module from "./accessV1.js";
import * as ingestV1Module from "./ingestV1.js";
import * as registerV1Module from "./registerV1.js";
function _wrapCallable(instance) {
  const fn = () => instance;
  Object.setPrototypeOf(fn, instance);
  return fn;
}
export class TokensFuncSamples {
  /**
   * Sample request for accessV1
   * @returns {sdkFuncTokensAccessReq}
   */
  accessV1() {
    return accessV1Module.sample();
  }
  /**
   * Sample request for ingestV1
   * @returns {sdkFuncTokensIngestReq}
   */
  ingestV1() {
    return ingestV1Module.sample();
  }
  /**
   * Sample request for registerV1
   * @returns {sdkFuncTokensRegisterReq}
   */
  registerV1() {
    return registerV1Module.sample();
  }
}
export class TokensFuncs {
  /**
   * Constructs a tokens client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new TokensFuncSamples());
  }
  /**
   * Tokens Access
   * 
   * Retrieves a guaranteed-valid user access token string, silently refreshing if expired.
   * 
   * @param {sdkFuncTokensAccessReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncTokensAccessOutput>}
   */
  async accessV1(req, opts) {
    return accessV1Module.call(this._services, req, opts);
  }
  /**
   * Tokens Ingest
   * 
   * Retrieves and caches a signed ingest token for a target dataset.
   * 
   * @param {sdkFuncTokensIngestReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncTokensIngestOutput>}
   */
  async ingestV1(req, opts) {
    return ingestV1Module.call(this._services, req, opts);
  }
  /**
   * Tokens Register
   * 
   * Registers and activates an authentication token or machine key into the client token store.
   * 
   * @param {sdkFuncTokensRegisterReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncTokensRegisterOutput>}
   */
  async registerV1(req, opts) {
    return registerV1Module.call(this._services, req, opts);
  }
}
export { _wrapCallable };
export default TokensFuncs;
