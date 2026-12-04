import * as dszCreateCustomerPortalModule from "./dszCreateCustomerPortal.js";
import * as dszCreateStoreModule from "./dszCreateStore.js";
import * as dszDatasetSolutionsModule from "./dszDatasetSolutions.js";
import * as dszDomainGetModule from "./dszDomainGet.js";
import * as dszGetSubscriptionModule from "./dszGetSubscription.js";
import * as dszListDatasetsModule from "./dszListDatasets.js";
import * as dszListPaymentsModule from "./dszListPayments.js";
import * as dszListPlansModule from "./dszListPlans.js";
import * as dszListStoresModule from "./dszListStores.js";
import * as dszModelGetModule from "./dszModelGet.js";
import * as dszResultLastBatchSummaryModule from "./dszResultLastBatchSummary.js";
import * as dszResultRelevanceFashionCatalogModule from "./dszResultRelevanceFashionCatalog.js";
import * as dszSignedUrlModule from "./dszSignedUrl.js";
import * as dszStoreDisplayCreateModule from "./dszStoreDisplayCreate.js";
import * as dszStoreDisplayListModule from "./dszStoreDisplayList.js";
import * as dszStripeCheckoutModule from "./dszStripeCheckout.js";
import * as dszTableGetModule from "./dszTableGet.js";
import * as dszTableListModule from "./dszTableList.js";
import * as dszUpdatePaymentAutoRenewModule from "./dszUpdatePaymentAutoRenew.js";
import * as dszUpdateSubscriptionPlanModule from "./dszUpdateSubscriptionPlan.js";
import * as sampleFractionModule from "./sampleFraction.js";
export class DatasetApiSamples {
  dszCreateCustomerPortal() {
    return dszCreateCustomerPortalModule.sample();
  }
  dszCreateStore() {
    return dszCreateStoreModule.sample();
  }
  dszDatasetSolutions() {
    return dszDatasetSolutionsModule.sample();
  }
  dszDomainGet() {
    return dszDomainGetModule.sample();
  }
  dszGetSubscription() {
    return dszGetSubscriptionModule.sample();
  }
  dszListDatasets() {
    return dszListDatasetsModule.sample();
  }
  dszListPayments() {
    return dszListPaymentsModule.sample();
  }
  dszListPlans() {
    return dszListPlansModule.sample();
  }
  dszListStores() {
    return dszListStoresModule.sample();
  }
  dszModelGet() {
    return dszModelGetModule.sample();
  }
  dszResultLastBatchSummary() {
    return dszResultLastBatchSummaryModule.sample();
  }
  dszResultRelevanceFashionCatalog() {
    return dszResultRelevanceFashionCatalogModule.sample();
  }
  dszSignedUrl() {
    return dszSignedUrlModule.sample();
  }
  dszStoreDisplayCreate() {
    return dszStoreDisplayCreateModule.sample();
  }
  dszStoreDisplayList() {
    return dszStoreDisplayListModule.sample();
  }
  dszStripeCheckout() {
    return dszStripeCheckoutModule.sample();
  }
  dszTableGet() {
    return dszTableGetModule.sample();
  }
  dszTableList() {
    return dszTableListModule.sample();
  }
  dszUpdatePaymentAutoRenew() {
    return dszUpdatePaymentAutoRenewModule.sample();
  }
  dszUpdateSubscriptionPlan() {
    return dszUpdateSubscriptionPlanModule.sample();
  }
  sampleFraction() {
    return sampleFractionModule.sample();
  }
}
export class DatasetApis {
  constructor(services) {
    this._services = services;
    this.samples = new DatasetApiSamples();
  }
  async dszCreateCustomerPortal(req, opts) {
    return dszCreateCustomerPortalModule.call(this._services.invoker(), req, opts);
  }
  async dszCreateStore(req, opts) {
    return dszCreateStoreModule.call(this._services.invoker(), req, opts);
  }
  async dszDatasetSolutions(req, opts) {
    return dszDatasetSolutionsModule.call(this._services.invoker(), req, opts);
  }
  async dszDomainGet(req, opts) {
    return dszDomainGetModule.call(this._services.invoker(), req, opts);
  }
  async dszGetSubscription(req, opts) {
    return dszGetSubscriptionModule.call(this._services.invoker(), req, opts);
  }
  async dszListDatasets(req, opts) {
    return dszListDatasetsModule.call(this._services.invoker(), req, opts);
  }
  async dszListPayments(req, opts) {
    return dszListPaymentsModule.call(this._services.invoker(), req, opts);
  }
  async dszListPlans(req, opts) {
    return dszListPlansModule.call(this._services.invoker(), req, opts);
  }
  async dszListStores(req, opts) {
    return dszListStoresModule.call(this._services.invoker(), req, opts);
  }
  async dszModelGet(req, opts) {
    return dszModelGetModule.call(this._services.invoker(), req, opts);
  }
  async dszResultLastBatchSummary(req, opts) {
    return dszResultLastBatchSummaryModule.call(this._services.invoker(), req, opts);
  }
  async dszResultRelevanceFashionCatalog(req, opts) {
    return dszResultRelevanceFashionCatalogModule.call(this._services.invoker(), req, opts);
  }
  async dszSignedUrl(req, opts) {
    return dszSignedUrlModule.call(this._services.invoker(), req, opts);
  }
  async dszStoreDisplayCreate(req, opts) {
    return dszStoreDisplayCreateModule.call(this._services.invoker(), req, opts);
  }
  async dszStoreDisplayList(req, opts) {
    return dszStoreDisplayListModule.call(this._services.invoker(), req, opts);
  }
  async dszStripeCheckout(req, opts) {
    return dszStripeCheckoutModule.call(this._services.invoker(), req, opts);
  }
  async dszTableGet(req, opts) {
    return dszTableGetModule.call(this._services.invoker(), req, opts);
  }
  async dszTableList(req, opts) {
    return dszTableListModule.call(this._services.invoker(), req, opts);
  }
  async dszUpdatePaymentAutoRenew(req, opts) {
    return dszUpdatePaymentAutoRenewModule.call(this._services.invoker(), req, opts);
  }
  async dszUpdateSubscriptionPlan(req, opts) {
    return dszUpdateSubscriptionPlanModule.call(this._services.invoker(), req, opts);
  }
  async sampleFraction(req, opts) {
    return sampleFractionModule.call(this._services.invoker(), req, opts);
  }
}
