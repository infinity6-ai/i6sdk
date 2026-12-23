import { DatasetApis, DatasetApiSamples } from "./dataset/index.js";
import { DummyApis, DummyApiSamples } from "./dummy/index.js";
import { IngestApis, IngestApiSamples } from "./ingest/index.js";
import { PipeApis, PipeApiSamples } from "./pipe/index.js";
import { RelevanceApis, RelevanceApiSamples } from "./relevance/index.js";
import { StatecacheApis, StatecacheApiSamples } from "./statecache/index.js";
import { TfApis, TfApiSamples } from "./tf/index.js";
import { UserApis, UserApiSamples } from "./user/index.js";
declare function _wrapCallable(instance: any): () => any;
export declare class ApiSamples {
    dataset: () => any;
    dummy: () => any;
    ingest: () => any;
    pipe: () => any;
    relevance: () => any;
    statecache: () => any;
    tf: () => any;
    user: () => any;
    constructor();
    /**
     * Sample request for datasetCustomerPortalCreate
     * @returns {apiDatasetCustomerPortalCreateReq}
     */
    datasetCustomerPortalCreate(): apiDatasetCustomerPortalCreateReq;
    /**
     * Sample request for datasetDatasetsList
     * @returns {apiDatasetDatasetsListReq}
     */
    datasetDatasetsList(): apiDatasetDatasetsListReq;
    /**
     * Sample request for datasetDomainGet
     * @returns {apiDatasetDomainGetReq}
     */
    datasetDomainGet(): apiDatasetDomainGetReq;
    /**
     * Sample request for datasetModelGet
     * @returns {apiDatasetModelGetReq}
     */
    datasetModelGet(): apiDatasetModelGetReq;
    /**
     * Sample request for datasetPaymentAutoRenewUpdate
     * @returns {apiDatasetPaymentAutoRenewUpdateReq}
     */
    datasetPaymentAutoRenewUpdate(): apiDatasetPaymentAutoRenewUpdateReq;
    /**
     * Sample request for datasetPaymentsList
     * @returns {apiDatasetPaymentsListReq}
     */
    datasetPaymentsList(): apiDatasetPaymentsListReq;
    /**
     * Sample request for datasetPlansList
     * @returns {apiDatasetPlansListReq}
     */
    datasetPlansList(): apiDatasetPlansListReq;
    /**
     * Sample request for datasetResultLastBatchSummaryGet
     * @returns {apiDatasetResultLastBatchSummaryGetReq}
     */
    datasetResultLastBatchSummaryGet(): apiDatasetResultLastBatchSummaryGetReq;
    /**
     * Sample request for datasetResultRelevanceFashionCatalogGet
     * @returns {apiDatasetResultRelevanceFashionCatalogGetReq}
     */
    datasetResultRelevanceFashionCatalogGet(): apiDatasetResultRelevanceFashionCatalogGetReq;
    /**
     * Sample request for datasetSignedUrlCreate
     * @returns {apiDatasetSignedUrlCreateReq}
     */
    datasetSignedUrlCreate(): apiDatasetSignedUrlCreateReq;
    /**
     * Sample request for datasetSolutionsList
     * @returns {apiDatasetSolutionsListReq}
     */
    datasetSolutionsList(): apiDatasetSolutionsListReq;
    /**
     * Sample request for datasetStoreCreate
     * @returns {apiDatasetStoreCreateReq}
     */
    datasetStoreCreate(): apiDatasetStoreCreateReq;
    /**
     * Sample request for datasetStoreDisplayCreate
     * @returns {apiDatasetStoreDisplayCreateReq}
     */
    datasetStoreDisplayCreate(): apiDatasetStoreDisplayCreateReq;
    /**
     * Sample request for datasetStoreDisplayList
     * @returns {apiDatasetStoreDisplayListReq}
     */
    datasetStoreDisplayList(): apiDatasetStoreDisplayListReq;
    /**
     * Sample request for datasetStoreList
     * @returns {apiDatasetStoreListReq}
     */
    datasetStoreList(): apiDatasetStoreListReq;
    /**
     * Sample request for datasetStripeCheckoutCreate
     * @returns {apiDatasetStripeCheckoutCreateReq}
     */
    datasetStripeCheckoutCreate(): apiDatasetStripeCheckoutCreateReq;
    /**
     * Sample request for datasetSubscriptionGet
     * @returns {apiDatasetSubscriptionGetReq}
     */
    datasetSubscriptionGet(): apiDatasetSubscriptionGetReq;
    /**
     * Sample request for datasetSubscriptionPlanUpdate
     * @returns {apiDatasetSubscriptionPlanUpdateReq}
     */
    datasetSubscriptionPlanUpdate(): apiDatasetSubscriptionPlanUpdateReq;
    /**
     * Sample request for datasetTableGet
     * @returns {apiDatasetTableGetReq}
     */
    datasetTableGet(): apiDatasetTableGetReq;
    /**
     * Sample request for datasetTableList
     * @returns {apiDatasetTableListReq}
     */
    datasetTableList(): apiDatasetTableListReq;
    /**
     * Sample request for ingestLastBatchSummaryGet
     * @returns {apiIngestLastBatchSummaryGetReq}
     */
    ingestLastBatchSummaryGet(): apiIngestLastBatchSummaryGetReq;
    /**
     * Sample request for ingestStreamRelevanceFashionEvent
     * @returns {apiIngestStreamRelevanceFashionEventReq}
     */
    ingestStreamRelevanceFashionEvent(): apiIngestStreamRelevanceFashionEventReq;
    /**
     * Sample request for ingestUrlGet
     * @returns {apiIngestUrlGetReq}
     */
    ingestUrlGet(): apiIngestUrlGetReq;
    /**
     * Sample request for pipeClearStoreStart
     * @returns {apiPipeClearStoreStartReq}
     */
    pipeClearStoreStart(): apiPipeClearStoreStartReq;
    /**
     * Sample request for pipeGet
     * @returns {apiPipeGetReq}
     */
    pipeGet(): apiPipeGetReq;
    /**
     * Sample request for pipeList
     * @returns {apiPipeListReq}
     */
    pipeList(): apiPipeListReq;
    /**
     * Sample request for pipeSchedulerList
     * @returns {apiPipeSchedulerListReq}
     */
    pipeSchedulerList(): apiPipeSchedulerListReq;
    /**
     * Sample request for relevanceFashionPipeBatchIngestStart
     * @returns {apiRelevanceFashionPipeBatchIngestStartReq}
     */
    relevanceFashionPipeBatchIngestStart(): apiRelevanceFashionPipeBatchIngestStartReq;
    /**
     * Sample request for relevanceFashionPipeMainStart
     * @returns {apiRelevanceFashionPipeMainStartReq}
     */
    relevanceFashionPipeMainStart(): apiRelevanceFashionPipeMainStartReq;
    /**
     * Sample request for relevanceFashionSchedulerMainActivate
     * @returns {apiRelevanceFashionSchedulerMainActivateReq}
     */
    relevanceFashionSchedulerMainActivate(): apiRelevanceFashionSchedulerMainActivateReq;
    /**
     * Sample request for relevanceFashionSchedulerMainDeactivate
     * @returns {apiRelevanceFashionSchedulerMainDeactivateReq}
     */
    relevanceFashionSchedulerMainDeactivate(): apiRelevanceFashionSchedulerMainDeactivateReq;
    /**
     * Sample request for statecacheDeleteCache
     * @returns {apiStatecacheDeleteCacheReq}
     */
    statecacheDeleteCache(): apiStatecacheDeleteCacheReq;
    /**
     * Sample request for statecacheGet
     * @returns {apiStatecacheGetReq}
     */
    statecacheGet(): apiStatecacheGetReq;
    /**
     * Sample request for statecacheGetSqlite
     * @returns {apiStatecacheGetSqliteReq}
     */
    statecacheGetSqlite(): apiStatecacheGetSqliteReq;
    /**
     * Sample request for statecacheInit
     * @returns {apiStatecacheInitReq}
     */
    statecacheInit(): apiStatecacheInitReq;
    /**
     * Sample request for statecacheList
     * @returns {apiStatecacheListReq}
     */
    statecacheList(): apiStatecacheListReq;
    /**
     * Sample request for statecacheUpdate
     * @returns {apiStatecacheUpdateReq}
     */
    statecacheUpdate(): apiStatecacheUpdateReq;
    /**
     * Sample request for tfModelMetadataGet
     * @returns {apiTfModelMetadataGetReq}
     */
    tfModelMetadataGet(): apiTfModelMetadataGetReq;
    /**
     * Sample request for tfModelPredict
     * @returns {apiTfModelPredictReq}
     */
    tfModelPredict(): apiTfModelPredictReq;
    /**
     * Sample request for userAuthDeviceCodeCreate
     * @returns {apiUserAuthDeviceCodeCreateReq}
     */
    userAuthDeviceCodeCreate(): apiUserAuthDeviceCodeCreateReq;
    /**
     * Sample request for userAuthDeviceTokenCreate
     * @returns {apiUserAuthDeviceTokenCreateReq}
     */
    userAuthDeviceTokenCreate(): apiUserAuthDeviceTokenCreateReq;
    /**
     * Sample request for userAuthExchange
     * @returns {apiUserAuthExchangeReq}
     */
    userAuthExchange(): apiUserAuthExchangeReq;
    /**
     * Sample request for userAuthGoogleSignin
     * @returns {apiUserAuthGoogleSigninReq}
     */
    userAuthGoogleSignin(): apiUserAuthGoogleSigninReq;
    /**
     * Sample request for userAuthLogout
     * @returns {apiUserAuthLogoutReq}
     */
    userAuthLogout(): apiUserAuthLogoutReq;
    /**
     * Sample request for userAuthMeGet
     * @returns {apiUserAuthMeGetReq}
     */
    userAuthMeGet(): apiUserAuthMeGetReq;
    /**
     * Sample request for userAuthPasswordReset
     * @returns {apiUserAuthPasswordResetReq}
     */
    userAuthPasswordReset(): apiUserAuthPasswordResetReq;
    /**
     * Sample request for userAuthPasswordSignin
     * @returns {apiUserAuthPasswordSigninReq}
     */
    userAuthPasswordSignin(): apiUserAuthPasswordSigninReq;
    /**
     * Sample request for userAuthPasswordSignup
     * @returns {apiUserAuthPasswordSignupReq}
     */
    userAuthPasswordSignup(): apiUserAuthPasswordSignupReq;
    /**
     * Sample request for userAuthRefresh
     * @returns {apiUserAuthRefreshReq}
     */
    userAuthRefresh(): apiUserAuthRefreshReq;
    /**
     * Sample request for userConfSettingsGet
     * @returns {apiUserConfSettingsGetReq}
     */
    userConfSettingsGet(): apiUserConfSettingsGetReq;
    /**
     * Sample request for userDatasetTokenAccessAttenuate
     * @returns {apiUserDatasetTokenAccessAttenuateReq}
     */
    userDatasetTokenAccessAttenuate(): apiUserDatasetTokenAccessAttenuateReq;
    /**
     * Sample request for userDatasetTokenAccessCreate
     * @returns {apiUserDatasetTokenAccessCreateReq}
     */
    userDatasetTokenAccessCreate(): apiUserDatasetTokenAccessCreateReq;
    /**
     * Sample request for userDatasetTokenRefresh
     * @returns {apiUserDatasetTokenRefreshReq}
     */
    userDatasetTokenRefresh(): apiUserDatasetTokenRefreshReq;
    /**
     * Sample request for userDatasetTokenRefreshCreate
     * @returns {apiUserDatasetTokenRefreshCreateReq}
     */
    userDatasetTokenRefreshCreate(): apiUserDatasetTokenRefreshCreateReq;
    /**
     * Sample request for userDatasetTokenRefreshDelete
     * @returns {apiUserDatasetTokenRefreshDeleteReq}
     */
    userDatasetTokenRefreshDelete(): apiUserDatasetTokenRefreshDeleteReq;
    /**
     * Sample request for userDatasetTokenRefreshList
     * @returns {apiUserDatasetTokenRefreshListReq}
     */
    userDatasetTokenRefreshList(): apiUserDatasetTokenRefreshListReq;
    /**
     * Sample request for userTokenCheck
     * @returns {apiUserTokenCheckReq}
     */
    userTokenCheck(): apiUserTokenCheckReq;
    /**
     * Sample request for sampleFraction
     * @returns {apiSampleFractionReq}
     */
    sampleFraction(): apiSampleFractionReq;
}
export declare class Apis {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    dataset: () => any;
    dummy: () => any;
    ingest: () => any;
    pipe: () => any;
    relevance: () => any;
    statecache: () => any;
    tf: () => any;
    user: () => any;
    /**
     * Constructs the root Apis client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Retrieves an API endpoint callable by its string identifier (kebab-case, camelCase, or snake_case).
     * @param {string} id
     * @returns {Function}
     */
    api(id: string): Function;
    /**
     * Create Customer Portal
     *
     * Creates a customer portal session for managing subscription and billing.
     *
     * @param {apiDatasetCustomerPortalCreateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetCustomerPortalCreateResp>>}
     */
    datasetCustomerPortalCreate(req?: apiDatasetCustomerPortalCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetCustomerPortalCreateResp>>;
    /**
     * List Datasets
     *
     * Lists all datasets available to the user.
     *
     * @param {apiDatasetDatasetsListReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetDatasetsListResp>>}
     */
    datasetDatasetsList(req?: apiDatasetDatasetsListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetDatasetsListResp>>;
    /**
     * Get Store Solution Domain
     *
     * Retrieves the solution domain for a store within a dataset.
     *
     * @param {apiDatasetDomainGetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetDomainGetResp>>}
     */
    datasetDomainGet(req?: apiDatasetDomainGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetDomainGetResp>>;
    /**
     * Get Model Signed URLs
     *
     * Generates presigned URLs for accessing model files in the specified dataset.
     *
     * @param {apiDatasetModelGetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetModelGetResp>>}
     */
    datasetModelGet(req?: apiDatasetModelGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetModelGetResp>>;
    /**
     * Update Payment Auto-Renew
     *
     * Updates the auto-renewal status for a dataset subscription solution.
     *
     * @param {apiDatasetPaymentAutoRenewUpdateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetPaymentAutoRenewUpdateResp>>}
     */
    datasetPaymentAutoRenewUpdate(req?: apiDatasetPaymentAutoRenewUpdateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetPaymentAutoRenewUpdateResp>>;
    /**
     * List Payments
     *
     * Lists all Stripe payment records for a dataset.
     *
     * @param {apiDatasetPaymentsListReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetPaymentsListResp>>}
     */
    datasetPaymentsList(req?: apiDatasetPaymentsListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetPaymentsListResp>>;
    /**
     * List Subscription Plans
     *
     * Lists all available subscription pricing plans for a solution product.
     *
     * @param {apiDatasetPlansListReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetPlansListResp>>}
     */
    datasetPlansList(req?: apiDatasetPlansListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetPlansListResp>>;
    /**
     * Load Last Batch Summary Result
     *
     * Load a table file from the datalake as JSON and return it.
     *
     * @param {apiDatasetResultLastBatchSummaryGetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetResultLastBatchSummaryGetResp>>}
     */
    datasetResultLastBatchSummaryGet(req?: apiDatasetResultLastBatchSummaryGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetResultLastBatchSummaryGetResp>>;
    /**
     * Load Relevance Fashion Catalog Result
     *
     * Load a table file from the datalake as JSON and return it.
     *
     * @param {apiDatasetResultRelevanceFashionCatalogGetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetResultRelevanceFashionCatalogGetResp>>}
     */
    datasetResultRelevanceFashionCatalogGet(req?: apiDatasetResultRelevanceFashionCatalogGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetResultRelevanceFashionCatalogGetResp>>;
    /**
     * Generate Signed URLs
     *
     * Generates pre-signed storage URLs for dataset lake table paths.
     *
     * @param {apiDatasetSignedUrlCreateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetSignedUrlCreateResp>>}
     */
    datasetSignedUrlCreate(req?: apiDatasetSignedUrlCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetSignedUrlCreateResp>>;
    /**
     * List Active Dataset Solutions
     *
     * Lists all active solution domains enabled for a dataset.
     *
     * @param {apiDatasetSolutionsListReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetSolutionsListResp>>}
     */
    datasetSolutionsList(req?: apiDatasetSolutionsListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetSolutionsListResp>>;
    /**
     * Create Store
     *
     * Registers a new store in a dataset.
     *
     * @param {apiDatasetStoreCreateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreCreateResp>>}
     */
    datasetStoreCreate(req?: apiDatasetStoreCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreCreateResp>>;
    /**
     * Create Store Display
     *
     * Creates or updates a store display configuration.
     *
     * @param {apiDatasetStoreDisplayCreateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayCreateResp>>}
     */
    datasetStoreDisplayCreate(req?: apiDatasetStoreDisplayCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayCreateResp>>;
    /**
     * List Store Displays
     *
     * Lists displays configured for a store in a dataset.
     *
     * @param {apiDatasetStoreDisplayListReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayListResp>>}
     */
    datasetStoreDisplayList(req?: apiDatasetStoreDisplayListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayListResp>>;
    /**
     * List Stores
     *
     * Lists all stores configured for a dataset.
     *
     * @param {apiDatasetStoreListReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreListResp>>}
     */
    datasetStoreList(req?: apiDatasetStoreListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreListResp>>;
    /**
     * Create Stripe Checkout
     *
     * Creates a Stripe checkout session for a subscription and returns its ID and URL.
     *
     * @param {apiDatasetStripeCheckoutCreateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStripeCheckoutCreateResp>>}
     */
    datasetStripeCheckoutCreate(req?: apiDatasetStripeCheckoutCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetStripeCheckoutCreateResp>>;
    /**
     * Get Subscription
     *
     * Gets the plan and status of the Stripe subscription for a dataset solution.
     *
     * @param {apiDatasetSubscriptionGetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetSubscriptionGetResp>>}
     */
    datasetSubscriptionGet(req?: apiDatasetSubscriptionGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetSubscriptionGetResp>>;
    /**
     * Update Subscription Plan
     *
     * Updates the plan (price) of the Stripe subscription for a dataset product/solution.
     *
     * @param {apiDatasetSubscriptionPlanUpdateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetSubscriptionPlanUpdateResp>>}
     */
    datasetSubscriptionPlanUpdate(req?: apiDatasetSubscriptionPlanUpdateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetSubscriptionPlanUpdateResp>>;
    /**
     * Get Dataset Table File
     *
     * Get table file by redirecting to its signed URL.
     *
     * @param {apiDatasetTableGetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetTableGetResp>>}
     */
    datasetTableGet(req?: apiDatasetTableGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetTableGetResp>>;
    /**
     * List Dataset Tables
     *
     * Lists files and tables in the specified dataset.
     *
     * @param {apiDatasetTableListReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetTableListResp>>}
     */
    datasetTableList(req?: apiDatasetTableListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetTableListResp>>;
    /**
     * Get Last Successful Ingestion Data Summary
     *
     * Returns the date of ingestion, rows count and distinct and null columns count.
     *
     * @param {apiIngestLastBatchSummaryGetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestLastBatchSummaryGetResp>>}
     */
    ingestLastBatchSummaryGet(req?: apiIngestLastBatchSummaryGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestLastBatchSummaryGetResp>>;
    /**
     * Ingest Relevance Fashion Event Stream
     *
     * Ingests a batch of telemetry events into the dataset event table.
     *
     * @param {apiIngestStreamRelevanceFashionEventReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionEventResp>>}
     */
    ingestStreamRelevanceFashionEvent(req?: apiIngestStreamRelevanceFashionEventReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionEventResp>>;
    /**
     * Get Ingestion Upload URLs
     *
     * Generates presigned PUT URLs and an ingestion token for uploading files into a target dataset table and partitions.
     *
     * @param {apiIngestUrlGetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestUrlGetResp>>}
     */
    ingestUrlGet(req?: apiIngestUrlGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestUrlGetResp>>;
    /**
     * Start Clear Store Pipeline
     *
     * Platform pipe for any solution: deletes all lake data of one store (keeping its registration) and returns the pipeline run id.
     *
     * @param {apiPipeClearStoreStartReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeClearStoreStartResp>>}
     */
    pipeClearStoreStart(req?: apiPipeClearStoreStartReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeClearStoreStartResp>>;
    /**
     * Get Pipeline
     *
     * Gets a pipeline of a dataset by its id.
     *
     * @param {apiPipeGetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeGetResp>>}
     */
    pipeGet(req?: apiPipeGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeGetResp>>;
    /**
     * List Pipelines
     *
     * Lists the pipelines of a dataset, optionally filtered, with cursor pagination.
     *
     * @param {apiPipeListReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeListResp>>}
     */
    pipeList(req?: apiPipeListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeListResp>>;
    /**
     * List Pipeline Schedulers
     *
     * Lists all pipeline schedulers configured for a dataset.
     *
     * @param {apiPipeSchedulerListReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerListResp>>}
     */
    pipeSchedulerList(req?: apiPipeSchedulerListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerListResp>>;
    /**
     * Start Batch Ingestion Pipeline
     *
     * Starts a batch ingestion pipeline on a dataset with the given params and returns its id.
     *
     * @param {apiRelevanceFashionPipeBatchIngestStartReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiRelevanceFashionPipeBatchIngestStartResp>>}
     */
    relevanceFashionPipeBatchIngestStart(req?: apiRelevanceFashionPipeBatchIngestStartReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiRelevanceFashionPipeBatchIngestStartResp>>;
    /**
     * Start Main Pipeline
     *
     * Starts the main relevance fashion pipeline on a dataset and returns its id.
     *
     * @param {apiRelevanceFashionPipeMainStartReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiRelevanceFashionPipeMainStartResp>>}
     */
    relevanceFashionPipeMainStart(req?: apiRelevanceFashionPipeMainStartReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiRelevanceFashionPipeMainStartResp>>;
    /**
     * Activate Relevance Fashion Main Pipeline Scheduler
     *
     * Activates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiRelevanceFashionSchedulerMainActivateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiRelevanceFashionSchedulerMainActivateResp>>}
     */
    relevanceFashionSchedulerMainActivate(req?: apiRelevanceFashionSchedulerMainActivateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiRelevanceFashionSchedulerMainActivateResp>>;
    /**
     * Deactivate Relevance Fashion Main Pipeline Scheduler
     *
     * Deactivates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiRelevanceFashionSchedulerMainDeactivateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiRelevanceFashionSchedulerMainDeactivateResp>>}
     */
    relevanceFashionSchedulerMainDeactivate(req?: apiRelevanceFashionSchedulerMainDeactivateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiRelevanceFashionSchedulerMainDeactivateResp>>;
    /**
     * Delete State Cache
     *
     * Deletes an entire state cache entity.
     *
     * @param {apiStatecacheDeleteCacheReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiStatecacheDeleteCacheResp>>}
     */
    statecacheDeleteCache(req?: apiStatecacheDeleteCacheReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiStatecacheDeleteCacheResp>>;
    /**
     * Get State Cache
     *
     * Retrieves active rows from the state cache with ETag validation support.
     *
     * @param {apiStatecacheGetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiStatecacheGetResp>>}
     */
    statecacheGet(req?: apiStatecacheGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiStatecacheGetResp>>;
    /**
     * Get State Cache as SQLite
     *
     * Retrieves active rows from the state cache as a SQLite database file download with ETag validation support.
     *
     * @param {apiStatecacheGetSqliteReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiStatecacheGetSqliteResp>>}
     */
    statecacheGetSqlite(req?: apiStatecacheGetSqliteReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiStatecacheGetSqliteResp>>;
    /**
     * Initialize State Cache
     *
     * Initializes a state cache line with max rows capacity and empty data.
     *
     * @param {apiStatecacheInitReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiStatecacheInitResp>>}
     */
    statecacheInit(req?: apiStatecacheInitReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiStatecacheInitResp>>;
    /**
     * List State Caches
     *
     * Lists metadata for state caches matching the dataset and store ID.
     *
     * @param {apiStatecacheListReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiStatecacheListResp>>}
     */
    statecacheList(req?: apiStatecacheListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiStatecacheListResp>>;
    /**
     * Update State Cache
     *
     * Updates the state cache by inserting/updating rows (puts) and deleting rows (deletes).
     *
     * @param {apiStatecacheUpdateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiStatecacheUpdateResp>>}
     */
    statecacheUpdate(req?: apiStatecacheUpdateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiStatecacheUpdateResp>>;
    /**
     * Get Model Metadata
     *
     * Gets the input and output tensors of a model version.
     *
     * @param {apiTfModelMetadataGetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfModelMetadataGetResp>>}
     */
    tfModelMetadataGet(req?: apiTfModelMetadataGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiTfModelMetadataGetResp>>;
    /**
     * Model Predict
     *
     * Runs a prediction of a dataset model version on the inference service (tfinfer), sending the model inputs and the model partitions and returning the model outputs.
     *
     * @param {apiTfModelPredictReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfModelPredictResp>>}
     */
    tfModelPredict(req?: apiTfModelPredictReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiTfModelPredictResp>>;
    /**
     * Device Authorization Code Initiation
     *
     * Initiates an RFC 8628 device authorization flow for CLI and remote headless SSH sessions.
     *
     * @param {apiUserAuthDeviceCodeCreateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceCodeCreateResp>>}
     */
    userAuthDeviceCodeCreate(req?: apiUserAuthDeviceCodeCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceCodeCreateResp>>;
    /**
     * Device Token Polling & Exchange
     *
     * Polled by CLI clients to check status and exchange an authorized device code for active user tokens.
     *
     * @param {apiUserAuthDeviceTokenCreateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceTokenCreateResp>>}
     */
    userAuthDeviceTokenCreate(req?: apiUserAuthDeviceTokenCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceTokenCreateResp>>;
    /**
     * OAuth 2.0 PKCE Code Exchange
     *
     * Exchanges an authorization code and PKCE code_verifier for authenticated user tokens.
     *
     * @param {apiUserAuthExchangeReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthExchangeResp>>}
     */
    userAuthExchange(req?: apiUserAuthExchangeReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthExchangeResp>>;
    /**
     * Google One-Tap / ID Token Sign-In
     *
     * Authenticates a user via verified Google ID token / GIS One-Tap credentials.
     *
     * @param {apiUserAuthGoogleSigninReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthGoogleSigninResp>>}
     */
    userAuthGoogleSignin(req?: apiUserAuthGoogleSigninReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthGoogleSigninResp>>;
    /**
     * User Logout
     *
     * Revokes an active human user refresh token and terminates session.
     *
     * @param {apiUserAuthLogoutReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthLogoutResp>>}
     */
    userAuthLogout(req?: apiUserAuthLogoutReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthLogoutResp>>;
    /**
     * Current User Profile
     *
     * Retrieves current authenticated user identity profile metadata.
     *
     * @param {apiUserAuthMeGetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthMeGetResp>>}
     */
    userAuthMeGet(req?: apiUserAuthMeGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthMeGetResp>>;
    /**
     * Password Reset Initiation
     *
     * Initiates an out-of-band password reset email delivery.
     *
     * @param {apiUserAuthPasswordResetReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordResetResp>>}
     */
    userAuthPasswordReset(req?: apiUserAuthPasswordResetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordResetResp>>;
    /**
     * Email/Password Sign-In
     *
     * Authenticates a user via email and password credentials.
     *
     * @param {apiUserAuthPasswordSigninReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSigninResp>>}
     */
    userAuthPasswordSignin(req?: apiUserAuthPasswordSigninReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSigninResp>>;
    /**
     * Email/Password Registration
     *
     * Registers a new user account with email and password credentials.
     *
     * @param {apiUserAuthPasswordSignupReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSignupResp>>}
     */
    userAuthPasswordSignup(req?: apiUserAuthPasswordSignupReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSignupResp>>;
    /**
     * Human User Session Refresh
     *
     * Exchanges a human user refresh token for fresh access and rotated refresh tokens.
     *
     * @param {apiUserAuthRefreshReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthRefreshResp>>}
     */
    userAuthRefresh(req?: apiUserAuthRefreshReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthRefreshResp>>;
    /**
     * Public Settings Discovery
     *
     * Retrieves public operational policies and token expiration parameters.
     *
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserConfSettingsGetResp>>}
     */
    userConfSettingsGet(opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserConfSettingsGetResp>>;
    /**
     * Attenuate Dataset Access Token
     *
     * Derives an in-flight attenuated child access token with dropped privileges from an active access token.
     *
     * @param {apiUserDatasetTokenAccessAttenuateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessAttenuateResp>>}
     */
    userDatasetTokenAccessAttenuate(req?: apiUserDatasetTokenAccessAttenuateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessAttenuateResp>>;
    /**
     * Create Dataset Access Token
     *
     * Mints a short-lived dataset access token for an authenticated user.
     *
     * @param {apiUserDatasetTokenAccessCreateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessCreateResp>>}
     */
    userDatasetTokenAccessCreate(req?: apiUserDatasetTokenAccessCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessCreateResp>>;
    /**
     * Refresh Dataset Access Token
     *
     * Refreshes and attenuates a dataset access token using an Ed25519 signature assertion.
     *
     * @param {apiUserDatasetTokenRefreshReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshResp>>}
     */
    userDatasetTokenRefresh(req?: apiUserDatasetTokenRefreshReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshResp>>;
    /**
     * Provision Dataset Refresh Token
     *
     * Provisions a long-lived machine dataset refresh token.
     *
     * @param {apiUserDatasetTokenRefreshCreateReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshCreateResp>>}
     */
    userDatasetTokenRefreshCreate(req?: apiUserDatasetTokenRefreshCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshCreateResp>>;
    /**
     * Revoke Dataset Refresh Token
     *
     * Instantly revokes a machine dataset refresh token by JTI.
     *
     * @param {apiUserDatasetTokenRefreshDeleteReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshDeleteResp>>}
     */
    userDatasetTokenRefreshDelete(req?: apiUserDatasetTokenRefreshDeleteReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshDeleteResp>>;
    /**
     * List Dataset Refresh Tokens
     *
     * Lists all active machine refresh tokens provisioned for a dataset.
     *
     * @param {apiUserDatasetTokenRefreshListReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshListResp>>}
     */
    userDatasetTokenRefreshList(req?: apiUserDatasetTokenRefreshListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshListResp>>;
    /**
     * Universal Token & Signature Diagnostics
     *
     * Auto-detects, validates, and diagnoses any credential supported by authz.Filter without state side-effects.
     *
     * @param {apiUserTokenCheckReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserTokenCheckResp>>}
     */
    userTokenCheck(req?: apiUserTokenCheckReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserTokenCheckResp>>;
    /**
     * Sample Fraction
     *
     * Sample API that performs a fraction operation
     *
     * @param {apiSampleFractionReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiSampleFractionResp>>}
     */
    sampleFraction(req?: apiSampleFractionReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiSampleFractionResp>>;
}
export { DatasetApis, DatasetApiSamples, DummyApis, DummyApiSamples, IngestApis, IngestApiSamples, PipeApis, PipeApiSamples, RelevanceApis, RelevanceApiSamples, StatecacheApis, StatecacheApiSamples, TfApis, TfApiSamples, UserApis, UserApiSamples, _wrapCallable, };
export default Apis;
