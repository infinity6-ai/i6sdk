import * as eventRelevanceFashionCatalogModule from "./eventRelevanceFashionCatalog.js";
import * as eventRelevanceFashionEventModule from "./eventRelevanceFashionEvent.js";
import * as getUrlModule from "./getUrl.js";
import * as lastBatchSummaryModule from "./lastBatchSummary.js";
import * as streamRelevanceFashionCatalogModule from "./streamRelevanceFashionCatalog.js";
import * as streamRelevanceFashionEventModule from "./streamRelevanceFashionEvent.js";
export class IngestApiSamples {
  eventRelevanceFashionCatalog() {
    return eventRelevanceFashionCatalogModule.sample();
  }
  eventRelevanceFashionEvent() {
    return eventRelevanceFashionEventModule.sample();
  }
  getUrl() {
    return getUrlModule.sample();
  }
  lastBatchSummary() {
    return lastBatchSummaryModule.sample();
  }
  streamRelevanceFashionCatalog() {
    return streamRelevanceFashionCatalogModule.sample();
  }
  streamRelevanceFashionEvent() {
    return streamRelevanceFashionEventModule.sample();
  }
}
export class IngestApis {
  constructor(services) {
    this._services = services;
    this.samples = new IngestApiSamples();
  }
  async eventRelevanceFashionCatalog(req, opts) {
    return eventRelevanceFashionCatalogModule.call(this._services.invoker(), req, opts);
  }
  async eventRelevanceFashionEvent(req, opts) {
    return eventRelevanceFashionEventModule.call(this._services.invoker(), req, opts);
  }
  async getUrl(req, opts) {
    return getUrlModule.call(this._services.invoker(), req, opts);
  }
  async lastBatchSummary(req, opts) {
    return lastBatchSummaryModule.call(this._services.invoker(), req, opts);
  }
  async streamRelevanceFashionCatalog(req, opts) {
    return streamRelevanceFashionCatalogModule.call(this._services.invoker(), req, opts);
  }
  async streamRelevanceFashionEvent(req, opts) {
    return streamRelevanceFashionEventModule.call(this._services.invoker(), req, opts);
  }
}
