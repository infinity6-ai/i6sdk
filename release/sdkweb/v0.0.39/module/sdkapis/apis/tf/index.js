import * as zModelMetadataModule from "./zModelMetadata.js";
import * as zModelPredictModule from "./zModelPredict.js";
export class TfApiSamples {
  zModelMetadata() {
    return zModelMetadataModule.sample();
  }
  zModelPredict() {
    return zModelPredictModule.sample();
  }
}
export class TfApis {
  constructor(services) {
    this._services = services;
    this.samples = new TfApiSamples();
  }
  async zModelMetadata(req, opts) {
    return zModelMetadataModule.call(this._services.invoker(), req, opts);
  }
  async zModelPredict(req, opts) {
    return zModelPredictModule.call(this._services.invoker(), req, opts);
  }
}
