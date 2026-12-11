import * as customerPortalCreateModule from "./customerPortalCreate.js";
import * as datasetsListModule from "./datasetsList.js";
import * as domainGetModule from "./domainGet.js";
import * as modelGetModule from "./modelGet.js";
import * as paymentAutoRenewUpdateModule from "./paymentAutoRenewUpdate.js";
import * as paymentsListModule from "./paymentsList.js";
import * as plansListModule from "./plansList.js";
import * as resultLastBatchSummaryGetModule from "./resultLastBatchSummaryGet.js";
import * as resultRelevanceFashionCatalogGetModule from "./resultRelevanceFashionCatalogGet.js";
import * as signedUrlCreateModule from "./signedUrlCreate.js";
import * as solutionsListModule from "./solutionsList.js";
import * as storeCreateModule from "./storeCreate.js";
import * as storeDisplayCreateModule from "./storeDisplayCreate.js";
import * as storeDisplayListModule from "./storeDisplayList.js";
import * as storeListModule from "./storeList.js";
import * as stripeCheckoutCreateModule from "./stripeCheckoutCreate.js";
import * as subscriptionGetModule from "./subscriptionGet.js";
import * as subscriptionPlanUpdateModule from "./subscriptionPlanUpdate.js";
import * as tableGetModule from "./tableGet.js";
import * as tableListModule from "./tableList.js";
function _wrapCallable(instance) {
  const fn = () => instance;
  Object.setPrototypeOf(fn, instance);
  return fn;
}
export class DatasetApiSamples {
  /**
   * Sample request for customerPortalCreate
   * @returns {apiDatasetCustomerPortalCreateReq}
   */
  customerPortalCreate() {
    return customerPortalCreateModule.sample();
  }
  /**
   * Sample request for datasetsList
   * @returns {apiDatasetDatasetsListReq}
   */
  datasetsList() {
    return datasetsListModule.sample();
  }
  /**
   * Sample request for domainGet
   * @returns {apiDatasetDomainGetReq}
   */
  domainGet() {
    return domainGetModule.sample();
  }
  /**
   * Sample request for modelGet
   * @returns {apiDatasetModelGetReq}
   */
  modelGet() {
    return modelGetModule.sample();
  }
  /**
   * Sample request for paymentAutoRenewUpdate
   * @returns {apiDatasetPaymentAutoRenewUpdateReq}
   */
  paymentAutoRenewUpdate() {
    return paymentAutoRenewUpdateModule.sample();
  }
  /**
   * Sample request for paymentsList
   * @returns {apiDatasetPaymentsListReq}
   */
  paymentsList() {
    return paymentsListModule.sample();
  }
  /**
   * Sample request for plansList
   * @returns {apiDatasetPlansListReq}
   */
  plansList() {
    return plansListModule.sample();
  }
  /**
   * Sample request for resultLastBatchSummaryGet
   * @returns {apiDatasetResultLastBatchSummaryGetReq}
   */
  resultLastBatchSummaryGet() {
    return resultLastBatchSummaryGetModule.sample();
  }
  /**
   * Sample request for resultRelevanceFashionCatalogGet
   * @returns {apiDatasetResultRelevanceFashionCatalogGetReq}
   */
  resultRelevanceFashionCatalogGet() {
    return resultRelevanceFashionCatalogGetModule.sample();
  }
  /**
   * Sample request for signedUrlCreate
   * @returns {apiDatasetSignedUrlCreateReq}
   */
  signedUrlCreate() {
    return signedUrlCreateModule.sample();
  }
  /**
   * Sample request for solutionsList
   * @returns {apiDatasetSolutionsListReq}
   */
  solutionsList() {
    return solutionsListModule.sample();
  }
  /**
   * Sample request for storeCreate
   * @returns {apiDatasetStoreCreateReq}
   */
  storeCreate() {
    return storeCreateModule.sample();
  }
  /**
   * Sample request for storeDisplayCreate
   * @returns {apiDatasetStoreDisplayCreateReq}
   */
  storeDisplayCreate() {
    return storeDisplayCreateModule.sample();
  }
  /**
   * Sample request for storeDisplayList
   * @returns {apiDatasetStoreDisplayListReq}
   */
  storeDisplayList() {
    return storeDisplayListModule.sample();
  }
  /**
   * Sample request for storeList
   * @returns {apiDatasetStoreListReq}
   */
  storeList() {
    return storeListModule.sample();
  }
  /**
   * Sample request for stripeCheckoutCreate
   * @returns {apiDatasetStripeCheckoutCreateReq}
   */
  stripeCheckoutCreate() {
    return stripeCheckoutCreateModule.sample();
  }
  /**
   * Sample request for subscriptionGet
   * @returns {apiDatasetSubscriptionGetReq}
   */
  subscriptionGet() {
    return subscriptionGetModule.sample();
  }
  /**
   * Sample request for subscriptionPlanUpdate
   * @returns {apiDatasetSubscriptionPlanUpdateReq}
   */
  subscriptionPlanUpdate() {
    return subscriptionPlanUpdateModule.sample();
  }
  /**
   * Sample request for tableGet
   * @returns {apiDatasetTableGetReq}
   */
  tableGet() {
    return tableGetModule.sample();
  }
  /**
   * Sample request for tableList
   * @returns {apiDatasetTableListReq}
   */
  tableList() {
    return tableListModule.sample();
  }
}
export class DatasetApis {
  /**
   * Constructs a dataset client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new DatasetApiSamples());
  }
  /**
   * Create Customer Portal
   * 
   * Creates a customer portal session for managing subscription and billing.
   * 
   * @param {apiDatasetCustomerPortalCreateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetCustomerPortalCreateResp>>}
   */
  async customerPortalCreate(req, opts) {
    return customerPortalCreateModule.call(this._services, req, opts);
  }
  /**
   * List Datasets
   * 
   * Lists all datasets available to the user.
   * 
   * @param {apiDatasetDatasetsListReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetDatasetsListResp>>}
   */
  async datasetsList(req, opts) {
    return datasetsListModule.call(this._services, req, opts);
  }
  /**
   * Get Store Solution Domain
   * 
   * Retrieves the solution domain for a store within a dataset.
   * 
   * @param {apiDatasetDomainGetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetDomainGetResp>>}
   */
  async domainGet(req, opts) {
    return domainGetModule.call(this._services, req, opts);
  }
  /**
   * Get Model Signed URLs
   * 
   * Generates presigned URLs for accessing model files in the specified dataset.
   * 
   * @param {apiDatasetModelGetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetModelGetResp>>}
   */
  async modelGet(req, opts) {
    return modelGetModule.call(this._services, req, opts);
  }
  /**
   * Update Payment Auto-Renew
   * 
   * Updates the auto-renewal status for a dataset subscription solution.
   * 
   * @param {apiDatasetPaymentAutoRenewUpdateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetPaymentAutoRenewUpdateResp>>}
   */
  async paymentAutoRenewUpdate(req, opts) {
    return paymentAutoRenewUpdateModule.call(this._services, req, opts);
  }
  /**
   * List Payments
   * 
   * Lists all Stripe payment records for a dataset.
   * 
   * @param {apiDatasetPaymentsListReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetPaymentsListResp>>}
   */
  async paymentsList(req, opts) {
    return paymentsListModule.call(this._services, req, opts);
  }
  /**
   * List Subscription Plans
   * 
   * Lists all available subscription pricing plans for a solution product.
   * 
   * @param {apiDatasetPlansListReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetPlansListResp>>}
   */
  async plansList(req, opts) {
    return plansListModule.call(this._services, req, opts);
  }
  /**
   * Load Last Batch Summary Result
   * 
   * Load a table file from the datalake as JSON and return it.
   * 
   * @param {apiDatasetResultLastBatchSummaryGetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetResultLastBatchSummaryGetResp>>}
   */
  async resultLastBatchSummaryGet(req, opts) {
    return resultLastBatchSummaryGetModule.call(this._services, req, opts);
  }
  /**
   * Load Relevance Fashion Catalog Result
   * 
   * Load a table file from the datalake as JSON and return it.
   * 
   * @param {apiDatasetResultRelevanceFashionCatalogGetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetResultRelevanceFashionCatalogGetResp>>}
   */
  async resultRelevanceFashionCatalogGet(req, opts) {
    return resultRelevanceFashionCatalogGetModule.call(this._services, req, opts);
  }
  /**
   * Generate Signed URLs
   * 
   * Generates pre-signed storage URLs for dataset lake table paths.
   * 
   * @param {apiDatasetSignedUrlCreateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetSignedUrlCreateResp>>}
   */
  async signedUrlCreate(req, opts) {
    return signedUrlCreateModule.call(this._services, req, opts);
  }
  /**
   * List Active Dataset Solutions
   * 
   * Lists all active solution domains enabled for a dataset.
   * 
   * @param {apiDatasetSolutionsListReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetSolutionsListResp>>}
   */
  async solutionsList(req, opts) {
    return solutionsListModule.call(this._services, req, opts);
  }
  /**
   * Create Store
   * 
   * Registers a new store in a dataset.
   * 
   * @param {apiDatasetStoreCreateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetStoreCreateResp>>}
   */
  async storeCreate(req, opts) {
    return storeCreateModule.call(this._services, req, opts);
  }
  /**
   * Create Store Display
   * 
   * Creates or updates a store display configuration.
   * 
   * @param {apiDatasetStoreDisplayCreateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetStoreDisplayCreateResp>>}
   */
  async storeDisplayCreate(req, opts) {
    return storeDisplayCreateModule.call(this._services, req, opts);
  }
  /**
   * List Store Displays
   * 
   * Lists displays configured for a store in a dataset.
   * 
   * @param {apiDatasetStoreDisplayListReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetStoreDisplayListResp>>}
   */
  async storeDisplayList(req, opts) {
    return storeDisplayListModule.call(this._services, req, opts);
  }
  /**
   * List Stores
   * 
   * Lists all stores configured for a dataset.
   * 
   * @param {apiDatasetStoreListReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetStoreListResp>>}
   */
  async storeList(req, opts) {
    return storeListModule.call(this._services, req, opts);
  }
  /**
   * Create Stripe Checkout
   * 
   * Creates a Stripe checkout session for a subscription and returns its ID and URL.
   * 
   * @param {apiDatasetStripeCheckoutCreateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetStripeCheckoutCreateResp>>}
   */
  async stripeCheckoutCreate(req, opts) {
    return stripeCheckoutCreateModule.call(this._services, req, opts);
  }
  /**
   * Get Subscription
   * 
   * Gets the plan and status of the Stripe subscription for a dataset solution.
   * 
   * @param {apiDatasetSubscriptionGetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetSubscriptionGetResp>>}
   */
  async subscriptionGet(req, opts) {
    return subscriptionGetModule.call(this._services, req, opts);
  }
  /**
   * Update Subscription Plan
   * 
   * Updates the plan (price) of the Stripe subscription for a dataset product/solution.
   * 
   * @param {apiDatasetSubscriptionPlanUpdateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetSubscriptionPlanUpdateResp>>}
   */
  async subscriptionPlanUpdate(req, opts) {
    return subscriptionPlanUpdateModule.call(this._services, req, opts);
  }
  /**
   * Get Dataset Table File
   * 
   * Get table file by redirecting to its signed URL.
   * 
   * @param {apiDatasetTableGetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetTableGetResp>>}
   */
  async tableGet(req, opts) {
    return tableGetModule.call(this._services, req, opts);
  }
  /**
   * List Dataset Tables
   * 
   * Lists files and tables in the specified dataset.
   * 
   * @param {apiDatasetTableListReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetTableListResp>>}
   */
  async tableList(req, opts) {
    return tableListModule.call(this._services, req, opts);
  }
}
export { _wrapCallable };
export default DatasetApis;
