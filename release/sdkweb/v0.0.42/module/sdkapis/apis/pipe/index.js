import * as getModule from "./get.js";
import * as listModule from "./list.js";
import * as schedulerActivateRelevanceFashionRelevanceFashionMainModule from "./schedulerActivateRelevanceFashionRelevanceFashionMain.js";
import * as schedulerDeactivateRelevanceFashionRelevanceFashionMainModule from "./schedulerDeactivateRelevanceFashionRelevanceFashionMain.js";
import * as schedulerListModule from "./schedulerList.js";
import * as startRelevanceFashionRelevanceFashionBatchIngestModule from "./startRelevanceFashionRelevanceFashionBatchIngest.js";
import * as startRelevanceFashionRelevanceFashionMainModule from "./startRelevanceFashionRelevanceFashionMain.js";
export class PipeApiSamples {
  get() {
    return getModule.sample();
  }
  list() {
    return listModule.sample();
  }
  schedulerActivateRelevanceFashionRelevanceFashionMain() {
    return schedulerActivateRelevanceFashionRelevanceFashionMainModule.sample();
  }
  schedulerDeactivateRelevanceFashionRelevanceFashionMain() {
    return schedulerDeactivateRelevanceFashionRelevanceFashionMainModule.sample();
  }
  schedulerList() {
    return schedulerListModule.sample();
  }
  startRelevanceFashionRelevanceFashionBatchIngest() {
    return startRelevanceFashionRelevanceFashionBatchIngestModule.sample();
  }
  startRelevanceFashionRelevanceFashionMain() {
    return startRelevanceFashionRelevanceFashionMainModule.sample();
  }
}
export class PipeApis {
  constructor(services) {
    this._services = services;
    this.samples = new PipeApiSamples();
  }
  async get(req, opts) {
    return getModule.call(this._services.invoker(), req, opts);
  }
  async list(req, opts) {
    return listModule.call(this._services.invoker(), req, opts);
  }
  async schedulerActivateRelevanceFashionRelevanceFashionMain(req, opts) {
    return schedulerActivateRelevanceFashionRelevanceFashionMainModule.call(this._services.invoker(), req, opts);
  }
  async schedulerDeactivateRelevanceFashionRelevanceFashionMain(req, opts) {
    return schedulerDeactivateRelevanceFashionRelevanceFashionMainModule.call(this._services.invoker(), req, opts);
  }
  async schedulerList(req, opts) {
    return schedulerListModule.call(this._services.invoker(), req, opts);
  }
  async startRelevanceFashionRelevanceFashionBatchIngest(req, opts) {
    return startRelevanceFashionRelevanceFashionBatchIngestModule.call(this._services.invoker(), req, opts);
  }
  async startRelevanceFashionRelevanceFashionMain(req, opts) {
    return startRelevanceFashionRelevanceFashionMainModule.call(this._services.invoker(), req, opts);
  }
}
