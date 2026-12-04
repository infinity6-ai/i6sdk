import * as createCustomerPortalModule from "./createCustomerPortal.js";
import * as createStoreModule from "./createStore.js";
import * as datasetSolutionsModule from "./datasetSolutions.js";
import * as domainGetModule from "./domainGet.js";
import * as getSubscriptionModule from "./getSubscription.js";
import * as listDatasetsModule from "./listDatasets.js";
import * as listPaymentsModule from "./listPayments.js";
import * as listPlansModule from "./listPlans.js";
import * as listStoresModule from "./listStores.js";
import * as modelGetModule from "./modelGet.js";
import * as resultLastBatchSummaryModule from "./resultLastBatchSummary.js";
import * as resultRelevanceFashionCatalogModule from "./resultRelevanceFashionCatalog.js";
import * as sampleFractionModule from "./sampleFraction.js";
import * as signedUrlModule from "./signedUrl.js";
import * as storeDisplayCreateModule from "./storeDisplayCreate.js";
import * as storeDisplayListModule from "./storeDisplayList.js";
import * as stripeCheckoutModule from "./stripeCheckout.js";
import * as tableGetModule from "./tableGet.js";
import * as tableListModule from "./tableList.js";
import * as updatePaymentAutoRenewModule from "./updatePaymentAutoRenew.js";
import * as updateSubscriptionPlanModule from "./updateSubscriptionPlan.js";
export class DatasetApiSamples {
  createCustomerPortal() {
    return createCustomerPortalModule.sample();
  }
  createStore() {
    return createStoreModule.sample();
  }
  datasetSolutions() {
    return datasetSolutionsModule.sample();
  }
  domainGet() {
    return domainGetModule.sample();
  }
  getSubscription() {
    return getSubscriptionModule.sample();
  }
  listDatasets() {
    return listDatasetsModule.sample();
  }
  listPayments() {
    return listPaymentsModule.sample();
  }
  listPlans() {
    return listPlansModule.sample();
  }
  listStores() {
    return listStoresModule.sample();
  }
  modelGet() {
    return modelGetModule.sample();
  }
  resultLastBatchSummary() {
    return resultLastBatchSummaryModule.sample();
  }
  resultRelevanceFashionCatalog() {
    return resultRelevanceFashionCatalogModule.sample();
  }
  sampleFraction() {
    return sampleFractionModule.sample();
  }
  signedUrl() {
    return signedUrlModule.sample();
  }
  storeDisplayCreate() {
    return storeDisplayCreateModule.sample();
  }
  storeDisplayList() {
    return storeDisplayListModule.sample();
  }
  stripeCheckout() {
    return stripeCheckoutModule.sample();
  }
  tableGet() {
    return tableGetModule.sample();
  }
  tableList() {
    return tableListModule.sample();
  }
  updatePaymentAutoRenew() {
    return updatePaymentAutoRenewModule.sample();
  }
  updateSubscriptionPlan() {
    return updateSubscriptionPlanModule.sample();
  }
}
export class DatasetApis {
  constructor(services) {
    this._services = services;
    this.samples = new DatasetApiSamples();
  }
  async createCustomerPortal(req, opts) {
    return createCustomerPortalModule.call(this._services.invoker(), req, opts);
  }
  async createStore(req, opts) {
    return createStoreModule.call(this._services.invoker(), req, opts);
  }
  async datasetSolutions(req, opts) {
    return datasetSolutionsModule.call(this._services.invoker(), req, opts);
  }
  async domainGet(req, opts) {
    return domainGetModule.call(this._services.invoker(), req, opts);
  }
  async getSubscription(req, opts) {
    return getSubscriptionModule.call(this._services.invoker(), req, opts);
  }
  async listDatasets(req, opts) {
    return listDatasetsModule.call(this._services.invoker(), req, opts);
  }
  async listPayments(req, opts) {
    return listPaymentsModule.call(this._services.invoker(), req, opts);
  }
  async listPlans(req, opts) {
    return listPlansModule.call(this._services.invoker(), req, opts);
  }
  async listStores(req, opts) {
    return listStoresModule.call(this._services.invoker(), req, opts);
  }
  async modelGet(req, opts) {
    return modelGetModule.call(this._services.invoker(), req, opts);
  }
  async resultLastBatchSummary(req, opts) {
    return resultLastBatchSummaryModule.call(this._services.invoker(), req, opts);
  }
  async resultRelevanceFashionCatalog(req, opts) {
    return resultRelevanceFashionCatalogModule.call(this._services.invoker(), req, opts);
  }
  async sampleFraction(req, opts) {
    return sampleFractionModule.call(this._services.invoker(), req, opts);
  }
  async signedUrl(req, opts) {
    return signedUrlModule.call(this._services.invoker(), req, opts);
  }
  async storeDisplayCreate(req, opts) {
    return storeDisplayCreateModule.call(this._services.invoker(), req, opts);
  }
  async storeDisplayList(req, opts) {
    return storeDisplayListModule.call(this._services.invoker(), req, opts);
  }
  async stripeCheckout(req, opts) {
    return stripeCheckoutModule.call(this._services.invoker(), req, opts);
  }
  async tableGet(req, opts) {
    return tableGetModule.call(this._services.invoker(), req, opts);
  }
  async tableList(req, opts) {
    return tableListModule.call(this._services.invoker(), req, opts);
  }
  async updatePaymentAutoRenew(req, opts) {
    return updatePaymentAutoRenewModule.call(this._services.invoker(), req, opts);
  }
  async updateSubscriptionPlan(req, opts) {
    return updateSubscriptionPlanModule.call(this._services.invoker(), req, opts);
  }
}
