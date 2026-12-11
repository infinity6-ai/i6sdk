declare function _wrapCallable(instance: any): () => any;
export declare class DatasetApiSamples {
    /**
     * Sample request for customerPortalCreate
     * @returns {apiDatasetCustomerPortalCreateReq}
     */
    customerPortalCreate(): apiDatasetCustomerPortalCreateReq;
    /**
     * Sample request for datasetsList
     * @returns {apiDatasetDatasetsListReq}
     */
    datasetsList(): apiDatasetDatasetsListReq;
    /**
     * Sample request for domainGet
     * @returns {apiDatasetDomainGetReq}
     */
    domainGet(): apiDatasetDomainGetReq;
    /**
     * Sample request for modelGet
     * @returns {apiDatasetModelGetReq}
     */
    modelGet(): apiDatasetModelGetReq;
    /**
     * Sample request for paymentAutoRenewUpdate
     * @returns {apiDatasetPaymentAutoRenewUpdateReq}
     */
    paymentAutoRenewUpdate(): apiDatasetPaymentAutoRenewUpdateReq;
    /**
     * Sample request for paymentsList
     * @returns {apiDatasetPaymentsListReq}
     */
    paymentsList(): apiDatasetPaymentsListReq;
    /**
     * Sample request for plansList
     * @returns {apiDatasetPlansListReq}
     */
    plansList(): apiDatasetPlansListReq;
    /**
     * Sample request for resultLastBatchSummaryGet
     * @returns {apiDatasetResultLastBatchSummaryGetReq}
     */
    resultLastBatchSummaryGet(): apiDatasetResultLastBatchSummaryGetReq;
    /**
     * Sample request for resultRelevanceFashionCatalogGet
     * @returns {apiDatasetResultRelevanceFashionCatalogGetReq}
     */
    resultRelevanceFashionCatalogGet(): apiDatasetResultRelevanceFashionCatalogGetReq;
    /**
     * Sample request for signedUrlCreate
     * @returns {apiDatasetSignedUrlCreateReq}
     */
    signedUrlCreate(): apiDatasetSignedUrlCreateReq;
    /**
     * Sample request for solutionsList
     * @returns {apiDatasetSolutionsListReq}
     */
    solutionsList(): apiDatasetSolutionsListReq;
    /**
     * Sample request for storeCreate
     * @returns {apiDatasetStoreCreateReq}
     */
    storeCreate(): apiDatasetStoreCreateReq;
    /**
     * Sample request for storeDisplayCreate
     * @returns {apiDatasetStoreDisplayCreateReq}
     */
    storeDisplayCreate(): apiDatasetStoreDisplayCreateReq;
    /**
     * Sample request for storeDisplayList
     * @returns {apiDatasetStoreDisplayListReq}
     */
    storeDisplayList(): apiDatasetStoreDisplayListReq;
    /**
     * Sample request for storeList
     * @returns {apiDatasetStoreListReq}
     */
    storeList(): apiDatasetStoreListReq;
    /**
     * Sample request for stripeCheckoutCreate
     * @returns {apiDatasetStripeCheckoutCreateReq}
     */
    stripeCheckoutCreate(): apiDatasetStripeCheckoutCreateReq;
    /**
     * Sample request for subscriptionGet
     * @returns {apiDatasetSubscriptionGetReq}
     */
    subscriptionGet(): apiDatasetSubscriptionGetReq;
    /**
     * Sample request for subscriptionPlanUpdate
     * @returns {apiDatasetSubscriptionPlanUpdateReq}
     */
    subscriptionPlanUpdate(): apiDatasetSubscriptionPlanUpdateReq;
    /**
     * Sample request for tableGet
     * @returns {apiDatasetTableGetReq}
     */
    tableGet(): apiDatasetTableGetReq;
    /**
     * Sample request for tableList
     * @returns {apiDatasetTableListReq}
     */
    tableList(): apiDatasetTableListReq;
}
export declare class DatasetApis {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a dataset client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Create Customer Portal
     *
     * Creates a customer portal session for managing subscription and billing.
     *
     * @param {apiDatasetCustomerPortalCreateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetCustomerPortalCreateResp>>}
     */
    customerPortalCreate(req?: apiDatasetCustomerPortalCreateReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiDatasetCustomerPortalCreateResp>>;
    /**
     * List Datasets
     *
     * Lists all datasets available to the user.
     *
     * @param {apiDatasetDatasetsListReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetDatasetsListResp>>}
     */
    datasetsList(req?: apiDatasetDatasetsListReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiDatasetDatasetsListResp>>;
    /**
     * Get Store Solution Domain
     *
     * Retrieves the solution domain for a store within a dataset.
     *
     * @param {apiDatasetDomainGetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetDomainGetResp>>}
     */
    domainGet(req?: apiDatasetDomainGetReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiDatasetDomainGetResp>>;
    /**
     * Get Model Signed URLs
     *
     * Generates presigned URLs for accessing model files in the specified dataset.
     *
     * @param {apiDatasetModelGetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetModelGetResp>>}
     */
    modelGet(req?: apiDatasetModelGetReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiDatasetModelGetResp>>;
    /**
     * Update Payment Auto-Renew
     *
     * Updates the auto-renewal status for a dataset subscription solution.
     *
     * @param {apiDatasetPaymentAutoRenewUpdateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetPaymentAutoRenewUpdateResp>>}
     */
    paymentAutoRenewUpdate(req?: apiDatasetPaymentAutoRenewUpdateReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiDatasetPaymentAutoRenewUpdateResp>>;
    /**
     * List Payments
     *
     * Lists all Stripe payment records for a dataset.
     *
     * @param {apiDatasetPaymentsListReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetPaymentsListResp>>}
     */
    paymentsList(req?: apiDatasetPaymentsListReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiDatasetPaymentsListResp>>;
    /**
     * List Subscription Plans
     *
     * Lists all available subscription pricing plans for a solution product.
     *
     * @param {apiDatasetPlansListReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetPlansListResp>>}
     */
    plansList(req?: apiDatasetPlansListReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiDatasetPlansListResp>>;
    /**
     * Load Last Batch Summary Result
     *
     * Load a table file from the datalake as JSON and return it.
     *
     * @param {apiDatasetResultLastBatchSummaryGetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetResultLastBatchSummaryGetResp>>}
     */
    resultLastBatchSummaryGet(req?: apiDatasetResultLastBatchSummaryGetReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiDatasetResultLastBatchSummaryGetResp>>;
    /**
     * Load Relevance Fashion Catalog Result
     *
     * Load a table file from the datalake as JSON and return it.
     *
     * @param {apiDatasetResultRelevanceFashionCatalogGetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetResultRelevanceFashionCatalogGetResp>>}
     */
    resultRelevanceFashionCatalogGet(req?: apiDatasetResultRelevanceFashionCatalogGetReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiDatasetResultRelevanceFashionCatalogGetResp>>;
    /**
     * Generate Signed URLs
     *
     * Generates pre-signed storage URLs for dataset lake table paths.
     *
     * @param {apiDatasetSignedUrlCreateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetSignedUrlCreateResp>>}
     */
    signedUrlCreate(req?: apiDatasetSignedUrlCreateReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiDatasetSignedUrlCreateResp>>;
    /**
     * List Active Dataset Solutions
     *
     * Lists all active solution domains enabled for a dataset.
     *
     * @param {apiDatasetSolutionsListReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetSolutionsListResp>>}
     */
    solutionsList(req?: apiDatasetSolutionsListReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiDatasetSolutionsListResp>>;
    /**
     * Create Store
     *
     * Registers a new store in a dataset.
     *
     * @param {apiDatasetStoreCreateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetStoreCreateResp>>}
     */
    storeCreate(req?: apiDatasetStoreCreateReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiDatasetStoreCreateResp>>;
    /**
     * Create Store Display
     *
     * Creates or updates a store display configuration.
     *
     * @param {apiDatasetStoreDisplayCreateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetStoreDisplayCreateResp>>}
     */
    storeDisplayCreate(req?: apiDatasetStoreDisplayCreateReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiDatasetStoreDisplayCreateResp>>;
    /**
     * List Store Displays
     *
     * Lists displays configured for a store in a dataset.
     *
     * @param {apiDatasetStoreDisplayListReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetStoreDisplayListResp>>}
     */
    storeDisplayList(req?: apiDatasetStoreDisplayListReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiDatasetStoreDisplayListResp>>;
    /**
     * List Stores
     *
     * Lists all stores configured for a dataset.
     *
     * @param {apiDatasetStoreListReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetStoreListResp>>}
     */
    storeList(req?: apiDatasetStoreListReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiDatasetStoreListResp>>;
    /**
     * Create Stripe Checkout
     *
     * Creates a Stripe checkout session for a subscription and returns its ID and URL.
     *
     * @param {apiDatasetStripeCheckoutCreateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetStripeCheckoutCreateResp>>}
     */
    stripeCheckoutCreate(req?: apiDatasetStripeCheckoutCreateReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiDatasetStripeCheckoutCreateResp>>;
    /**
     * Get Subscription
     *
     * Gets the plan and status of the Stripe subscription for a dataset solution.
     *
     * @param {apiDatasetSubscriptionGetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetSubscriptionGetResp>>}
     */
    subscriptionGet(req?: apiDatasetSubscriptionGetReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiDatasetSubscriptionGetResp>>;
    /**
     * Update Subscription Plan
     *
     * Updates the plan (price) of the Stripe subscription for a dataset product/solution.
     *
     * @param {apiDatasetSubscriptionPlanUpdateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetSubscriptionPlanUpdateResp>>}
     */
    subscriptionPlanUpdate(req?: apiDatasetSubscriptionPlanUpdateReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiDatasetSubscriptionPlanUpdateResp>>;
    /**
     * Get Dataset Table File
     *
     * Get table file by redirecting to its signed URL.
     *
     * @param {apiDatasetTableGetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetTableGetResp>>}
     */
    tableGet(req?: apiDatasetTableGetReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiDatasetTableGetResp>>;
    /**
     * List Dataset Tables
     *
     * Lists files and tables in the specified dataset.
     *
     * @param {apiDatasetTableListReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../../invoker/invoker.js").Resp<apiDatasetTableListResp>>}
     */
    tableList(req?: apiDatasetTableListReq, opts?: ServiceOptions): Promise<import("../../invoker/invoker.js").Resp<apiDatasetTableListResp>>;
}
export { _wrapCallable };
export default DatasetApis;
