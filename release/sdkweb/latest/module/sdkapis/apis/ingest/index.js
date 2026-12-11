import * as lastBatchSummaryGetModule from "./lastBatchSummaryGet.js";
import * as streamRelevanceFashionEventModule from "./streamRelevanceFashionEvent.js";
import * as urlGetModule from "./urlGet.js";
function _wrapCallable(instance) {
  const fn = () => instance;
  Object.setPrototypeOf(fn, instance);
  return fn;
}
export class IngestApiSamples {
  /**
   * Sample request for lastBatchSummaryGet
   * @returns {apiIngestLastBatchSummaryGetReq}
   */
  lastBatchSummaryGet() {
    return lastBatchSummaryGetModule.sample();
  }
  /**
   * Sample request for streamRelevanceFashionEvent
   * @returns {apiIngestStreamRelevanceFashionEventReq}
   */
  streamRelevanceFashionEvent() {
    return streamRelevanceFashionEventModule.sample();
  }
  /**
   * Sample request for urlGet
   * @returns {apiIngestUrlGetReq}
   */
  urlGet() {
    return urlGetModule.sample();
  }
}
export class IngestApis {
  /**
   * Constructs a ingest client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new IngestApiSamples());
  }
  /**
   * Get Last Successful Ingestion Data Summary
   * 
   * Returns the date of ingestion, rows count and distinct and null columns count.
   * 
   * @param {apiIngestLastBatchSummaryGetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiIngestLastBatchSummaryGetResp>>}
   */
  async lastBatchSummaryGet(req, opts) {
    return lastBatchSummaryGetModule.call(this._services, req, opts);
  }
  /**
   * Ingest Relevance Fashion Event Stream
   * 
   * Ingests a batch of telemetry events into the dataset event table.
   * 
   * @param {apiIngestStreamRelevanceFashionEventReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionEventResp>>}
   */
  async streamRelevanceFashionEvent(req, opts) {
    return streamRelevanceFashionEventModule.call(this._services, req, opts);
  }
  /**
   * Get Ingestion Upload URLs
   * 
   * Generates presigned PUT URLs and an ingestion token for uploading files into a target dataset table and partitions.
   * 
   * @param {apiIngestUrlGetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiIngestUrlGetResp>>}
   */
  async urlGet(req, opts) {
    return urlGetModule.call(this._services, req, opts);
  }
}
export { _wrapCallable };
export default IngestApis;
