import * as lastBatchSummaryGetModule from "./lastBatchSummaryGet.js";
import * as streamRelevanceFashionCatalogModule from "./streamRelevanceFashionCatalog.js";
import * as streamRelevanceFashionEventModule from "./streamRelevanceFashionEvent.js";
import * as urlGetModule from "./urlGet.js";
export class IngestApiSamples {
  lastBatchSummaryGet() {
    return lastBatchSummaryGetModule.sample();
  }
  streamRelevanceFashionCatalog() {
    return streamRelevanceFashionCatalogModule.sample();
  }
  streamRelevanceFashionEvent() {
    return streamRelevanceFashionEventModule.sample();
  }
  urlGet() {
    return urlGetModule.sample();
  }
}
export class IngestApis {
  constructor(services) {
    this._services = services;
    this.samples = new IngestApiSamples();
  }
  async lastBatchSummaryGet(req, opts) {
    return lastBatchSummaryGetModule.call(this._services.invoker(), req, opts);
  }
  async streamRelevanceFashionCatalog(req, opts) {
    return streamRelevanceFashionCatalogModule.call(this._services.invoker(), req, opts);
  }
  async streamRelevanceFashionEvent(req, opts) {
    return streamRelevanceFashionEventModule.call(this._services.invoker(), req, opts);
  }
  async urlGet(req, opts) {
    return urlGetModule.call(this._services.invoker(), req, opts);
  }
}
