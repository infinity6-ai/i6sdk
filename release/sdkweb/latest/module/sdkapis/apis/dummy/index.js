import * as sampleFractionModule from "./sampleFraction.js";
export class DummyApiSamples {
  sampleFraction() {
    return sampleFractionModule.sample();
  }
}
export class DummyApis {
  constructor(services) {
    this._services = services;
    this.samples = new DummyApiSamples();
  }
  async sampleFraction(req, opts) {
    return sampleFractionModule.call(this._services.invoker(), req, opts);
  }
}
