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
export class DatasetApiSamples {
  customerPortalCreate() {
    return customerPortalCreateModule.sample();
  }
  datasetsList() {
    return datasetsListModule.sample();
  }
  domainGet() {
    return domainGetModule.sample();
  }
  modelGet() {
    return modelGetModule.sample();
  }
  paymentAutoRenewUpdate() {
    return paymentAutoRenewUpdateModule.sample();
  }
  paymentsList() {
    return paymentsListModule.sample();
  }
  plansList() {
    return plansListModule.sample();
  }
  resultLastBatchSummaryGet() {
    return resultLastBatchSummaryGetModule.sample();
  }
  resultRelevanceFashionCatalogGet() {
    return resultRelevanceFashionCatalogGetModule.sample();
  }
  signedUrlCreate() {
    return signedUrlCreateModule.sample();
  }
  solutionsList() {
    return solutionsListModule.sample();
  }
  storeCreate() {
    return storeCreateModule.sample();
  }
  storeDisplayCreate() {
    return storeDisplayCreateModule.sample();
  }
  storeDisplayList() {
    return storeDisplayListModule.sample();
  }
  storeList() {
    return storeListModule.sample();
  }
  stripeCheckoutCreate() {
    return stripeCheckoutCreateModule.sample();
  }
  subscriptionGet() {
    return subscriptionGetModule.sample();
  }
  subscriptionPlanUpdate() {
    return subscriptionPlanUpdateModule.sample();
  }
  tableGet() {
    return tableGetModule.sample();
  }
  tableList() {
    return tableListModule.sample();
  }
}
export class DatasetApis {
  constructor(services) {
    this._services = services;
    this.samples = new DatasetApiSamples();
  }
  async customerPortalCreate(req, opts) {
    return customerPortalCreateModule.call(this._services.invoker(), req, opts);
  }
  async datasetsList(req, opts) {
    return datasetsListModule.call(this._services.invoker(), req, opts);
  }
  async domainGet(req, opts) {
    return domainGetModule.call(this._services.invoker(), req, opts);
  }
  async modelGet(req, opts) {
    return modelGetModule.call(this._services.invoker(), req, opts);
  }
  async paymentAutoRenewUpdate(req, opts) {
    return paymentAutoRenewUpdateModule.call(this._services.invoker(), req, opts);
  }
  async paymentsList(req, opts) {
    return paymentsListModule.call(this._services.invoker(), req, opts);
  }
  async plansList(req, opts) {
    return plansListModule.call(this._services.invoker(), req, opts);
  }
  async resultLastBatchSummaryGet(req, opts) {
    return resultLastBatchSummaryGetModule.call(this._services.invoker(), req, opts);
  }
  async resultRelevanceFashionCatalogGet(req, opts) {
    return resultRelevanceFashionCatalogGetModule.call(this._services.invoker(), req, opts);
  }
  async signedUrlCreate(req, opts) {
    return signedUrlCreateModule.call(this._services.invoker(), req, opts);
  }
  async solutionsList(req, opts) {
    return solutionsListModule.call(this._services.invoker(), req, opts);
  }
  async storeCreate(req, opts) {
    return storeCreateModule.call(this._services.invoker(), req, opts);
  }
  async storeDisplayCreate(req, opts) {
    return storeDisplayCreateModule.call(this._services.invoker(), req, opts);
  }
  async storeDisplayList(req, opts) {
    return storeDisplayListModule.call(this._services.invoker(), req, opts);
  }
  async storeList(req, opts) {
    return storeListModule.call(this._services.invoker(), req, opts);
  }
  async stripeCheckoutCreate(req, opts) {
    return stripeCheckoutCreateModule.call(this._services.invoker(), req, opts);
  }
  async subscriptionGet(req, opts) {
    return subscriptionGetModule.call(this._services.invoker(), req, opts);
  }
  async subscriptionPlanUpdate(req, opts) {
    return subscriptionPlanUpdateModule.call(this._services.invoker(), req, opts);
  }
  async tableGet(req, opts) {
    return tableGetModule.call(this._services.invoker(), req, opts);
  }
  async tableList(req, opts) {
    return tableListModule.call(this._services.invoker(), req, opts);
  }
}
