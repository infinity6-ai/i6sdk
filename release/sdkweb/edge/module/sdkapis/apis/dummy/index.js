import * as sampleFractionModule from "./sampleFraction.js";
export class DummyApiSamples {
  /**
   * Sample request for sampleFraction
   * @returns {apiSampleFractionReq}
   */
  sampleFraction() {
    return sampleFractionModule.sample();
  }
}
export class DummyApis {
  /**
   * Constructs a dummy client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = new DummyApiSamples();
  }
  /**
   * Sample Fraction
   * 
   * Sample API that performs a fraction operation
   * 
   * @param {apiSampleFractionReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiSampleFractionResp>>}
   */
  async sampleFraction(req, opts) {
    return sampleFractionModule.call(this._services, req, opts);
  }
}
export default DummyApis;
