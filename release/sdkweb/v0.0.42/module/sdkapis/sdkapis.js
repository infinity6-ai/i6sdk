export function defaultConfig() {
  return {
    urls: {
      decsuite: "https://decsuite.app.rs.infinity6.ai",
      tfinfer: "https://tfinfer.app.lb.infinity6.ai",
      userz: "https://userz.app.rs.infinity6.ai"
    }
  };
}
export function sandboxConfig() {
  return {
    urls: {
      decsuite: "https://decsuite.sandbox.rs.infinity6.ai",
      tfinfer: "https://tfinfer.sandbox.lb.infinity6.ai",
      userz: "https://userz.sandbox.rs.infinity6.ai"
    }
  };
}
export function stagingConfig() {
  return {
    urls: {
      decsuite: "https://decsuite.staging.rs.infinity6.ai",
      tfinfer: "https://tfinfer.staging.lb.infinity6.ai",
      userz: "https://userz.staging.rs.infinity6.ai"
    }
  };
}
function _wrapCallable(instance) {
  const fn = () => instance;
  Object.setPrototypeOf(fn, instance);
  return fn;
}
class DatasetApiSamples {
  /**
   * Sample request for createCustomerPortal
   * @returns {apiDatasetCreateCustomerPortalReq}
   */
  createCustomerPortal() {
    return { "params": { "dataset": "" }, "payload": { "locale": "", "return_url": "" } };
  }
  /**
   * Sample request for createStore
   * @returns {apiDatasetCreateStoreReq}
   */
  createStore() {
    return { "params": { "dataset": "" }, "payload": { "store": { "id": "", "name": "", "solution_domains": [""] } } };
  }
  /**
   * Sample request for datasetSolutions
   * @returns {apiDatasetDatasetSolutionsReq}
   */
  datasetSolutions() {
    return { "params": { "dataset": "" } };
  }
  /**
   * Sample request for domainGet
   * @returns {apiDatasetDomainGetReq}
   */
  domainGet() {
    return { "params": { "dataset": "" }, "query": { "store_id": "" } };
  }
  /**
   * Sample request for getSubscription
   * @returns {apiDatasetGetSubscriptionReq}
   */
  getSubscription() {
    return { "params": { "dataset": "", "solution": "" } };
  }
  /**
   * Sample request for listDatasets
   * @returns {apiDatasetListDatasetsReq}
   */
  listDatasets() {
    return { "params": { "userId": "" } };
  }
  /**
   * Sample request for listPayments
   * @returns {apiDatasetListPaymentsReq}
   */
  listPayments() {
    return { "params": { "dataset": "" } };
  }
  /**
   * Sample request for listPlans
   * @returns {apiDatasetListPlansReq}
   */
  listPlans() {
    return { "params": { "solution": "" } };
  }
  /**
   * Sample request for listStores
   * @returns {apiDatasetListStoresReq}
   */
  listStores() {
    return { "params": { "dataset": "" } };
  }
  /**
   * Sample request for modelGet
   * @returns {apiDatasetModelGetReq}
   */
  modelGet() {
    return { "params": { "dataset": "", "model_name": "" }, "payload": { "model_partitions": { "key": "" }, "model_version": "" } };
  }
  /**
   * Sample request for resultLastBatchSummary
   * @returns {apiDatasetResultLastBatchSummaryReq}
   */
  resultLastBatchSummary() {
    return { "params": { "dataset": "" }, "query": { "store_id": "", "table": "" } };
  }
  /**
   * Sample request for resultRelevanceFashionCatalog
   * @returns {apiDatasetResultRelevanceFashionCatalogReq}
   */
  resultRelevanceFashionCatalog() {
    return { "params": { "dataset": "" }, "query": { "store_id": "" } };
  }
  /**
   * Sample request for signedUrl
   * @returns {apiDatasetSignedUrlReq}
   */
  signedUrl() {
    return { "params": { "dataset": "" }, "payload": { "paths": [{ "method": "", "path": "" }] } };
  }
  /**
   * Sample request for storeDisplayCreate
   * @returns {apiDatasetStoreDisplayCreateReq}
   */
  storeDisplayCreate() {
    return { "params": { "dataset": "" }, "payload": { "display": { "id": "", "name": "" }, "store_id": "" } };
  }
  /**
   * Sample request for storeDisplayList
   * @returns {apiDatasetStoreDisplayListReq}
   */
  storeDisplayList() {
    return { "params": { "dataset": "" }, "query": { "store_id": "" } };
  }
  /**
   * Sample request for stripeCheckout
   * @returns {apiDatasetStripeCheckoutReq}
   */
  stripeCheckout() {
    return { "payload": { "campaign_state": "", "cancel_url": "", "dataset_name": "", "document": "", "payment_email": "", "payment_phone": "", "plan": "", "success_url": "", "user_exchange_callback_url": "" } };
  }
  /**
   * Sample request for tableGet
   * @returns {apiDatasetTableGetReq}
   */
  tableGet() {
    return { "params": { "dataset": "", "path": "" } };
  }
  /**
   * Sample request for tableList
   * @returns {apiDatasetTableListReq}
   */
  tableList() {
    return { "params": { "dataset": "" }, "query": { "from_cursor": "", "limit": 0, "path": "", "recursive": false, "sign_method": "", "stat": false } };
  }
  /**
   * Sample request for updatePaymentAutoRenew
   * @returns {apiDatasetUpdatePaymentAutoRenewReq}
   */
  updatePaymentAutoRenew() {
    return { "params": { "dataset": "", "solution": "" }, "payload": { "auto_renew": false } };
  }
  /**
   * Sample request for updateSubscriptionPlan
   * @returns {apiDatasetUpdateSubscriptionPlanReq}
   */
  updateSubscriptionPlan() {
    return { "params": { "dataset": "", "solution": "" }, "payload": { "plan": "" } };
  }
  /**
   * Sample request for sampleFraction
   * @returns {apiSampleFractionReq}
   */
  sampleFraction() {
    return { "headers": { "x_i6_trace_id": "" }, "params": { "denominator": 0, "numerator": 0 }, "payload": { "messages": [{ "message": "" }], "reason": "" }, "query": { "precision": 0, "smsg": { "message": "" } } };
  }
}
class DatasetApis {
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
   * @param {apiDatasetCreateCustomerPortalReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetCreateCustomerPortalResp>>}
   */
  async createCustomerPortal(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/portal`,
      json: req.payload,
      opts
    });
  }
  /**
   * Create Store
   * 
   * Registers a new store in a dataset.
   * 
   * @param {apiDatasetCreateStoreReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetCreateStoreResp>>}
   */
  async createStore(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/store/create`,
      json: req.payload,
      opts
    });
  }
  /**
   * List Active Dataset Solutions
   * 
   * Lists all active solution domains enabled for a dataset.
   * 
   * @param {apiDatasetDatasetSolutionsReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetDatasetSolutionsResp>>}
   */
  async datasetSolutions(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/solutions`,
      opts
    });
  }
  /**
   * Get Store Solution Domain
   * 
   * Retrieves the solution domain for a store within a dataset.
   * 
   * @param {apiDatasetDomainGetReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetDomainGetResp>>}
   */
  async domainGet(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/store/solution-domain`,
      query: req.query,
      opts
    });
  }
  /**
   * Get Subscription
   * 
   * Gets the plan and status of the Stripe subscription for a dataset solution.
   * 
   * @param {apiDatasetGetSubscriptionReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetGetSubscriptionResp>>}
   */
  async getSubscription(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/solution/${encodeURIComponent(String(req.params.solution))}/subscription`,
      opts
    });
  }
  /**
   * List Datasets
   * 
   * Lists all datasets available to the user.
   * 
   * @param {apiDatasetListDatasetsReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListDatasetsResp>>}
   */
  async listDatasets(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "user",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/user-id/${encodeURIComponent(String(req.params.userId))}/datasets`,
      opts
    });
  }
  /**
   * List Payments
   * 
   * Lists all Stripe payment records for a dataset.
   * 
   * @param {apiDatasetListPaymentsReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListPaymentsResp>>}
   */
  async listPayments(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/payments`,
      opts
    });
  }
  /**
   * List Subscription Plans
   * 
   * Lists all available subscription pricing plans for a solution product.
   * 
   * @param {apiDatasetListPlansReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListPlansResp>>}
   */
  async listPlans(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "user",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/solution/${encodeURIComponent(String(req.params.solution))}/plans`,
      opts
    });
  }
  /**
   * List Stores
   * 
   * Lists all stores configured for a dataset.
   * 
   * @param {apiDatasetListStoresReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListStoresResp>>}
   */
  async listStores(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/store/list`,
      opts
    });
  }
  /**
   * Get Model Signed URLs
   * 
   * Generates presigned URLs for accessing model files in the specified dataset.
   * 
   * @param {apiDatasetModelGetReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetModelGetResp>>}
   */
  async modelGet(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/model-signed-get/${encodeURIComponent(String(req.params.model_name))}`,
      json: req.payload,
      opts
    });
  }
  /**
   * Load Last Batch Summary Result
   * 
   * Load a table file from the datalake as JSON and return it.
   * 
   * @param {apiDatasetResultLastBatchSummaryReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetResultLastBatchSummaryResp>>}
   */
  async resultLastBatchSummary(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/results/last-batch-summary`,
      query: req.query,
      opts
    });
  }
  /**
   * Load Relevance Fashion Catalog Result
   * 
   * Load a table file from the datalake as JSON and return it.
   * 
   * @param {apiDatasetResultRelevanceFashionCatalogReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetResultRelevanceFashionCatalogResp>>}
   */
  async resultRelevanceFashionCatalog(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/results/relevance-fashion-catalog`,
      query: req.query,
      opts
    });
  }
  /**
   * Generate Signed URLs
   * 
   * Generates pre-signed storage URLs for dataset lake table paths.
   * 
   * @param {apiDatasetSignedUrlReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetSignedUrlResp>>}
   */
  async signedUrl(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/signed-url`,
      json: req.payload,
      opts
    });
  }
  /**
   * Create Store Display
   * 
   * Creates or updates a store display configuration.
   * 
   * @param {apiDatasetStoreDisplayCreateReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayCreateResp>>}
   */
  async storeDisplayCreate(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/store/display/create`,
      json: req.payload,
      opts
    });
  }
  /**
   * List Store Displays
   * 
   * Lists displays configured for a store in a dataset.
   * 
   * @param {apiDatasetStoreDisplayListReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayListResp>>}
   */
  async storeDisplayList(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/store/display/list`,
      query: req.query,
      opts
    });
  }
  /**
   * Create Stripe Checkout
   * 
   * Creates a Stripe checkout session for a subscription and returns its ID and URL.
   * 
   * @param {apiDatasetStripeCheckoutReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStripeCheckoutResp>>}
   */
  async stripeCheckout(req, opts) {
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/stripe/checkout`,
      json: req.payload,
      opts
    });
  }
  /**
   * Get Dataset Table File
   * 
   * Get table file by redirecting to its signed URL.
   * 
   * @param {apiDatasetTableGetReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetTableGetResp>>}
   */
  async tableGet(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/table-file/{path...}`,
      opts
    });
  }
  /**
   * List Dataset Tables
   * 
   * Lists files and tables in the specified dataset.
   * 
   * @param {apiDatasetTableListReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetTableListResp>>}
   */
  async tableList(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/table-list`,
      query: req.query,
      opts
    });
  }
  /**
   * Update Payment Auto-Renew
   * 
   * Updates the auto-renewal status for a dataset subscription solution.
   * 
   * @param {apiDatasetUpdatePaymentAutoRenewReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetUpdatePaymentAutoRenewResp>>}
   */
  async updatePaymentAutoRenew(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/solution/${encodeURIComponent(String(req.params.solution))}/payment/autorenew`,
      json: req.payload,
      opts
    });
  }
  /**
   * Update Subscription Plan
   * 
   * Updates the plan (price) of the Stripe subscription for a dataset product/solution.
   * 
   * @param {apiDatasetUpdateSubscriptionPlanReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetUpdateSubscriptionPlanResp>>}
   */
  async updateSubscriptionPlan(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/solution/${encodeURIComponent(String(req.params.solution))}/subscription/plan`,
      json: req.payload,
      opts
    });
  }
  /**
   * Sample Fraction
   * 
   * Sample API that performs a fraction operation
   * 
   * @param {apiSampleFractionReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiSampleFractionResp>>}
   */
  async sampleFraction(req, opts) {
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/gox/routez/sample/fraction/${encodeURIComponent(String(req.params.numerator))}/${encodeURIComponent(String(req.params.denominator))}`,
      query: req.query,
      headers: req.headers,
      json: req.payload,
      opts
    });
  }
}
class IngestApiSamples {
  /**
   * Sample request for eventRelevanceFashionCatalog
   * @returns {apiIngestEventRelevanceFashionCatalogReq}
   */
  eventRelevanceFashionCatalog() {
    return { "params": { "dataset": "" }, "payload": { "id": "", "inactive": false, "product_id": "", "sku_ds": "", "sku_id": "", "store_id": "" } };
  }
  /**
   * Sample request for eventRelevanceFashionEvent
   * @returns {apiIngestEventRelevanceFashionEventReq}
   */
  eventRelevanceFashionEvent() {
    return { "params": { "dataset": "" }, "payload": { "add_to_cart": { "price": 0, "sku_id": "" }, "click": { "price": 0, "sku_id": "" }, "created_at": "", "display_id": "", "id": "", "purchase": { "order_id": "", "skus": [{ "qtty": 0, "sku_id": "", "unit_price": 0 }] }, "recraw": { "model_id": "", "model_version": "", "payload": "", "rec_id": "" }, "recshow": { "model_id": "", "model_version": "", "payload": "", "rec_id": "" }, "remove_from_cart": { "price": 0, "sku_id": "" }, "search": { "text": "" }, "session_id": "", "store_id": "", "user_id": "" } };
  }
  /**
   * Sample request for getUrl
   * @returns {apiIngestGetUrlReq}
   */
  getUrl() {
    return { "params": { "dataset": "" }, "payload": { "amount": 0, "partitions": { "key": "" }, "table": "" } };
  }
  /**
   * Sample request for lastBatchSummary
   * @returns {apiIngestLastBatchSummaryReq}
   */
  lastBatchSummary() {
    return { "params": { "dataset": "" }, "query": { "store_id": "", "table": "" } };
  }
  /**
   * Sample request for streamRelevanceFashionCatalog
   * @returns {apiIngestStreamRelevanceFashionCatalogReq}
   */
  streamRelevanceFashionCatalog() {
    return { "params": { "dataset": "" }, "payload": { "data": [{ "id": "", "inactive": false, "product_id": "", "sku_ds": "", "sku_id": "", "store_id": "" }] } };
  }
  /**
   * Sample request for streamRelevanceFashionEvent
   * @returns {apiIngestStreamRelevanceFashionEventReq}
   */
  streamRelevanceFashionEvent() {
    return { "params": { "dataset": "" }, "payload": { "data": [{ "add_to_cart": { "price": 0, "sku_id": "" }, "click": { "price": 0, "sku_id": "" }, "created_at": "", "display_id": "", "id": "", "purchase": { "order_id": "", "skus": [{ "qtty": 0, "sku_id": "", "unit_price": 0 }] }, "recraw": { "model_id": "", "model_version": "", "payload": "", "rec_id": "" }, "recshow": { "model_id": "", "model_version": "", "payload": "", "rec_id": "" }, "remove_from_cart": { "price": 0, "sku_id": "" }, "search": { "text": "" }, "session_id": "", "store_id": "", "user_id": "" }] } };
  }
}
class IngestApis {
  /**
   * Constructs a ingest client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new IngestApiSamples());
  }
  /**
   * Ingest Relevance Fashion Catalog Event
   * 
   * Ingests catalog item data into the dataset catalog table.
   * 
   * @param {apiIngestEventRelevanceFashionCatalogReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestEventRelevanceFashionCatalogResp>>}
   */
  async eventRelevanceFashionCatalog(req, opts) {
    opts = opts || {};
    opts.labels = {
      "sinkable": "true",
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String(req.params.dataset))}/event/relevance-fashion-catalog/text.txt`,
      json: req.payload,
      opts,
      sinkable: true
    });
  }
  /**
   * Ingest Relevance Fashion Event
   * 
   * Ingests telemetry event data into the dataset event table.
   * 
   * @param {apiIngestEventRelevanceFashionEventReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestEventRelevanceFashionEventResp>>}
   */
  async eventRelevanceFashionEvent(req, opts) {
    opts = opts || {};
    opts.labels = {
      "sinkable": "true",
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String(req.params.dataset))}/event/relevance-fashion-event/text.txt`,
      json: req.payload,
      opts,
      sinkable: true
    });
  }
  /**
   * Get Ingestion Upload URLs
   * 
   * Generates presigned PUT URLs and an ingestion token for uploading files into a target dataset table and partitions.
   * 
   * @param {apiIngestGetUrlReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestGetUrlResp>>}
   */
  async getUrl(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String(req.params.dataset))}/get-url`,
      json: req.payload,
      opts
    });
  }
  /**
   * Get Last Successful Ingestion Data Summary
   * 
   * Returns the date of ingestion, rows count and distinct and null columns count.
   * 
   * @param {apiIngestLastBatchSummaryReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestLastBatchSummaryResp>>}
   */
  async lastBatchSummary(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String(req.params.dataset))}/last-batch`,
      query: req.query,
      opts
    });
  }
  /**
   * Ingest Relevance Fashion Catalog Stream
   * 
   * Ingests a batch of catalog items into the dataset catalog table.
   * 
   * @param {apiIngestStreamRelevanceFashionCatalogReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionCatalogResp>>}
   */
  async streamRelevanceFashionCatalog(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String(req.params.dataset))}/stream/relevance-fashion-catalog`,
      json: req.payload,
      opts
    });
  }
  /**
   * Ingest Relevance Fashion Event Stream
   * 
   * Ingests a batch of telemetry events into the dataset event table.
   * 
   * @param {apiIngestStreamRelevanceFashionEventReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionEventResp>>}
   */
  async streamRelevanceFashionEvent(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String(req.params.dataset))}/stream/relevance-fashion-event`,
      json: req.payload,
      opts
    });
  }
}
class PipeApiSamples {
  /**
   * Sample request for get
   * @returns {apiPipeGetReq}
   */
  get() {
    return { "params": { "dataset": "", "id": "" } };
  }
  /**
   * Sample request for list
   * @returns {apiPipeListReq}
   */
  list() {
    return { "params": { "dataset": "" }, "query": { "cursor": "", "limit": 0, "name": "", "solution_domain": "", "status": "" } };
  }
  /**
   * Sample request for schedulerActivateRelevanceFashionRelevanceFashionMain
   * @returns {apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq}
   */
  schedulerActivateRelevanceFashionRelevanceFashionMain() {
    return { "params": { "dataset": "" } };
  }
  /**
   * Sample request for schedulerDeactivateRelevanceFashionRelevanceFashionMain
   * @returns {apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq}
   */
  schedulerDeactivateRelevanceFashionRelevanceFashionMain() {
    return { "params": { "dataset": "" } };
  }
  /**
   * Sample request for schedulerList
   * @returns {apiPipeSchedulerListReq}
   */
  schedulerList() {
    return { "params": { "dataset": "" } };
  }
  /**
   * Sample request for startRelevanceFashionRelevanceFashionBatchIngest
   * @returns {apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq}
   */
  startRelevanceFashionRelevanceFashionBatchIngest() {
    return { "params": { "dataset": "" }, "payload": { "ingest_id": "", "table": "" } };
  }
  /**
   * Sample request for startRelevanceFashionRelevanceFashionMain
   * @returns {apiPipeStartRelevanceFashionRelevanceFashionMainReq}
   */
  startRelevanceFashionRelevanceFashionMain() {
    return { "params": { "dataset": "" } };
  }
}
class PipeApis {
  /**
   * Constructs a pipe client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new PipeApiSamples());
  }
  /**
   * Get Pipeline
   * 
   * Gets a pipeline of a dataset by its id.
   * 
   * @param {apiPipeGetReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeGetResp>>}
   */
  async get(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/id/${encodeURIComponent(String(req.params.id))}`,
      opts
    });
  }
  /**
   * List Pipelines
   * 
   * Lists the pipelines of a dataset, optionally filtered, with cursor pagination.
   * 
   * @param {apiPipeListReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeListResp>>}
   */
  async list(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/list`,
      query: req.query,
      opts
    });
  }
  /**
   * Activate Relevance Fashion Main Pipeline Scheduler
   * 
   * Activates a scheduler for the relevance fashion main pipeline on a dataset.
   * 
   * @param {apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainResp>>}
   */
  async schedulerActivateRelevanceFashionRelevanceFashionMain(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/scheduler/activate/relevance-fashion/relevance-fashion-main`,
      opts
    });
  }
  /**
   * Deactivate Relevance Fashion Main Pipeline Scheduler
   * 
   * Deactivates a scheduler for the relevance fashion main pipeline on a dataset.
   * 
   * @param {apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp>>}
   */
  async schedulerDeactivateRelevanceFashionRelevanceFashionMain(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/scheduler/deactivate/relevance-fashion/relevance-fashion-main`,
      opts
    });
  }
  /**
   * List Pipeline Schedulers
   * 
   * Lists all pipeline schedulers configured for a dataset.
   * 
   * @param {apiPipeSchedulerListReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerListResp>>}
   */
  async schedulerList(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/scheduler/list`,
      opts
    });
  }
  /**
   * Start Batch Ingestion Pipeline
   * 
   * Starts a batch ingestion pipeline on a dataset with the given params and returns its id.
   * 
   * @param {apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeStartRelevanceFashionRelevanceFashionBatchIngestResp>>}
   */
  async startRelevanceFashionRelevanceFashionBatchIngest(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/start/relevance_fashion/relevance-fashion-batch-ingest`,
      json: req.payload,
      opts
    });
  }
  /**
   * Start Main Pipeline
   * 
   * Starts the main relevance fashion pipeline on a dataset and returns its id.
   * 
   * @param {apiPipeStartRelevanceFashionRelevanceFashionMainReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeStartRelevanceFashionRelevanceFashionMainResp>>}
   */
  async startRelevanceFashionRelevanceFashionMain(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/start/relevance_fashion/relevance-fashion-main`,
      opts
    });
  }
}
class TfApiSamples {
  /**
   * Sample request for modelMetadata
   * @returns {apiTfModelMetadataReq}
   */
  modelMetadata() {
    return { "params": { "model_name": "", "version": "" } };
  }
  /**
   * Sample request for modelPredict
   * @returns {apiTfModelPredictReq}
   */
  modelPredict() {
    return { "params": { "dataset": "", "model_name": "", "version": "" }, "payload": { "inputs": "", "model_partitions": { "key": "" } } };
  }
}
class TfApis {
  /**
   * Constructs a tf client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new TfApiSamples());
  }
  /**
   * Get Model Metadata
   * 
   * Gets the input and output tensors of a model version.
   * 
   * @param {apiTfModelMetadataReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfModelMetadataResp>>}
   */
  async modelMetadata(req, opts) {
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/model/metadata/${encodeURIComponent(String(req.params.model_name))}/${encodeURIComponent(String(req.params.version))}`,
      opts
    });
  }
  /**
   * Model Predict
   * 
   * Runs a prediction of a dataset model version on the inference service (tfinfer), sending the model inputs and the model partitions and returning the model outputs.
   * 
   * @param {apiTfModelPredictReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfModelPredictResp>>}
   */
  async modelPredict(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "tfinfer",
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["tfinfer"] || ""}/api/model/dataset/${encodeURIComponent(String(req.params.dataset))}/${encodeURIComponent(String(req.params.model_name))}/${encodeURIComponent(String(req.params.version))}/predict`,
      json: req.payload,
      opts
    });
  }
}
class UserApiSamples {
  /**
   * Sample request for authDeviceCode
   * @returns {apiUserAuthDeviceCodeReq}
   */
  authDeviceCode() {
    return { "payload": { "app": "" } };
  }
  /**
   * Sample request for authDeviceToken
   * @returns {apiUserAuthDeviceTokenReq}
   */
  authDeviceToken() {
    return { "payload": { "device_code": "" } };
  }
  /**
   * Sample request for authExchange
   * @returns {apiUserAuthExchangeReq}
   */
  authExchange() {
    return { "payload": { "code": "", "code_verifier": "", "ext": "" } };
  }
  /**
   * Sample request for authGoogle
   * @returns {apiUserAuthGoogleReq}
   */
  authGoogle() {
    return { "payload": { "app": "", "code_challenge": "", "id_token": "" } };
  }
  /**
   * Sample request for authLogout
   * @returns {apiUserAuthLogoutReq}
   */
  authLogout() {
    return { "payload": { "refresh_token": "" } };
  }
  /**
   * Sample request for authMe
   * @returns {apiUserAuthMeReq}
   */
  authMe() {
    return { "headers": { "authorization": "" } };
  }
  /**
   * Sample request for authPasswordReset
   * @returns {apiUserAuthPasswordResetReq}
   */
  authPasswordReset() {
    return { "payload": { "email": "" } };
  }
  /**
   * Sample request for authPasswordSignin
   * @returns {apiUserAuthPasswordSigninReq}
   */
  authPasswordSignin() {
    return { "payload": { "app": "", "code_challenge": "", "email": "", "password": "" } };
  }
  /**
   * Sample request for authPasswordSignup
   * @returns {apiUserAuthPasswordSignupReq}
   */
  authPasswordSignup() {
    return { "payload": { "app": "", "code_challenge": "", "email": "", "password": "" } };
  }
  /**
   * Sample request for authRefresh
   * @returns {apiUserAuthRefreshReq}
   */
  authRefresh() {
    return { "payload": { "refresh_token": "" } };
  }
  /**
   * Sample request for confSettings
   * @returns {apiUserConfSettingsReq}
   */
  confSettings() {
    return {};
  }
  /**
   * Sample request for datasetTokenAccessAttenuate
   * @returns {apiUserDatasetTokenAccessAttenuateReq}
   */
  datasetTokenAccessAttenuate() {
    return { "headers": { "authorization": "" }, "payload": { "exp_seconds": 0, "newlabels": { "key": "" }, "subgrants": 0, "subsolution": "" } };
  }
  /**
   * Sample request for datasetTokenAccessCreate
   * @returns {apiUserDatasetTokenAccessCreateReq}
   */
  datasetTokenAccessCreate() {
    return { "headers": { "authorization": "" }, "params": { "dataset": "" }, "payload": { "client_pub_key": "", "exp_seconds": 0, "grants": 0, "labels": { "key": "" }, "solution": "" } };
  }
  /**
   * Sample request for datasetTokenRefresh
   * @returns {apiUserDatasetTokenRefreshReq}
   */
  datasetTokenRefresh() {
    return { "headers": { "x_i6_signature": "" }, "payload": { "dataset": "", "exp_seconds": 0, "newlabels": { "key": "" }, "subgrants": 0, "subsolution": "", "unbound": false } };
  }
  /**
   * Sample request for datasetTokenRefreshCreate
   * @returns {apiUserDatasetTokenRefreshCreateReq}
   */
  datasetTokenRefreshCreate() {
    return { "headers": { "authorization": "" }, "params": { "dataset": "" }, "payload": { "annotation": "", "exp_seconds": 0, "grants": 0, "labels": { "key": "" }, "solution": "" } };
  }
  /**
   * Sample request for datasetTokenRefreshDelete
   * @returns {apiUserDatasetTokenRefreshDeleteReq}
   */
  datasetTokenRefreshDelete() {
    return { "headers": { "authorization": "" }, "params": { "dataset": "", "jti": "" } };
  }
  /**
   * Sample request for datasetTokenRefreshList
   * @returns {apiUserDatasetTokenRefreshListReq}
   */
  datasetTokenRefreshList() {
    return { "headers": { "authorization": "" }, "params": { "dataset": "" } };
  }
  /**
   * Sample request for tokenCheck
   * @returns {apiUserTokenCheckReq}
   */
  tokenCheck() {
    return { "headers": { "authorization": "", "x_i6_signature": "" }, "payload": { "body": "", "method": "", "path": "", "query": "", "signature": "", "token": "" } };
  }
}
class UserApis {
  /**
   * Constructs a user client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new UserApiSamples());
  }
  /**
   * Device Authorization Code Initiation
   * 
   * Initiates an RFC 8628 device authorization flow for CLI and remote headless SSH sessions.
   * 
   * @param {apiUserAuthDeviceCodeReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceCodeResp>>}
   */
  async authDeviceCode(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/device/code`,
      json: req.payload,
      opts
    });
  }
  /**
   * Device Token Polling & Exchange
   * 
   * Polled by CLI clients to check status and exchange an authorized device code for active user tokens.
   * 
   * @param {apiUserAuthDeviceTokenReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceTokenResp>>}
   */
  async authDeviceToken(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/device/token`,
      json: req.payload,
      opts
    });
  }
  /**
   * OAuth 2.0 PKCE Code Exchange
   * 
   * Exchanges an authorization code and PKCE code_verifier for authenticated user tokens.
   * 
   * @param {apiUserAuthExchangeReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthExchangeResp>>}
   */
  async authExchange(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/exchange`,
      json: req.payload,
      opts
    });
  }
  /**
   * Google One-Tap / ID Token Sign-In
   * 
   * Authenticates a user via verified Google ID token / GIS One-Tap credentials.
   * 
   * @param {apiUserAuthGoogleReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthGoogleResp>>}
   */
  async authGoogle(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/google`,
      json: req.payload,
      opts
    });
  }
  /**
   * User Logout
   * 
   * Revokes an active human user refresh token and terminates session.
   * 
   * @param {apiUserAuthLogoutReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthLogoutResp>>}
   */
  async authLogout(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/logout`,
      json: req.payload,
      opts
    });
  }
  /**
   * Current User Profile
   * 
   * Retrieves current authenticated user identity profile metadata.
   * 
   * @param {apiUserAuthMeReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthMeResp>>}
   */
  async authMe(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/me`,
      headers: req.headers,
      opts
    });
  }
  /**
   * Password Reset Initiation
   * 
   * Initiates an out-of-band password reset email delivery.
   * 
   * @param {apiUserAuthPasswordResetReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordResetResp>>}
   */
  async authPasswordReset(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/password/reset`,
      json: req.payload,
      opts
    });
  }
  /**
   * Email/Password Sign-In
   * 
   * Authenticates a user via email and password credentials.
   * 
   * @param {apiUserAuthPasswordSigninReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSigninResp>>}
   */
  async authPasswordSignin(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/signin/password`,
      json: req.payload,
      opts
    });
  }
  /**
   * Email/Password Registration
   * 
   * Registers a new user account with email and password credentials.
   * 
   * @param {apiUserAuthPasswordSignupReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSignupResp>>}
   */
  async authPasswordSignup(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/signup/password`,
      json: req.payload,
      opts
    });
  }
  /**
   * Human User Session Refresh
   * 
   * Exchanges a human user refresh token for fresh access and rotated refresh tokens.
   * 
   * @param {apiUserAuthRefreshReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthRefreshResp>>}
   */
  async authRefresh(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/refresh-user`,
      json: req.payload,
      opts
    });
  }
  /**
   * Public Settings Discovery
   * 
   * Retrieves public operational policies and token expiration parameters.
   * 
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserConfSettingsResp>>}
   */
  async confSettings(opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/conf/settings.json`,
      opts
    });
  }
  /**
   * Attenuate Dataset Access Token
   * 
   * Derives an in-flight attenuated child access token with dropped privileges from an active access token.
   * 
   * @param {apiUserDatasetTokenAccessAttenuateReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessAttenuateResp>>}
   */
  async datasetTokenAccessAttenuate(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/attenuate`,
      headers: req.headers,
      json: req.payload,
      opts
    });
  }
  /**
   * Create Dataset Access Token
   * 
   * Mints a short-lived dataset access token for an authenticated user.
   * 
   * @param {apiUserDatasetTokenAccessCreateReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessCreateResp>>}
   */
  async datasetTokenAccessCreate(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/dataset-access-token/${encodeURIComponent(String(req.params.dataset))}`,
      headers: req.headers,
      json: req.payload,
      opts
    });
  }
  /**
   * Refresh Dataset Access Token
   * 
   * Refreshes and attenuates a dataset access token using an Ed25519 signature assertion.
   * 
   * @param {apiUserDatasetTokenRefreshReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshResp>>}
   */
  async datasetTokenRefresh(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/refresh-dataset`,
      headers: req.headers,
      json: req.payload,
      opts
    });
  }
  /**
   * Provision Dataset Refresh Token
   * 
   * Provisions a long-lived machine dataset refresh token.
   * 
   * @param {apiUserDatasetTokenRefreshCreateReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshCreateResp>>}
   */
  async datasetTokenRefreshCreate(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/dataset-refresh-token/${encodeURIComponent(String(req.params.dataset))}`,
      headers: req.headers,
      json: req.payload,
      opts
    });
  }
  /**
   * Revoke Dataset Refresh Token
   * 
   * Instantly revokes a machine dataset refresh token by JTI.
   * 
   * @param {apiUserDatasetTokenRefreshDeleteReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshDeleteResp>>}
   */
  async datasetTokenRefreshDelete(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "DELETE",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/dataset-refresh-token/${encodeURIComponent(String(req.params.dataset))}/jti/${encodeURIComponent(String(req.params.jti))}`,
      headers: req.headers,
      opts
    });
  }
  /**
   * List Dataset Refresh Tokens
   * 
   * Lists all active machine refresh tokens provisioned for a dataset.
   * 
   * @param {apiUserDatasetTokenRefreshListReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshListResp>>}
   */
  async datasetTokenRefreshList(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/dataset-refresh-token/${encodeURIComponent(String(req.params.dataset))}`,
      headers: req.headers,
      opts
    });
  }
  /**
   * Universal Token & Signature Diagnostics
   * 
   * Auto-detects, validates, and diagnoses any credential supported by authz.Filter without state side-effects.
   * 
   * @param {apiUserTokenCheckReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserTokenCheckResp>>}
   */
  async tokenCheck(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/token/check`,
      headers: req.headers,
      json: req.payload,
      opts
    });
  }
}
class ApiSamples {
  constructor() {
    this.dataset = _wrapCallable(new DatasetApiSamples());
    this.ingest = _wrapCallable(new IngestApiSamples());
    this.pipe = _wrapCallable(new PipeApiSamples());
    this.tf = _wrapCallable(new TfApiSamples());
    this.user = _wrapCallable(new UserApiSamples());
  }
  /**
   * Sample request for datasetCreateCustomerPortal
   * @returns {apiDatasetCreateCustomerPortalReq}
   */
  datasetCreateCustomerPortal() {
    return { "params": { "dataset": "" }, "payload": { "locale": "", "return_url": "" } };
  }
  /**
   * Sample request for datasetCreateStore
   * @returns {apiDatasetCreateStoreReq}
   */
  datasetCreateStore() {
    return { "params": { "dataset": "" }, "payload": { "store": { "id": "", "name": "", "solution_domains": [""] } } };
  }
  /**
   * Sample request for datasetDatasetSolutions
   * @returns {apiDatasetDatasetSolutionsReq}
   */
  datasetDatasetSolutions() {
    return { "params": { "dataset": "" } };
  }
  /**
   * Sample request for datasetDomainGet
   * @returns {apiDatasetDomainGetReq}
   */
  datasetDomainGet() {
    return { "params": { "dataset": "" }, "query": { "store_id": "" } };
  }
  /**
   * Sample request for datasetGetSubscription
   * @returns {apiDatasetGetSubscriptionReq}
   */
  datasetGetSubscription() {
    return { "params": { "dataset": "", "solution": "" } };
  }
  /**
   * Sample request for datasetListDatasets
   * @returns {apiDatasetListDatasetsReq}
   */
  datasetListDatasets() {
    return { "params": { "userId": "" } };
  }
  /**
   * Sample request for datasetListPayments
   * @returns {apiDatasetListPaymentsReq}
   */
  datasetListPayments() {
    return { "params": { "dataset": "" } };
  }
  /**
   * Sample request for datasetListPlans
   * @returns {apiDatasetListPlansReq}
   */
  datasetListPlans() {
    return { "params": { "solution": "" } };
  }
  /**
   * Sample request for datasetListStores
   * @returns {apiDatasetListStoresReq}
   */
  datasetListStores() {
    return { "params": { "dataset": "" } };
  }
  /**
   * Sample request for datasetModelGet
   * @returns {apiDatasetModelGetReq}
   */
  datasetModelGet() {
    return { "params": { "dataset": "", "model_name": "" }, "payload": { "model_partitions": { "key": "" }, "model_version": "" } };
  }
  /**
   * Sample request for datasetResultLastBatchSummary
   * @returns {apiDatasetResultLastBatchSummaryReq}
   */
  datasetResultLastBatchSummary() {
    return { "params": { "dataset": "" }, "query": { "store_id": "", "table": "" } };
  }
  /**
   * Sample request for datasetResultRelevanceFashionCatalog
   * @returns {apiDatasetResultRelevanceFashionCatalogReq}
   */
  datasetResultRelevanceFashionCatalog() {
    return { "params": { "dataset": "" }, "query": { "store_id": "" } };
  }
  /**
   * Sample request for datasetSignedUrl
   * @returns {apiDatasetSignedUrlReq}
   */
  datasetSignedUrl() {
    return { "params": { "dataset": "" }, "payload": { "paths": [{ "method": "", "path": "" }] } };
  }
  /**
   * Sample request for datasetStoreDisplayCreate
   * @returns {apiDatasetStoreDisplayCreateReq}
   */
  datasetStoreDisplayCreate() {
    return { "params": { "dataset": "" }, "payload": { "display": { "id": "", "name": "" }, "store_id": "" } };
  }
  /**
   * Sample request for datasetStoreDisplayList
   * @returns {apiDatasetStoreDisplayListReq}
   */
  datasetStoreDisplayList() {
    return { "params": { "dataset": "" }, "query": { "store_id": "" } };
  }
  /**
   * Sample request for datasetStripeCheckout
   * @returns {apiDatasetStripeCheckoutReq}
   */
  datasetStripeCheckout() {
    return { "payload": { "campaign_state": "", "cancel_url": "", "dataset_name": "", "document": "", "payment_email": "", "payment_phone": "", "plan": "", "success_url": "", "user_exchange_callback_url": "" } };
  }
  /**
   * Sample request for datasetTableGet
   * @returns {apiDatasetTableGetReq}
   */
  datasetTableGet() {
    return { "params": { "dataset": "", "path": "" } };
  }
  /**
   * Sample request for datasetTableList
   * @returns {apiDatasetTableListReq}
   */
  datasetTableList() {
    return { "params": { "dataset": "" }, "query": { "from_cursor": "", "limit": 0, "path": "", "recursive": false, "sign_method": "", "stat": false } };
  }
  /**
   * Sample request for datasetUpdatePaymentAutoRenew
   * @returns {apiDatasetUpdatePaymentAutoRenewReq}
   */
  datasetUpdatePaymentAutoRenew() {
    return { "params": { "dataset": "", "solution": "" }, "payload": { "auto_renew": false } };
  }
  /**
   * Sample request for datasetUpdateSubscriptionPlan
   * @returns {apiDatasetUpdateSubscriptionPlanReq}
   */
  datasetUpdateSubscriptionPlan() {
    return { "params": { "dataset": "", "solution": "" }, "payload": { "plan": "" } };
  }
  /**
   * Sample request for ingestEventRelevanceFashionCatalog
   * @returns {apiIngestEventRelevanceFashionCatalogReq}
   */
  ingestEventRelevanceFashionCatalog() {
    return { "params": { "dataset": "" }, "payload": { "id": "", "inactive": false, "product_id": "", "sku_ds": "", "sku_id": "", "store_id": "" } };
  }
  /**
   * Sample request for ingestEventRelevanceFashionEvent
   * @returns {apiIngestEventRelevanceFashionEventReq}
   */
  ingestEventRelevanceFashionEvent() {
    return { "params": { "dataset": "" }, "payload": { "add_to_cart": { "price": 0, "sku_id": "" }, "click": { "price": 0, "sku_id": "" }, "created_at": "", "display_id": "", "id": "", "purchase": { "order_id": "", "skus": [{ "qtty": 0, "sku_id": "", "unit_price": 0 }] }, "recraw": { "model_id": "", "model_version": "", "payload": "", "rec_id": "" }, "recshow": { "model_id": "", "model_version": "", "payload": "", "rec_id": "" }, "remove_from_cart": { "price": 0, "sku_id": "" }, "search": { "text": "" }, "session_id": "", "store_id": "", "user_id": "" } };
  }
  /**
   * Sample request for ingestGetUrl
   * @returns {apiIngestGetUrlReq}
   */
  ingestGetUrl() {
    return { "params": { "dataset": "" }, "payload": { "amount": 0, "partitions": { "key": "" }, "table": "" } };
  }
  /**
   * Sample request for ingestLastBatchSummary
   * @returns {apiIngestLastBatchSummaryReq}
   */
  ingestLastBatchSummary() {
    return { "params": { "dataset": "" }, "query": { "store_id": "", "table": "" } };
  }
  /**
   * Sample request for ingestStreamRelevanceFashionCatalog
   * @returns {apiIngestStreamRelevanceFashionCatalogReq}
   */
  ingestStreamRelevanceFashionCatalog() {
    return { "params": { "dataset": "" }, "payload": { "data": [{ "id": "", "inactive": false, "product_id": "", "sku_ds": "", "sku_id": "", "store_id": "" }] } };
  }
  /**
   * Sample request for ingestStreamRelevanceFashionEvent
   * @returns {apiIngestStreamRelevanceFashionEventReq}
   */
  ingestStreamRelevanceFashionEvent() {
    return { "params": { "dataset": "" }, "payload": { "data": [{ "add_to_cart": { "price": 0, "sku_id": "" }, "click": { "price": 0, "sku_id": "" }, "created_at": "", "display_id": "", "id": "", "purchase": { "order_id": "", "skus": [{ "qtty": 0, "sku_id": "", "unit_price": 0 }] }, "recraw": { "model_id": "", "model_version": "", "payload": "", "rec_id": "" }, "recshow": { "model_id": "", "model_version": "", "payload": "", "rec_id": "" }, "remove_from_cart": { "price": 0, "sku_id": "" }, "search": { "text": "" }, "session_id": "", "store_id": "", "user_id": "" }] } };
  }
  /**
   * Sample request for pipeGet
   * @returns {apiPipeGetReq}
   */
  pipeGet() {
    return { "params": { "dataset": "", "id": "" } };
  }
  /**
   * Sample request for pipeList
   * @returns {apiPipeListReq}
   */
  pipeList() {
    return { "params": { "dataset": "" }, "query": { "cursor": "", "limit": 0, "name": "", "solution_domain": "", "status": "" } };
  }
  /**
   * Sample request for pipeSchedulerActivateRelevanceFashionRelevanceFashionMain
   * @returns {apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq}
   */
  pipeSchedulerActivateRelevanceFashionRelevanceFashionMain() {
    return { "params": { "dataset": "" } };
  }
  /**
   * Sample request for pipeSchedulerDeactivateRelevanceFashionRelevanceFashionMain
   * @returns {apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq}
   */
  pipeSchedulerDeactivateRelevanceFashionRelevanceFashionMain() {
    return { "params": { "dataset": "" } };
  }
  /**
   * Sample request for pipeSchedulerList
   * @returns {apiPipeSchedulerListReq}
   */
  pipeSchedulerList() {
    return { "params": { "dataset": "" } };
  }
  /**
   * Sample request for pipeStartRelevanceFashionRelevanceFashionBatchIngest
   * @returns {apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq}
   */
  pipeStartRelevanceFashionRelevanceFashionBatchIngest() {
    return { "params": { "dataset": "" }, "payload": { "ingest_id": "", "table": "" } };
  }
  /**
   * Sample request for pipeStartRelevanceFashionRelevanceFashionMain
   * @returns {apiPipeStartRelevanceFashionRelevanceFashionMainReq}
   */
  pipeStartRelevanceFashionRelevanceFashionMain() {
    return { "params": { "dataset": "" } };
  }
  /**
   * Sample request for tfModelMetadata
   * @returns {apiTfModelMetadataReq}
   */
  tfModelMetadata() {
    return { "params": { "model_name": "", "version": "" } };
  }
  /**
   * Sample request for tfModelPredict
   * @returns {apiTfModelPredictReq}
   */
  tfModelPredict() {
    return { "params": { "dataset": "", "model_name": "", "version": "" }, "payload": { "inputs": "", "model_partitions": { "key": "" } } };
  }
  /**
   * Sample request for userAuthDeviceCode
   * @returns {apiUserAuthDeviceCodeReq}
   */
  userAuthDeviceCode() {
    return { "payload": { "app": "" } };
  }
  /**
   * Sample request for userAuthDeviceToken
   * @returns {apiUserAuthDeviceTokenReq}
   */
  userAuthDeviceToken() {
    return { "payload": { "device_code": "" } };
  }
  /**
   * Sample request for userAuthExchange
   * @returns {apiUserAuthExchangeReq}
   */
  userAuthExchange() {
    return { "payload": { "code": "", "code_verifier": "", "ext": "" } };
  }
  /**
   * Sample request for userAuthGoogle
   * @returns {apiUserAuthGoogleReq}
   */
  userAuthGoogle() {
    return { "payload": { "app": "", "code_challenge": "", "id_token": "" } };
  }
  /**
   * Sample request for userAuthLogout
   * @returns {apiUserAuthLogoutReq}
   */
  userAuthLogout() {
    return { "payload": { "refresh_token": "" } };
  }
  /**
   * Sample request for userAuthMe
   * @returns {apiUserAuthMeReq}
   */
  userAuthMe() {
    return { "headers": { "authorization": "" } };
  }
  /**
   * Sample request for userAuthPasswordReset
   * @returns {apiUserAuthPasswordResetReq}
   */
  userAuthPasswordReset() {
    return { "payload": { "email": "" } };
  }
  /**
   * Sample request for userAuthPasswordSignin
   * @returns {apiUserAuthPasswordSigninReq}
   */
  userAuthPasswordSignin() {
    return { "payload": { "app": "", "code_challenge": "", "email": "", "password": "" } };
  }
  /**
   * Sample request for userAuthPasswordSignup
   * @returns {apiUserAuthPasswordSignupReq}
   */
  userAuthPasswordSignup() {
    return { "payload": { "app": "", "code_challenge": "", "email": "", "password": "" } };
  }
  /**
   * Sample request for userAuthRefresh
   * @returns {apiUserAuthRefreshReq}
   */
  userAuthRefresh() {
    return { "payload": { "refresh_token": "" } };
  }
  /**
   * Sample request for userConfSettings
   * @returns {apiUserConfSettingsReq}
   */
  userConfSettings() {
    return {};
  }
  /**
   * Sample request for userDatasetTokenAccessAttenuate
   * @returns {apiUserDatasetTokenAccessAttenuateReq}
   */
  userDatasetTokenAccessAttenuate() {
    return { "headers": { "authorization": "" }, "payload": { "exp_seconds": 0, "newlabels": { "key": "" }, "subgrants": 0, "subsolution": "" } };
  }
  /**
   * Sample request for userDatasetTokenAccessCreate
   * @returns {apiUserDatasetTokenAccessCreateReq}
   */
  userDatasetTokenAccessCreate() {
    return { "headers": { "authorization": "" }, "params": { "dataset": "" }, "payload": { "client_pub_key": "", "exp_seconds": 0, "grants": 0, "labels": { "key": "" }, "solution": "" } };
  }
  /**
   * Sample request for userDatasetTokenRefresh
   * @returns {apiUserDatasetTokenRefreshReq}
   */
  userDatasetTokenRefresh() {
    return { "headers": { "x_i6_signature": "" }, "payload": { "dataset": "", "exp_seconds": 0, "newlabels": { "key": "" }, "subgrants": 0, "subsolution": "", "unbound": false } };
  }
  /**
   * Sample request for userDatasetTokenRefreshCreate
   * @returns {apiUserDatasetTokenRefreshCreateReq}
   */
  userDatasetTokenRefreshCreate() {
    return { "headers": { "authorization": "" }, "params": { "dataset": "" }, "payload": { "annotation": "", "exp_seconds": 0, "grants": 0, "labels": { "key": "" }, "solution": "" } };
  }
  /**
   * Sample request for userDatasetTokenRefreshDelete
   * @returns {apiUserDatasetTokenRefreshDeleteReq}
   */
  userDatasetTokenRefreshDelete() {
    return { "headers": { "authorization": "" }, "params": { "dataset": "", "jti": "" } };
  }
  /**
   * Sample request for userDatasetTokenRefreshList
   * @returns {apiUserDatasetTokenRefreshListReq}
   */
  userDatasetTokenRefreshList() {
    return { "headers": { "authorization": "" }, "params": { "dataset": "" } };
  }
  /**
   * Sample request for userTokenCheck
   * @returns {apiUserTokenCheckReq}
   */
  userTokenCheck() {
    return { "headers": { "authorization": "", "x_i6_signature": "" }, "payload": { "body": "", "method": "", "path": "", "query": "", "signature": "", "token": "" } };
  }
  /**
   * Sample request for sampleFraction
   * @returns {apiSampleFractionReq}
   */
  sampleFraction() {
    return { "headers": { "x_i6_trace_id": "" }, "params": { "denominator": 0, "numerator": 0 }, "payload": { "messages": [{ "message": "" }], "reason": "" }, "query": { "precision": 0, "smsg": { "message": "" } } };
  }
}
class Apis {
  /**
   * Constructs an Apis client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new ApiSamples());
    this.dataset = _wrapCallable(new DatasetApis(services));
    this.ingest = _wrapCallable(new IngestApis(services));
    this.pipe = _wrapCallable(new PipeApis(services));
    this.tf = _wrapCallable(new TfApis(services));
    this.user = _wrapCallable(new UserApis(services));
  }
  /**
   * Create Customer Portal
   * 
   * Creates a customer portal session for managing subscription and billing.
   * 
   * @param {apiDatasetCreateCustomerPortalReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetCreateCustomerPortalResp>>}
   */
  async datasetCreateCustomerPortal(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/portal`,
      json: req.payload,
      opts
    });
  }
  /**
   * Create Store
   * 
   * Registers a new store in a dataset.
   * 
   * @param {apiDatasetCreateStoreReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetCreateStoreResp>>}
   */
  async datasetCreateStore(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/store/create`,
      json: req.payload,
      opts
    });
  }
  /**
   * List Active Dataset Solutions
   * 
   * Lists all active solution domains enabled for a dataset.
   * 
   * @param {apiDatasetDatasetSolutionsReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetDatasetSolutionsResp>>}
   */
  async datasetDatasetSolutions(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/solutions`,
      opts
    });
  }
  /**
   * Get Store Solution Domain
   * 
   * Retrieves the solution domain for a store within a dataset.
   * 
   * @param {apiDatasetDomainGetReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetDomainGetResp>>}
   */
  async datasetDomainGet(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/store/solution-domain`,
      query: req.query,
      opts
    });
  }
  /**
   * Get Subscription
   * 
   * Gets the plan and status of the Stripe subscription for a dataset solution.
   * 
   * @param {apiDatasetGetSubscriptionReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetGetSubscriptionResp>>}
   */
  async datasetGetSubscription(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/solution/${encodeURIComponent(String(req.params.solution))}/subscription`,
      opts
    });
  }
  /**
   * List Datasets
   * 
   * Lists all datasets available to the user.
   * 
   * @param {apiDatasetListDatasetsReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListDatasetsResp>>}
   */
  async datasetListDatasets(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "user",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/user-id/${encodeURIComponent(String(req.params.userId))}/datasets`,
      opts
    });
  }
  /**
   * List Payments
   * 
   * Lists all Stripe payment records for a dataset.
   * 
   * @param {apiDatasetListPaymentsReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListPaymentsResp>>}
   */
  async datasetListPayments(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/payments`,
      opts
    });
  }
  /**
   * List Subscription Plans
   * 
   * Lists all available subscription pricing plans for a solution product.
   * 
   * @param {apiDatasetListPlansReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListPlansResp>>}
   */
  async datasetListPlans(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "user",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/solution/${encodeURIComponent(String(req.params.solution))}/plans`,
      opts
    });
  }
  /**
   * List Stores
   * 
   * Lists all stores configured for a dataset.
   * 
   * @param {apiDatasetListStoresReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListStoresResp>>}
   */
  async datasetListStores(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/store/list`,
      opts
    });
  }
  /**
   * Get Model Signed URLs
   * 
   * Generates presigned URLs for accessing model files in the specified dataset.
   * 
   * @param {apiDatasetModelGetReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetModelGetResp>>}
   */
  async datasetModelGet(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/model-signed-get/${encodeURIComponent(String(req.params.model_name))}`,
      json: req.payload,
      opts
    });
  }
  /**
   * Load Last Batch Summary Result
   * 
   * Load a table file from the datalake as JSON and return it.
   * 
   * @param {apiDatasetResultLastBatchSummaryReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetResultLastBatchSummaryResp>>}
   */
  async datasetResultLastBatchSummary(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/results/last-batch-summary`,
      query: req.query,
      opts
    });
  }
  /**
   * Load Relevance Fashion Catalog Result
   * 
   * Load a table file from the datalake as JSON and return it.
   * 
   * @param {apiDatasetResultRelevanceFashionCatalogReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetResultRelevanceFashionCatalogResp>>}
   */
  async datasetResultRelevanceFashionCatalog(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/results/relevance-fashion-catalog`,
      query: req.query,
      opts
    });
  }
  /**
   * Generate Signed URLs
   * 
   * Generates pre-signed storage URLs for dataset lake table paths.
   * 
   * @param {apiDatasetSignedUrlReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetSignedUrlResp>>}
   */
  async datasetSignedUrl(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/signed-url`,
      json: req.payload,
      opts
    });
  }
  /**
   * Create Store Display
   * 
   * Creates or updates a store display configuration.
   * 
   * @param {apiDatasetStoreDisplayCreateReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayCreateResp>>}
   */
  async datasetStoreDisplayCreate(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/store/display/create`,
      json: req.payload,
      opts
    });
  }
  /**
   * List Store Displays
   * 
   * Lists displays configured for a store in a dataset.
   * 
   * @param {apiDatasetStoreDisplayListReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayListResp>>}
   */
  async datasetStoreDisplayList(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/store/display/list`,
      query: req.query,
      opts
    });
  }
  /**
   * Create Stripe Checkout
   * 
   * Creates a Stripe checkout session for a subscription and returns its ID and URL.
   * 
   * @param {apiDatasetStripeCheckoutReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStripeCheckoutResp>>}
   */
  async datasetStripeCheckout(req, opts) {
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/stripe/checkout`,
      json: req.payload,
      opts
    });
  }
  /**
   * Get Dataset Table File
   * 
   * Get table file by redirecting to its signed URL.
   * 
   * @param {apiDatasetTableGetReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetTableGetResp>>}
   */
  async datasetTableGet(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/table-file/{path...}`,
      opts
    });
  }
  /**
   * List Dataset Tables
   * 
   * Lists files and tables in the specified dataset.
   * 
   * @param {apiDatasetTableListReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetTableListResp>>}
   */
  async datasetTableList(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/table-list`,
      query: req.query,
      opts
    });
  }
  /**
   * Update Payment Auto-Renew
   * 
   * Updates the auto-renewal status for a dataset subscription solution.
   * 
   * @param {apiDatasetUpdatePaymentAutoRenewReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetUpdatePaymentAutoRenewResp>>}
   */
  async datasetUpdatePaymentAutoRenew(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/solution/${encodeURIComponent(String(req.params.solution))}/payment/autorenew`,
      json: req.payload,
      opts
    });
  }
  /**
   * Update Subscription Plan
   * 
   * Updates the plan (price) of the Stripe subscription for a dataset product/solution.
   * 
   * @param {apiDatasetUpdateSubscriptionPlanReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetUpdateSubscriptionPlanResp>>}
   */
  async datasetUpdateSubscriptionPlan(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/solution/${encodeURIComponent(String(req.params.solution))}/subscription/plan`,
      json: req.payload,
      opts
    });
  }
  /**
   * Ingest Relevance Fashion Catalog Event
   * 
   * Ingests catalog item data into the dataset catalog table.
   * 
   * @param {apiIngestEventRelevanceFashionCatalogReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestEventRelevanceFashionCatalogResp>>}
   */
  async ingestEventRelevanceFashionCatalog(req, opts) {
    opts = opts || {};
    opts.labels = {
      "sinkable": "true",
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String(req.params.dataset))}/event/relevance-fashion-catalog/text.txt`,
      json: req.payload,
      opts,
      sinkable: true
    });
  }
  /**
   * Ingest Relevance Fashion Event
   * 
   * Ingests telemetry event data into the dataset event table.
   * 
   * @param {apiIngestEventRelevanceFashionEventReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestEventRelevanceFashionEventResp>>}
   */
  async ingestEventRelevanceFashionEvent(req, opts) {
    opts = opts || {};
    opts.labels = {
      "sinkable": "true",
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String(req.params.dataset))}/event/relevance-fashion-event/text.txt`,
      json: req.payload,
      opts,
      sinkable: true
    });
  }
  /**
   * Get Ingestion Upload URLs
   * 
   * Generates presigned PUT URLs and an ingestion token for uploading files into a target dataset table and partitions.
   * 
   * @param {apiIngestGetUrlReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestGetUrlResp>>}
   */
  async ingestGetUrl(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String(req.params.dataset))}/get-url`,
      json: req.payload,
      opts
    });
  }
  /**
   * Get Last Successful Ingestion Data Summary
   * 
   * Returns the date of ingestion, rows count and distinct and null columns count.
   * 
   * @param {apiIngestLastBatchSummaryReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestLastBatchSummaryResp>>}
   */
  async ingestLastBatchSummary(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String(req.params.dataset))}/last-batch`,
      query: req.query,
      opts
    });
  }
  /**
   * Ingest Relevance Fashion Catalog Stream
   * 
   * Ingests a batch of catalog items into the dataset catalog table.
   * 
   * @param {apiIngestStreamRelevanceFashionCatalogReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionCatalogResp>>}
   */
  async ingestStreamRelevanceFashionCatalog(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String(req.params.dataset))}/stream/relevance-fashion-catalog`,
      json: req.payload,
      opts
    });
  }
  /**
   * Ingest Relevance Fashion Event Stream
   * 
   * Ingests a batch of telemetry events into the dataset event table.
   * 
   * @param {apiIngestStreamRelevanceFashionEventReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionEventResp>>}
   */
  async ingestStreamRelevanceFashionEvent(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String(req.params.dataset))}/stream/relevance-fashion-event`,
      json: req.payload,
      opts
    });
  }
  /**
   * Get Pipeline
   * 
   * Gets a pipeline of a dataset by its id.
   * 
   * @param {apiPipeGetReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeGetResp>>}
   */
  async pipeGet(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/id/${encodeURIComponent(String(req.params.id))}`,
      opts
    });
  }
  /**
   * List Pipelines
   * 
   * Lists the pipelines of a dataset, optionally filtered, with cursor pagination.
   * 
   * @param {apiPipeListReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeListResp>>}
   */
  async pipeList(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/list`,
      query: req.query,
      opts
    });
  }
  /**
   * Activate Relevance Fashion Main Pipeline Scheduler
   * 
   * Activates a scheduler for the relevance fashion main pipeline on a dataset.
   * 
   * @param {apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainResp>>}
   */
  async pipeSchedulerActivateRelevanceFashionRelevanceFashionMain(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/scheduler/activate/relevance-fashion/relevance-fashion-main`,
      opts
    });
  }
  /**
   * Deactivate Relevance Fashion Main Pipeline Scheduler
   * 
   * Deactivates a scheduler for the relevance fashion main pipeline on a dataset.
   * 
   * @param {apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp>>}
   */
  async pipeSchedulerDeactivateRelevanceFashionRelevanceFashionMain(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/scheduler/deactivate/relevance-fashion/relevance-fashion-main`,
      opts
    });
  }
  /**
   * List Pipeline Schedulers
   * 
   * Lists all pipeline schedulers configured for a dataset.
   * 
   * @param {apiPipeSchedulerListReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerListResp>>}
   */
  async pipeSchedulerList(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/scheduler/list`,
      opts
    });
  }
  /**
   * Start Batch Ingestion Pipeline
   * 
   * Starts a batch ingestion pipeline on a dataset with the given params and returns its id.
   * 
   * @param {apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeStartRelevanceFashionRelevanceFashionBatchIngestResp>>}
   */
  async pipeStartRelevanceFashionRelevanceFashionBatchIngest(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/start/relevance_fashion/relevance-fashion-batch-ingest`,
      json: req.payload,
      opts
    });
  }
  /**
   * Start Main Pipeline
   * 
   * Starts the main relevance fashion pipeline on a dataset and returns its id.
   * 
   * @param {apiPipeStartRelevanceFashionRelevanceFashionMainReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeStartRelevanceFashionRelevanceFashionMainResp>>}
   */
  async pipeStartRelevanceFashionRelevanceFashionMain(req, opts) {
    opts = opts || {};
    opts.labels = {
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/start/relevance_fashion/relevance-fashion-main`,
      opts
    });
  }
  /**
   * Get Model Metadata
   * 
   * Gets the input and output tensors of a model version.
   * 
   * @param {apiTfModelMetadataReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfModelMetadataResp>>}
   */
  async tfModelMetadata(req, opts) {
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/model/metadata/${encodeURIComponent(String(req.params.model_name))}/${encodeURIComponent(String(req.params.version))}`,
      opts
    });
  }
  /**
   * Model Predict
   * 
   * Runs a prediction of a dataset model version on the inference service (tfinfer), sending the model inputs and the model partitions and returning the model outputs.
   * 
   * @param {apiTfModelPredictReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfModelPredictResp>>}
   */
  async tfModelPredict(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "tfinfer",
      "token_types": "dataset",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["tfinfer"] || ""}/api/model/dataset/${encodeURIComponent(String(req.params.dataset))}/${encodeURIComponent(String(req.params.model_name))}/${encodeURIComponent(String(req.params.version))}/predict`,
      json: req.payload,
      opts
    });
  }
  /**
   * Device Authorization Code Initiation
   * 
   * Initiates an RFC 8628 device authorization flow for CLI and remote headless SSH sessions.
   * 
   * @param {apiUserAuthDeviceCodeReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceCodeResp>>}
   */
  async userAuthDeviceCode(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/device/code`,
      json: req.payload,
      opts
    });
  }
  /**
   * Device Token Polling & Exchange
   * 
   * Polled by CLI clients to check status and exchange an authorized device code for active user tokens.
   * 
   * @param {apiUserAuthDeviceTokenReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceTokenResp>>}
   */
  async userAuthDeviceToken(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/device/token`,
      json: req.payload,
      opts
    });
  }
  /**
   * OAuth 2.0 PKCE Code Exchange
   * 
   * Exchanges an authorization code and PKCE code_verifier for authenticated user tokens.
   * 
   * @param {apiUserAuthExchangeReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthExchangeResp>>}
   */
  async userAuthExchange(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/exchange`,
      json: req.payload,
      opts
    });
  }
  /**
   * Google One-Tap / ID Token Sign-In
   * 
   * Authenticates a user via verified Google ID token / GIS One-Tap credentials.
   * 
   * @param {apiUserAuthGoogleReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthGoogleResp>>}
   */
  async userAuthGoogle(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/google`,
      json: req.payload,
      opts
    });
  }
  /**
   * User Logout
   * 
   * Revokes an active human user refresh token and terminates session.
   * 
   * @param {apiUserAuthLogoutReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthLogoutResp>>}
   */
  async userAuthLogout(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/logout`,
      json: req.payload,
      opts
    });
  }
  /**
   * Current User Profile
   * 
   * Retrieves current authenticated user identity profile metadata.
   * 
   * @param {apiUserAuthMeReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthMeResp>>}
   */
  async userAuthMe(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/me`,
      headers: req.headers,
      opts
    });
  }
  /**
   * Password Reset Initiation
   * 
   * Initiates an out-of-band password reset email delivery.
   * 
   * @param {apiUserAuthPasswordResetReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordResetResp>>}
   */
  async userAuthPasswordReset(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/password/reset`,
      json: req.payload,
      opts
    });
  }
  /**
   * Email/Password Sign-In
   * 
   * Authenticates a user via email and password credentials.
   * 
   * @param {apiUserAuthPasswordSigninReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSigninResp>>}
   */
  async userAuthPasswordSignin(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/signin/password`,
      json: req.payload,
      opts
    });
  }
  /**
   * Email/Password Registration
   * 
   * Registers a new user account with email and password credentials.
   * 
   * @param {apiUserAuthPasswordSignupReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSignupResp>>}
   */
  async userAuthPasswordSignup(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/signup/password`,
      json: req.payload,
      opts
    });
  }
  /**
   * Human User Session Refresh
   * 
   * Exchanges a human user refresh token for fresh access and rotated refresh tokens.
   * 
   * @param {apiUserAuthRefreshReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthRefreshResp>>}
   */
  async userAuthRefresh(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/refresh-user`,
      json: req.payload,
      opts
    });
  }
  /**
   * Public Settings Discovery
   * 
   * Retrieves public operational policies and token expiration parameters.
   * 
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserConfSettingsResp>>}
   */
  async userConfSettings(opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/conf/settings.json`,
      opts
    });
  }
  /**
   * Attenuate Dataset Access Token
   * 
   * Derives an in-flight attenuated child access token with dropped privileges from an active access token.
   * 
   * @param {apiUserDatasetTokenAccessAttenuateReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessAttenuateResp>>}
   */
  async userDatasetTokenAccessAttenuate(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/attenuate`,
      headers: req.headers,
      json: req.payload,
      opts
    });
  }
  /**
   * Create Dataset Access Token
   * 
   * Mints a short-lived dataset access token for an authenticated user.
   * 
   * @param {apiUserDatasetTokenAccessCreateReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessCreateResp>>}
   */
  async userDatasetTokenAccessCreate(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/dataset-access-token/${encodeURIComponent(String(req.params.dataset))}`,
      headers: req.headers,
      json: req.payload,
      opts
    });
  }
  /**
   * Refresh Dataset Access Token
   * 
   * Refreshes and attenuates a dataset access token using an Ed25519 signature assertion.
   * 
   * @param {apiUserDatasetTokenRefreshReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshResp>>}
   */
  async userDatasetTokenRefresh(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/refresh-dataset`,
      headers: req.headers,
      json: req.payload,
      opts
    });
  }
  /**
   * Provision Dataset Refresh Token
   * 
   * Provisions a long-lived machine dataset refresh token.
   * 
   * @param {apiUserDatasetTokenRefreshCreateReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshCreateResp>>}
   */
  async userDatasetTokenRefreshCreate(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/dataset-refresh-token/${encodeURIComponent(String(req.params.dataset))}`,
      headers: req.headers,
      json: req.payload,
      opts
    });
  }
  /**
   * Revoke Dataset Refresh Token
   * 
   * Instantly revokes a machine dataset refresh token by JTI.
   * 
   * @param {apiUserDatasetTokenRefreshDeleteReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshDeleteResp>>}
   */
  async userDatasetTokenRefreshDelete(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "DELETE",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/dataset-refresh-token/${encodeURIComponent(String(req.params.dataset))}/jti/${encodeURIComponent(String(req.params.jti))}`,
      headers: req.headers,
      opts
    });
  }
  /**
   * List Dataset Refresh Tokens
   * 
   * Lists all active machine refresh tokens provisioned for a dataset.
   * 
   * @param {apiUserDatasetTokenRefreshListReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshListResp>>}
   */
  async userDatasetTokenRefreshList(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "GET",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/dataset-refresh-token/${encodeURIComponent(String(req.params.dataset))}`,
      headers: req.headers,
      opts
    });
  }
  /**
   * Universal Token & Signature Diagnostics
   * 
   * Auto-detects, validates, and diagnoses any credential supported by authz.Filter without state side-effects.
   * 
   * @param {apiUserTokenCheckReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserTokenCheckResp>>}
   */
  async userTokenCheck(req, opts) {
    opts = opts || {};
    opts.labels = {
      "servname": "userz",
      ...opts.labels || {}
    };
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/token/check`,
      headers: req.headers,
      json: req.payload,
      opts
    });
  }
  /**
   * Sample Fraction
   * 
   * Sample API that performs a fraction operation
   * 
   * @param {apiSampleFractionReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<import("../invoker/invoker.js").Resp<apiSampleFractionResp>>}
   */
  async sampleFraction(req, opts) {
    return this._services.invoker().invokeResult({
      method: "POST",
      url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/gox/routez/sample/fraction/${encodeURIComponent(String(req.params.numerator))}/${encodeURIComponent(String(req.params.denominator))}`,
      query: req.query,
      headers: req.headers,
      json: req.payload,
      opts
    });
  }
}
export { Apis, ApiSamples, DatasetApis, DatasetApiSamples, IngestApis, IngestApiSamples, PipeApis, PipeApiSamples, TfApis, TfApiSamples, UserApis, UserApiSamples };
class AuthFuncSamples {
  /**
   * Sample request for meV1
   * @returns {sdkFuncAuthMeReq}
   */
  meV1() {
    return { "input": { "access_token": "" } };
  }
  /**
   * Sample request for signInV1
   * @returns {sdkFuncAuthSignInReq}
   */
  signInV1() {
    return { "input": { "app": "", "email": "", "password": "" } };
  }
  /**
   * Sample request for signOutV1
   * @returns {sdkFuncAuthSignOutReq}
   */
  signOutV1() {
    return { "input": { "refresh_token": "" } };
  }
  /**
   * Sample request for signUpV1
   * @returns {sdkFuncAuthSignUpReq}
   */
  signUpV1() {
    return { "input": { "app": "", "email": "", "password": "" } };
  }
}
class AuthFuncs {
  /**
   * Constructs a AuthFuncs client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new AuthFuncSamples());
  }
  /**
   * Auth Me
   * 
   * Retrieves authenticated user profile metadata and identity information.
   * 
   * @param {sdkFuncAuthMeReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncAuthMeOutput>}
   */
  async meV1(req, opts) {
    const auth = this._services.auth();
    return await auth.me();
  }
  /**
   * Auth Sign In
   * 
   * Authenticates a user with email and password via PKCE and caches credentials.
   * 
   * @param {sdkFuncAuthSignInReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncAuthSignInOutput>}
   */
  async signInV1(req, opts) {
    const auth = this._services.auth();
    return await auth.signIn(req?.input?.email || "", req?.input?.password || "");
  }
  /**
   * Auth Sign Out
   * 
   * Revokes active user session on the server and removes stored credentials.
   * 
   * @param {sdkFuncAuthSignOutReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncAuthSignOutOutput>}
   */
  async signOutV1(req, opts) {
    const auth = this._services.auth();
    return await auth.signOut();
  }
  /**
   * Auth Sign Up
   * 
   * Registers a new user account with email and password credentials.
   * 
   * @param {sdkFuncAuthSignUpReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncAuthSignUpOutput>}
   */
  async signUpV1(req, opts) {
    const auth = this._services.auth();
    return await auth.signUp(req?.input?.email || "", req?.input?.password || "");
  }
}
class DashFuncSamples {
  /**
   * Sample request for queryV1
   * @returns {sdkFuncDashQueryReq}
   */
  queryV1() {
    return { "input": { "dash_name": "", "dataset": "", "params": { "key": "" } }, "partitions": { "partitions": { "key": "" }, "store_id": "" } };
  }
}
class DashFuncs {
  /**
   * Constructs a DashFuncs client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new DashFuncSamples());
  }
  /**
   * Dash Query
   * 
   * Executes pre-aggregated analytical SQL queries against local SQLite dashboard bundles.
   * 
   * @param {sdkFuncDashQueryReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncDashQueryOutput>}
   */
  async queryV1(req, opts) {
    const dash = this._services.dash();
    return await dash.query({
      dataset: req?.input?.dataset,
      dashName: req?.input?.dash_name || "dash-query",
      partitions: {
        version: "v1",
        ...req?.partitions || {}
      },
      serviceOptions: opts
    });
  }
}
class InferFuncSamples {
  /**
   * Sample request for metadataV1
   * @returns {sdkFuncInferMetadataReq}
   */
  metadataV1() {
    return { "input": { "dataset": "", "model_name": "" }, "partitions": { "version": "" } };
  }
  /**
   * Sample request for runV1
   * @returns {sdkFuncInferRunReq}
   */
  runV1() {
    return { "input": { "dataset": "", "limit": 0, "model_name": "", "params": { "key": "" }, "session_id": "", "user_id": "" }, "partitions": { "store_id": "", "version": "" } };
  }
}
class InferFuncs {
  /**
   * Constructs a InferFuncs client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new InferFuncSamples());
  }
  /**
   * Infer Metadata
   * 
   * Inspects tensor signatures and input/output shapes of registered ML models.
   * 
   * @param {sdkFuncInferMetadataReq} req
   * @param {(req: sdkFuncInferMetadataReq, results: sdkFuncInferMetadataOutput) => Promise<sdkFuncInferMetadataSelected>} [selectResults] - picks which of the recommended skus are shown and may attach your own data to each in enriched; default: for each result, in order, the first sku not in req.input.skus (the cart) and not already picked, with the rating of that result; no duplicates, and results with no such sku are skipped
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncInferMetadataSelected>}
   */
  async metadataV1(req, selectResults, opts) {
    const infer = this._services.infer();
    return await infer.metadata(req?.input?.model_name, req?.partitions?.version || "v1");
  }
  /**
   * Infer Run
   * 
   * Executes model scoring pipeline against local SQLite models.
   * 
   * @param {sdkFuncInferRunReq} req
   * @param {(req: sdkFuncInferRunReq, results: sdkFuncInferRunOutput) => Promise<sdkFuncInferRunSelected>} [selectResults] - picks which of the recommended skus are shown and may attach your own data to each in enriched; default: for each result, in order, the first sku not in req.input.skus (the cart) and not already picked, with the rating of that result; no duplicates, and results with no such sku are skipped
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncInferRunSelected>}
   */
  async runV1(req, selectResults, opts) {
    const infer = this._services.infer();
    const partitions = {
      version: "v1",
      ...req?.partitions || {}
    };
    const results = await infer.run({
      dataset: req.input.dataset,
      modelName: req?.input?.model_name || "infer-run",
      params: req.input,
      partitions,
      sessionId: req.input?.session_id,
      userId: req.input?.user_id,
      eventApi: "IngestzEventRelevanceFashionEvent",
      serviceOptions: opts
    });
    return results;
  }
}
class IngestFuncSamples {
  /**
   * Sample request for uploadV1
   * @returns {sdkFuncIngestUploadReq}
   */
  uploadV1() {
    return { "input": { "dataset": "", "file": "", "records": [""], "table": "" }, "partitions": { "partitions": { "key": "" } } };
  }
}
class IngestFuncs {
  /**
   * Constructs a IngestFuncs client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new IngestFuncSamples());
  }
  /**
   * Ingest Upload
   * 
   * Streams records or NDJSON files into the platform data lake.
   * 
   * @param {sdkFuncIngestUploadReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncIngestUploadOutput>}
   */
  async uploadV1(req, opts) {
    const ingest = this._services.ingest();
    return await ingest.upload(req?.input || {});
  }
}
class RelevanceFuncSamples {
  /**
   * Sample request for fashionDashAttachedRevenueV1
   * @returns {sdkFuncRelevanceFashionDashAttachedRevenueReq}
   */
  fashionDashAttachedRevenueV1() {
    return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
  }
  /**
   * Sample request for fashionDashCoverageV1
   * @returns {sdkFuncRelevanceFashionDashCoverageReq}
   */
  fashionDashCoverageV1() {
    return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
  }
  /**
   * Sample request for fashionDashDisplayMetricsStatusV1
   * @returns {sdkFuncRelevanceFashionDashDisplayMetricsStatusReq}
   */
  fashionDashDisplayMetricsStatusV1() {
    return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
  }
  /**
   * Sample request for fashionDashFunnelV1
   * @returns {sdkFuncRelevanceFashionDashFunnelReq}
   */
  fashionDashFunnelV1() {
    return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
  }
  /**
   * Sample request for fashionDashImpactedMetricsByShowcaseCategoryV1
   * @returns {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq}
   */
  fashionDashImpactedMetricsByShowcaseCategoryV1() {
    return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
  }
  /**
   * Sample request for fashionDashImpactedMetricsBySkuV1
   * @returns {sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq}
   */
  fashionDashImpactedMetricsBySkuV1() {
    return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
  }
  /**
   * Sample request for fashionDashListShowcaseCategoriesV1
   * @returns {sdkFuncRelevanceFashionDashListShowcaseCategoriesReq}
   */
  fashionDashListShowcaseCategoriesV1() {
    return { "input": { "dataset": "" }, "partitions": { "store_id": "" } };
  }
  /**
   * Sample request for fashionFbtV1
   * @returns {sdkFuncRelevanceFashionFbtReq}
   */
  fashionFbtV1() {
    return { "input": { "dataset": "", "session_id": "", "skus": [{ "sku_id": "" }], "user_id": "" }, "partitions": { "store_id": "" } };
  }
}
class RelevanceFuncs {
  /**
   * Constructs a RelevanceFuncs client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new RelevanceFuncSamples());
  }
  /**
   * Get Attached Revenue
   * 
   * Gets the revenue attached to recommendations for a store and period.
   * 
   * @param {sdkFuncRelevanceFashionDashAttachedRevenueReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashAttachedRevenueOutput>}
   */
  async fashionDashAttachedRevenueV1(req, opts) {
    const dash = this._services.dash();
    return await dash.query({
      dataset: req?.input?.dataset,
      dashName: "relevance-fashion-dash-attached-revenue",
      table: "results.relevance-fashion-store-dash",
      partitions: {
        version: "v1",
        ...req?.partitions || {}
      },
      serviceOptions: opts
    });
  }
  /**
   * Get Coverage
   * 
   * Gets the recommendation coverage of the catalog for a store and period.
   * 
   * @param {sdkFuncRelevanceFashionDashCoverageReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashCoverageOutput>}
   */
  async fashionDashCoverageV1(req, opts) {
    const dash = this._services.dash();
    return await dash.query({
      dataset: req?.input?.dataset,
      dashName: "relevance-fashion-dash-coverage",
      table: "results.relevance-fashion-store-dash",
      partitions: {
        version: "v1",
        ...req?.partitions || {}
      },
      serviceOptions: opts
    });
  }
  /**
   * Get Display Metrics Status
   * 
   * Gets recommendation metrics, revenue, session counts, and uplift status by display for a store and period.
   * 
   * @param {sdkFuncRelevanceFashionDashDisplayMetricsStatusReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput>}
   */
  async fashionDashDisplayMetricsStatusV1(req, opts) {
    const dash = this._services.dash();
    return await dash.query({
      dataset: req?.input?.dataset,
      dashName: "relevance-fashion-dash-display-metrics-status",
      table: "results.relevance-fashion-store-dash",
      partitions: {
        version: "v1",
        ...req?.partitions || {}
      },
      serviceOptions: opts
    });
  }
  /**
   * Get Funnel
   * 
   * Gets the event counts of the recommendation funnel for a store and period.
   * 
   * @param {sdkFuncRelevanceFashionDashFunnelReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashFunnelOutput>}
   */
  async fashionDashFunnelV1(req, opts) {
    const dash = this._services.dash();
    return await dash.query({
      dataset: req?.input?.dataset,
      dashName: "relevance-fashion-dash-funnel",
      table: "results.relevance-fashion-store-dash",
      partitions: {
        version: "v1",
        ...req?.partitions || {}
      },
      serviceOptions: opts
    });
  }
  /**
   * Get Metrics by Category
   * 
   * Gets the metrics impacted by recommendations by showcase category for a store and period.
   * 
   * @param {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput>}
   */
  async fashionDashImpactedMetricsByShowcaseCategoryV1(req, opts) {
    const dash = this._services.dash();
    return await dash.query({
      dataset: req?.input?.dataset,
      dashName: "relevance-fashion-dash-impacted-metrics-by-showcase-category",
      table: "results.relevance-fashion-store-dash",
      partitions: {
        version: "v1",
        ...req?.partitions || {}
      },
      serviceOptions: opts
    });
  }
  /**
   * Get Metrics by SKU
   * 
   * Gets the metrics impacted by recommendations by SKU for a store and period.
   * 
   * @param {sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput>}
   */
  async fashionDashImpactedMetricsBySkuV1(req, opts) {
    const dash = this._services.dash();
    return await dash.query({
      dataset: req?.input?.dataset,
      dashName: "relevance-fashion-dash-impacted-metrics-by-sku",
      table: "results.relevance-fashion-store-dash",
      partitions: {
        version: "v1",
        ...req?.partitions || {}
      },
      serviceOptions: opts
    });
  }
  /**
   * List Showcase Categories
   * 
   * Lists the showcase categories of a store.
   * 
   * @param {sdkFuncRelevanceFashionDashListShowcaseCategoriesReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput>}
   */
  async fashionDashListShowcaseCategoriesV1(req, opts) {
    const dash = this._services.dash();
    return await dash.query({
      dataset: req?.input?.dataset,
      dashName: "relevance-fashion-dash-list-showcase-categories",
      table: "results.relevance-fashion-store-dash",
      partitions: {
        version: "v1",
        ...req?.partitions || {}
      },
      serviceOptions: opts
    });
  }
  /**
   * Get Bought Together
   * 
   * Infers the SKUs frequently bought together with the given SKUs for a store.
   * 
   * @param {sdkFuncRelevanceFashionFbtReq} req
   * @param {(req: sdkFuncRelevanceFashionFbtReq, results: sdkFuncRelevanceFashionFbtOutput) => Promise<sdkFuncRelevanceFashionFbtSelected>} [selectResults] - picks which of the recommended skus are shown and may attach your own data to each in enriched; default: for each result, in order, the first sku not in req.input.skus (the cart) and not already picked, with the rating of that result; no duplicates, and results with no such sku are skipped
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionFbtSelected>}
   */
  async fashionFbtV1(req, selectResults, opts) {
    const infer = this._services.infer();
    const partitions = {
      version: "v1",
      ...req?.partitions || {}
    };
    const results = await infer.run({
      dataset: req.input.dataset,
      modelName: "relevance-fashion-fbt",
      params: req.input,
      partitions,
      sessionId: req.input?.session_id,
      userId: req.input?.user_id,
      eventApi: "IngestEventRelevanceFashionEvent",
      serviceOptions: opts
    });
    return await infer.selectResults({
      dataset: req.input.dataset,
      modelName: "relevance-fashion-fbt",
      partitions,
      req,
      results,
      recId: results.rec_id,
      sessionId: req.input?.session_id,
      userId: req.input?.user_id,
      eventApi: "IngestEventRelevanceFashionEvent",
      selectResults,
      serviceOptions: opts
    });
  }
}
class TokensFuncSamples {
  /**
   * Sample request for accessV1
   * @returns {sdkFuncTokensAccessReq}
   */
  accessV1() {
    return { "input": { "skew_seconds": 0 } };
  }
  /**
   * Sample request for ingestV1
   * @returns {sdkFuncTokensIngestReq}
   */
  ingestV1() {
    return { "input": { "dataset": "" } };
  }
}
class TokensFuncs {
  /**
   * Constructs a TokensFuncs client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new TokensFuncSamples());
  }
  /**
   * Tokens Access
   * 
   * Retrieves a guaranteed-valid user access token string, silently refreshing if expired.
   * 
   * @param {sdkFuncTokensAccessReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncTokensAccessOutput>}
   */
  async accessV1(req, opts) {
    const tokens = this._services.tokens();
    const token = await tokens.getValidAccessToken();
    return { access_token: token };
  }
  /**
   * Tokens Ingest
   * 
   * Retrieves and caches a signed ingest token for a target dataset.
   * 
   * @param {sdkFuncTokensIngestReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncTokensIngestOutput>}
   */
  async ingestV1(req, opts) {
    const tokens = this._services.tokens();
    const token = await tokens.getValidDatasetAccessToken(req?.input?.dataset || "");
    return { ingest_token: token, dataset: req?.input?.dataset || "" };
  }
}
class FuncSamples {
  constructor() {
    this.auth = _wrapCallable(new AuthFuncSamples());
    this.dash = _wrapCallable(new DashFuncSamples());
    this.infer = _wrapCallable(new InferFuncSamples());
    this.ingest = _wrapCallable(new IngestFuncSamples());
    this.relevance = _wrapCallable(new RelevanceFuncSamples());
    this.tokens = _wrapCallable(new TokensFuncSamples());
  }
  /**
   * Sample request for authMeV1
   * @returns {sdkFuncAuthMeReq}
   */
  authMeV1() {
    return { "input": { "access_token": "" } };
  }
  /**
   * Sample request for authSignInV1
   * @returns {sdkFuncAuthSignInReq}
   */
  authSignInV1() {
    return { "input": { "app": "", "email": "", "password": "" } };
  }
  /**
   * Sample request for authSignOutV1
   * @returns {sdkFuncAuthSignOutReq}
   */
  authSignOutV1() {
    return { "input": { "refresh_token": "" } };
  }
  /**
   * Sample request for authSignUpV1
   * @returns {sdkFuncAuthSignUpReq}
   */
  authSignUpV1() {
    return { "input": { "app": "", "email": "", "password": "" } };
  }
  /**
   * Sample request for dashQueryV1
   * @returns {sdkFuncDashQueryReq}
   */
  dashQueryV1() {
    return { "input": { "dash_name": "", "dataset": "", "params": { "key": "" } }, "partitions": { "partitions": { "key": "" }, "store_id": "" } };
  }
  /**
   * Sample request for inferMetadataV1
   * @returns {sdkFuncInferMetadataReq}
   */
  inferMetadataV1() {
    return { "input": { "dataset": "", "model_name": "" }, "partitions": { "version": "" } };
  }
  /**
   * Sample request for inferRunV1
   * @returns {sdkFuncInferRunReq}
   */
  inferRunV1() {
    return { "input": { "dataset": "", "limit": 0, "model_name": "", "params": { "key": "" }, "session_id": "", "user_id": "" }, "partitions": { "store_id": "", "version": "" } };
  }
  /**
   * Sample request for ingestUploadV1
   * @returns {sdkFuncIngestUploadReq}
   */
  ingestUploadV1() {
    return { "input": { "dataset": "", "file": "", "records": [""], "table": "" }, "partitions": { "partitions": { "key": "" } } };
  }
  /**
   * Sample request for relevanceFashionDashAttachedRevenueV1
   * @returns {sdkFuncRelevanceFashionDashAttachedRevenueReq}
   */
  relevanceFashionDashAttachedRevenueV1() {
    return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
  }
  /**
   * Sample request for relevanceFashionDashCoverageV1
   * @returns {sdkFuncRelevanceFashionDashCoverageReq}
   */
  relevanceFashionDashCoverageV1() {
    return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
  }
  /**
   * Sample request for relevanceFashionDashDisplayMetricsStatusV1
   * @returns {sdkFuncRelevanceFashionDashDisplayMetricsStatusReq}
   */
  relevanceFashionDashDisplayMetricsStatusV1() {
    return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
  }
  /**
   * Sample request for relevanceFashionDashFunnelV1
   * @returns {sdkFuncRelevanceFashionDashFunnelReq}
   */
  relevanceFashionDashFunnelV1() {
    return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
  }
  /**
   * Sample request for relevanceFashionDashImpactedMetricsByShowcaseCategoryV1
   * @returns {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq}
   */
  relevanceFashionDashImpactedMetricsByShowcaseCategoryV1() {
    return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
  }
  /**
   * Sample request for relevanceFashionDashImpactedMetricsBySkuV1
   * @returns {sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq}
   */
  relevanceFashionDashImpactedMetricsBySkuV1() {
    return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
  }
  /**
   * Sample request for relevanceFashionDashListShowcaseCategoriesV1
   * @returns {sdkFuncRelevanceFashionDashListShowcaseCategoriesReq}
   */
  relevanceFashionDashListShowcaseCategoriesV1() {
    return { "input": { "dataset": "" }, "partitions": { "store_id": "" } };
  }
  /**
   * Sample request for relevanceFashionFbtV1
   * @returns {sdkFuncRelevanceFashionFbtReq}
   */
  relevanceFashionFbtV1() {
    return { "input": { "dataset": "", "session_id": "", "skus": [{ "sku_id": "" }], "user_id": "" }, "partitions": { "store_id": "" } };
  }
  /**
   * Sample request for tokensAccessV1
   * @returns {sdkFuncTokensAccessReq}
   */
  tokensAccessV1() {
    return { "input": { "skew_seconds": 0 } };
  }
  /**
   * Sample request for tokensIngestV1
   * @returns {sdkFuncTokensIngestReq}
   */
  tokensIngestV1() {
    return { "input": { "dataset": "" } };
  }
}
class SdkFuncs {
  /**
   * Constructs an SdkFuncs instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new FuncSamples());
    this.auth = _wrapCallable(new AuthFuncs(services));
    this.dash = _wrapCallable(new DashFuncs(services));
    this.infer = _wrapCallable(new InferFuncs(services));
    this.ingest = _wrapCallable(new IngestFuncs(services));
    this.relevance = _wrapCallable(new RelevanceFuncs(services));
    this.tokens = _wrapCallable(new TokensFuncs(services));
  }
  /**
   * Auth Me
   * 
   * Retrieves authenticated user profile metadata and identity information.
   * 
   * @param {sdkFuncAuthMeReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncAuthMeOutput>}
   */
  async authMeV1(req, opts) {
    const auth = this._services.auth();
    return await auth.me();
  }
  /**
   * Auth Sign In
   * 
   * Authenticates a user with email and password via PKCE and caches credentials.
   * 
   * @param {sdkFuncAuthSignInReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncAuthSignInOutput>}
   */
  async authSignInV1(req, opts) {
    const auth = this._services.auth();
    return await auth.signIn(req?.input?.email || "", req?.input?.password || "");
  }
  /**
   * Auth Sign Out
   * 
   * Revokes active user session on the server and removes stored credentials.
   * 
   * @param {sdkFuncAuthSignOutReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncAuthSignOutOutput>}
   */
  async authSignOutV1(req, opts) {
    const auth = this._services.auth();
    return await auth.signOut();
  }
  /**
   * Auth Sign Up
   * 
   * Registers a new user account with email and password credentials.
   * 
   * @param {sdkFuncAuthSignUpReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncAuthSignUpOutput>}
   */
  async authSignUpV1(req, opts) {
    const auth = this._services.auth();
    return await auth.signUp(req?.input?.email || "", req?.input?.password || "");
  }
  /**
   * Dash Query
   * 
   * Executes pre-aggregated analytical SQL queries against local SQLite dashboard bundles.
   * 
   * @param {sdkFuncDashQueryReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncDashQueryOutput>}
   */
  async dashQueryV1(req, opts) {
    const dash = this._services.dash();
    return await dash.query({
      dataset: req?.input?.dataset,
      dashName: req?.input?.dash_name || "dash-query",
      partitions: {
        version: "v1",
        ...req?.partitions || {}
      },
      serviceOptions: opts
    });
  }
  /**
   * Infer Metadata
   * 
   * Inspects tensor signatures and input/output shapes of registered ML models.
   * 
   * @param {sdkFuncInferMetadataReq} req
   * @param {(req: sdkFuncInferMetadataReq, results: sdkFuncInferMetadataOutput) => Promise<sdkFuncInferMetadataSelected>} [selectResults] - picks which of the recommended skus are shown and may attach your own data to each in enriched; default: for each result, in order, the first sku not in req.input.skus (the cart) and not already picked, with the rating of that result; no duplicates, and results with no such sku are skipped
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncInferMetadataSelected>}
   */
  async inferMetadataV1(req, selectResults, opts) {
    const infer = this._services.infer();
    return await infer.metadata(req?.input?.model_name, req?.partitions?.version || "v1");
  }
  /**
   * Infer Run
   * 
   * Executes model scoring pipeline against local SQLite models.
   * 
   * @param {sdkFuncInferRunReq} req
   * @param {(req: sdkFuncInferRunReq, results: sdkFuncInferRunOutput) => Promise<sdkFuncInferRunSelected>} [selectResults] - picks which of the recommended skus are shown and may attach your own data to each in enriched; default: for each result, in order, the first sku not in req.input.skus (the cart) and not already picked, with the rating of that result; no duplicates, and results with no such sku are skipped
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncInferRunSelected>}
   */
  async inferRunV1(req, selectResults, opts) {
    const infer = this._services.infer();
    const partitions = {
      version: "v1",
      ...req?.partitions || {}
    };
    const results = await infer.run({
      dataset: req.input.dataset,
      modelName: req?.input?.model_name || "infer-run",
      params: req.input,
      partitions,
      sessionId: req.input?.session_id,
      userId: req.input?.user_id,
      eventApi: "IngestzEventRelevanceFashionEvent",
      serviceOptions: opts
    });
    return results;
  }
  /**
   * Ingest Upload
   * 
   * Streams records or NDJSON files into the platform data lake.
   * 
   * @param {sdkFuncIngestUploadReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncIngestUploadOutput>}
   */
  async ingestUploadV1(req, opts) {
    const ingest = this._services.ingest();
    return await ingest.upload(req?.input || {});
  }
  /**
   * Get Attached Revenue
   * 
   * Gets the revenue attached to recommendations for a store and period.
   * 
   * @param {sdkFuncRelevanceFashionDashAttachedRevenueReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashAttachedRevenueOutput>}
   */
  async relevanceFashionDashAttachedRevenueV1(req, opts) {
    const dash = this._services.dash();
    return await dash.query({
      dataset: req?.input?.dataset,
      dashName: "relevance-fashion-dash-attached-revenue",
      table: "results.relevance-fashion-store-dash",
      partitions: {
        version: "v1",
        ...req?.partitions || {}
      },
      serviceOptions: opts
    });
  }
  /**
   * Get Coverage
   * 
   * Gets the recommendation coverage of the catalog for a store and period.
   * 
   * @param {sdkFuncRelevanceFashionDashCoverageReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashCoverageOutput>}
   */
  async relevanceFashionDashCoverageV1(req, opts) {
    const dash = this._services.dash();
    return await dash.query({
      dataset: req?.input?.dataset,
      dashName: "relevance-fashion-dash-coverage",
      table: "results.relevance-fashion-store-dash",
      partitions: {
        version: "v1",
        ...req?.partitions || {}
      },
      serviceOptions: opts
    });
  }
  /**
   * Get Display Metrics Status
   * 
   * Gets recommendation metrics, revenue, session counts, and uplift status by display for a store and period.
   * 
   * @param {sdkFuncRelevanceFashionDashDisplayMetricsStatusReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput>}
   */
  async relevanceFashionDashDisplayMetricsStatusV1(req, opts) {
    const dash = this._services.dash();
    return await dash.query({
      dataset: req?.input?.dataset,
      dashName: "relevance-fashion-dash-display-metrics-status",
      table: "results.relevance-fashion-store-dash",
      partitions: {
        version: "v1",
        ...req?.partitions || {}
      },
      serviceOptions: opts
    });
  }
  /**
   * Get Funnel
   * 
   * Gets the event counts of the recommendation funnel for a store and period.
   * 
   * @param {sdkFuncRelevanceFashionDashFunnelReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashFunnelOutput>}
   */
  async relevanceFashionDashFunnelV1(req, opts) {
    const dash = this._services.dash();
    return await dash.query({
      dataset: req?.input?.dataset,
      dashName: "relevance-fashion-dash-funnel",
      table: "results.relevance-fashion-store-dash",
      partitions: {
        version: "v1",
        ...req?.partitions || {}
      },
      serviceOptions: opts
    });
  }
  /**
   * Get Metrics by Category
   * 
   * Gets the metrics impacted by recommendations by showcase category for a store and period.
   * 
   * @param {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput>}
   */
  async relevanceFashionDashImpactedMetricsByShowcaseCategoryV1(req, opts) {
    const dash = this._services.dash();
    return await dash.query({
      dataset: req?.input?.dataset,
      dashName: "relevance-fashion-dash-impacted-metrics-by-showcase-category",
      table: "results.relevance-fashion-store-dash",
      partitions: {
        version: "v1",
        ...req?.partitions || {}
      },
      serviceOptions: opts
    });
  }
  /**
   * Get Metrics by SKU
   * 
   * Gets the metrics impacted by recommendations by SKU for a store and period.
   * 
   * @param {sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput>}
   */
  async relevanceFashionDashImpactedMetricsBySkuV1(req, opts) {
    const dash = this._services.dash();
    return await dash.query({
      dataset: req?.input?.dataset,
      dashName: "relevance-fashion-dash-impacted-metrics-by-sku",
      table: "results.relevance-fashion-store-dash",
      partitions: {
        version: "v1",
        ...req?.partitions || {}
      },
      serviceOptions: opts
    });
  }
  /**
   * List Showcase Categories
   * 
   * Lists the showcase categories of a store.
   * 
   * @param {sdkFuncRelevanceFashionDashListShowcaseCategoriesReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput>}
   */
  async relevanceFashionDashListShowcaseCategoriesV1(req, opts) {
    const dash = this._services.dash();
    return await dash.query({
      dataset: req?.input?.dataset,
      dashName: "relevance-fashion-dash-list-showcase-categories",
      table: "results.relevance-fashion-store-dash",
      partitions: {
        version: "v1",
        ...req?.partitions || {}
      },
      serviceOptions: opts
    });
  }
  /**
   * Get Bought Together
   * 
   * Infers the SKUs frequently bought together with the given SKUs for a store.
   * 
   * @param {sdkFuncRelevanceFashionFbtReq} req
   * @param {(req: sdkFuncRelevanceFashionFbtReq, results: sdkFuncRelevanceFashionFbtOutput) => Promise<sdkFuncRelevanceFashionFbtSelected>} [selectResults] - picks which of the recommended skus are shown and may attach your own data to each in enriched; default: for each result, in order, the first sku not in req.input.skus (the cart) and not already picked, with the rating of that result; no duplicates, and results with no such sku are skipped
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionFbtSelected>}
   */
  async relevanceFashionFbtV1(req, selectResults, opts) {
    const infer = this._services.infer();
    const partitions = {
      version: "v1",
      ...req?.partitions || {}
    };
    const results = await infer.run({
      dataset: req.input.dataset,
      modelName: "relevance-fashion-fbt",
      params: req.input,
      partitions,
      sessionId: req.input?.session_id,
      userId: req.input?.user_id,
      eventApi: "IngestEventRelevanceFashionEvent",
      serviceOptions: opts
    });
    return await infer.selectResults({
      dataset: req.input.dataset,
      modelName: "relevance-fashion-fbt",
      partitions,
      req,
      results,
      recId: results.rec_id,
      sessionId: req.input?.session_id,
      userId: req.input?.user_id,
      eventApi: "IngestEventRelevanceFashionEvent",
      selectResults,
      serviceOptions: opts
    });
  }
  /**
   * Tokens Access
   * 
   * Retrieves a guaranteed-valid user access token string, silently refreshing if expired.
   * 
   * @param {sdkFuncTokensAccessReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncTokensAccessOutput>}
   */
  async tokensAccessV1(req, opts) {
    const tokens = this._services.tokens();
    const token = await tokens.getValidAccessToken();
    return { access_token: token };
  }
  /**
   * Tokens Ingest
   * 
   * Retrieves and caches a signed ingest token for a target dataset.
   * 
   * @param {sdkFuncTokensIngestReq} req
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncTokensIngestOutput>}
   */
  async tokensIngestV1(req, opts) {
    const tokens = this._services.tokens();
    const token = await tokens.getValidDatasetAccessToken(req?.input?.dataset || "");
    return { ingest_token: token, dataset: req?.input?.dataset || "" };
  }
}
export { SdkFuncs, FuncSamples, AuthFuncs, AuthFuncSamples, DashFuncs, DashFuncSamples, InferFuncs, InferFuncSamples, IngestFuncs, IngestFuncSamples, RelevanceFuncs, RelevanceFuncSamples, TokensFuncs, TokensFuncSamples };
