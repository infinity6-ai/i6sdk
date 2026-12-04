import * as zEventRelevanceFashionCatalogModule from "./zEventRelevanceFashionCatalog.js";
import * as zEventRelevanceFashionEventModule from "./zEventRelevanceFashionEvent.js";
import * as zGetUrlModule from "./zGetUrl.js";
import * as zLastBatchSummaryModule from "./zLastBatchSummary.js";
import * as zStreamRelevanceFashionCatalogModule from "./zStreamRelevanceFashionCatalog.js";
import * as zStreamRelevanceFashionEventModule from "./zStreamRelevanceFashionEvent.js";
export class IngestApiSamples {
  zEventRelevanceFashionCatalog() {
    return zEventRelevanceFashionCatalogModule.sample();
  }
  zEventRelevanceFashionEvent() {
    return zEventRelevanceFashionEventModule.sample();
  }
  zGetUrl() {
    return zGetUrlModule.sample();
  }
  zLastBatchSummary() {
    return zLastBatchSummaryModule.sample();
  }
  zStreamRelevanceFashionCatalog() {
    return zStreamRelevanceFashionCatalogModule.sample();
  }
  zStreamRelevanceFashionEvent() {
    return zStreamRelevanceFashionEventModule.sample();
  }
}
export class IngestApis {
  constructor(services) {
    this._services = services;
    this.samples = new IngestApiSamples();
  }
  async zEventRelevanceFashionCatalog(req, opts) {
    return zEventRelevanceFashionCatalogModule.call(this._services.invoker(), req, opts);
  }
  async zEventRelevanceFashionEvent(req, opts) {
    return zEventRelevanceFashionEventModule.call(this._services.invoker(), req, opts);
  }
  async zGetUrl(req, opts) {
    return zGetUrlModule.call(this._services.invoker(), req, opts);
  }
  async zLastBatchSummary(req, opts) {
    return zLastBatchSummaryModule.call(this._services.invoker(), req, opts);
  }
  async zStreamRelevanceFashionCatalog(req, opts) {
    return zStreamRelevanceFashionCatalogModule.call(this._services.invoker(), req, opts);
  }
  async zStreamRelevanceFashionEvent(req, opts) {
    return zStreamRelevanceFashionEventModule.call(this._services.invoker(), req, opts);
  }
}
