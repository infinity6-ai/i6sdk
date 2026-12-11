import * as queryV1Module from "./queryV1.js";
function _wrapCallable(instance) {
  const fn = () => instance;
  Object.setPrototypeOf(fn, instance);
  return fn;
}
export class DashFuncSamples {
  /**
   * Sample request for queryV1
   * @returns {sdkFuncDashQueryReq}
   */
  queryV1() {
    return queryV1Module.sample();
  }
}
export class DashFuncs {
  /**
   * Constructs a dash client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new DashFuncSamples());
  }
  /**
   * Dash Query
   * 
   * Executes pre-aggregated analytical SQL queries against local SQLite dashboard bundles.
   * 
   * @param {sdkFuncDashQueryReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncDashQueryOutput>}
   */
  async queryV1(req, opts) {
    return queryV1Module.call(this._services, req, opts);
  }
}
export { _wrapCallable };
export default DashFuncs;
