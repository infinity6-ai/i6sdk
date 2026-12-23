import { DatasetApis, DatasetApiSamples } from "./dataset/index.js";
import { DummyApis, DummyApiSamples } from "./dummy/index.js";
import { IngestApis, IngestApiSamples } from "./ingest/index.js";
import { PipeApis, PipeApiSamples } from "./pipe/index.js";
import { RelevanceApis, RelevanceApiSamples } from "./relevance/index.js";
import { StatecacheApis, StatecacheApiSamples } from "./statecache/index.js";
import { TfApis, TfApiSamples } from "./tf/index.js";
import { UserApis, UserApiSamples } from "./user/index.js";
function _wrapCallable(instance) {
  const fn = () => instance;
  Object.setPrototypeOf(fn, instance);
  return fn;
}
export class ApiSamples {
  constructor() {
    this.dataset = _wrapCallable(new DatasetApiSamples());
    this.dummy = _wrapCallable(new DummyApiSamples());
    this.ingest = _wrapCallable(new IngestApiSamples());
    this.pipe = _wrapCallable(new PipeApiSamples());
    this.relevance = _wrapCallable(new RelevanceApiSamples());
    this.statecache = _wrapCallable(new StatecacheApiSamples());
    this.tf = _wrapCallable(new TfApiSamples());
    this.user = _wrapCallable(new UserApiSamples());
  }
  /**
   * Sample request for datasetCustomerPortalCreate
   * @returns {apiDatasetCustomerPortalCreateReq}
   */
  datasetCustomerPortalCreate() {
    return this.dataset.customerPortalCreate();
  }
  /**
   * Sample request for datasetDatasetsList
   * @returns {apiDatasetDatasetsListReq}
   */
  datasetDatasetsList() {
    return this.dataset.datasetsList();
  }
  /**
   * Sample request for datasetDomainGet
   * @returns {apiDatasetDomainGetReq}
   */
  datasetDomainGet() {
    return this.dataset.domainGet();
  }
  /**
   * Sample request for datasetModelGet
   * @returns {apiDatasetModelGetReq}
   */
  datasetModelGet() {
    return this.dataset.modelGet();
  }
  /**
   * Sample request for datasetPaymentAutoRenewUpdate
   * @returns {apiDatasetPaymentAutoRenewUpdateReq}
   */
  datasetPaymentAutoRenewUpdate() {
    return this.dataset.paymentAutoRenewUpdate();
  }
  /**
   * Sample request for datasetPaymentsList
   * @returns {apiDatasetPaymentsListReq}
   */
  datasetPaymentsList() {
    return this.dataset.paymentsList();
  }
  /**
   * Sample request for datasetPlansList
   * @returns {apiDatasetPlansListReq}
   */
  datasetPlansList() {
    return this.dataset.plansList();
  }
  /**
   * Sample request for datasetResultLastBatchSummaryGet
   * @returns {apiDatasetResultLastBatchSummaryGetReq}
   */
  datasetResultLastBatchSummaryGet() {
    return this.dataset.resultLastBatchSummaryGet();
  }
  /**
   * Sample request for datasetResultRelevanceFashionCatalogGet
   * @returns {apiDatasetResultRelevanceFashionCatalogGetReq}
   */
  datasetResultRelevanceFashionCatalogGet() {
    return this.dataset.resultRelevanceFashionCatalogGet();
  }
  /**
   * Sample request for datasetSignedUrlCreate
   * @returns {apiDatasetSignedUrlCreateReq}
   */
  datasetSignedUrlCreate() {
    return this.dataset.signedUrlCreate();
  }
  /**
   * Sample request for datasetSolutionsList
   * @returns {apiDatasetSolutionsListReq}
   */
  datasetSolutionsList() {
    return this.dataset.solutionsList();
  }
  /**
   * Sample request for datasetStoreCreate
   * @returns {apiDatasetStoreCreateReq}
   */
  datasetStoreCreate() {
    return this.dataset.storeCreate();
  }
  /**
   * Sample request for datasetStoreDisplayCreate
   * @returns {apiDatasetStoreDisplayCreateReq}
   */
  datasetStoreDisplayCreate() {
    return this.dataset.storeDisplayCreate();
  }
  /**
   * Sample request for datasetStoreDisplayList
   * @returns {apiDatasetStoreDisplayListReq}
   */
  datasetStoreDisplayList() {
    return this.dataset.storeDisplayList();
  }
  /**
   * Sample request for datasetStoreList
   * @returns {apiDatasetStoreListReq}
   */
  datasetStoreList() {
    return this.dataset.storeList();
  }
  /**
   * Sample request for datasetStripeCheckoutCreate
   * @returns {apiDatasetStripeCheckoutCreateReq}
   */
  datasetStripeCheckoutCreate() {
    return this.dataset.stripeCheckoutCreate();
  }
  /**
   * Sample request for datasetSubscriptionGet
   * @returns {apiDatasetSubscriptionGetReq}
   */
  datasetSubscriptionGet() {
    return this.dataset.subscriptionGet();
  }
  /**
   * Sample request for datasetSubscriptionPlanUpdate
   * @returns {apiDatasetSubscriptionPlanUpdateReq}
   */
  datasetSubscriptionPlanUpdate() {
    return this.dataset.subscriptionPlanUpdate();
  }
  /**
   * Sample request for datasetTableGet
   * @returns {apiDatasetTableGetReq}
   */
  datasetTableGet() {
    return this.dataset.tableGet();
  }
  /**
   * Sample request for datasetTableList
   * @returns {apiDatasetTableListReq}
   */
  datasetTableList() {
    return this.dataset.tableList();
  }
  /**
   * Sample request for ingestLastBatchSummaryGet
   * @returns {apiIngestLastBatchSummaryGetReq}
   */
  ingestLastBatchSummaryGet() {
    return this.ingest.lastBatchSummaryGet();
  }
  /**
   * Sample request for ingestStreamRelevanceFashionEvent
   * @returns {apiIngestStreamRelevanceFashionEventReq}
   */
  ingestStreamRelevanceFashionEvent() {
    return this.ingest.streamRelevanceFashionEvent();
  }
  /**
   * Sample request for ingestUrlGet
   * @returns {apiIngestUrlGetReq}
   */
  ingestUrlGet() {
    return this.ingest.urlGet();
  }
  /**
   * Sample request for pipeClearStoreStart
   * @returns {apiPipeClearStoreStartReq}
   */
  pipeClearStoreStart() {
    return this.pipe.clearStoreStart();
  }
  /**
   * Sample request for pipeGet
   * @returns {apiPipeGetReq}
   */
  pipeGet() {
    return this.pipe.get();
  }
  /**
   * Sample request for pipeList
   * @returns {apiPipeListReq}
   */
  pipeList() {
    return this.pipe.list();
  }
  /**
   * Sample request for pipeSchedulerList
   * @returns {apiPipeSchedulerListReq}
   */
  pipeSchedulerList() {
    return this.pipe.schedulerList();
  }
  /**
   * Sample request for relevanceFashionPipeBatchIngestStart
   * @returns {apiRelevanceFashionPipeBatchIngestStartReq}
   */
  relevanceFashionPipeBatchIngestStart() {
    return this.relevance.fashionPipeBatchIngestStart();
  }
  /**
   * Sample request for relevanceFashionPipeMainStart
   * @returns {apiRelevanceFashionPipeMainStartReq}
   */
  relevanceFashionPipeMainStart() {
    return this.relevance.fashionPipeMainStart();
  }
  /**
   * Sample request for relevanceFashionSchedulerMainActivate
   * @returns {apiRelevanceFashionSchedulerMainActivateReq}
   */
  relevanceFashionSchedulerMainActivate() {
    return this.relevance.fashionSchedulerMainActivate();
  }
  /**
   * Sample request for relevanceFashionSchedulerMainDeactivate
   * @returns {apiRelevanceFashionSchedulerMainDeactivateReq}
   */
  relevanceFashionSchedulerMainDeactivate() {
    return this.relevance.fashionSchedulerMainDeactivate();
  }
  /**
   * Sample request for statecacheDeleteCache
   * @returns {apiStatecacheDeleteCacheReq}
   */
  statecacheDeleteCache() {
    return this.statecache.deleteCache();
  }
  /**
   * Sample request for statecacheGet
   * @returns {apiStatecacheGetReq}
   */
  statecacheGet() {
    return this.statecache.get();
  }
  /**
   * Sample request for statecacheGetSqlite
   * @returns {apiStatecacheGetSqliteReq}
   */
  statecacheGetSqlite() {
    return this.statecache.getSqlite();
  }
  /**
   * Sample request for statecacheInit
   * @returns {apiStatecacheInitReq}
   */
  statecacheInit() {
    return this.statecache.init();
  }
  /**
   * Sample request for statecacheList
   * @returns {apiStatecacheListReq}
   */
  statecacheList() {
    return this.statecache.list();
  }
  /**
   * Sample request for statecacheUpdate
   * @returns {apiStatecacheUpdateReq}
   */
  statecacheUpdate() {
    return this.statecache.update();
  }
  /**
   * Sample request for tfModelMetadataGet
   * @returns {apiTfModelMetadataGetReq}
   */
  tfModelMetadataGet() {
    return this.tf.modelMetadataGet();
  }
  /**
   * Sample request for tfModelPredict
   * @returns {apiTfModelPredictReq}
   */
  tfModelPredict() {
    return this.tf.modelPredict();
  }
  /**
   * Sample request for userAuthDeviceCodeCreate
   * @returns {apiUserAuthDeviceCodeCreateReq}
   */
  userAuthDeviceCodeCreate() {
    return this.user.authDeviceCodeCreate();
  }
  /**
   * Sample request for userAuthDeviceTokenCreate
   * @returns {apiUserAuthDeviceTokenCreateReq}
   */
  userAuthDeviceTokenCreate() {
    return this.user.authDeviceTokenCreate();
  }
  /**
   * Sample request for userAuthExchange
   * @returns {apiUserAuthExchangeReq}
   */
  userAuthExchange() {
    return this.user.authExchange();
  }
  /**
   * Sample request for userAuthGoogleSignin
   * @returns {apiUserAuthGoogleSigninReq}
   */
  userAuthGoogleSignin() {
    return this.user.authGoogleSignin();
  }
  /**
   * Sample request for userAuthLogout
   * @returns {apiUserAuthLogoutReq}
   */
  userAuthLogout() {
    return this.user.authLogout();
  }
  /**
   * Sample request for userAuthMeGet
   * @returns {apiUserAuthMeGetReq}
   */
  userAuthMeGet() {
    return this.user.authMeGet();
  }
  /**
   * Sample request for userAuthPasswordReset
   * @returns {apiUserAuthPasswordResetReq}
   */
  userAuthPasswordReset() {
    return this.user.authPasswordReset();
  }
  /**
   * Sample request for userAuthPasswordSignin
   * @returns {apiUserAuthPasswordSigninReq}
   */
  userAuthPasswordSignin() {
    return this.user.authPasswordSignin();
  }
  /**
   * Sample request for userAuthPasswordSignup
   * @returns {apiUserAuthPasswordSignupReq}
   */
  userAuthPasswordSignup() {
    return this.user.authPasswordSignup();
  }
  /**
   * Sample request for userAuthRefresh
   * @returns {apiUserAuthRefreshReq}
   */
  userAuthRefresh() {
    return this.user.authRefresh();
  }
  /**
   * Sample request for userConfSettingsGet
   * @returns {apiUserConfSettingsGetReq}
   */
  userConfSettingsGet() {
    return this.user.confSettingsGet();
  }
  /**
   * Sample request for userDatasetTokenAccessAttenuate
   * @returns {apiUserDatasetTokenAccessAttenuateReq}
   */
  userDatasetTokenAccessAttenuate() {
    return this.user.datasetTokenAccessAttenuate();
  }
  /**
   * Sample request for userDatasetTokenAccessCreate
   * @returns {apiUserDatasetTokenAccessCreateReq}
   */
  userDatasetTokenAccessCreate() {
    return this.user.datasetTokenAccessCreate();
  }
  /**
   * Sample request for userDatasetTokenRefresh
   * @returns {apiUserDatasetTokenRefreshReq}
   */
  userDatasetTokenRefresh() {
    return this.user.datasetTokenRefresh();
  }
  /**
   * Sample request for userDatasetTokenRefreshCreate
   * @returns {apiUserDatasetTokenRefreshCreateReq}
   */
  userDatasetTokenRefreshCreate() {
    return this.user.datasetTokenRefreshCreate();
  }
  /**
   * Sample request for userDatasetTokenRefreshDelete
   * @returns {apiUserDatasetTokenRefreshDeleteReq}
   */
  userDatasetTokenRefreshDelete() {
    return this.user.datasetTokenRefreshDelete();
  }
  /**
   * Sample request for userDatasetTokenRefreshList
   * @returns {apiUserDatasetTokenRefreshListReq}
   */
  userDatasetTokenRefreshList() {
    return this.user.datasetTokenRefreshList();
  }
  /**
   * Sample request for userTokenCheck
   * @returns {apiUserTokenCheckReq}
   */
  userTokenCheck() {
    return this.user.tokenCheck();
  }
  /**
   * Sample request for sampleFraction
   * @returns {apiSampleFractionReq}
   */
  sampleFraction() {
    return this.dummy.sampleFraction();
  }
}
export class Apis {
  /**
   * Constructs the root Apis client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new ApiSamples());
    this.dataset = _wrapCallable(new DatasetApis(services));
    this.dummy = _wrapCallable(new DummyApis(services));
    this.ingest = _wrapCallable(new IngestApis(services));
    this.pipe = _wrapCallable(new PipeApis(services));
    this.relevance = _wrapCallable(new RelevanceApis(services));
    this.statecache = _wrapCallable(new StatecacheApis(services));
    this.tf = _wrapCallable(new TfApis(services));
    this.user = _wrapCallable(new UserApis(services));
  }
  /**
   * Retrieves an API endpoint callable by its string identifier (kebab-case, camelCase, or snake_case).
   * @param {string} id
   * @returns {Function}
   */
  api(id) {
    if (!id) throw new Error("api id is required");
    if (typeof this[id] === "function") {
      return this[id].bind(this);
    }
    const camel = id.replace(/[-_]([a-z0-9])/gi, (_, g) => g.toUpperCase());
    if (typeof this[camel] === "function") {
      return this[camel].bind(this);
    }
    if (id.includes(".")) {
      const [grp, name] = id.split(".");
      if (this[grp]) {
        const subCamel = name.replace(/[-_]([a-z0-9])/gi, (_, g) => g.toUpperCase());
        if (typeof this[grp][subCamel] === "function") {
          return this[grp][subCamel].bind(this[grp]);
        }
        if (typeof this[grp][name] === "function") {
          return this[grp][name].bind(this[grp]);
        }
      }
    }
    throw new Error(`api not found: ${id}`);
  }
  /**
   * Create Customer Portal
   * 
   * Creates a customer portal session for managing subscription and billing.
   * 
   * @param {apiDatasetCustomerPortalCreateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetCustomerPortalCreateResp>>}
   */
  async datasetCustomerPortalCreate(req, opts) {
    return this.dataset.customerPortalCreate(req, opts);
  }
  /**
   * List Datasets
   * 
   * Lists all datasets available to the user.
   * 
   * @param {apiDatasetDatasetsListReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetDatasetsListResp>>}
   */
  async datasetDatasetsList(req, opts) {
    return this.dataset.datasetsList(req, opts);
  }
  /**
   * Get Store Solution Domain
   * 
   * Retrieves the solution domain for a store within a dataset.
   * 
   * @param {apiDatasetDomainGetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetDomainGetResp>>}
   */
  async datasetDomainGet(req, opts) {
    return this.dataset.domainGet(req, opts);
  }
  /**
   * Get Model Signed URLs
   * 
   * Generates presigned URLs for accessing model files in the specified dataset.
   * 
   * @param {apiDatasetModelGetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetModelGetResp>>}
   */
  async datasetModelGet(req, opts) {
    return this.dataset.modelGet(req, opts);
  }
  /**
   * Update Payment Auto-Renew
   * 
   * Updates the auto-renewal status for a dataset subscription solution.
   * 
   * @param {apiDatasetPaymentAutoRenewUpdateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetPaymentAutoRenewUpdateResp>>}
   */
  async datasetPaymentAutoRenewUpdate(req, opts) {
    return this.dataset.paymentAutoRenewUpdate(req, opts);
  }
  /**
   * List Payments
   * 
   * Lists all Stripe payment records for a dataset.
   * 
   * @param {apiDatasetPaymentsListReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetPaymentsListResp>>}
   */
  async datasetPaymentsList(req, opts) {
    return this.dataset.paymentsList(req, opts);
  }
  /**
   * List Subscription Plans
   * 
   * Lists all available subscription pricing plans for a solution product.
   * 
   * @param {apiDatasetPlansListReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetPlansListResp>>}
   */
  async datasetPlansList(req, opts) {
    return this.dataset.plansList(req, opts);
  }
  /**
   * Load Last Batch Summary Result
   * 
   * Load a table file from the datalake as JSON and return it.
   * 
   * @param {apiDatasetResultLastBatchSummaryGetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetResultLastBatchSummaryGetResp>>}
   */
  async datasetResultLastBatchSummaryGet(req, opts) {
    return this.dataset.resultLastBatchSummaryGet(req, opts);
  }
  /**
   * Load Relevance Fashion Catalog Result
   * 
   * Load a table file from the datalake as JSON and return it.
   * 
   * @param {apiDatasetResultRelevanceFashionCatalogGetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetResultRelevanceFashionCatalogGetResp>>}
   */
  async datasetResultRelevanceFashionCatalogGet(req, opts) {
    return this.dataset.resultRelevanceFashionCatalogGet(req, opts);
  }
  /**
   * Generate Signed URLs
   * 
   * Generates pre-signed storage URLs for dataset lake table paths.
   * 
   * @param {apiDatasetSignedUrlCreateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetSignedUrlCreateResp>>}
   */
  async datasetSignedUrlCreate(req, opts) {
    return this.dataset.signedUrlCreate(req, opts);
  }
  /**
   * List Active Dataset Solutions
   * 
   * Lists all active solution domains enabled for a dataset.
   * 
   * @param {apiDatasetSolutionsListReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetSolutionsListResp>>}
   */
  async datasetSolutionsList(req, opts) {
    return this.dataset.solutionsList(req, opts);
  }
  /**
   * Create Store
   * 
   * Registers a new store in a dataset.
   * 
   * @param {apiDatasetStoreCreateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreCreateResp>>}
   */
  async datasetStoreCreate(req, opts) {
    return this.dataset.storeCreate(req, opts);
  }
  /**
   * Create Store Display
   * 
   * Creates or updates a store display configuration.
   * 
   * @param {apiDatasetStoreDisplayCreateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayCreateResp>>}
   */
  async datasetStoreDisplayCreate(req, opts) {
    return this.dataset.storeDisplayCreate(req, opts);
  }
  /**
   * List Store Displays
   * 
   * Lists displays configured for a store in a dataset.
   * 
   * @param {apiDatasetStoreDisplayListReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayListResp>>}
   */
  async datasetStoreDisplayList(req, opts) {
    return this.dataset.storeDisplayList(req, opts);
  }
  /**
   * List Stores
   * 
   * Lists all stores configured for a dataset.
   * 
   * @param {apiDatasetStoreListReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreListResp>>}
   */
  async datasetStoreList(req, opts) {
    return this.dataset.storeList(req, opts);
  }
  /**
   * Create Stripe Checkout
   * 
   * Creates a Stripe checkout session for a subscription and returns its ID and URL.
   * 
   * @param {apiDatasetStripeCheckoutCreateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStripeCheckoutCreateResp>>}
   */
  async datasetStripeCheckoutCreate(req, opts) {
    return this.dataset.stripeCheckoutCreate(req, opts);
  }
  /**
   * Get Subscription
   * 
   * Gets the plan and status of the Stripe subscription for a dataset solution.
   * 
   * @param {apiDatasetSubscriptionGetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetSubscriptionGetResp>>}
   */
  async datasetSubscriptionGet(req, opts) {
    return this.dataset.subscriptionGet(req, opts);
  }
  /**
   * Update Subscription Plan
   * 
   * Updates the plan (price) of the Stripe subscription for a dataset product/solution.
   * 
   * @param {apiDatasetSubscriptionPlanUpdateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetSubscriptionPlanUpdateResp>>}
   */
  async datasetSubscriptionPlanUpdate(req, opts) {
    return this.dataset.subscriptionPlanUpdate(req, opts);
  }
  /**
   * Get Dataset Table File
   * 
   * Get table file by redirecting to its signed URL.
   * 
   * @param {apiDatasetTableGetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetTableGetResp>>}
   */
  async datasetTableGet(req, opts) {
    return this.dataset.tableGet(req, opts);
  }
  /**
   * List Dataset Tables
   * 
   * Lists files and tables in the specified dataset.
   * 
   * @param {apiDatasetTableListReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetTableListResp>>}
   */
  async datasetTableList(req, opts) {
    return this.dataset.tableList(req, opts);
  }
  /**
   * Get Last Successful Ingestion Data Summary
   * 
   * Returns the date of ingestion, rows count and distinct and null columns count.
   * 
   * @param {apiIngestLastBatchSummaryGetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestLastBatchSummaryGetResp>>}
   */
  async ingestLastBatchSummaryGet(req, opts) {
    return this.ingest.lastBatchSummaryGet(req, opts);
  }
  /**
   * Ingest Relevance Fashion Event Stream
   * 
   * Ingests a batch of telemetry events into the dataset event table.
   * 
   * @param {apiIngestStreamRelevanceFashionEventReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionEventResp>>}
   */
  async ingestStreamRelevanceFashionEvent(req, opts) {
    return this.ingest.streamRelevanceFashionEvent(req, opts);
  }
  /**
   * Get Ingestion Upload URLs
   * 
   * Generates presigned PUT URLs and an ingestion token for uploading files into a target dataset table and partitions.
   * 
   * @param {apiIngestUrlGetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestUrlGetResp>>}
   */
  async ingestUrlGet(req, opts) {
    return this.ingest.urlGet(req, opts);
  }
  /**
   * Start Clear Store Pipeline
   * 
   * Platform pipe for any solution: deletes all lake data of one store (keeping its registration) and returns the pipeline run id.
   * 
   * @param {apiPipeClearStoreStartReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeClearStoreStartResp>>}
   */
  async pipeClearStoreStart(req, opts) {
    return this.pipe.clearStoreStart(req, opts);
  }
  /**
   * Get Pipeline
   * 
   * Gets a pipeline of a dataset by its id.
   * 
   * @param {apiPipeGetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeGetResp>>}
   */
  async pipeGet(req, opts) {
    return this.pipe.get(req, opts);
  }
  /**
   * List Pipelines
   * 
   * Lists the pipelines of a dataset, optionally filtered, with cursor pagination.
   * 
   * @param {apiPipeListReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeListResp>>}
   */
  async pipeList(req, opts) {
    return this.pipe.list(req, opts);
  }
  /**
   * List Pipeline Schedulers
   * 
   * Lists all pipeline schedulers configured for a dataset.
   * 
   * @param {apiPipeSchedulerListReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerListResp>>}
   */
  async pipeSchedulerList(req, opts) {
    return this.pipe.schedulerList(req, opts);
  }
  /**
   * Start Batch Ingestion Pipeline
   * 
   * Starts a batch ingestion pipeline on a dataset with the given params and returns its id.
   * 
   * @param {apiRelevanceFashionPipeBatchIngestStartReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiRelevanceFashionPipeBatchIngestStartResp>>}
   */
  async relevanceFashionPipeBatchIngestStart(req, opts) {
    return this.relevance.fashionPipeBatchIngestStart(req, opts);
  }
  /**
   * Start Main Pipeline
   * 
   * Starts the main relevance fashion pipeline on a dataset and returns its id.
   * 
   * @param {apiRelevanceFashionPipeMainStartReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiRelevanceFashionPipeMainStartResp>>}
   */
  async relevanceFashionPipeMainStart(req, opts) {
    return this.relevance.fashionPipeMainStart(req, opts);
  }
  /**
   * Activate Relevance Fashion Main Pipeline Scheduler
   * 
   * Activates a scheduler for the relevance fashion main pipeline on a dataset.
   * 
   * @param {apiRelevanceFashionSchedulerMainActivateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiRelevanceFashionSchedulerMainActivateResp>>}
   */
  async relevanceFashionSchedulerMainActivate(req, opts) {
    return this.relevance.fashionSchedulerMainActivate(req, opts);
  }
  /**
   * Deactivate Relevance Fashion Main Pipeline Scheduler
   * 
   * Deactivates a scheduler for the relevance fashion main pipeline on a dataset.
   * 
   * @param {apiRelevanceFashionSchedulerMainDeactivateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiRelevanceFashionSchedulerMainDeactivateResp>>}
   */
  async relevanceFashionSchedulerMainDeactivate(req, opts) {
    return this.relevance.fashionSchedulerMainDeactivate(req, opts);
  }
  /**
   * Delete State Cache
   * 
   * Deletes an entire state cache entity.
   * 
   * @param {apiStatecacheDeleteCacheReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiStatecacheDeleteCacheResp>>}
   */
  async statecacheDeleteCache(req, opts) {
    return this.statecache.deleteCache(req, opts);
  }
  /**
   * Get State Cache
   * 
   * Retrieves active rows from the state cache with ETag validation support.
   * 
   * @param {apiStatecacheGetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiStatecacheGetResp>>}
   */
  async statecacheGet(req, opts) {
    return this.statecache.get(req, opts);
  }
  /**
   * Get State Cache as SQLite
   * 
   * Retrieves active rows from the state cache as a SQLite database file download with ETag validation support.
   * 
   * @param {apiStatecacheGetSqliteReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiStatecacheGetSqliteResp>>}
   */
  async statecacheGetSqlite(req, opts) {
    return this.statecache.getSqlite(req, opts);
  }
  /**
   * Initialize State Cache
   * 
   * Initializes a state cache line with max rows capacity and empty data.
   * 
   * @param {apiStatecacheInitReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiStatecacheInitResp>>}
   */
  async statecacheInit(req, opts) {
    return this.statecache.init(req, opts);
  }
  /**
   * List State Caches
   * 
   * Lists metadata for state caches matching the dataset and store ID.
   * 
   * @param {apiStatecacheListReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiStatecacheListResp>>}
   */
  async statecacheList(req, opts) {
    return this.statecache.list(req, opts);
  }
  /**
   * Update State Cache
   * 
   * Updates the state cache by inserting/updating rows (puts) and deleting rows (deletes).
   * 
   * @param {apiStatecacheUpdateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiStatecacheUpdateResp>>}
   */
  async statecacheUpdate(req, opts) {
    return this.statecache.update(req, opts);
  }
  /**
   * Get Model Metadata
   * 
   * Gets the input and output tensors of a model version.
   * 
   * @param {apiTfModelMetadataGetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfModelMetadataGetResp>>}
   */
  async tfModelMetadataGet(req, opts) {
    return this.tf.modelMetadataGet(req, opts);
  }
  /**
   * Model Predict
   * 
   * Runs a prediction of a dataset model version on the inference service (tfinfer), sending the model inputs and the model partitions and returning the model outputs.
   * 
   * @param {apiTfModelPredictReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfModelPredictResp>>}
   */
  async tfModelPredict(req, opts) {
    return this.tf.modelPredict(req, opts);
  }
  /**
   * Device Authorization Code Initiation
   * 
   * Initiates an RFC 8628 device authorization flow for CLI and remote headless SSH sessions.
   * 
   * @param {apiUserAuthDeviceCodeCreateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceCodeCreateResp>>}
   */
  async userAuthDeviceCodeCreate(req, opts) {
    return this.user.authDeviceCodeCreate(req, opts);
  }
  /**
   * Device Token Polling & Exchange
   * 
   * Polled by CLI clients to check status and exchange an authorized device code for active user tokens.
   * 
   * @param {apiUserAuthDeviceTokenCreateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceTokenCreateResp>>}
   */
  async userAuthDeviceTokenCreate(req, opts) {
    return this.user.authDeviceTokenCreate(req, opts);
  }
  /**
   * OAuth 2.0 PKCE Code Exchange
   * 
   * Exchanges an authorization code and PKCE code_verifier for authenticated user tokens.
   * 
   * @param {apiUserAuthExchangeReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthExchangeResp>>}
   */
  async userAuthExchange(req, opts) {
    return this.user.authExchange(req, opts);
  }
  /**
   * Google One-Tap / ID Token Sign-In
   * 
   * Authenticates a user via verified Google ID token / GIS One-Tap credentials.
   * 
   * @param {apiUserAuthGoogleSigninReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthGoogleSigninResp>>}
   */
  async userAuthGoogleSignin(req, opts) {
    return this.user.authGoogleSignin(req, opts);
  }
  /**
   * User Logout
   * 
   * Revokes an active human user refresh token and terminates session.
   * 
   * @param {apiUserAuthLogoutReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthLogoutResp>>}
   */
  async userAuthLogout(req, opts) {
    return this.user.authLogout(req, opts);
  }
  /**
   * Current User Profile
   * 
   * Retrieves current authenticated user identity profile metadata.
   * 
   * @param {apiUserAuthMeGetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthMeGetResp>>}
   */
  async userAuthMeGet(req, opts) {
    return this.user.authMeGet(req, opts);
  }
  /**
   * Password Reset Initiation
   * 
   * Initiates an out-of-band password reset email delivery.
   * 
   * @param {apiUserAuthPasswordResetReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordResetResp>>}
   */
  async userAuthPasswordReset(req, opts) {
    return this.user.authPasswordReset(req, opts);
  }
  /**
   * Email/Password Sign-In
   * 
   * Authenticates a user via email and password credentials.
   * 
   * @param {apiUserAuthPasswordSigninReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSigninResp>>}
   */
  async userAuthPasswordSignin(req, opts) {
    return this.user.authPasswordSignin(req, opts);
  }
  /**
   * Email/Password Registration
   * 
   * Registers a new user account with email and password credentials.
   * 
   * @param {apiUserAuthPasswordSignupReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSignupResp>>}
   */
  async userAuthPasswordSignup(req, opts) {
    return this.user.authPasswordSignup(req, opts);
  }
  /**
   * Human User Session Refresh
   * 
   * Exchanges a human user refresh token for fresh access and rotated refresh tokens.
   * 
   * @param {apiUserAuthRefreshReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthRefreshResp>>}
   */
  async userAuthRefresh(req, opts) {
    return this.user.authRefresh(req, opts);
  }
  /**
   * Public Settings Discovery
   * 
   * Retrieves public operational policies and token expiration parameters.
   * 
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserConfSettingsGetResp>>}
   */
  async userConfSettingsGet(opts) {
    return this.user.confSettingsGet(opts);
  }
  /**
   * Attenuate Dataset Access Token
   * 
   * Derives an in-flight attenuated child access token with dropped privileges from an active access token.
   * 
   * @param {apiUserDatasetTokenAccessAttenuateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessAttenuateResp>>}
   */
  async userDatasetTokenAccessAttenuate(req, opts) {
    return this.user.datasetTokenAccessAttenuate(req, opts);
  }
  /**
   * Create Dataset Access Token
   * 
   * Mints a short-lived dataset access token for an authenticated user.
   * 
   * @param {apiUserDatasetTokenAccessCreateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessCreateResp>>}
   */
  async userDatasetTokenAccessCreate(req, opts) {
    return this.user.datasetTokenAccessCreate(req, opts);
  }
  /**
   * Refresh Dataset Access Token
   * 
   * Refreshes and attenuates a dataset access token using an Ed25519 signature assertion.
   * 
   * @param {apiUserDatasetTokenRefreshReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshResp>>}
   */
  async userDatasetTokenRefresh(req, opts) {
    return this.user.datasetTokenRefresh(req, opts);
  }
  /**
   * Provision Dataset Refresh Token
   * 
   * Provisions a long-lived machine dataset refresh token.
   * 
   * @param {apiUserDatasetTokenRefreshCreateReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshCreateResp>>}
   */
  async userDatasetTokenRefreshCreate(req, opts) {
    return this.user.datasetTokenRefreshCreate(req, opts);
  }
  /**
   * Revoke Dataset Refresh Token
   * 
   * Instantly revokes a machine dataset refresh token by JTI.
   * 
   * @param {apiUserDatasetTokenRefreshDeleteReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshDeleteResp>>}
   */
  async userDatasetTokenRefreshDelete(req, opts) {
    return this.user.datasetTokenRefreshDelete(req, opts);
  }
  /**
   * List Dataset Refresh Tokens
   * 
   * Lists all active machine refresh tokens provisioned for a dataset.
   * 
   * @param {apiUserDatasetTokenRefreshListReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshListResp>>}
   */
  async userDatasetTokenRefreshList(req, opts) {
    return this.user.datasetTokenRefreshList(req, opts);
  }
  /**
   * Universal Token & Signature Diagnostics
   * 
   * Auto-detects, validates, and diagnoses any credential supported by authz.Filter without state side-effects.
   * 
   * @param {apiUserTokenCheckReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserTokenCheckResp>>}
   */
  async userTokenCheck(req, opts) {
    return this.user.tokenCheck(req, opts);
  }
  /**
   * Sample Fraction
   * 
   * Sample API that performs a fraction operation
   * 
   * @param {apiSampleFractionReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiSampleFractionResp>>}
   */
  async sampleFraction(req, opts) {
    return this.dummy.sampleFraction(req, opts);
  }
}
export {
  DatasetApis,
  DatasetApiSamples,
  DummyApis,
  DummyApiSamples,
  IngestApis,
  IngestApiSamples,
  PipeApis,
  PipeApiSamples,
  RelevanceApis,
  RelevanceApiSamples,
  StatecacheApis,
  StatecacheApiSamples,
  TfApis,
  TfApiSamples,
  UserApis,
  UserApiSamples,
  _wrapCallable
};
export default Apis;
