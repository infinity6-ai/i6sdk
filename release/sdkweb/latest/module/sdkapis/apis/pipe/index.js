import * as getModule from "./get.js";
import * as listModule from "./list.js";
import * as relevanceFashionBatchIngestStartModule from "./relevanceFashionBatchIngestStart.js";
import * as relevanceFashionMainStartModule from "./relevanceFashionMainStart.js";
import * as schedulerListModule from "./schedulerList.js";
import * as schedulerRelevanceFashionMainActivateModule from "./schedulerRelevanceFashionMainActivate.js";
import * as schedulerRelevanceFashionMainDeactivateModule from "./schedulerRelevanceFashionMainDeactivate.js";
export class PipeApiSamples {
  get() {
    return getModule.sample();
  }
  list() {
    return listModule.sample();
  }
  relevanceFashionBatchIngestStart() {
    return relevanceFashionBatchIngestStartModule.sample();
  }
  relevanceFashionMainStart() {
    return relevanceFashionMainStartModule.sample();
  }
  schedulerList() {
    return schedulerListModule.sample();
  }
  schedulerRelevanceFashionMainActivate() {
    return schedulerRelevanceFashionMainActivateModule.sample();
  }
  schedulerRelevanceFashionMainDeactivate() {
    return schedulerRelevanceFashionMainDeactivateModule.sample();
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
  async relevanceFashionBatchIngestStart(req, opts) {
    return relevanceFashionBatchIngestStartModule.call(this._services.invoker(), req, opts);
  }
  async relevanceFashionMainStart(req, opts) {
    return relevanceFashionMainStartModule.call(this._services.invoker(), req, opts);
  }
  async schedulerList(req, opts) {
    return schedulerListModule.call(this._services.invoker(), req, opts);
  }
  async schedulerRelevanceFashionMainActivate(req, opts) {
    return schedulerRelevanceFashionMainActivateModule.call(this._services.invoker(), req, opts);
  }
  async schedulerRelevanceFashionMainDeactivate(req, opts) {
    return schedulerRelevanceFashionMainDeactivateModule.call(this._services.invoker(), req, opts);
  }
}
