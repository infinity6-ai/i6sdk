import * as modelMetadataGetModule from "./modelMetadataGet.js";
import * as modelPredictModule from "./modelPredict.js";
export class TfApiSamples {
  modelMetadataGet() {
    return modelMetadataGetModule.sample();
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
  async modelMetadataGet(req, opts) {
    return modelMetadataGetModule.call(this._services.invoker(), req, opts);
  }
  async modelPredict(req, opts) {
    return modelPredictModule.call(this._services.invoker(), req, opts);
  }
}
