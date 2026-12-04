import * as ingestUploadV1Module from "./ingestUploadV1.js";
export class IngestFuncSamples {
  ingestUploadV1() {
    return ingestUploadV1Module.sample();
  }
}
export class IngestFuncs {
  constructor(services) {
    this._services = services;
    this.samples = new IngestFuncSamples();
  }
  async ingestUploadV1(req, opts) {
    return ingestUploadV1Module.call(this._services, req, opts);
  }
}
