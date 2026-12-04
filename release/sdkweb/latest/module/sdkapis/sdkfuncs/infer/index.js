import * as inferMetadataV1Module from "./inferMetadataV1.js";
import * as inferRunV1Module from "./inferRunV1.js";
export class InferFuncSamples {
  inferMetadataV1() {
    return inferMetadataV1Module.sample();
  }
  inferRunV1() {
    return inferRunV1Module.sample();
  }
}
export class InferFuncs {
  constructor(services) {
    this._services = services;
    this.samples = new InferFuncSamples();
  }
  async inferMetadataV1(req, opts) {
    return inferMetadataV1Module.call(this._services, req, opts);
  }
  async inferRunV1(req, opts) {
    return inferRunV1Module.call(this._services, req, opts);
  }
}
