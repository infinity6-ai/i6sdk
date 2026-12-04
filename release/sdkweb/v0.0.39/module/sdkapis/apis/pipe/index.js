import * as zGetModule from "./zGet.js";
import * as zListModule from "./zList.js";
import * as zSchedulerActivateRelevanceFashionRelevanceFashionMainModule from "./zSchedulerActivateRelevanceFashionRelevanceFashionMain.js";
import * as zSchedulerDeactivateRelevanceFashionRelevanceFashionMainModule from "./zSchedulerDeactivateRelevanceFashionRelevanceFashionMain.js";
import * as zSchedulerListModule from "./zSchedulerList.js";
import * as zStartRelevanceFashionRelevanceFashionBatchIngestModule from "./zStartRelevanceFashionRelevanceFashionBatchIngest.js";
import * as zStartRelevanceFashionRelevanceFashionMainModule from "./zStartRelevanceFashionRelevanceFashionMain.js";
export class PipeApiSamples {
  zGet() {
    return zGetModule.sample();
  }
  zList() {
    return zListModule.sample();
  }
  zSchedulerActivateRelevanceFashionRelevanceFashionMain() {
    return zSchedulerActivateRelevanceFashionRelevanceFashionMainModule.sample();
  }
  zSchedulerDeactivateRelevanceFashionRelevanceFashionMain() {
    return zSchedulerDeactivateRelevanceFashionRelevanceFashionMainModule.sample();
  }
  zSchedulerList() {
    return zSchedulerListModule.sample();
  }
  zStartRelevanceFashionRelevanceFashionBatchIngest() {
    return zStartRelevanceFashionRelevanceFashionBatchIngestModule.sample();
  }
  zStartRelevanceFashionRelevanceFashionMain() {
    return zStartRelevanceFashionRelevanceFashionMainModule.sample();
  }
}
export class PipeApis {
  constructor(services) {
    this._services = services;
    this.samples = new PipeApiSamples();
  }
  async zGet(req, opts) {
    return zGetModule.call(this._services.invoker(), req, opts);
  }
  async zList(req, opts) {
    return zListModule.call(this._services.invoker(), req, opts);
  }
  async zSchedulerActivateRelevanceFashionRelevanceFashionMain(req, opts) {
    return zSchedulerActivateRelevanceFashionRelevanceFashionMainModule.call(this._services.invoker(), req, opts);
  }
  async zSchedulerDeactivateRelevanceFashionRelevanceFashionMain(req, opts) {
    return zSchedulerDeactivateRelevanceFashionRelevanceFashionMainModule.call(this._services.invoker(), req, opts);
  }
  async zSchedulerList(req, opts) {
    return zSchedulerListModule.call(this._services.invoker(), req, opts);
  }
  async zStartRelevanceFashionRelevanceFashionBatchIngest(req, opts) {
    return zStartRelevanceFashionRelevanceFashionBatchIngestModule.call(this._services.invoker(), req, opts);
  }
  async zStartRelevanceFashionRelevanceFashionMain(req, opts) {
    return zStartRelevanceFashionRelevanceFashionMainModule.call(this._services.invoker(), req, opts);
  }
}
