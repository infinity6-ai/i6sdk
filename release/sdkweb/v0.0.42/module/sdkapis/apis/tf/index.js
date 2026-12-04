import * as modelMetadataModule from "./modelMetadata.js";
import * as modelPredictModule from "./modelPredict.js";
export class TfApiSamples {
  modelMetadata() {
    return modelMetadataModule.sample();
  }
  modelPredict() {
    return modelPredictModule.sample();
  }
}
export class TfApis {
  constructor(services) {
    this._services = services;
    this.samples = new TfApiSamples();
  }
  async modelMetadata(req, opts) {
    return modelMetadataModule.call(this._services.invoker(), req, opts);
  }
  async modelPredict(req, opts) {
    return modelPredictModule.call(this._services.invoker(), req, opts);
  }
}
