export type UrlConfig = {
    /**
     * - Decsuite is the base endpoint URL for the Decision Suite backend.
     */
    decsuite?: string;
    /**
     * - Tfinfer is the base endpoint URL for TensorFlow ML inference.
     */
    tfinfer?: string;
    /**
     * - Userz is the base endpoint URL for user authentication and tokens.
     */
    userz?: string;
};
export type SdkConfig = {
    /**
     * - Token is an optional static initial bearer token.
     */
    token?: string;
    /**
     * - App is an optional client application identifier.
     */
    app?: string;
    /**
     * - Urls specifies the backend service endpoint URLs.
     */
    urls?: UrlConfig;
    /**
     * - CacheUrl is the base storage URL for SQLite models and dashboards cache.
     */
    cache_url?: string;
    /**
     * - MemoryCache enables purely ephemeral in-memory SQLite and token storage.
     */
    memory_cache?: boolean;
};
/**
 * Base service URLs for decsuite, tfinfer, and userz.
 * @typedef {Object} UrlConfig
 * @property {string} [decsuite] - Decsuite is the base endpoint URL for the Decision Suite backend.
 * @property {string} [tfinfer] - Tfinfer is the base endpoint URL for TensorFlow ML inference.
 * @property {string} [userz] - Userz is the base endpoint URL for user authentication and tokens.
 */
/**
 * Configuration options for Infinity6 SDK client.
 * @typedef {Object} SdkConfig
 * @property {string} [token] - Token is an optional static initial bearer token.
 * @property {string} [app] - App is an optional client application identifier.
 * @property {UrlConfig} [urls] - Urls specifies the backend service endpoint URLs.
 * @property {string} [cache_url] - CacheUrl is the base storage URL for SQLite models and dashboards cache.
 * @property {boolean} [memory_cache] - MemoryCache enables purely ephemeral in-memory SQLite and token storage.
 */
/**
 * Returns the default configuration preset.
 * @returns {SdkConfig}
 */
export declare function defaultConfig(): SdkConfig;
/**
 * Returns the sandbox configuration preset.
 * @returns {SdkConfig}
 */
export declare function sandboxConfig(): SdkConfig;
/**
 * Returns the staging configuration preset.
 * @returns {SdkConfig}
 */
export declare function stagingConfig(): SdkConfig;
export type InferRunOptions = {
    /**
     * - Dataset is the target dataset name.
     */
    dataset: string;
    /**
     * - ModelName is the registered ML model identifier.
     */
    model_name: string;
    /**
     * - Partitions filters the query to specific key-value partition values.
     */
    partitions?: Record<string, string>;
    /**
     * - Params provides dynamic model feature input parameters.
     */
    params?: any;
    /**
     * - SessionId is the active user session identifier.
     */
    session_id?: string;
    /**
     * - UserId is the active end-user identifier.
     */
    user_id?: string;
    /**
     * - EventApi specifies an optional telemetry event API endpoint.
     */
    event_api?: string;
    /**
     * - Limit specifies the maximum number of recommendation candidates.
     */
    limit?: number;
    /**
     * - SqliteUrl provides an optional direct download/local URL for the model database.
     */
    sqlite_url?: string;
};
export type DashQueryOptions = {
    /**
     * - Dataset is the target dataset name.
     */
    dataset: string;
    /**
     * - DashName identifies the named SQL query within the dashboard table.
     */
    dash_name: string;
    /**
     * - Table is the analytical dashboard table name or path.
     */
    table?: string;
    /**
     * - Partitions filters the query to specific key-value partition values.
     */
    partitions?: Record<string, string>;
    /**
     * - Params provides optional query parameter values.
     */
    params?: any;
    /**
     * - SqliteUrl provides an optional direct download/local URL for the SQLite database.
     */
    sqlite_url?: string;
};
export type DashQueryOptions = {
    /**
     * - Dataset is the target dataset name.
     */
    dataset: string;
    /**
     * - DashName identifies the named SQL query within the dashboard table.
     */
    dash_name: string;
    /**
     * - Table is the analytical dashboard table name or path.
     */
    table?: string;
    /**
     * - Partitions filters the query to specific key-value partition values.
     */
    partitions?: Record<string, string>;
    /**
     * - Params provides optional query parameter values.
     */
    params?: any;
    /**
     * - SqliteUrl provides an optional direct download/local URL for the SQLite database.
     */
    sqlite_url?: string;
};
export type IngestUploadOptions = {
    dataset: string;
    table: string;
    partitions: Record<string, string>;
    streams: Array<any>;
    onprogress: Function;
    timeout: any;
    workers: number;
};
export type Services = import("../services/services.js").Services;
export type ServiceOptions = import("../invoker/invoker.js").ServiceOptions;
export type i6JsonEmbedded<T> = T;
export type Grant = 1 | 2 | 4 | 8 | number;
export type apiDatasetCreateCustomerPortalParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetCreateCustomerPortalReq = {
    params: apiDatasetCreateCustomerPortalParams;
    payload: apiDatasetCreateCustomerPortalReqPayload;
};
export type apiDatasetCreateCustomerPortalReqPayload = {
    /**
     * - [Go: string] Preferred locale for customer portal.
     */
    locale: string;
    /**
     * - [Go: string] Return URL after customer portal session.
     */
    return_url: string;
};
export type apiDatasetCreateCustomerPortalResp = {
    payload: apiDatasetCreateCustomerPortalRespPayload;
};
export type apiDatasetCreateCustomerPortalRespPayload = {
    /**
     * - [Go: string] Stripe customer portal URL.
     */
    url: string;
};
export type apiDatasetCreateStoreParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetCreateStoreReq = {
    params: apiDatasetCreateStoreParams;
    payload: apiDatasetCreateStoreReqPayload;
};
export type apiDatasetCreateStoreReqPayload = {
    /**
     * - Store details.
     */
    store: apiDatasetCreateStoreReqPayloadStore;
};
export type apiDatasetCreateStoreReqPayloadStore = {
    /**
     * - [Go: storeid.StoreId] Unique identifier of the store.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store.
     */
    name: string;
    /**
     * - Solution domains associated with this store.
     */
    solution_domains: Array<apiDatasetCreateStoreReqPayloadStoreSolutionDomainsElement>;
};
export type apiDatasetCreateStoreReqPayloadStoreSolutionDomainsElement = string;
export type apiDatasetCreateStoreResp = object;
export type apiDatasetDatasetSolutionsParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetDatasetSolutionsReq = {
    params: apiDatasetDatasetSolutionsParams;
};
export type apiDatasetDatasetSolutionsResp = {
    payload: apiDatasetDatasetSolutionsRespPayload;
};
export type apiDatasetDatasetSolutionsRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Active solutions enabled on the dataset.
     */
    solutions: Array<apiDatasetDatasetSolutionsRespPayloadSolutionsElement>;
};
export type apiDatasetDatasetSolutionsRespPayloadSolutionsElement = string;
export type apiDatasetDomainGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetDomainGetQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
};
export type apiDatasetDomainGetReq = {
    params: apiDatasetDomainGetParams;
    query: apiDatasetDomainGetQuery;
};
export type apiDatasetDomainGetResp = {
    payload: apiDatasetDomainGetRespPayload;
};
export type apiDatasetDomainGetRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Solution domain mappings.
     */
    solutions: Array<apiDatasetDomainGetRespPayloadSolutionsElement>;
    /**
     * - [Go: storeid.StoreId] Store ID queried.
     */
    store_id: string;
};
export type apiDatasetDomainGetRespPayloadSolutionsElement = {
    /**
     * - [Go: domain.Domain]
     */
    domain: string;
    /**
     * - [Go: solution.Solution]
     */
    solution: string;
};
export type apiDatasetGetSubscriptionParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution product.
     */
    solution: string;
};
export type apiDatasetGetSubscriptionReq = {
    params: apiDatasetGetSubscriptionParams;
};
export type apiDatasetGetSubscriptionResp = {
    payload: apiDatasetGetSubscriptionRespPayload;
};
export type apiDatasetGetSubscriptionRespPayload = {
    /**
     * - [Go: time.Time] Cancellation timestamp in UTC.
     */
    cancel_at: dszTime;
    /**
     * - [Go: bool] Whether subscription will be canceled at period end.
     */
    cancel_at_period_end: boolean;
    /**
     * - [Go: time.Time] Subscription creation timestamp in UTC.
     */
    created_at: dszTime;
    /**
     * - [Go: time.Time] Current billing period end timestamp in UTC.
     */
    current_period_end_at: dszTime;
    /**
     * - [Go: time.Time] Current billing period start timestamp in UTC.
     */
    current_period_start_at: dszTime;
    /**
     * - [Go: time.Time] Next invoice timestamp in UTC.
     */
    next_invoice_at: dszTime;
    /**
     * - [Go: string] Lookup key of base price in Stripe.
     */
    plan_key: string;
    /**
     * - [Go: string] Subscription status in Stripe.
     */
    status: string;
    /**
     * - [Go: time.Time] Trial end timestamp in UTC.
     */
    trial_end_at: dszTime;
    /**
     * - [Go: time.Time] Trial start timestamp in UTC.
     */
    trial_start_at: dszTime;
};
export type apiDatasetListDatasetsParams = {
    /**
     * - [Go: string] User identifier (id).
     */
    userId: string;
};
export type apiDatasetListDatasetsReq = {
    params: apiDatasetListDatasetsParams;
};
export type apiDatasetListDatasetsResp = {
    payload: apiDatasetListDatasetsRespPayload;
};
export type apiDatasetListDatasetsRespPayload = {
    /**
     * - List of datasets available to the user.
     */
    datasets: Array<apiDatasetListDatasetsRespPayloadDatasetsElement>;
};
export type apiDatasetListDatasetsRespPayloadDatasetsElement = {
    /**
     * - [Go: grants.Grant] Compact grant bitmask held by the user on this dataset.
     */
    grants: Grant;
    /**
     * - [Go: string] Unique identifier of the dataset.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the dataset.
     */
    name: string;
};
export type apiDatasetListPaymentsParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetListPaymentsReq = {
    params: apiDatasetListPaymentsParams;
};
export type apiDatasetListPaymentsResp = {
    payload: apiDatasetListPaymentsRespPayload;
};
export type apiDatasetListPaymentsRespPayload = {
    /**
     * - Payment invoice records.
     */
    payments: Array<apiDatasetListPaymentsRespPayloadPaymentsElement>;
};
export type apiDatasetListPaymentsRespPayloadPaymentsElement = {
    /**
     * - [Go: int64]
     */
    amount_due: number;
    /**
     * - [Go: int64]
     */
    amount_paid: number;
    /**
     * - [Go: time.Time]
     */
    created: dszTime;
    /**
     * - [Go: string]
     */
    currency: string;
    /**
     * - [Go: string]
     */
    id: string;
    /**
     * - [Go: string]
     */
    invoice_pdf_url: string;
    lines: Array<apiDatasetListPaymentsRespPayloadPaymentsElementLinesElement>;
    /**
     * - [Go: string]
     */
    number: string;
    /**
     * - [Go: time.Time]
     */
    period_end: dszTime;
    /**
     * - [Go: time.Time]
     */
    period_start: dszTime;
    /**
     * - [Go: string]
     */
    receipt_pdf_url: string;
    /**
     * - [Go: string]
     */
    status: string;
};
export type apiDatasetListPaymentsRespPayloadPaymentsElementLinesElement = {
    /**
     * - [Go: int64]
     */
    amount: number;
    /**
     * - [Go: string]
     */
    description: string;
    /**
     * - [Go: string]
     */
    id: string;
    /**
     * - [Go: solution.Solution]
     */
    solution: string;
};
export type apiDatasetListPlansParams = {
    /**
     * - [Go: solution.Solution] Solution product identifier.
     */
    solution: string;
};
export type apiDatasetListPlansReq = {
    params: apiDatasetListPlansParams;
};
export type apiDatasetListPlansResp = {
    payload: apiDatasetListPlansRespPayload;
};
export type apiDatasetListPlansRespPayload = {
    /**
     * - Available subscription plans.
     */
    plans: Array<apiDatasetListPlansRespPayloadPlansElement>;
};
export type apiDatasetListPlansRespPayloadPlansElement = {
    /**
     * - [Go: int64]
     */
    amount: number;
    /**
     * - [Go: string]
     */
    currency: string;
    /**
     * - [Go: string]
     */
    description: string;
    /**
     * - [Go: string]
     */
    frequency: string;
    /**
     * - [Go: int64]
     */
    included_requests: number;
    /**
     * - [Go: bool]
     */
    included_requests_unlimited: boolean;
    /**
     * - [Go: string]
     */
    key: string;
    /**
     * - [Go: int64]
     */
    lic_amount: number;
    /**
     * - [Go: string]
     */
    name: string;
    /**
     * - [Go: int64]
     */
    req_amount: number;
    /**
     * - [Go: string]
     */
    req_amount_decimal: string;
    /**
     * - [Go: string]
     */
    tier: string;
};
export type apiDatasetListStoresParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetListStoresReq = {
    params: apiDatasetListStoresParams;
};
export type apiDatasetListStoresResp = {
    payload: apiDatasetListStoresRespPayload;
};
export type apiDatasetListStoresRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Stores configured for the dataset.
     */
    stores: Array<apiDatasetListStoresRespPayloadStoresElement>;
};
export type apiDatasetListStoresRespPayloadStoresElement = {
    /**
     * - [Go: storeid.StoreId] Unique identifier of the store.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store.
     */
    name: string;
    /**
     * - Solution domains associated with this store.
     */
    solution_domains: Array<apiDatasetListStoresRespPayloadStoresElementSolutionDomainsElement>;
};
export type apiDatasetListStoresRespPayloadStoresElementSolutionDomainsElement = string;
export type apiDatasetModelGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Model name.
     */
    model_name: string;
};
export type apiDatasetModelGetReq = {
    params: apiDatasetModelGetParams;
    payload: apiDatasetModelGetReqPayload;
};
export type apiDatasetModelGetReqPayload = {
    /**
     * - Partition key-value pairs.
     */
    model_partitions: Record<apiDatasetModelGetReqPayloadModelPartitionsKey, apiDatasetModelGetReqPayloadModelPartitionsValue>;
    /**
     * - [Go: string] Model version.
     */
    model_version: string;
};
export type apiDatasetModelGetReqPayloadModelPartitionsKey = string;
export type apiDatasetModelGetReqPayloadModelPartitionsValue = string;
export type apiDatasetModelGetResp = {
    payload: apiDatasetModelGetRespPayload;
};
export type apiDatasetModelGetRespPayload = {
    /**
     * - List of model files with signed access URLs.
     */
    urls: Array<apiDatasetModelGetRespPayloadUrlsElement>;
};
export type apiDatasetModelGetRespPayloadUrlsElement = {
    /**
     * - [Go: string] File name.
     */
    name: string;
    /**
     * - [Go: string] Signed URL.
     */
    url: string;
};
export type apiDatasetResultLastBatchSummaryParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset.
     */
    dataset: string;
};
export type apiDatasetResultLastBatchSummaryQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
    /**
     * - [Go: laketbnamez.TableName] Table of the batch in question.
     */
    table: string;
};
export type apiDatasetResultLastBatchSummaryReq = {
    params: apiDatasetResultLastBatchSummaryParams;
    query: apiDatasetResultLastBatchSummaryQuery;
};
export type apiDatasetResultLastBatchSummaryResp = {
    payload: apiDatasetResultLastBatchSummaryRespPayload;
};
export type apiDatasetResultLastBatchSummaryRespPayload = {
    /**
     * - Summary of the batch data loaded into the store datalake.
     */
    data: apiDatasetResultLastBatchSummaryRespPayloadData;
};
export type apiDatasetResultLastBatchSummaryRespPayloadData = {
    /**
     * - Summaries of distinct and null counts per column.
     */
    column_summaries: Array<apiDatasetResultLastBatchSummaryRespPayloadDataColumnSummariesElement>;
    /**
     * - [Go: string] Batch ingestion date.
     */
    ingested_at: string;
    /**
     * - [Go: int] Number of rows in the batch.
     */
    row_count: number;
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type apiDatasetResultLastBatchSummaryRespPayloadDataColumnSummariesElement = {
    /**
     * - [Go: string] Name of the column.
     */
    column_name: string;
    /**
     * - [Go: int] Number of distinct values in the column.
     */
    distinct_count: number;
    /**
     * - [Go: int] Number of null values in the column.
     */
    null_count: number;
};
export type apiDatasetResultRelevanceFashionCatalogParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset.
     */
    dataset: string;
};
export type apiDatasetResultRelevanceFashionCatalogQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
};
export type apiDatasetResultRelevanceFashionCatalogReq = {
    params: apiDatasetResultRelevanceFashionCatalogParams;
    query: apiDatasetResultRelevanceFashionCatalogQuery;
};
export type apiDatasetResultRelevanceFashionCatalogResp = {
    payload: apiDatasetResultRelevanceFashionCatalogRespPayload;
};
export type apiDatasetResultRelevanceFashionCatalogRespPayload = {
    /**
     * - Store simple catalog loaded from the datalake file.
     */
    data: Array<apiDatasetResultRelevanceFashionCatalogRespPayloadDataElement>;
};
export type apiDatasetResultRelevanceFashionCatalogRespPayloadDataElement = {
    /**
     * - [Go: string] SKU description.
     */
    sku_ds: string;
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
    /**
     * - [Go: storeid.StoreId] Store identifier.
     */
    store_id: string;
};
export type apiDatasetSignedUrlParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetSignedUrlReq = {
    params: apiDatasetSignedUrlParams;
    payload: apiDatasetSignedUrlReqPayload;
};
export type apiDatasetSignedUrlReqPayload = {
    /**
     * - Paths to sign.
     */
    paths: Array<apiDatasetSignedUrlReqPayloadPathsElement>;
};
export type apiDatasetSignedUrlReqPayloadPathsElement = {
    /**
     * - [Go: fszsignmethod.SignMethod]
     */
    method: string;
    /**
     * - [Go: laketbpathz.Path]
     */
    path: string;
};
export type apiDatasetSignedUrlResp = {
    payload: apiDatasetSignedUrlRespPayload;
};
export type apiDatasetSignedUrlRespPayload = {
    /**
     * - Signed URLs.
     */
    urls: Array<apiDatasetSignedUrlRespPayloadUrlsElement>;
};
export type apiDatasetSignedUrlRespPayloadUrlsElement = {
    /**
     * - [Go: string]
     */
    url: string;
};
export type apiDatasetStoreDisplayCreateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetStoreDisplayCreateReq = {
    params: apiDatasetStoreDisplayCreateParams;
    payload: apiDatasetStoreDisplayCreateReqPayload;
};
export type apiDatasetStoreDisplayCreateReqPayload = {
    /**
     * - Store display details.
     */
    display: apiDatasetStoreDisplayCreateReqPayloadDisplay;
    /**
     * - [Go: storeid.StoreId] Store ID.
     */
    store_id: string;
};
export type apiDatasetStoreDisplayCreateReqPayloadDisplay = {
    /**
     * - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store display.
     */
    name: string;
};
export type apiDatasetStoreDisplayCreateResp = {
    payload: apiDatasetStoreDisplayCreateRespPayload;
};
export type apiDatasetStoreDisplayCreateRespPayload = {
    /**
     * - Created store display details.
     */
    display: apiDatasetStoreDisplayCreateRespPayloadDisplay;
};
export type apiDatasetStoreDisplayCreateRespPayloadDisplay = {
    /**
     * - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store display.
     */
    name: string;
};
export type apiDatasetStoreDisplayListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetStoreDisplayListQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to filter displays.
     */
    store_id: string;
};
export type apiDatasetStoreDisplayListReq = {
    params: apiDatasetStoreDisplayListParams;
    query: apiDatasetStoreDisplayListQuery;
};
export type apiDatasetStoreDisplayListResp = {
    payload: apiDatasetStoreDisplayListRespPayload;
};
export type apiDatasetStoreDisplayListRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Displays configured for the store.
     */
    displays: Array<apiDatasetStoreDisplayListRespPayloadDisplaysElement>;
    /**
     * - [Go: storeid.StoreId] Store ID queried.
     */
    store_id: string;
};
export type apiDatasetStoreDisplayListRespPayloadDisplaysElement = {
    /**
     * - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store display.
     */
    name: string;
};
export type apiDatasetStripeCheckoutReq = {
    payload: apiDatasetStripeCheckoutReqPayload;
};
export type apiDatasetStripeCheckoutReqPayload = {
    /**
     * - [Go: string] Base64 state token with checkout metadata.
     */
    campaign_state: string;
    /**
     * - [Go: string] URL to redirect after canceled checkout.
     */
    cancel_url: string;
    /**
     * - [Go: string] Dataset name.
     */
    dataset_name: string;
    /**
     * - [Go: string] Document/tax ID of buyer.
     */
    document: string;
    /**
     * - [Go: string] Email of buyer in Stripe.
     */
    payment_email: string;
    /**
     * - [Go: string] Phone of buyer.
     */
    payment_phone: string;
    /**
     * - [Go: string] Plan key to buy.
     */
    plan: string;
    /**
     * - [Go: string] URL to redirect after successful checkout.
     */
    success_url: string;
    /**
     * - [Go: string] Optional callback URL for redeeming checkout artifact ticket.
     */
    user_exchange_callback_url: string;
};
export type apiDatasetStripeCheckoutResp = {
    payload: apiDatasetStripeCheckoutRespPayload;
};
export type apiDatasetStripeCheckoutRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier created after payment.
     */
    dataset: string;
    /**
     * - [Go: string] Checkout session ID.
     */
    id: string;
    /**
     * - [Go: string] Checkout session URL.
     */
    url: string;
};
export type apiDatasetTableGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Table file path without scheme.
     */
    path: string;
};
export type apiDatasetTableGetReq = {
    params: apiDatasetTableGetParams;
};
export type apiDatasetTableGetResp = {
    headers: apiDatasetTableGetRespHeaders;
};
export type apiDatasetTableGetRespHeaders = {
    /**
     * - [Go: string] Redirect location URL.
     */
    location: string;
};
export type apiDatasetTableListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetTableListQuery = {
    /**
     * - [Go: string] Pagination cursor.
     */
    from_cursor: string;
    /**
     * - [Go: int] Limit results count.
     */
    limit: number;
    /**
     * - [Go: laketbpathz.Path] Path to list.
     */
    path: string;
    /**
     * - [Go: bool] Whether to list recursively.
     */
    recursive: boolean;
    /**
     * - [Go: fszsignmethod.SignMethod] Sign method for presigned URLs.
     */
    sign_method: string;
    /**
     * - [Go: bool] Whether to include file stats.
     */
    stat: boolean;
};
export type apiDatasetTableListReq = {
    params: apiDatasetTableListParams;
    query: apiDatasetTableListQuery;
};
export type apiDatasetTableListResp = {
    payload: apiDatasetTableListRespPayload;
};
export type apiDatasetTableListRespPayload = {
    /**
     * - Files and tables found.
     */
    files: Array<apiDatasetTableListRespPayloadFilesElement>;
    /**
     * - [Go: string] Next page pagination cursor.
     */
    next_cursor: string;
};
export type apiDatasetTableListRespPayloadFilesElement = {
    /**
     * - [Go: laketbpathz.Path] Path of file or table.
     */
    path: string;
    /**
     * - [Go: string] Presigned access URL.
     */
    signed_url: string;
    /**
     * - [Go: fsz.FileStat] File metadata and stats.
     */
    stat: dszFileStat;
};
export type apiDatasetUpdatePaymentAutoRenewParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution domain.
     */
    solution: string;
};
export type apiDatasetUpdatePaymentAutoRenewReq = {
    params: apiDatasetUpdatePaymentAutoRenewParams;
    payload: apiDatasetUpdatePaymentAutoRenewReqPayload;
};
export type apiDatasetUpdatePaymentAutoRenewReqPayload = {
    /**
     * - [Go: bool] Auto-renew preference flag.
     */
    auto_renew: boolean;
};
export type apiDatasetUpdatePaymentAutoRenewResp = object;
export type apiDatasetUpdateSubscriptionPlanParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution product.
     */
    solution: string;
};
export type apiDatasetUpdateSubscriptionPlanReq = {
    params: apiDatasetUpdateSubscriptionPlanParams;
    payload: apiDatasetUpdateSubscriptionPlanReqPayload;
};
export type apiDatasetUpdateSubscriptionPlanReqPayload = {
    /**
     * - [Go: string] Lookup key of new Stripe price.
     */
    plan: string;
};
export type apiDatasetUpdateSubscriptionPlanResp = object;
export type apiIngestEventRelevanceFashionCatalogParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the catalog data.
     */
    dataset: string;
};
export type apiIngestEventRelevanceFashionCatalogReq = {
    params: apiIngestEventRelevanceFashionCatalogParams;
    payload: apiIngestEventRelevanceFashionCatalogReqPayload;
};
export type apiIngestEventRelevanceFashionCatalogReqPayload = {
    /**
     * - [Go: string] Catalog entry id.
     */
    id: string;
    /**
     * - [Go: bool] Whether the SKU is inactive.
     */
    inactive: boolean;
    /**
     * - [Go: string] Product identifier.
     */
    product_id: string;
    /**
     * - [Go: string] SKU description.
     */
    sku_ds: string;
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type apiIngestEventRelevanceFashionCatalogResp = object;
export type apiIngestEventRelevanceFashionEventParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the event data.
     */
    dataset: string;
};
export type apiIngestEventRelevanceFashionEventReq = {
    params: apiIngestEventRelevanceFashionEventParams;
    payload: apiIngestEventRelevanceFashionEventReqPayload;
};
export type apiIngestEventRelevanceFashionEventReqPayload = {
    /**
     * - AddToCart event payload. SkuId is required; price must be non-negative.
     */
    add_to_cart: apiIngestEventRelevanceFashionEventReqPayloadAddToCart;
    /**
     * - Click event payload. SkuId is required; price must be non-negative.
     */
    click: apiIngestEventRelevanceFashionEventReqPayloadClick;
    /**
     * - [Go: time.Time] Timestamp of event creation (required).
     */
    created_at: dszTime;
    /**
     * - [Go: string] Optional display identifier.
     */
    display_id: string;
    /**
     * - [Go: string] Unique identifier for the event (required).
     */
    id: string;
    /**
     * - Purchase event payload. OrderId is required and skus must not be empty.
     */
    purchase: apiIngestEventRelevanceFashionEventReqPayloadPurchase;
    /**
     * - Recraw event payload representing raw recommendations. RecId, ModelId, and Payload are required.
     */
    recraw: apiIngestEventRelevanceFashionEventReqPayloadRecraw;
    /**
     * - Recshow event payload representing displayed recommendations. RecId and Payload are required.
     */
    recshow: apiIngestEventRelevanceFashionEventReqPayloadRecshow;
    /**
     * - RemoveFromCart event payload. SkuId is required; price must be non-negative.
     */
    remove_from_cart: apiIngestEventRelevanceFashionEventReqPayloadRemoveFromCart;
    /**
     * - Search event payload. Text is required.
     */
    search: apiIngestEventRelevanceFashionEventReqPayloadSearch;
    /**
     * - [Go: string] Identifier of the user session (required).
     */
    session_id: string;
    /**
     * - [Go: string] Identifier of the store (required).
     */
    store_id: string;
    /**
     * - [Go: string] Optional user identifier.
     */
    user_id: string;
};
export type apiIngestEventRelevanceFashionEventReqPayloadAddToCart = {
    /**
     * - [Go: float64] Price of the added SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
export type apiIngestEventRelevanceFashionEventReqPayloadClick = {
    /**
     * - [Go: float64] Price of the clicked SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
export type apiIngestEventRelevanceFashionEventReqPayloadPurchase = {
    /**
     * - [Go: string] Order identifier (required).
     */
    order_id: string;
    /**
     * - List of purchased SKUs (must not be empty).
     */
    skus: Array<apiIngestEventRelevanceFashionEventReqPayloadPurchaseSkusElement>;
};
export type apiIngestEventRelevanceFashionEventReqPayloadPurchaseSkusElement = {
    /**
     * - [Go: int64] Quantity of the purchased item (must be greater than 0).
     */
    qtty: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
    /**
     * - [Go: float64] Unit price of the item (non-negative).
     */
    unit_price: number;
};
export type apiIngestEventRelevanceFashionEventReqPayloadRecraw = {
    /**
     * - [Go: string] Model identifier (required).
     */
    model_id: string;
    /**
     * - [Go: string] Model version string.
     */
    model_version: string;
    /**
     * - [Go: string] Raw recommendation payload (required).
     */
    payload: string;
    /**
     * - [Go: string] Recommendation identifier (required).
     */
    rec_id: string;
};
export type apiIngestEventRelevanceFashionEventReqPayloadRecshow = {
    /**
     * - [Go: string] Model identifier.
     */
    model_id: string;
    /**
     * - [Go: string] Model version string.
     */
    model_version: string;
    /**
     * - [Go: string] Displayed recommendation payload (required).
     */
    payload: string;
    /**
     * - [Go: string] Recommendation identifier (required).
     */
    rec_id: string;
};
export type apiIngestEventRelevanceFashionEventReqPayloadRemoveFromCart = {
    /**
     * - [Go: float64] Price of the removed SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
export type apiIngestEventRelevanceFashionEventReqPayloadSearch = {
    /**
     * - [Go: string] Search query text (required).
     */
    text: string;
};
export type apiIngestEventRelevanceFashionEventResp = object;
export type apiIngestGetUrlParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
     */
    dataset: string;
};
export type apiIngestGetUrlReq = {
    params: apiIngestGetUrlParams;
    payload: apiIngestGetUrlReqPayload;
};
export type apiIngestGetUrlReqPayload = {
    /**
     * - [Go: int] Number of presigned upload URLs to generate.
     */
    amount: number;
    /**
     * - Partition key/value pairs that select the table partition the files are ingested into.
     */
    partitions: Record<apiIngestGetUrlReqPayloadPartitionsKey, apiIngestGetUrlReqPayloadPartitionsValue>;
    /**
     * - [Go: laketbnamez.TableName] Name of the table, inside the dataset, that receives the uploaded files.
     */
    table: string;
};
export type apiIngestGetUrlReqPayloadPartitionsKey = string;
export type apiIngestGetUrlReqPayloadPartitionsValue = string;
export type apiIngestGetUrlResp = {
    payload: apiIngestGetUrlRespPayload;
};
export type apiIngestGetUrlRespPayload = {
    /**
     * - [Go: string] Ingestion token that identifies this ingestion and ties the uploaded files together.
     */
    ingest_id: string;
    /**
     * - Presigned PUT URLs, one per requested file; upload each file to its URL.
     */
    uploads: Array<apiIngestGetUrlRespPayloadUploadsElement>;
};
export type apiIngestGetUrlRespPayloadUploadsElement = string;
export type apiIngestLastBatchSummaryParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
     */
    dataset: string;
};
export type apiIngestLastBatchSummaryQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID associated with the ingestion.
     */
    store_id: string;
    /**
     * - [Go: laketbnamez.TableName] Name of the table inside the dataset.
     */
    table: string;
};
export type apiIngestLastBatchSummaryReq = {
    params: apiIngestLastBatchSummaryParams;
    query: apiIngestLastBatchSummaryQuery;
};
export type apiIngestLastBatchSummaryResp = {
    payload: apiIngestLastBatchSummaryRespPayload;
};
export type apiIngestLastBatchSummaryRespPayload = {
    /**
     * - Summaries of distinct and null counts per column.
     */
    column_summaries: Array<apiIngestLastBatchSummaryRespPayloadColumnSummariesElement>;
    /**
     * - [Go: string] Timestamp when the batch was successfully ingested.
     */
    ingested_at: string;
    /**
     * - [Go: int] Total number of successfully ingested rows.
     */
    row_count: number;
    /**
     * - [Go: storeid.StoreId] Store ID associated with the ingestion.
     */
    store_id: string;
};
export type apiIngestLastBatchSummaryRespPayloadColumnSummariesElement = {
    /**
     * - [Go: string] Name of the column.
     */
    column_name: string;
    /**
     * - [Go: int] Number of distinct values in the column.
     */
    distinct_count: number;
    /**
     * - [Go: int] Number of null values in the column.
     */
    null_count: number;
};
export type apiIngestStreamRelevanceFashionCatalogParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the stream data.
     */
    dataset: string;
};
export type apiIngestStreamRelevanceFashionCatalogReq = {
    params: apiIngestStreamRelevanceFashionCatalogParams;
    payload: apiIngestStreamRelevanceFashionCatalogReqPayload;
};
export type apiIngestStreamRelevanceFashionCatalogReqPayload = {
    /**
     * - Catalog items to ingest.
     */
    data: Array<apiIngestStreamRelevanceFashionCatalogReqPayloadDataElement>;
};
export type apiIngestStreamRelevanceFashionCatalogReqPayloadDataElement = {
    /**
     * - [Go: string] Catalog entry id.
     */
    id: string;
    /**
     * - [Go: bool] Whether the SKU is inactive.
     */
    inactive: boolean;
    /**
     * - [Go: string] Product identifier.
     */
    product_id: string;
    /**
     * - [Go: string] SKU description.
     */
    sku_ds: string;
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type apiIngestStreamRelevanceFashionCatalogResp = {
    payload: apiIngestStreamRelevanceFashionCatalogRespPayload;
};
export type apiIngestStreamRelevanceFashionCatalogRespPayload = {
    /**
     * - [Go: int] Number of ingested catalog items.
     */
    count: number;
};
export type apiIngestStreamRelevanceFashionEventParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the stream data.
     */
    dataset: string;
};
export type apiIngestStreamRelevanceFashionEventReq = {
    params: apiIngestStreamRelevanceFashionEventParams;
    payload: apiIngestStreamRelevanceFashionEventReqPayload;
};
export type apiIngestStreamRelevanceFashionEventReqPayload = {
    /**
     * - Telemetry events to ingest.
     */
    data: Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElement>;
};
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElement = {
    /**
     * - AddToCart event payload. Mutually exclusive with other payloads.
     */
    add_to_cart: apiIngestStreamRelevanceFashionEventReqPayloadDataElementAddToCart;
    /**
     * - Click event payload. Mutually exclusive with other payloads.
     */
    click: apiIngestStreamRelevanceFashionEventReqPayloadDataElementClick;
    /**
     * - [Go: time.Time] Timestamp of event creation (required).
     */
    created_at: dszTime;
    /**
     * - [Go: string] Optional display identifier.
     */
    display_id: string;
    /**
     * - [Go: string] Unique identifier for the event (required).
     */
    id: string;
    /**
     * - Purchase event payload. Mutually exclusive with other payloads.
     */
    purchase: apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchase;
    /**
     * - Recraw event payload. Mutually exclusive with other payloads.
     */
    recraw: apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecraw;
    /**
     * - Recshow event payload. Mutually exclusive with other payloads.
     */
    recshow: apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecshow;
    /**
     * - RemoveFromCart event payload. Mutually exclusive with other payloads.
     */
    remove_from_cart: apiIngestStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart;
    /**
     * - Search event payload. Mutually exclusive with other payloads.
     */
    search: apiIngestStreamRelevanceFashionEventReqPayloadDataElementSearch;
    /**
     * - [Go: string] Identifier of the user session (required).
     */
    session_id: string;
    /**
     * - [Go: string] Identifier of the store (required).
     */
    store_id: string;
    /**
     * - [Go: string] Optional user identifier.
     */
    user_id: string;
};
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElementAddToCart = {
    /**
     * - [Go: float64] Price of the added SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElementClick = {
    /**
     * - [Go: float64] Price of the clicked SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchase = {
    /**
     * - [Go: string] Order identifier (required).
     */
    order_id: string;
    /**
     * - List of purchased SKUs (must not be empty).
     */
    skus: Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement>;
};
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement = {
    /**
     * - [Go: int64] Quantity of the purchased item (must be greater than 0).
     */
    qtty: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
    /**
     * - [Go: float64] Unit price of the item (non-negative).
     */
    unit_price: number;
};
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecraw = {
    /**
     * - [Go: string] Model identifier (required).
     */
    model_id: string;
    /**
     * - [Go: string] Model version string.
     */
    model_version: string;
    /**
     * - [Go: string] Raw recommendation payload (required).
     */
    payload: string;
    /**
     * - [Go: string] Recommendation identifier (required).
     */
    rec_id: string;
};
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecshow = {
    /**
     * - [Go: string] Model identifier.
     */
    model_id: string;
    /**
     * - [Go: string] Model version string.
     */
    model_version: string;
    /**
     * - [Go: string] Displayed recommendation payload (required).
     */
    payload: string;
    /**
     * - [Go: string] Recommendation identifier (required).
     */
    rec_id: string;
};
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart = {
    /**
     * - [Go: float64] Price of the removed SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElementSearch = {
    /**
     * - [Go: string] Search query text (required).
     */
    text: string;
};
export type apiIngestStreamRelevanceFashionEventResp = {
    payload: apiIngestStreamRelevanceFashionEventRespPayload;
};
export type apiIngestStreamRelevanceFashionEventRespPayload = {
    /**
     * - [Go: int] Number of ingested telemetry events.
     */
    count: number;
};
export type apiPipeGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Pipeline id.
     */
    id: string;
};
export type apiPipeGetReq = {
    params: apiPipeGetParams;
};
export type apiPipeGetResp = {
    payload: apiPipeGetRespPayload;
};
export type apiPipeGetRespPayload = {
    pipeline: apiPipeGetRespPayloadPipeline;
};
export type apiPipeGetRespPayloadPipeline = {
    /**
     * - [Go: string] Key identifying runs that cannot overlap.
     */
    concurrent_id: string;
    /**
     * - [Go: string] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Pipeline id.
     */
    id: string;
    /**
     * - [Go: string] Pipeline name.
     */
    name: string;
    /**
     * - [Go: solutiondomain.SolutionDomain] Solution domain of the pipeline.
     */
    solution_domain: string;
    /**
     * - Pipeline states, one per status change.
     */
    states: Array<apiPipeGetRespPayloadPipelineStatesElement>;
};
export type apiPipeGetRespPayloadPipelineStatesElement = {
    /**
     * - [Go: string] State creation time.
     */
    created_at: string;
    /**
     * - Params of the run at this state.
     */
    params: Record<apiPipeGetRespPayloadPipelineStatesElementParamsKey, apiPipeGetRespPayloadPipelineStatesElementParamsValue>;
    /**
     * - [Go: string] State status.
     */
    status: string;
};
export type apiPipeGetRespPayloadPipelineStatesElementParamsKey = string;
export type apiPipeGetRespPayloadPipelineStatesElementParamsValue = any;
export type apiPipeListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipeListQuery = {
    /**
     * - [Go: string] Cursor to fetch the next page.
     */
    cursor: string;
    /**
     * - [Go: int] Maximum number of results.
     */
    limit: number;
    /**
     * - [Go: string] Filter by pipeline name.
     */
    name: string;
    /**
     * - [Go: solutiondomain.SolutionDomain] Filter by solution domain.
     */
    solution_domain: string;
    /**
     * - [Go: string] Filter by pipeline status.
     */
    status: string;
};
export type apiPipeListReq = {
    params: apiPipeListParams;
    query: apiPipeListQuery;
};
export type apiPipeListResp = {
    payload: apiPipeListRespPayload;
};
export type apiPipeListRespPayload = {
    /**
     * - [Go: string] Cursor for the next page.
     */
    cursor: string;
    /**
     * - List of pipelines.
     */
    pipelines: Array<apiPipeListRespPayloadPipelinesElement>;
};
export type apiPipeListRespPayloadPipelinesElement = {
    /**
     * - [Go: string] Key identifying runs that cannot overlap.
     */
    concurrent_id: string;
    /**
     * - [Go: string] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Pipeline id.
     */
    id: string;
    /**
     * - [Go: string] Pipeline name.
     */
    name: string;
    /**
     * - [Go: solutiondomain.SolutionDomain] Solution domain of the pipeline.
     */
    solution_domain: string;
    /**
     * - Pipeline states, one per status change.
     */
    states: Array<apiPipeListRespPayloadPipelinesElementStatesElement>;
};
export type apiPipeListRespPayloadPipelinesElementStatesElement = {
    /**
     * - [Go: string] State creation time.
     */
    created_at: string;
    /**
     * - Params of the run at this state.
     */
    params: Record<apiPipeListRespPayloadPipelinesElementStatesElementParamsKey, apiPipeListRespPayloadPipelinesElementStatesElementParamsValue>;
    /**
     * - [Go: string] State status.
     */
    status: string;
};
export type apiPipeListRespPayloadPipelinesElementStatesElementParamsKey = string;
export type apiPipeListRespPayloadPipelinesElementStatesElementParamsValue = any;
export type apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq = {
    params: apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainParams;
};
export type apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainResp = object;
export type apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq = {
    params: apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainParams;
};
export type apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp = object;
export type apiPipeSchedulerListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipeSchedulerListReq = {
    params: apiPipeSchedulerListParams;
};
export type apiPipeSchedulerListResp = {
    payload: apiPipeSchedulerListRespPayload;
};
export type apiPipeSchedulerListRespPayload = {
    /**
     * - Schedulers configured for the dataset.
     */
    schedulers: Array<apiPipeSchedulerListRespPayloadSchedulersElement>;
};
export type apiPipeSchedulerListRespPayloadSchedulersElement = {
    /**
     * - [Go: bool] Whether the scheduler is active.
     */
    active: boolean;
    /**
     * - [Go: string] Dataset identifier.
     */
    dataset: string;
    /**
     * - Parameters configured for the scheduler.
     */
    params: Record<apiPipeSchedulerListRespPayloadSchedulersElementParamsKey, apiPipeSchedulerListRespPayloadSchedulersElementParamsValue>;
    /**
     * - [Go: string] Pipeline name.
     */
    pipename: string;
    /**
     * - [Go: solutiondomain.SolutionDomain] Solution domain of the pipeline.
     */
    solution_domain: string;
};
export type apiPipeSchedulerListRespPayloadSchedulersElementParamsKey = string;
export type apiPipeSchedulerListRespPayloadSchedulersElementParamsValue = string;
export type apiPipeStartRelevanceFashionRelevanceFashionBatchIngestParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq = {
    params: apiPipeStartRelevanceFashionRelevanceFashionBatchIngestParams;
    payload: apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReqPayload;
};
export type apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReqPayload = {
    /**
     * - [Go: string] Batch ingestion id.
     */
    ingest_id: string;
    /**
     * - [Go: laketbnamez.TableName] Table that received the batch.
     */
    table: string;
};
export type apiPipeStartRelevanceFashionRelevanceFashionBatchIngestResp = {
    payload: apiPipeStartRelevanceFashionRelevanceFashionBatchIngestRespPayload;
};
export type apiPipeStartRelevanceFashionRelevanceFashionBatchIngestRespPayload = {
    /**
     * - [Go: string] Pipeline run identifier.
     */
    id: string;
};
export type apiPipeStartRelevanceFashionRelevanceFashionMainParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipeStartRelevanceFashionRelevanceFashionMainReq = {
    params: apiPipeStartRelevanceFashionRelevanceFashionMainParams;
};
export type apiPipeStartRelevanceFashionRelevanceFashionMainResp = {
    payload: apiPipeStartRelevanceFashionRelevanceFashionMainRespPayload;
};
export type apiPipeStartRelevanceFashionRelevanceFashionMainRespPayload = {
    /**
     * - [Go: string] Pipeline run identifier.
     */
    id: string;
};
export type apiSampleFractionParams = {
    /**
     * - [Go: float64] Fraction Denominator
     */
    denominator: number;
    /**
     * - [Go: float64] Fraction Numerator
     */
    numerator: number;
};
export type apiSampleFractionQuery = {
    /**
     * - [Go: int] Fraction max precision
     */
    precision: number;
    smsg: apiSampleFractionQuerySmsg;
};
export type apiSampleFractionQuerySmsg = {
    /**
     * - [Go: string] message string
     */
    message: string;
};
export type apiSampleFractionReq = {
    params: apiSampleFractionParams;
    query: apiSampleFractionQuery;
    headers: apiSampleFractionReqHeaders;
    payload: apiSampleFractionReqPayload;
};
export type apiSampleFractionReqHeaders = {
    /**
     * - [Go: string] Sample of Trace Id
     */
    x_i6_trace_id: string;
};
export type apiSampleFractionReqPayload = {
    messages: Array<apiSampleFractionReqPayloadMessagesElement>;
    /**
     * - [Go: string] Sample reason of this fraction
     */
    reason: string;
};
export type apiSampleFractionReqPayloadMessagesElement = {
    /**
     * - [Go: string] message string
     */
    message: string;
};
export type apiSampleFractionResp = {
    headers: apiSampleFractionRespHeaders;
    payload: apiSampleFractionRespPayload;
};
export type apiSampleFractionRespHeaders = {
    x_i6_smsg: apiSampleFractionRespHeadersXI6Smsg;
    /**
     * - [Go: string] Sample of any trace message
     */
    x_i6_trace_message: string;
};
export type apiSampleFractionRespHeadersXI6Smsg = {
    /**
     * - [Go: string] message string
     */
    message: string;
};
export type apiSampleFractionRespPayload = {
    /**
     * - [Go: string] Human Fraction Representation
     */
    display: string;
    /**
     * - Output Messages
     */
    messages: Array<apiSampleFractionRespPayloadMessagesElement>;
    /**
     * - [Go: string] Fraction Result
     */
    result: string;
};
export type apiSampleFractionRespPayloadMessagesElement = string;
export type apiTfModelMetadataParams = {
    /**
     * - [Go: string] Model name.
     */
    model_name: string;
    /**
     * - [Go: string] Model version.
     */
    version: string;
};
export type apiTfModelMetadataReq = {
    params: apiTfModelMetadataParams;
};
export type apiTfModelMetadataResp = {
    payload: apiTfModelMetadataRespPayload;
};
export type apiTfModelMetadataRespPayload = {
    /**
     * - Model input tensors.
     */
    inputs: Array<apiTfModelMetadataRespPayloadInputsElement>;
    /**
     * - Model output tensors.
     */
    outputs: Array<apiTfModelMetadataRespPayloadOutputsElement>;
};
export type apiTfModelMetadataRespPayloadInputsElement = {
    /**
     * - [Go: string] Tensor data type.
     */
    dtype: string;
    /**
     * - [Go: int] Tensor index.
     */
    index: number;
    /**
     * - [Go: string] Tensor name.
     */
    name: string;
    /**
     * - Tensor dimensions.
     */
    shape: Array<apiTfModelMetadataRespPayloadInputsElementShapeElement>;
};
export type apiTfModelMetadataRespPayloadInputsElementShapeElement = number;
export type apiTfModelMetadataRespPayloadOutputsElement = {
    /**
     * - [Go: string] Tensor data type.
     */
    dtype: string;
    /**
     * - [Go: int] Tensor index.
     */
    index: number;
    /**
     * - [Go: string] Tensor name.
     */
    name: string;
    /**
     * - Tensor dimensions.
     */
    shape: Array<apiTfModelMetadataRespPayloadOutputsElementShapeElement>;
};
export type apiTfModelMetadataRespPayloadOutputsElementShapeElement = number;
export type apiTfModelPredictParams = {
    /**
     * - [Go: string] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Model name.
     */
    model_name: string;
    /**
     * - [Go: string] Model version.
     */
    version: string;
};
export type apiTfModelPredictReq = {
    params: apiTfModelPredictParams;
    payload: apiTfModelPredictReqPayload;
};
export type apiTfModelPredictReqPayload = {
    /**
     * - [Go: string] Model inputs.
     */
    inputs: string;
    /**
     * - Model partition key/value pairs.
     */
    model_partitions: Record<apiTfModelPredictReqPayloadModelPartitionsKey, apiTfModelPredictReqPayloadModelPartitionsValue>;
};
export type apiTfModelPredictReqPayloadModelPartitionsKey = string;
export type apiTfModelPredictReqPayloadModelPartitionsValue = string;
export type apiTfModelPredictResp = {
    payload: apiTfModelPredictRespPayload;
};
export type apiTfModelPredictRespPayload = {
    /**
     * - [Go: string] Model outputs.
     */
    outputs: string;
};
export type apiUserAuthDeviceCodeReq = {
    payload: apiUserAuthDeviceCodeReqPayload;
};
export type apiUserAuthDeviceCodeReqPayload = {
    /**
     * - [Go: string] CLI client identifier requesting device authorization.
     */
    app: string;
};
export type apiUserAuthDeviceCodeResp = {
    payload: apiUserAuthDeviceCodeRespPayload;
};
export type apiUserAuthDeviceCodeRespPayload = {
    /**
     * - [Go: string] High-entropy internal device verification code for polling.
     */
    device_code: string;
    /**
     * - [Go: int64] Lifetime of device and user codes in seconds.
     */
    expires_in_sec: number;
    /**
     * - [Go: int] Minimum polling interval in seconds.
     */
    interval_sec: number;
    /**
     * - [Go: string] Human-friendly verification code displayed to the user.
     */
    user_code: string;
    /**
     * - [Go: string] Base browser verification URL.
     */
    verification_uri: string;
    /**
     * - [Go: string] Pre-filled browser verification URL including the user_code.
     */
    verification_uri_complete: string;
};
export type apiUserAuthDeviceTokenReq = {
    payload: apiUserAuthDeviceTokenReqPayload;
};
export type apiUserAuthDeviceTokenReqPayload = {
    /**
     * - [Go: string] Secret device code returned by /auth/device/code.
     */
    device_code: string;
};
export type apiUserAuthDeviceTokenResp = {
    payload: apiUserAuthDeviceTokenRespPayload;
};
export type apiUserAuthDeviceTokenRespPayload = {
    /**
     * - [Go: int64] Access token expiration epoch millis.
     */
    expires_at: number;
    /**
     * - [Go: int64] User refresh token expiration epoch millis (30 days).
     */
    refresh_token_expires_at: number;
    /**
     * - [Go: string] Status of the device code: pending | authorized | denied | expired.
     */
    status: string;
    /**
     * - [Go: string] Signed user access token JWT (when authorized).
     */
    user_access_token: string;
    /**
     * - [Go: string] Authenticated user UUID.
     */
    user_id: string;
    /**
     * - [Go: string] Opaque user refresh token session (when authorized).
     */
    user_refresh_token: string;
};
export type apiUserAuthExchangeReq = {
    payload: apiUserAuthExchangeReqPayload;
};
export type apiUserAuthExchangeReqPayload = {
    /**
     * - [Go: string] Authorization code issued by OAuth identity provider callback.
     */
    code: string;
    /**
     * - [Go: string] PKCE code_verifier corresponding to the original code_challenge.
     */
    code_verifier: string;
    /**
     * - [Go: string] Optional extension parameter.
     */
    ext: string;
};
export type apiUserAuthExchangeResp = {
    payload: apiUserAuthExchangeRespPayload;
};
export type apiUserAuthExchangeRespPayload = {
    /**
     * - [Go: int64] Access token expiration epoch millis.
     */
    expires_at: number;
    /**
     * - [Go: int64] User refresh token expiration epoch millis.
     */
    refresh_token_expires_at: number;
    /**
     * - [Go: string] Signed user access token JWT.
     */
    user_access_token: string;
    /**
     * - [Go: string] Authenticated user UUID.
     */
    user_id: string;
    /**
     * - [Go: string] Opaque user refresh token with new secret.
     */
    user_refresh_token: string;
};
export type apiUserAuthGoogleReq = {
    payload: apiUserAuthGoogleReqPayload;
};
export type apiUserAuthGoogleReqPayload = {
    /**
     * - [Go: string] Optional client application identifier.
     */
    app: string;
    /**
     * - [Go: string] PKCE code_challenge for authorization flow.
     */
    code_challenge: string;
    /**
     * - [Go: string] Google OpenID Connect ID token credential string.
     */
    id_token: string;
};
export type apiUserAuthGoogleResp = {
    payload: apiUserAuthGoogleRespPayload;
};
export type apiUserAuthGoogleRespPayload = {
    /**
     * - [Go: string] Authorization code to be exchanged for tokens.
     */
    code: string;
};
export type apiUserAuthLogoutReq = {
    payload: apiUserAuthLogoutReqPayload;
};
export type apiUserAuthLogoutReqPayload = {
    /**
     * - [Go: string] Human user refresh token to revoke.
     */
    refresh_token: string;
};
export type apiUserAuthLogoutResp = {
    payload: apiUserAuthLogoutRespPayload;
};
export type apiUserAuthLogoutRespPayload = {
    /**
     * - [Go: bool] Confirmation flag that refresh token was successfully revoked.
     */
    success: boolean;
};
export type apiUserAuthMeReq = {
    headers: apiUserAuthMeReqHeaders;
};
export type apiUserAuthMeReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token.
     */
    authorization: string;
};
export type apiUserAuthMeResp = {
    payload: apiUserAuthMeRespPayload;
};
export type apiUserAuthMeRespPayload = {
    /**
     * - [Go: int64] Account creation timestamp in epoch milliseconds.
     */
    created_at: number;
    /**
     * - [Go: string] Redacted email address for display.
     */
    email_redacted: string;
    /**
     * - List of linked identity providers.
     */
    providers: Array<apiUserAuthMeRespPayloadProvidersElement>;
    /**
     * - [Go: string] User unique identifier.
     */
    user_id: string;
};
export type apiUserAuthMeRespPayloadProvidersElement = string;
export type apiUserAuthPasswordResetReq = {
    payload: apiUserAuthPasswordResetReqPayload;
};
export type apiUserAuthPasswordResetReqPayload = {
    /**
     * - [Go: string] Account email address requesting password reset.
     */
    email: string;
};
export type apiUserAuthPasswordResetResp = {
    payload: apiUserAuthPasswordResetRespPayload;
};
export type apiUserAuthPasswordResetRespPayload = {
    /**
     * - [Go: string] Target account email address.
     */
    email: string;
    /**
     * - [Go: string] Status of password reset request: password_reset_email_sent.
     */
    status: string;
};
export type apiUserAuthPasswordSigninReq = {
    payload: apiUserAuthPasswordSigninReqPayload;
};
export type apiUserAuthPasswordSigninReqPayload = {
    /**
     * - [Go: string] Optional client application identifier.
     */
    app: string;
    /**
     * - [Go: string] PKCE code_challenge for authorization flow.
     */
    code_challenge: string;
    /**
     * - [Go: string] Account email address.
     */
    email: string;
    /**
     * - [Go: string] Account plaintext password.
     */
    password: string;
};
export type apiUserAuthPasswordSigninResp = {
    payload: apiUserAuthPasswordSigninRespPayload;
};
export type apiUserAuthPasswordSigninRespPayload = {
    /**
     * - [Go: string] Authorization code to be exchanged for tokens.
     */
    code: string;
};
export type apiUserAuthPasswordSignupReq = {
    payload: apiUserAuthPasswordSignupReqPayload;
};
export type apiUserAuthPasswordSignupReqPayload = {
    /**
     * - [Go: string] Optional client application identifier.
     */
    app: string;
    /**
     * - [Go: string] Optional PKCE code_challenge.
     */
    code_challenge: string;
    /**
     * - [Go: string] Desired account email address.
     */
    email: string;
    /**
     * - [Go: string] Desired account plaintext password.
     */
    password: string;
};
export type apiUserAuthPasswordSignupResp = {
    payload: apiUserAuthPasswordSignupRespPayload;
};
export type apiUserAuthPasswordSignupRespPayload = {
    /**
     * - [Go: string] Target account email address.
     */
    email: string;
    /**
     * - [Go: string] Status of user registration: verification_email_sent.
     */
    status: string;
};
export type apiUserAuthRefreshReq = {
    payload: apiUserAuthRefreshReqPayload;
};
export type apiUserAuthRefreshReqPayload = {
    /**
     * - [Go: string] Opaque user refresh token in format <jti>.<secret>.
     */
    refresh_token: string;
};
export type apiUserAuthRefreshResp = {
    payload: apiUserAuthRefreshRespPayload;
};
export type apiUserAuthRefreshRespPayload = {
    /**
     * - [Go: int64] Access token expiration epoch millis (1 hour).
     */
    expires_at: number;
    /**
     * - [Go: int64] User refresh token expiration epoch millis (30 days).
     */
    refresh_token_expires_at: number;
    /**
     * - [Go: string] Fresh signed user access token JWT.
     */
    user_access_token: string;
    /**
     * - [Go: string] Authenticated user UUID.
     */
    user_id: string;
    /**
     * - [Go: string] Rotated opaque user refresh token with new secret.
     */
    user_refresh_token: string;
};
export type apiUserConfSettingsResp = {
    payload: apiUserConfSettingsRespPayload;
};
export type apiUserConfSettingsRespPayload = {
    /**
     * - [Go: int64] Time-to-live for dataset access tokens in seconds.
     */
    dataset_access_token_ttl_seconds: number;
    /**
     * - [Go: int64] Time-to-live for RFC 8628 device codes in seconds.
     */
    device_code_ttl_seconds: number;
    /**
     * - [Go: int64] Maximum idle duration for refresh tokens in seconds before expiration.
     */
    refresh_token_max_idle_seconds: number;
    /**
     * - [Go: int64] Maximum allowed future expiration for Ed25519 request signatures in seconds.
     */
    signed_request_max_ttl_seconds: number;
    /**
     * - [Go: int64] Time-to-live for human user access tokens in seconds.
     */
    user_access_token_ttl_seconds: number;
};
export type apiUserDatasetTokenAccessAttenuateReq = {
    headers: apiUserDatasetTokenAccessAttenuateReqHeaders;
    payload: apiUserDatasetTokenAccessAttenuateReqPayload;
};
export type apiUserDatasetTokenAccessAttenuateReqHeaders = {
    /**
     * - [Go: string] Parent Bearer dataset access token.
     */
    authorization: string;
};
export type apiUserDatasetTokenAccessAttenuateReqPayload = {
    /**
     * - [Go: int64] Requested lifetime in seconds (capped at parent exp).
     */
    exp_seconds: number;
    /**
     * - Additional restrictive label constraints.
     */
    newlabels: Record<apiUserDatasetTokenAccessAttenuateReqPayloadNewlabelsKey, apiUserDatasetTokenAccessAttenuateReqPayloadNewlabelsValue>;
    /**
     * - [Go: grants.Grant] Reduced uint8 grant bitmask.
     */
    subgrants: Grant;
    /**
     * - [Go: solution.Solution] Narrowed solution domain.
     */
    subsolution: string;
};
export type apiUserDatasetTokenAccessAttenuateReqPayloadNewlabelsKey = string;
export type apiUserDatasetTokenAccessAttenuateReqPayloadNewlabelsValue = string;
export type apiUserDatasetTokenAccessAttenuateResp = {
    payload: apiUserDatasetTokenAccessAttenuateRespPayload;
};
export type apiUserDatasetTokenAccessAttenuateRespPayload = {
    /**
     * - [Go: string] Attenuated Base64URL dataset access token.
     */
    access_token: string;
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: int64] Expiration epoch milliseconds.
     */
    expires_at: number;
    /**
     * - [Go: grants.Grant] Effective uint8 grant bitmask.
     */
    grants: Grant;
    /**
     * - Effective metadata labels.
     */
    labels: Record<apiUserDatasetTokenAccessAttenuateRespPayloadLabelsKey, apiUserDatasetTokenAccessAttenuateRespPayloadLabelsValue>;
    /**
     * - [Go: solution.Solution] Effective solution domain.
     */
    solution: string;
};
export type apiUserDatasetTokenAccessAttenuateRespPayloadLabelsKey = string;
export type apiUserDatasetTokenAccessAttenuateRespPayloadLabelsValue = string;
export type apiUserDatasetTokenAccessCreateParams = {
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
};
export type apiUserDatasetTokenAccessCreateReq = {
    params: apiUserDatasetTokenAccessCreateParams;
    headers: apiUserDatasetTokenAccessCreateReqHeaders;
    payload: apiUserDatasetTokenAccessCreateReqPayload;
};
export type apiUserDatasetTokenAccessCreateReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token.
     */
    authorization: string;
};
export type apiUserDatasetTokenAccessCreateReqPayload = {
    /**
     * - [Go: string] Base64URL client public key for PoP binding (empty for unbound bearer).
     */
    client_pub_key: string;
    /**
     * - [Go: int64] Requested lifetime in seconds.
     */
    exp_seconds: number;
    /**
     * - [Go: grants.Grant] Compact uint8 grant bitmask.
     */
    grants: Grant;
    /**
     * - Contextual metadata labels.
     */
    labels: Record<apiUserDatasetTokenAccessCreateReqPayloadLabelsKey, apiUserDatasetTokenAccessCreateReqPayloadLabelsValue>;
    /**
     * - [Go: solution.Solution] Target solution domain restriction (empty for all).
     */
    solution: string;
};
export type apiUserDatasetTokenAccessCreateReqPayloadLabelsKey = string;
export type apiUserDatasetTokenAccessCreateReqPayloadLabelsValue = string;
export type apiUserDatasetTokenAccessCreateResp = {
    payload: apiUserDatasetTokenAccessCreateRespPayload;
};
export type apiUserDatasetTokenAccessCreateRespPayload = {
    /**
     * - [Go: string] Binary-packed Base64URL dataset access token.
     */
    access_token: string;
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: int64] Expiration epoch milliseconds.
     */
    expires_at: number;
    /**
     * - [Go: grants.Grant] Effective uint8 grant bitmask.
     */
    grants: Grant;
    /**
     * - Contextual metadata labels.
     */
    labels: Record<apiUserDatasetTokenAccessCreateRespPayloadLabelsKey, apiUserDatasetTokenAccessCreateRespPayloadLabelsValue>;
    /**
     * - [Go: solution.Solution] Solution domain restriction.
     */
    solution: string;
};
export type apiUserDatasetTokenAccessCreateRespPayloadLabelsKey = string;
export type apiUserDatasetTokenAccessCreateRespPayloadLabelsValue = string;
export type apiUserDatasetTokenRefreshCreateParams = {
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
};
export type apiUserDatasetTokenRefreshCreateReq = {
    params: apiUserDatasetTokenRefreshCreateParams;
    headers: apiUserDatasetTokenRefreshCreateReqHeaders;
    payload: apiUserDatasetTokenRefreshCreateReqPayload;
};
export type apiUserDatasetTokenRefreshCreateReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token.
     */
    authorization: string;
};
export type apiUserDatasetTokenRefreshCreateReqPayload = {
    /**
     * - [Go: string] Optional description for token management.
     */
    annotation: string;
    /**
     * - [Go: int64] Requested expiration duration in seconds.
     */
    exp_seconds: number;
    /**
     * - [Go: grants.Grant] Grants bitmask.
     */
    grants: Grant;
    /**
     * - Metadata labels.
     */
    labels: Record<apiUserDatasetTokenRefreshCreateReqPayloadLabelsKey, apiUserDatasetTokenRefreshCreateReqPayloadLabelsValue>;
    /**
     * - [Go: solution.Solution] Solution domain restriction.
     */
    solution: string;
};
export type apiUserDatasetTokenRefreshCreateReqPayloadLabelsKey = string;
export type apiUserDatasetTokenRefreshCreateReqPayloadLabelsValue = string;
export type apiUserDatasetTokenRefreshCreateResp = {
    payload: apiUserDatasetTokenRefreshCreateRespPayload;
};
export type apiUserDatasetTokenRefreshCreateRespPayload = {
    /**
     * - [Go: string] Description note.
     */
    annotation: string;
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: int64] Expiration epoch milliseconds.
     */
    expires_at: number;
    /**
     * - [Go: grants.Grant] Granted permissions.
     */
    grants: Grant;
    /**
     * - [Go: string] Token JTI public identifier.
     */
    jti: string;
    /**
     * - Metadata labels.
     */
    labels: Record<apiUserDatasetTokenRefreshCreateRespPayloadLabelsKey, apiUserDatasetTokenRefreshCreateRespPayloadLabelsValue>;
    /**
     * - [Go: string] Base64URL-encoded Ed25519 private key (returned once only).
     */
    priv_key: string;
    /**
     * - [Go: solution.Solution] Solution domain restriction.
     */
    solution: string;
};
export type apiUserDatasetTokenRefreshCreateRespPayloadLabelsKey = string;
export type apiUserDatasetTokenRefreshCreateRespPayloadLabelsValue = string;
export type apiUserDatasetTokenRefreshDeleteParams = {
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: string] Token JTI (public key identifier) to revoke.
     */
    jti: string;
};
export type apiUserDatasetTokenRefreshDeleteReq = {
    params: apiUserDatasetTokenRefreshDeleteParams;
    headers: apiUserDatasetTokenRefreshDeleteReqHeaders;
};
export type apiUserDatasetTokenRefreshDeleteReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token.
     */
    authorization: string;
};
export type apiUserDatasetTokenRefreshDeleteResp = object;
export type apiUserDatasetTokenRefreshListParams = {
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
};
export type apiUserDatasetTokenRefreshListReq = {
    params: apiUserDatasetTokenRefreshListParams;
    headers: apiUserDatasetTokenRefreshListReqHeaders;
};
export type apiUserDatasetTokenRefreshListReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token.
     */
    authorization: string;
};
export type apiUserDatasetTokenRefreshListResp = {
    payload: apiUserDatasetTokenRefreshListRespPayload;
};
export type apiUserDatasetTokenRefreshListRespPayload = {
    /**
     * - List of refresh token records.
     */
    tokens: Array<apiUserDatasetTokenRefreshListRespPayloadTokensElement>;
};
export type apiUserDatasetTokenRefreshListRespPayloadTokensElement = {
    /**
     * - [Go: string] Description note.
     */
    annotation: string;
    /**
     * - [Go: int64] Creation timestamp in millis.
     */
    created_at: number;
    /**
     * - [Go: string] User ID who created the token.
     */
    created_by: string;
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: int64] Expiration timestamp in millis.
     */
    expires_at: number;
    /**
     * - [Go: grants.Grant] Grants bitmask.
     */
    grants: Grant;
    /**
     * - [Go: string] Token JTI.
     */
    jti: string;
    /**
     * - Metadata labels.
     */
    labels: Record<apiUserDatasetTokenRefreshListRespPayloadTokensElementLabelsKey, apiUserDatasetTokenRefreshListRespPayloadTokensElementLabelsValue>;
    /**
     * - [Go: int64] Epoch milliseconds when token was last refreshed (0 = never used).
     */
    last_used_at: number;
    /**
     * - [Go: bool] Revocation status flag.
     */
    revoked: boolean;
    /**
     * - [Go: solution.Solution] Solution domain restriction.
     */
    solution: string;
};
export type apiUserDatasetTokenRefreshListRespPayloadTokensElementLabelsKey = string;
export type apiUserDatasetTokenRefreshListRespPayloadTokensElementLabelsValue = string;
export type apiUserDatasetTokenRefreshReq = {
    headers: apiUserDatasetTokenRefreshReqHeaders;
    payload: apiUserDatasetTokenRefreshReqPayload;
};
export type apiUserDatasetTokenRefreshReqHeaders = {
    /**
     * - [Go: string] Standalone 121-byte RefreshAssertion Ed25519 signature.
     */
    x_i6_signature: string;
};
export type apiUserDatasetTokenRefreshReqPayload = {
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: int64] Requested lifetime in seconds.
     */
    exp_seconds: number;
    /**
     * - Additional restrictive label constraints.
     */
    newlabels: Record<apiUserDatasetTokenRefreshReqPayloadNewlabelsKey, apiUserDatasetTokenRefreshReqPayloadNewlabelsValue>;
    /**
     * - [Go: grants.Grant] Optional reduced grant bitmask.
     */
    subgrants: Grant;
    /**
     * - [Go: solution.Solution] Optional sub-solution restriction.
     */
    subsolution: string;
    /**
     * - [Go: bool] If true, mints an unbound bearer token usable with Authorization: Bearer.
     */
    unbound: boolean;
};
export type apiUserDatasetTokenRefreshReqPayloadNewlabelsKey = string;
export type apiUserDatasetTokenRefreshReqPayloadNewlabelsValue = string;
export type apiUserDatasetTokenRefreshResp = {
    payload: apiUserDatasetTokenRefreshRespPayload;
};
export type apiUserDatasetTokenRefreshRespPayload = {
    /**
     * - [Go: string] Binary-packed Base64URL dataset access token.
     */
    access_token: string;
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: int64] Expiration epoch milliseconds.
     */
    expires_at: number;
    /**
     * - [Go: grants.Grant] Effective uint8 grant bitmask.
     */
    grants: Grant;
    /**
     * - Effective metadata labels.
     */
    labels: Record<apiUserDatasetTokenRefreshRespPayloadLabelsKey, apiUserDatasetTokenRefreshRespPayloadLabelsValue>;
    /**
     * - [Go: solution.Solution] Effective solution domain.
     */
    solution: string;
};
export type apiUserDatasetTokenRefreshRespPayloadLabelsKey = string;
export type apiUserDatasetTokenRefreshRespPayloadLabelsValue = string;
export type apiUserTokenCheckReq = {
    headers: apiUserTokenCheckReqHeaders;
    payload: apiUserTokenCheckReqPayload;
};
export type apiUserTokenCheckReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token or dataset token.
     */
    authorization: string;
    /**
     * - [Go: string] Standalone 121-byte RefreshAssertion Ed25519 signature.
     */
    x_i6_signature: string;
};
export type apiUserTokenCheckReqPayload = {
    /**
     * - [Go: string] Target request body.
     */
    body: string;
    /**
     * - [Go: string] Target HTTP method.
     */
    method: string;
    /**
     * - [Go: string] Target URL path.
     */
    path: string;
    /**
     * - [Go: string] Target URL query string.
     */
    query: string;
    /**
     * - [Go: string] Request signature (envelope + token) in payload mode.
     */
    signature: string;
    /**
     * - [Go: string] Bearer token in payload mode (User JWT or Dataset Access Token).
     */
    token: string;
};
export type apiUserTokenCheckResp = {
    payload: apiUserTokenCheckRespPayload;
};
export type apiUserTokenCheckRespPayload = {
    /**
     * - Detailed diagnostic breakdown and server-computed values.
     */
    diagnostics: apiUserTokenCheckRespPayloadDiagnostics;
    /**
     * - [Go: string] Standard error code if invalid.
     */
    error_code: string;
    /**
     * - [Go: string] High-level summary of verification status.
     */
    summary: string;
    /**
     * - [Go: string] Detected credential type: request_signature, user_jwt, or dataset_access_token.
     */
    token_kind: string;
    /**
     * - [Go: bool] Indicates whether credential was mathematically verified.
     */
    valid: boolean;
};
export type apiUserTokenCheckRespPayloadDiagnostics = {
    /**
     * - [Go: string] Audience client app extracted from User JWT.
     */
    audience: string;
    /**
     * - Component fields of canonical string.
     */
    breakdown: apiUserTokenCheckRespPayloadDiagnosticsBreakdown;
    /**
     * - [Go: string] Client Ed25519 public key in lowercase hex.
     */
    client_pub_key_hex: string;
    /**
     * - Cryptographic signature verification results.
     */
    crypto_check: apiUserTokenCheckRespPayloadDiagnosticsCryptoCheck;
    /**
     * - [Go: string] Dataset ID from dataset access token.
     */
    dataset: string;
    /**
     * - Embedded dataset access token details.
     */
    embedded_token: apiUserTokenCheckRespPayloadDiagnosticsEmbeddedToken;
    /**
     * - Envelope metadata.
     */
    envelope: apiUserTokenCheckRespPayloadDiagnosticsEnvelope;
    /**
     * - [Go: int64] Expiration timestamp.
     */
    expires_at: number;
    /**
     * - [Go: uint8] Permission bitmask.
     */
    grants: number;
    /**
     * - [Go: string] Actionable troubleshooting guidance.
     */
    hint: string;
    /**
     * - [Go: bool] Reports whether credential has expired.
     */
    is_expired: boolean;
    /**
     * - [Go: string] Dataset token mode: unbound_bearer or sender_constrained.
     */
    mode: string;
    /**
     * - [Go: string] Server-computed canonical string for signatures.
     */
    server_canonical_string: string;
    /**
     * - [Go: uint8] Solutions bitmask.
     */
    solutions: number;
    /**
     * - [Go: int64] Seconds remaining until expiration.
     */
    time_remaining_seconds: number;
    /**
     * - [Go: string] User ID extracted from User JWT.
     */
    user_id: string;
};
export type apiUserTokenCheckRespPayloadDiagnosticsBreakdown = {
    /**
     * - [Go: string] SHA-256 digest of request body.
     */
    body_sha256: string;
    /**
     * - [Go: string] Canonical sorted query string.
     */
    canonical_query: string;
    /**
     * - [Go: uint64] Expiration timestamp in epoch seconds.
     */
    exp: number;
    /**
     * - [Go: string] HTTP method.
     */
    method: string;
    /**
     * - [Go: string] Nonce in lowercase hex.
     */
    nonce: string;
    /**
     * - [Go: string] Normalized URL path.
     */
    path: string;
    /**
     * - [Go: string] SHA-256 digest of access token.
     */
    token_sha256: string;
    /**
     * - [Go: bool] Reports whether unsigned body flag was enabled.
     */
    unsigned_body: boolean;
};
export type apiUserTokenCheckRespPayloadDiagnosticsCryptoCheck = {
    /**
     * - [Go: bool] Reports whether Ed25519 verification succeeded.
     */
    match: boolean;
    /**
     * - [Go: string] Client public key used to verify signature.
     */
    verified_against_pubkey: string;
};
export type apiUserTokenCheckRespPayloadDiagnosticsEmbeddedToken = {
    /**
     * - [Go: string] Client Ed25519 public key in lowercase hex.
     */
    client_pub_key_hex: string;
    /**
     * - [Go: string] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: int64] Expiration in epoch milliseconds.
     */
    expires_at: number;
    /**
     * - [Go: uint8] Permission bitmask.
     */
    grants: number;
    /**
     * - [Go: uint8] Solutions bitmask.
     */
    solutions: number;
};
export type apiUserTokenCheckRespPayloadDiagnosticsEnvelope = {
    /**
     * - [Go: uint64] Expiration epoch seconds.
     */
    exp: number;
    /**
     * - [Go: bool] Reports whether envelope has expired.
     */
    is_expired: boolean;
    /**
     * - [Go: bool] Reports whether time-windowed replay mode is active.
     */
    is_time_windowed: boolean;
    /**
     * - [Go: string] Nonce in lowercase hex.
     */
    nonce_hex: string;
    /**
     * - [Go: int64] Seconds remaining until expiration.
     */
    time_remaining_seconds: number;
    /**
     * - [Go: uint8] Wire token type identifier.
     */
    token_type: number;
};
export type dszFileStat = {
    /**
     * - missing summary
     */
    url: string;
    /**
     * - missing summary
     */
    content_type: string;
    /**
     * - missing summary
     */
    md5: string;
    /**
     * - missing summary
     */
    size: string;
    /**
     * - missing summary
     */
    etag: string;
    /**
     * - missing summary
     */
    created_at: dszTime;
    /**
     * - missing summary
     */
    updated_at: dszTime;
};
export type dszTime = string;
export type sdkFuncAuthMeInput = {
    /**
     * - [Go: string] Optional bearer access token override.
     */
    access_token: string;
};
export type sdkFuncAuthMeOutput = {
    /**
     * - [Go: int64] Account creation timestamp in milliseconds since epoch.
     */
    created_at: number;
    /**
     * - [Go: string] Redacted user email address.
     */
    email_redacted: string;
    /**
     * - Linked authentication providers (e.g. password, google).
     */
    providers: Array<sdkFuncAuthMeOutputProvidersElement>;
    /**
     * - [Go: string] Unique user identifier.
     */
    user_id: string;
};
export type sdkFuncAuthMeOutputProvidersElement = string;
export type sdkFuncAuthMeReq = {
    input: sdkFuncAuthMeInput;
};
export type sdkFuncAuthMeResp = {
    output: sdkFuncAuthMeOutput;
};
export type sdkFuncAuthSignInInput = {
    /**
     * - [Go: string] Client application identifier.
     */
    app: string;
    /**
     * - [Go: string] Account email address.
     */
    email: string;
    /**
     * - [Go: string] Account password.
     */
    password: string;
};
export type sdkFuncAuthSignInOutput = {
    /**
     * - [Go: int64] Expiration timestamp in seconds since epoch.
     */
    expires_at: number;
    /**
     * - [Go: string] User access token string.
     */
    user_access_token: string;
    /**
     * - [Go: string] Authenticated user identifier.
     */
    user_id: string;
    /**
     * - [Go: string] User refresh token string.
     */
    user_refresh_token: string;
};
export type sdkFuncAuthSignInReq = {
    input: sdkFuncAuthSignInInput;
};
export type sdkFuncAuthSignInResp = {
    output: sdkFuncAuthSignInOutput;
};
export type sdkFuncAuthSignOutInput = {
    /**
     * - [Go: string] Optional refresh token to revoke on the server.
     */
    refresh_token: string;
};
export type sdkFuncAuthSignOutOutput = {
    /**
     * - [Go: bool] Whether sign out and credential clearance succeeded.
     */
    ok: boolean;
};
export type sdkFuncAuthSignOutReq = {
    input: sdkFuncAuthSignOutInput;
};
export type sdkFuncAuthSignOutResp = {
    output: sdkFuncAuthSignOutOutput;
};
export type sdkFuncAuthSignUpInput = {
    /**
     * - [Go: string] Client application identifier.
     */
    app: string;
    /**
     * - [Go: string] Account email address.
     */
    email: string;
    /**
     * - [Go: string] Account password.
     */
    password: string;
};
export type sdkFuncAuthSignUpOutput = {
    /**
     * - [Go: string] Registration status (e.g. verification_email_sent).
     */
    status: string;
    /**
     * - [Go: string] Registered user identifier.
     */
    user_id: string;
};
export type sdkFuncAuthSignUpReq = {
    input: sdkFuncAuthSignUpInput;
};
export type sdkFuncAuthSignUpResp = {
    output: sdkFuncAuthSignUpOutput;
};
export type sdkFuncDashQueryInput = {
    /**
     * - [Go: string] Named query identifier within the analytical dashboard table.
     */
    dash_name: string;
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Optional dynamic query parameter values.
     */
    params: Record<sdkFuncDashQueryInputParamsKey, sdkFuncDashQueryInputParamsValue>;
};
export type sdkFuncDashQueryInputParamsKey = string;
export type sdkFuncDashQueryInputParamsValue = any;
export type sdkFuncDashQueryOutput = {
    /**
     * - [Go: any] Raw hydrated analytical results.
     */
    results: any;
    /**
     * - Analytical query result rows.
     */
    rows: Array<sdkFuncDashQueryOutputRowsElement>;
};
export type sdkFuncDashQueryOutputRowsElement = any;
export type sdkFuncDashQueryPartitions = {
    /**
     * - Partition values for filtering the analytical query.
     */
    partitions: Record<sdkFuncDashQueryPartitionsPartitionsKey, sdkFuncDashQueryPartitionsPartitionsValue>;
    /**
     * - [Go: string] Store or domain partition identifier.
     */
    store_id: string;
};
export type sdkFuncDashQueryPartitionsPartitionsKey = string;
export type sdkFuncDashQueryPartitionsPartitionsValue = string;
export type sdkFuncDashQueryReq = {
    input: sdkFuncDashQueryInput;
    partitions: sdkFuncDashQueryPartitions;
};
export type sdkFuncDashQueryResp = {
    output: sdkFuncDashQueryOutput;
};
export type sdkFuncInferMetadataInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Registered ML model name.
     */
    model_name: string;
};
export type sdkFuncInferMetadataOutput = {
    /**
     * - Model input tensors.
     */
    inputs: Array<sdkFuncInferMetadataOutputInputsElement>;
    /**
     * - Model output tensors.
     */
    outputs: Array<sdkFuncInferMetadataOutputOutputsElement>;
};
export type sdkFuncInferMetadataOutputInputsElement = {
    /**
     * - [Go: string] Tensor data type.
     */
    dtype: string;
    /**
     * - [Go: int] Tensor index.
     */
    index: number;
    /**
     * - [Go: string] Tensor name.
     */
    name: string;
    /**
     * - Tensor dimensions.
     */
    shape: Array<sdkFuncInferMetadataOutputInputsElementShapeElement>;
};
export type sdkFuncInferMetadataOutputInputsElementShapeElement = number;
export type sdkFuncInferMetadataOutputOutputsElement = {
    /**
     * - [Go: string] Tensor data type.
     */
    dtype: string;
    /**
     * - [Go: int] Tensor index.
     */
    index: number;
    /**
     * - [Go: string] Tensor name.
     */
    name: string;
    /**
     * - Tensor dimensions.
     */
    shape: Array<sdkFuncInferMetadataOutputOutputsElementShapeElement>;
};
export type sdkFuncInferMetadataOutputOutputsElementShapeElement = number;
export type sdkFuncInferMetadataOutputResultsElementSkusElementEnriched = {
    /**
     * - Id of the sku. Required; the only field sent to i6 (in the recshow event)
     */
    sku_id: string;
    /**
     * - Model rating, higher is more relevant. The default selectResults sets the rating of the result the sku was picked from
     */
    rating: number;
    /**
     * - Optional: any data your selectResults attaches to the sku (e.g. name, price, image). Returned to you as is, never sent to i6. The default selectResults does not set it
     */
    enriched: any;
};
export type sdkFuncInferMetadataPartitions = {
    /**
     * - [Go: string] Model version (e.g. v1).
     */
    version: string;
};
export type sdkFuncInferMetadataReq = {
    input: sdkFuncInferMetadataInput;
    partitions: sdkFuncInferMetadataPartitions;
};
export type sdkFuncInferMetadataResp = {
    output: sdkFuncInferMetadataOutput;
};
export type sdkFuncInferMetadataSelected = {
    /**
     * - Skus to show, in the order selectResults returned them
     */
    results: Array<sdkFuncInferMetadataOutputResultsElementSkusElementEnriched>;
};
export type sdkFuncInferRunInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: int] Maximum recommendation candidates.
     */
    limit: number;
    /**
     * - [Go: string] Registered ML model name.
     */
    model_name: string;
    /**
     * - Dynamic model feature parameters.
     */
    params: Record<sdkFuncInferRunInputParamsKey, sdkFuncInferRunInputParamsValue>;
    /**
     * - [Go: string] Active user session identifier.
     */
    session_id: string;
    /**
     * - [Go: string] Active user identifier.
     */
    user_id: string;
};
export type sdkFuncInferRunInputParamsKey = string;
export type sdkFuncInferRunInputParamsValue = any;
export type sdkFuncInferRunOutput = {
    /**
     * - [Go: string] Unique recommendation batch identifier.
     */
    rec_id: string;
    /**
     * - [Go: any] Raw hydrated inference results.
     */
    results: any;
};
export type sdkFuncInferRunOutputResultsElementSkusElementEnriched = {
    /**
     * - Id of the sku. Required; the only field sent to i6 (in the recshow event)
     */
    sku_id: string;
    /**
     * - Model rating, higher is more relevant. The default selectResults sets the rating of the result the sku was picked from
     */
    rating: number;
    /**
     * - Optional: any data your selectResults attaches to the sku (e.g. name, price, image). Returned to you as is, never sent to i6. The default selectResults does not set it
     */
    enriched: any;
};
export type sdkFuncInferRunPartitions = {
    /**
     * - [Go: string] Store or domain partition identifier.
     */
    store_id: string;
    /**
     * - [Go: string] Model version (e.g. v1).
     */
    version: string;
};
export type sdkFuncInferRunReq = {
    input: sdkFuncInferRunInput;
    partitions: sdkFuncInferRunPartitions;
};
export type sdkFuncInferRunResp = {
    output: sdkFuncInferRunOutput;
};
export type sdkFuncInferRunSelected = {
    /**
     * - Skus to show, in the order selectResults returned them
     */
    results: Array<sdkFuncInferRunOutputResultsElementSkusElementEnriched>;
};
export type sdkFuncIngestUploadInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Path to data file to stream into the lake.
     */
    file: string;
    /**
     * - In-memory data records.
     */
    records: Array<sdkFuncIngestUploadInputRecordsElement>;
    /**
     * - [Go: laketbnamez.TableName] Target table name.
     */
    table: string;
};
export type sdkFuncIngestUploadInputRecordsElement = any;
export type sdkFuncIngestUploadOutput = {
    /**
     * - [Go: string] Lake ingestion batch identifier.
     */
    batch_id: string;
    /**
     * - [Go: int] Total records uploaded.
     */
    records_count: number;
    /**
     * - [Go: string] Ingestion batch status.
     */
    status: string;
};
export type sdkFuncIngestUploadPartitions = {
    /**
     * - Partition values for the ingested data batch.
     */
    partitions: Record<sdkFuncIngestUploadPartitionsPartitionsKey, sdkFuncIngestUploadPartitionsPartitionsValue>;
};
export type sdkFuncIngestUploadPartitionsPartitionsKey = string;
export type sdkFuncIngestUploadPartitionsPartitionsValue = string;
export type sdkFuncIngestUploadReq = {
    input: sdkFuncIngestUploadInput;
    partitions: sdkFuncIngestUploadPartitions;
};
export type sdkFuncIngestUploadResp = {
    output: sdkFuncIngestUploadOutput;
};
export type sdkFuncRelevanceFashionDashAttachedRevenueInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncRelevanceFashionDashAttachedRevenueInputParams;
};
export type sdkFuncRelevanceFashionDashAttachedRevenueInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
export type sdkFuncRelevanceFashionDashAttachedRevenueOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashAttachedRevenueOutputResults;
};
export type sdkFuncRelevanceFashionDashAttachedRevenueOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashAttachedRevenueOutputResultsRowsElement>;
};
export type sdkFuncRelevanceFashionDashAttachedRevenueOutputResultsRowsElement = {
    /**
     * - [Go: float64] Number of purchases attached to recommendations.
     */
    attached_purchases: number;
    /**
     * - [Go: float64] Revenue attached to recommendations.
     */
    attached_revenue: number;
    /**
     * - [Go: float64] Number of distinct SKUs attached to recommendations.
     */
    attached_skus: number;
    /**
     * - [Go: float64] Average ticket value for attached purchases.
     */
    avg_ticket: number;
};
export type sdkFuncRelevanceFashionDashAttachedRevenuePartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncRelevanceFashionDashAttachedRevenueReq = {
    input: sdkFuncRelevanceFashionDashAttachedRevenueInput;
    partitions: sdkFuncRelevanceFashionDashAttachedRevenuePartitions;
};
export type sdkFuncRelevanceFashionDashAttachedRevenueResp = {
    output: sdkFuncRelevanceFashionDashAttachedRevenueOutput;
};
export type sdkFuncRelevanceFashionDashCoverageInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncRelevanceFashionDashCoverageInputParams;
};
export type sdkFuncRelevanceFashionDashCoverageInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
export type sdkFuncRelevanceFashionDashCoverageOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashCoverageOutputResults;
};
export type sdkFuncRelevanceFashionDashCoverageOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashCoverageOutputResultsRowsElement>;
};
export type sdkFuncRelevanceFashionDashCoverageOutputResultsRowsElement = {
    /**
     * - [Go: float64] Bottom 90 coverage percentage.
     */
    bottom_90_coverage: number;
    /**
     * - [Go: float64] Long-tail coverage percentage.
     */
    long_tail_coverage: number;
    /**
     * - [Go: float64] Catalog recommendation coverage percentage.
     */
    recomendation_coverage: number;
    /**
     * - [Go: float64] Recommendable items count.
     */
    recommendable_items: number;
    /**
     * - [Go: float64] Recommended items count.
     */
    recommended_items: number;
    /**
     * - [Go: float64] Top 1 coverage percentage.
     */
    top_1_coverage: number;
    /**
     * - [Go: float64] Top 1 to 5 coverage percentage.
     */
    top_1_to_5_coverage: number;
    /**
     * - [Go: float64] Top 5 to 10 coverage percentage.
     */
    top_5_to_10_coverage: number;
};
export type sdkFuncRelevanceFashionDashCoveragePartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncRelevanceFashionDashCoverageReq = {
    input: sdkFuncRelevanceFashionDashCoverageInput;
    partitions: sdkFuncRelevanceFashionDashCoveragePartitions;
};
export type sdkFuncRelevanceFashionDashCoverageResp = {
    output: sdkFuncRelevanceFashionDashCoverageOutput;
};
export type sdkFuncRelevanceFashionDashDisplayMetricsStatusInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncRelevanceFashionDashDisplayMetricsStatusInputParams;
};
export type sdkFuncRelevanceFashionDashDisplayMetricsStatusInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
export type sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashDisplayMetricsStatusOutputResults;
};
export type sdkFuncRelevanceFashionDashDisplayMetricsStatusOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashDisplayMetricsStatusOutputResultsRowsElement>;
};
export type sdkFuncRelevanceFashionDashDisplayMetricsStatusOutputResultsRowsElement = {
    /**
     * - [Go: float64] Number of cart adds.
     */
    cart_adds: number;
    /**
     * - [Go: float64] Number of clicks.
     */
    clicks: number;
    /**
     * - [Go: float64] Conversion rate.
     */
    conversion_rate: number;
    /**
     * - [Go: float64] Click-through rate.
     */
    ctr: number;
    /**
     * - [Go: string] ISO-8601 timestamp of last display activity.
     */
    last_display_activity: string;
    /**
     * - [Go: float64] Number of purchases.
     */
    purchases: number;
    /**
     * - [Go: float64] Number of raw recommendations.
     */
    rec_raws: number;
    /**
     * - [Go: float64] Number of recommendations shown.
     */
    rec_shows: number;
    /**
     * - [Go: float64] Total revenue generated.
     */
    revenue: number;
    /**
     * - [Go: string] Source display identifier.
     */
    src_display_id: string;
    /**
     * - [Go: float64] Unique sessions count.
     */
    unique_sessions: number;
    /**
     * - [Go: float64] Performance uplift value.
     */
    uplift: number;
    /**
     * - [Go: string] Status indicator color for uplift.
     */
    uplift_color: string;
};
export type sdkFuncRelevanceFashionDashDisplayMetricsStatusPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncRelevanceFashionDashDisplayMetricsStatusReq = {
    input: sdkFuncRelevanceFashionDashDisplayMetricsStatusInput;
    partitions: sdkFuncRelevanceFashionDashDisplayMetricsStatusPartitions;
};
export type sdkFuncRelevanceFashionDashDisplayMetricsStatusResp = {
    output: sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput;
};
export type sdkFuncRelevanceFashionDashFunnelInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncRelevanceFashionDashFunnelInputParams;
};
export type sdkFuncRelevanceFashionDashFunnelInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
export type sdkFuncRelevanceFashionDashFunnelOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashFunnelOutputResults;
};
export type sdkFuncRelevanceFashionDashFunnelOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashFunnelOutputResultsRowsElement>;
};
export type sdkFuncRelevanceFashionDashFunnelOutputResultsRowsElement = {
    /**
     * - [Go: string] Event type name.
     */
    event_type: string;
    /**
     * - [Go: string] Whether event originated from recommendation.
     */
    from_rec: string;
    /**
     * - [Go: string] Event count.
     */
    qt_events: string;
};
export type sdkFuncRelevanceFashionDashFunnelPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncRelevanceFashionDashFunnelReq = {
    input: sdkFuncRelevanceFashionDashFunnelInput;
    partitions: sdkFuncRelevanceFashionDashFunnelPartitions;
};
export type sdkFuncRelevanceFashionDashFunnelResp = {
    output: sdkFuncRelevanceFashionDashFunnelOutput;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryInputParams;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResults;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResultsRowsElement>;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResultsRowsElement = {
    /**
     * - [Go: float64] Number of cart adds.
     */
    cart_adds: number;
    /**
     * - [Go: float64] Number of clicks.
     */
    clicks: number;
    /**
     * - [Go: float64] Conversion rate.
     */
    conversion_rate: number;
    /**
     * - [Go: float64] Participation rate.
     */
    participation: number;
    /**
     * - [Go: float64] Number of purchases.
     */
    purchases: number;
    /**
     * - [Go: float64] Number of recommendations.
     */
    recomendations: number;
    /**
     * - [Go: float64] Total revenue generated.
     */
    revenue: number;
    /**
     * - [Go: string] Showcase category name.
     */
    showcase_category: string;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq = {
    input: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryInput;
    partitions: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryPartitions;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryResp = {
    output: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsBySkuInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncRelevanceFashionDashImpactedMetricsBySkuInputParams;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsBySkuInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutputResults;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutputResultsRowsElement>;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutputResultsRowsElement = {
    /**
     * - [Go: float64] Number of cart adds.
     */
    cart_adds: number;
    /**
     * - [Go: float64] Number of clicks.
     */
    clicks: number;
    /**
     * - [Go: float64] Conversion rate.
     */
    conversion_rate: number;
    /**
     * - [Go: string] SKU description.
     */
    description: string;
    /**
     * - [Go: float64] Engagement rate.
     */
    engagement_rate: number;
    /**
     * - [Go: float64] Participation rate.
     */
    participation: number;
    /**
     * - [Go: float64] Number of purchases.
     */
    purchases: number;
    /**
     * - [Go: float64] Number of recommendations.
     */
    recomendations: number;
    /**
     * - [Go: float64] Total revenue generated.
     */
    revenue: number;
    /**
     * - [Go: string] Showcase category name.
     */
    showcase_category: string;
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsBySkuPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq = {
    input: sdkFuncRelevanceFashionDashImpactedMetricsBySkuInput;
    partitions: sdkFuncRelevanceFashionDashImpactedMetricsBySkuPartitions;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsBySkuResp = {
    output: sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput;
};
export type sdkFuncRelevanceFashionDashListShowcaseCategoriesInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashListShowcaseCategoriesOutputResults;
};
export type sdkFuncRelevanceFashionDashListShowcaseCategoriesOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashListShowcaseCategoriesOutputResultsRowsElement>;
};
export type sdkFuncRelevanceFashionDashListShowcaseCategoriesOutputResultsRowsElement = {
    /**
     * - [Go: string] Showcase category name.
     */
    showcase_category: string;
};
export type sdkFuncRelevanceFashionDashListShowcaseCategoriesPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncRelevanceFashionDashListShowcaseCategoriesReq = {
    input: sdkFuncRelevanceFashionDashListShowcaseCategoriesInput;
    partitions: sdkFuncRelevanceFashionDashListShowcaseCategoriesPartitions;
};
export type sdkFuncRelevanceFashionDashListShowcaseCategoriesResp = {
    output: sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput;
};
export type sdkFuncRelevanceFashionFbtInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Session identifier.
     */
    session_id: string;
    /**
     * - SKUs to find matches for.
     */
    skus: Array<sdkFuncRelevanceFashionFbtInputSkusElement>;
    /**
     * - [Go: string] User identifier.
     */
    user_id: string;
};
export type sdkFuncRelevanceFashionFbtInputSkusElement = {
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
};
export type sdkFuncRelevanceFashionFbtOutput = {
    /**
     * - Inference results.
     */
    results: Array<sdkFuncRelevanceFashionFbtOutputResultsElement>;
};
export type sdkFuncRelevanceFashionFbtOutputResultsElement = {
    /**
     * - [Go: float64] Result rating.
     */
    rating: number;
    /**
     * - Matching SKUs.
     */
    skus: Array<sdkFuncRelevanceFashionFbtOutputResultsElementSkusElement>;
};
export type sdkFuncRelevanceFashionFbtOutputResultsElementSkusElement = {
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
};
export type sdkFuncRelevanceFashionFbtOutputResultsElementSkusElementEnriched = {
    /**
     * - Id of the sku. Required; the only field sent to i6 (in the recshow event)
     */
    sku_id: string;
    /**
     * - Model rating, higher is more relevant. The default selectResults sets the rating of the result the sku was picked from
     */
    rating: number;
    /**
     * - Optional: any data your selectResults attaches to the sku (e.g. name, price, image). Returned to you as is, never sent to i6. The default selectResults does not set it
     */
    enriched: any;
};
export type sdkFuncRelevanceFashionFbtPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncRelevanceFashionFbtReq = {
    input: sdkFuncRelevanceFashionFbtInput;
    partitions: sdkFuncRelevanceFashionFbtPartitions;
};
export type sdkFuncRelevanceFashionFbtResp = {
    output: sdkFuncRelevanceFashionFbtOutput;
};
export type sdkFuncRelevanceFashionFbtSelected = {
    /**
     * - Skus to show, in the order selectResults returned them
     */
    results: Array<sdkFuncRelevanceFashionFbtOutputResultsElementSkusElementEnriched>;
};
export type sdkFuncTokensAccessInput = {
    /**
     * - [Go: float64] Clock skew allowance in seconds.
     */
    skew_seconds: number;
};
export type sdkFuncTokensAccessOutput = {
    /**
     * - [Go: string] Guaranteed-valid access token string.
     */
    access_token: string;
    /**
     * - [Go: int64] Expiration timestamp in seconds since epoch.
     */
    expires_at: number;
};
export type sdkFuncTokensAccessReq = {
    input: sdkFuncTokensAccessInput;
};
export type sdkFuncTokensAccessResp = {
    output: sdkFuncTokensAccessOutput;
};
export type sdkFuncTokensIngestInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type sdkFuncTokensIngestOutput = {
    /**
     * - [Go: string] Target dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: int64] Expiration timestamp in seconds since epoch.
     */
    expires_at: number;
    /**
     * - [Go: string] Signed dataset ingestion token.
     */
    ingest_token: string;
};
export type sdkFuncTokensIngestReq = {
    input: sdkFuncTokensIngestInput;
};
export type sdkFuncTokensIngestResp = {
    output: sdkFuncTokensIngestOutput;
};
declare class DatasetApiSamples {
    /**
     * Sample request for createCustomerPortal
     * @returns {apiDatasetCreateCustomerPortalReq}
     */
    createCustomerPortal(): apiDatasetCreateCustomerPortalReq;
    /**
     * Sample request for createStore
     * @returns {apiDatasetCreateStoreReq}
     */
    createStore(): apiDatasetCreateStoreReq;
    /**
     * Sample request for datasetSolutions
     * @returns {apiDatasetDatasetSolutionsReq}
     */
    datasetSolutions(): apiDatasetDatasetSolutionsReq;
    /**
     * Sample request for domainGet
     * @returns {apiDatasetDomainGetReq}
     */
    domainGet(): apiDatasetDomainGetReq;
    /**
     * Sample request for getSubscription
     * @returns {apiDatasetGetSubscriptionReq}
     */
    getSubscription(): apiDatasetGetSubscriptionReq;
    /**
     * Sample request for listDatasets
     * @returns {apiDatasetListDatasetsReq}
     */
    listDatasets(): apiDatasetListDatasetsReq;
    /**
     * Sample request for listPayments
     * @returns {apiDatasetListPaymentsReq}
     */
    listPayments(): apiDatasetListPaymentsReq;
    /**
     * Sample request for listPlans
     * @returns {apiDatasetListPlansReq}
     */
    listPlans(): apiDatasetListPlansReq;
    /**
     * Sample request for listStores
     * @returns {apiDatasetListStoresReq}
     */
    listStores(): apiDatasetListStoresReq;
    /**
     * Sample request for modelGet
     * @returns {apiDatasetModelGetReq}
     */
    modelGet(): apiDatasetModelGetReq;
    /**
     * Sample request for resultLastBatchSummary
     * @returns {apiDatasetResultLastBatchSummaryReq}
     */
    resultLastBatchSummary(): apiDatasetResultLastBatchSummaryReq;
    /**
     * Sample request for resultRelevanceFashionCatalog
     * @returns {apiDatasetResultRelevanceFashionCatalogReq}
     */
    resultRelevanceFashionCatalog(): apiDatasetResultRelevanceFashionCatalogReq;
    /**
     * Sample request for signedUrl
     * @returns {apiDatasetSignedUrlReq}
     */
    signedUrl(): apiDatasetSignedUrlReq;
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
     * Sample request for stripeCheckout
     * @returns {apiDatasetStripeCheckoutReq}
     */
    stripeCheckout(): apiDatasetStripeCheckoutReq;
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
    /**
     * Sample request for updatePaymentAutoRenew
     * @returns {apiDatasetUpdatePaymentAutoRenewReq}
     */
    updatePaymentAutoRenew(): apiDatasetUpdatePaymentAutoRenewReq;
    /**
     * Sample request for updateSubscriptionPlan
     * @returns {apiDatasetUpdateSubscriptionPlanReq}
     */
    updateSubscriptionPlan(): apiDatasetUpdateSubscriptionPlanReq;
    /**
     * Sample request for sampleFraction
     * @returns {apiSampleFractionReq}
     */
    sampleFraction(): apiSampleFractionReq;
}
declare class DatasetApis {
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
     * @param {apiDatasetCreateCustomerPortalReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetCreateCustomerPortalResp>>}
     */
    createCustomerPortal(req: apiDatasetCreateCustomerPortalReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetCreateCustomerPortalResp>>;
    /**
     * Create Store
     *
     * Registers a new store in a dataset.
     *
     * @param {apiDatasetCreateStoreReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetCreateStoreResp>>}
     */
    createStore(req: apiDatasetCreateStoreReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetCreateStoreResp>>;
    /**
     * List Active Dataset Solutions
     *
     * Lists all active solution domains enabled for a dataset.
     *
     * @param {apiDatasetDatasetSolutionsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetDatasetSolutionsResp>>}
     */
    datasetSolutions(req: apiDatasetDatasetSolutionsReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetDatasetSolutionsResp>>;
    /**
     * Get Store Solution Domain
     *
     * Retrieves the solution domain for a store within a dataset.
     *
     * @param {apiDatasetDomainGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetDomainGetResp>>}
     */
    domainGet(req: apiDatasetDomainGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetDomainGetResp>>;
    /**
     * Get Subscription
     *
     * Gets the plan and status of the Stripe subscription for a dataset solution.
     *
     * @param {apiDatasetGetSubscriptionReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetGetSubscriptionResp>>}
     */
    getSubscription(req: apiDatasetGetSubscriptionReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetGetSubscriptionResp>>;
    /**
     * List Datasets
     *
     * Lists all datasets available to the user.
     *
     * @param {apiDatasetListDatasetsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListDatasetsResp>>}
     */
    listDatasets(req: apiDatasetListDatasetsReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetListDatasetsResp>>;
    /**
     * List Payments
     *
     * Lists all Stripe payment records for a dataset.
     *
     * @param {apiDatasetListPaymentsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListPaymentsResp>>}
     */
    listPayments(req: apiDatasetListPaymentsReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetListPaymentsResp>>;
    /**
     * List Subscription Plans
     *
     * Lists all available subscription pricing plans for a solution product.
     *
     * @param {apiDatasetListPlansReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListPlansResp>>}
     */
    listPlans(req: apiDatasetListPlansReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetListPlansResp>>;
    /**
     * List Stores
     *
     * Lists all stores configured for a dataset.
     *
     * @param {apiDatasetListStoresReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListStoresResp>>}
     */
    listStores(req: apiDatasetListStoresReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetListStoresResp>>;
    /**
     * Get Model Signed URLs
     *
     * Generates presigned URLs for accessing model files in the specified dataset.
     *
     * @param {apiDatasetModelGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetModelGetResp>>}
     */
    modelGet(req: apiDatasetModelGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetModelGetResp>>;
    /**
     * Load Last Batch Summary Result
     *
     * Load a table file from the datalake as JSON and return it.
     *
     * @param {apiDatasetResultLastBatchSummaryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetResultLastBatchSummaryResp>>}
     */
    resultLastBatchSummary(req: apiDatasetResultLastBatchSummaryReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetResultLastBatchSummaryResp>>;
    /**
     * Load Relevance Fashion Catalog Result
     *
     * Load a table file from the datalake as JSON and return it.
     *
     * @param {apiDatasetResultRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetResultRelevanceFashionCatalogResp>>}
     */
    resultRelevanceFashionCatalog(req: apiDatasetResultRelevanceFashionCatalogReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetResultRelevanceFashionCatalogResp>>;
    /**
     * Generate Signed URLs
     *
     * Generates pre-signed storage URLs for dataset lake table paths.
     *
     * @param {apiDatasetSignedUrlReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetSignedUrlResp>>}
     */
    signedUrl(req: apiDatasetSignedUrlReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetSignedUrlResp>>;
    /**
     * Create Store Display
     *
     * Creates or updates a store display configuration.
     *
     * @param {apiDatasetStoreDisplayCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayCreateResp>>}
     */
    storeDisplayCreate(req: apiDatasetStoreDisplayCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayCreateResp>>;
    /**
     * List Store Displays
     *
     * Lists displays configured for a store in a dataset.
     *
     * @param {apiDatasetStoreDisplayListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayListResp>>}
     */
    storeDisplayList(req: apiDatasetStoreDisplayListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayListResp>>;
    /**
     * Create Stripe Checkout
     *
     * Creates a Stripe checkout session for a subscription and returns its ID and URL.
     *
     * @param {apiDatasetStripeCheckoutReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStripeCheckoutResp>>}
     */
    stripeCheckout(req: apiDatasetStripeCheckoutReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetStripeCheckoutResp>>;
    /**
     * Get Dataset Table File
     *
     * Get table file by redirecting to its signed URL.
     *
     * @param {apiDatasetTableGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetTableGetResp>>}
     */
    tableGet(req: apiDatasetTableGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetTableGetResp>>;
    /**
     * List Dataset Tables
     *
     * Lists files and tables in the specified dataset.
     *
     * @param {apiDatasetTableListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetTableListResp>>}
     */
    tableList(req: apiDatasetTableListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetTableListResp>>;
    /**
     * Update Payment Auto-Renew
     *
     * Updates the auto-renewal status for a dataset subscription solution.
     *
     * @param {apiDatasetUpdatePaymentAutoRenewReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetUpdatePaymentAutoRenewResp>>}
     */
    updatePaymentAutoRenew(req: apiDatasetUpdatePaymentAutoRenewReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetUpdatePaymentAutoRenewResp>>;
    /**
     * Update Subscription Plan
     *
     * Updates the plan (price) of the Stripe subscription for a dataset product/solution.
     *
     * @param {apiDatasetUpdateSubscriptionPlanReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetUpdateSubscriptionPlanResp>>}
     */
    updateSubscriptionPlan(req: apiDatasetUpdateSubscriptionPlanReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetUpdateSubscriptionPlanResp>>;
    /**
     * Sample Fraction
     *
     * Sample API that performs a fraction operation
     *
     * @param {apiSampleFractionReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiSampleFractionResp>>}
     */
    sampleFraction(req: apiSampleFractionReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiSampleFractionResp>>;
}
declare class IngestApiSamples {
    /**
     * Sample request for eventRelevanceFashionCatalog
     * @returns {apiIngestEventRelevanceFashionCatalogReq}
     */
    eventRelevanceFashionCatalog(): apiIngestEventRelevanceFashionCatalogReq;
    /**
     * Sample request for eventRelevanceFashionEvent
     * @returns {apiIngestEventRelevanceFashionEventReq}
     */
    eventRelevanceFashionEvent(): apiIngestEventRelevanceFashionEventReq;
    /**
     * Sample request for getUrl
     * @returns {apiIngestGetUrlReq}
     */
    getUrl(): apiIngestGetUrlReq;
    /**
     * Sample request for lastBatchSummary
     * @returns {apiIngestLastBatchSummaryReq}
     */
    lastBatchSummary(): apiIngestLastBatchSummaryReq;
    /**
     * Sample request for streamRelevanceFashionCatalog
     * @returns {apiIngestStreamRelevanceFashionCatalogReq}
     */
    streamRelevanceFashionCatalog(): apiIngestStreamRelevanceFashionCatalogReq;
    /**
     * Sample request for streamRelevanceFashionEvent
     * @returns {apiIngestStreamRelevanceFashionEventReq}
     */
    streamRelevanceFashionEvent(): apiIngestStreamRelevanceFashionEventReq;
}
declare class IngestApis {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a ingest client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Ingest Relevance Fashion Catalog Event
     *
     * Ingests catalog item data into the dataset catalog table.
     *
     * @param {apiIngestEventRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestEventRelevanceFashionCatalogResp>>}
     */
    eventRelevanceFashionCatalog(req: apiIngestEventRelevanceFashionCatalogReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestEventRelevanceFashionCatalogResp>>;
    /**
     * Ingest Relevance Fashion Event
     *
     * Ingests telemetry event data into the dataset event table.
     *
     * @param {apiIngestEventRelevanceFashionEventReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestEventRelevanceFashionEventResp>>}
     */
    eventRelevanceFashionEvent(req: apiIngestEventRelevanceFashionEventReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestEventRelevanceFashionEventResp>>;
    /**
     * Get Ingestion Upload URLs
     *
     * Generates presigned PUT URLs and an ingestion token for uploading files into a target dataset table and partitions.
     *
     * @param {apiIngestGetUrlReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestGetUrlResp>>}
     */
    getUrl(req: apiIngestGetUrlReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestGetUrlResp>>;
    /**
     * Get Last Successful Ingestion Data Summary
     *
     * Returns the date of ingestion, rows count and distinct and null columns count.
     *
     * @param {apiIngestLastBatchSummaryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestLastBatchSummaryResp>>}
     */
    lastBatchSummary(req: apiIngestLastBatchSummaryReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestLastBatchSummaryResp>>;
    /**
     * Ingest Relevance Fashion Catalog Stream
     *
     * Ingests a batch of catalog items into the dataset catalog table.
     *
     * @param {apiIngestStreamRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionCatalogResp>>}
     */
    streamRelevanceFashionCatalog(req: apiIngestStreamRelevanceFashionCatalogReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionCatalogResp>>;
    /**
     * Ingest Relevance Fashion Event Stream
     *
     * Ingests a batch of telemetry events into the dataset event table.
     *
     * @param {apiIngestStreamRelevanceFashionEventReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionEventResp>>}
     */
    streamRelevanceFashionEvent(req: apiIngestStreamRelevanceFashionEventReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionEventResp>>;
}
declare class PipeApiSamples {
    /**
     * Sample request for get
     * @returns {apiPipeGetReq}
     */
    get(): apiPipeGetReq;
    /**
     * Sample request for list
     * @returns {apiPipeListReq}
     */
    list(): apiPipeListReq;
    /**
     * Sample request for schedulerActivateRelevanceFashionRelevanceFashionMain
     * @returns {apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq}
     */
    schedulerActivateRelevanceFashionRelevanceFashionMain(): apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq;
    /**
     * Sample request for schedulerDeactivateRelevanceFashionRelevanceFashionMain
     * @returns {apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq}
     */
    schedulerDeactivateRelevanceFashionRelevanceFashionMain(): apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq;
    /**
     * Sample request for schedulerList
     * @returns {apiPipeSchedulerListReq}
     */
    schedulerList(): apiPipeSchedulerListReq;
    /**
     * Sample request for startRelevanceFashionRelevanceFashionBatchIngest
     * @returns {apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq}
     */
    startRelevanceFashionRelevanceFashionBatchIngest(): apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq;
    /**
     * Sample request for startRelevanceFashionRelevanceFashionMain
     * @returns {apiPipeStartRelevanceFashionRelevanceFashionMainReq}
     */
    startRelevanceFashionRelevanceFashionMain(): apiPipeStartRelevanceFashionRelevanceFashionMainReq;
}
declare class PipeApis {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a pipe client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Get Pipeline
     *
     * Gets a pipeline of a dataset by its id.
     *
     * @param {apiPipeGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeGetResp>>}
     */
    get(req: apiPipeGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeGetResp>>;
    /**
     * List Pipelines
     *
     * Lists the pipelines of a dataset, optionally filtered, with cursor pagination.
     *
     * @param {apiPipeListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeListResp>>}
     */
    list(req: apiPipeListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeListResp>>;
    /**
     * Activate Relevance Fashion Main Pipeline Scheduler
     *
     * Activates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainResp>>}
     */
    schedulerActivateRelevanceFashionRelevanceFashionMain(req: apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainResp>>;
    /**
     * Deactivate Relevance Fashion Main Pipeline Scheduler
     *
     * Deactivates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp>>}
     */
    schedulerDeactivateRelevanceFashionRelevanceFashionMain(req: apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp>>;
    /**
     * List Pipeline Schedulers
     *
     * Lists all pipeline schedulers configured for a dataset.
     *
     * @param {apiPipeSchedulerListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerListResp>>}
     */
    schedulerList(req: apiPipeSchedulerListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerListResp>>;
    /**
     * Start Batch Ingestion Pipeline
     *
     * Starts a batch ingestion pipeline on a dataset with the given params and returns its id.
     *
     * @param {apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeStartRelevanceFashionRelevanceFashionBatchIngestResp>>}
     */
    startRelevanceFashionRelevanceFashionBatchIngest(req: apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeStartRelevanceFashionRelevanceFashionBatchIngestResp>>;
    /**
     * Start Main Pipeline
     *
     * Starts the main relevance fashion pipeline on a dataset and returns its id.
     *
     * @param {apiPipeStartRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeStartRelevanceFashionRelevanceFashionMainResp>>}
     */
    startRelevanceFashionRelevanceFashionMain(req: apiPipeStartRelevanceFashionRelevanceFashionMainReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeStartRelevanceFashionRelevanceFashionMainResp>>;
}
declare class TfApiSamples {
    /**
     * Sample request for modelMetadata
     * @returns {apiTfModelMetadataReq}
     */
    modelMetadata(): apiTfModelMetadataReq;
    /**
     * Sample request for modelPredict
     * @returns {apiTfModelPredictReq}
     */
    modelPredict(): apiTfModelPredictReq;
}
declare class TfApis {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a tf client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Get Model Metadata
     *
     * Gets the input and output tensors of a model version.
     *
     * @param {apiTfModelMetadataReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfModelMetadataResp>>}
     */
    modelMetadata(req: apiTfModelMetadataReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiTfModelMetadataResp>>;
    /**
     * Model Predict
     *
     * Runs a prediction of a dataset model version on the inference service (tfinfer), sending the model inputs and the model partitions and returning the model outputs.
     *
     * @param {apiTfModelPredictReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfModelPredictResp>>}
     */
    modelPredict(req: apiTfModelPredictReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiTfModelPredictResp>>;
}
declare class UserApiSamples {
    /**
     * Sample request for authDeviceCode
     * @returns {apiUserAuthDeviceCodeReq}
     */
    authDeviceCode(): apiUserAuthDeviceCodeReq;
    /**
     * Sample request for authDeviceToken
     * @returns {apiUserAuthDeviceTokenReq}
     */
    authDeviceToken(): apiUserAuthDeviceTokenReq;
    /**
     * Sample request for authExchange
     * @returns {apiUserAuthExchangeReq}
     */
    authExchange(): apiUserAuthExchangeReq;
    /**
     * Sample request for authGoogle
     * @returns {apiUserAuthGoogleReq}
     */
    authGoogle(): apiUserAuthGoogleReq;
    /**
     * Sample request for authLogout
     * @returns {apiUserAuthLogoutReq}
     */
    authLogout(): apiUserAuthLogoutReq;
    /**
     * Sample request for authMe
     * @returns {apiUserAuthMeReq}
     */
    authMe(): apiUserAuthMeReq;
    /**
     * Sample request for authPasswordReset
     * @returns {apiUserAuthPasswordResetReq}
     */
    authPasswordReset(): apiUserAuthPasswordResetReq;
    /**
     * Sample request for authPasswordSignin
     * @returns {apiUserAuthPasswordSigninReq}
     */
    authPasswordSignin(): apiUserAuthPasswordSigninReq;
    /**
     * Sample request for authPasswordSignup
     * @returns {apiUserAuthPasswordSignupReq}
     */
    authPasswordSignup(): apiUserAuthPasswordSignupReq;
    /**
     * Sample request for authRefresh
     * @returns {apiUserAuthRefreshReq}
     */
    authRefresh(): apiUserAuthRefreshReq;
    /**
     * Sample request for confSettings
     * @returns {apiUserConfSettingsReq}
     */
    confSettings(): apiUserConfSettingsReq;
    /**
     * Sample request for datasetTokenAccessAttenuate
     * @returns {apiUserDatasetTokenAccessAttenuateReq}
     */
    datasetTokenAccessAttenuate(): apiUserDatasetTokenAccessAttenuateReq;
    /**
     * Sample request for datasetTokenAccessCreate
     * @returns {apiUserDatasetTokenAccessCreateReq}
     */
    datasetTokenAccessCreate(): apiUserDatasetTokenAccessCreateReq;
    /**
     * Sample request for datasetTokenRefresh
     * @returns {apiUserDatasetTokenRefreshReq}
     */
    datasetTokenRefresh(): apiUserDatasetTokenRefreshReq;
    /**
     * Sample request for datasetTokenRefreshCreate
     * @returns {apiUserDatasetTokenRefreshCreateReq}
     */
    datasetTokenRefreshCreate(): apiUserDatasetTokenRefreshCreateReq;
    /**
     * Sample request for datasetTokenRefreshDelete
     * @returns {apiUserDatasetTokenRefreshDeleteReq}
     */
    datasetTokenRefreshDelete(): apiUserDatasetTokenRefreshDeleteReq;
    /**
     * Sample request for datasetTokenRefreshList
     * @returns {apiUserDatasetTokenRefreshListReq}
     */
    datasetTokenRefreshList(): apiUserDatasetTokenRefreshListReq;
    /**
     * Sample request for tokenCheck
     * @returns {apiUserTokenCheckReq}
     */
    tokenCheck(): apiUserTokenCheckReq;
}
declare class UserApis {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a user client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Device Authorization Code Initiation
     *
     * Initiates an RFC 8628 device authorization flow for CLI and remote headless SSH sessions.
     *
     * @param {apiUserAuthDeviceCodeReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceCodeResp>>}
     */
    authDeviceCode(req: apiUserAuthDeviceCodeReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceCodeResp>>;
    /**
     * Device Token Polling & Exchange
     *
     * Polled by CLI clients to check status and exchange an authorized device code for active user tokens.
     *
     * @param {apiUserAuthDeviceTokenReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceTokenResp>>}
     */
    authDeviceToken(req: apiUserAuthDeviceTokenReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceTokenResp>>;
    /**
     * OAuth 2.0 PKCE Code Exchange
     *
     * Exchanges an authorization code and PKCE code_verifier for authenticated user tokens.
     *
     * @param {apiUserAuthExchangeReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthExchangeResp>>}
     */
    authExchange(req: apiUserAuthExchangeReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthExchangeResp>>;
    /**
     * Google One-Tap / ID Token Sign-In
     *
     * Authenticates a user via verified Google ID token / GIS One-Tap credentials.
     *
     * @param {apiUserAuthGoogleReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthGoogleResp>>}
     */
    authGoogle(req: apiUserAuthGoogleReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthGoogleResp>>;
    /**
     * User Logout
     *
     * Revokes an active human user refresh token and terminates session.
     *
     * @param {apiUserAuthLogoutReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthLogoutResp>>}
     */
    authLogout(req: apiUserAuthLogoutReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthLogoutResp>>;
    /**
     * Current User Profile
     *
     * Retrieves current authenticated user identity profile metadata.
     *
     * @param {apiUserAuthMeReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthMeResp>>}
     */
    authMe(req: apiUserAuthMeReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthMeResp>>;
    /**
     * Password Reset Initiation
     *
     * Initiates an out-of-band password reset email delivery.
     *
     * @param {apiUserAuthPasswordResetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordResetResp>>}
     */
    authPasswordReset(req: apiUserAuthPasswordResetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordResetResp>>;
    /**
     * Email/Password Sign-In
     *
     * Authenticates a user via email and password credentials.
     *
     * @param {apiUserAuthPasswordSigninReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSigninResp>>}
     */
    authPasswordSignin(req: apiUserAuthPasswordSigninReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSigninResp>>;
    /**
     * Email/Password Registration
     *
     * Registers a new user account with email and password credentials.
     *
     * @param {apiUserAuthPasswordSignupReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSignupResp>>}
     */
    authPasswordSignup(req: apiUserAuthPasswordSignupReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSignupResp>>;
    /**
     * Human User Session Refresh
     *
     * Exchanges a human user refresh token for fresh access and rotated refresh tokens.
     *
     * @param {apiUserAuthRefreshReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthRefreshResp>>}
     */
    authRefresh(req: apiUserAuthRefreshReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthRefreshResp>>;
    /**
     * Public Settings Discovery
     *
     * Retrieves public operational policies and token expiration parameters.
     *
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserConfSettingsResp>>}
     */
    confSettings(opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserConfSettingsResp>>;
    /**
     * Attenuate Dataset Access Token
     *
     * Derives an in-flight attenuated child access token with dropped privileges from an active access token.
     *
     * @param {apiUserDatasetTokenAccessAttenuateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessAttenuateResp>>}
     */
    datasetTokenAccessAttenuate(req: apiUserDatasetTokenAccessAttenuateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessAttenuateResp>>;
    /**
     * Create Dataset Access Token
     *
     * Mints a short-lived dataset access token for an authenticated user.
     *
     * @param {apiUserDatasetTokenAccessCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessCreateResp>>}
     */
    datasetTokenAccessCreate(req: apiUserDatasetTokenAccessCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessCreateResp>>;
    /**
     * Refresh Dataset Access Token
     *
     * Refreshes and attenuates a dataset access token using an Ed25519 signature assertion.
     *
     * @param {apiUserDatasetTokenRefreshReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshResp>>}
     */
    datasetTokenRefresh(req: apiUserDatasetTokenRefreshReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshResp>>;
    /**
     * Provision Dataset Refresh Token
     *
     * Provisions a long-lived machine dataset refresh token.
     *
     * @param {apiUserDatasetTokenRefreshCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshCreateResp>>}
     */
    datasetTokenRefreshCreate(req: apiUserDatasetTokenRefreshCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshCreateResp>>;
    /**
     * Revoke Dataset Refresh Token
     *
     * Instantly revokes a machine dataset refresh token by JTI.
     *
     * @param {apiUserDatasetTokenRefreshDeleteReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshDeleteResp>>}
     */
    datasetTokenRefreshDelete(req: apiUserDatasetTokenRefreshDeleteReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshDeleteResp>>;
    /**
     * List Dataset Refresh Tokens
     *
     * Lists all active machine refresh tokens provisioned for a dataset.
     *
     * @param {apiUserDatasetTokenRefreshListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshListResp>>}
     */
    datasetTokenRefreshList(req: apiUserDatasetTokenRefreshListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshListResp>>;
    /**
     * Universal Token & Signature Diagnostics
     *
     * Auto-detects, validates, and diagnoses any credential supported by authz.Filter without state side-effects.
     *
     * @param {apiUserTokenCheckReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserTokenCheckResp>>}
     */
    tokenCheck(req: apiUserTokenCheckReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserTokenCheckResp>>;
}
declare class ApiSamples {
    dataset: () => any;
    ingest: () => any;
    pipe: () => any;
    tf: () => any;
    user: () => any;
    constructor();
    /**
     * Sample request for datasetCreateCustomerPortal
     * @returns {apiDatasetCreateCustomerPortalReq}
     */
    datasetCreateCustomerPortal(): apiDatasetCreateCustomerPortalReq;
    /**
     * Sample request for datasetCreateStore
     * @returns {apiDatasetCreateStoreReq}
     */
    datasetCreateStore(): apiDatasetCreateStoreReq;
    /**
     * Sample request for datasetDatasetSolutions
     * @returns {apiDatasetDatasetSolutionsReq}
     */
    datasetDatasetSolutions(): apiDatasetDatasetSolutionsReq;
    /**
     * Sample request for datasetDomainGet
     * @returns {apiDatasetDomainGetReq}
     */
    datasetDomainGet(): apiDatasetDomainGetReq;
    /**
     * Sample request for datasetGetSubscription
     * @returns {apiDatasetGetSubscriptionReq}
     */
    datasetGetSubscription(): apiDatasetGetSubscriptionReq;
    /**
     * Sample request for datasetListDatasets
     * @returns {apiDatasetListDatasetsReq}
     */
    datasetListDatasets(): apiDatasetListDatasetsReq;
    /**
     * Sample request for datasetListPayments
     * @returns {apiDatasetListPaymentsReq}
     */
    datasetListPayments(): apiDatasetListPaymentsReq;
    /**
     * Sample request for datasetListPlans
     * @returns {apiDatasetListPlansReq}
     */
    datasetListPlans(): apiDatasetListPlansReq;
    /**
     * Sample request for datasetListStores
     * @returns {apiDatasetListStoresReq}
     */
    datasetListStores(): apiDatasetListStoresReq;
    /**
     * Sample request for datasetModelGet
     * @returns {apiDatasetModelGetReq}
     */
    datasetModelGet(): apiDatasetModelGetReq;
    /**
     * Sample request for datasetResultLastBatchSummary
     * @returns {apiDatasetResultLastBatchSummaryReq}
     */
    datasetResultLastBatchSummary(): apiDatasetResultLastBatchSummaryReq;
    /**
     * Sample request for datasetResultRelevanceFashionCatalog
     * @returns {apiDatasetResultRelevanceFashionCatalogReq}
     */
    datasetResultRelevanceFashionCatalog(): apiDatasetResultRelevanceFashionCatalogReq;
    /**
     * Sample request for datasetSignedUrl
     * @returns {apiDatasetSignedUrlReq}
     */
    datasetSignedUrl(): apiDatasetSignedUrlReq;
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
     * Sample request for datasetStripeCheckout
     * @returns {apiDatasetStripeCheckoutReq}
     */
    datasetStripeCheckout(): apiDatasetStripeCheckoutReq;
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
     * Sample request for datasetUpdatePaymentAutoRenew
     * @returns {apiDatasetUpdatePaymentAutoRenewReq}
     */
    datasetUpdatePaymentAutoRenew(): apiDatasetUpdatePaymentAutoRenewReq;
    /**
     * Sample request for datasetUpdateSubscriptionPlan
     * @returns {apiDatasetUpdateSubscriptionPlanReq}
     */
    datasetUpdateSubscriptionPlan(): apiDatasetUpdateSubscriptionPlanReq;
    /**
     * Sample request for ingestEventRelevanceFashionCatalog
     * @returns {apiIngestEventRelevanceFashionCatalogReq}
     */
    ingestEventRelevanceFashionCatalog(): apiIngestEventRelevanceFashionCatalogReq;
    /**
     * Sample request for ingestEventRelevanceFashionEvent
     * @returns {apiIngestEventRelevanceFashionEventReq}
     */
    ingestEventRelevanceFashionEvent(): apiIngestEventRelevanceFashionEventReq;
    /**
     * Sample request for ingestGetUrl
     * @returns {apiIngestGetUrlReq}
     */
    ingestGetUrl(): apiIngestGetUrlReq;
    /**
     * Sample request for ingestLastBatchSummary
     * @returns {apiIngestLastBatchSummaryReq}
     */
    ingestLastBatchSummary(): apiIngestLastBatchSummaryReq;
    /**
     * Sample request for ingestStreamRelevanceFashionCatalog
     * @returns {apiIngestStreamRelevanceFashionCatalogReq}
     */
    ingestStreamRelevanceFashionCatalog(): apiIngestStreamRelevanceFashionCatalogReq;
    /**
     * Sample request for ingestStreamRelevanceFashionEvent
     * @returns {apiIngestStreamRelevanceFashionEventReq}
     */
    ingestStreamRelevanceFashionEvent(): apiIngestStreamRelevanceFashionEventReq;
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
     * Sample request for pipeSchedulerActivateRelevanceFashionRelevanceFashionMain
     * @returns {apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq}
     */
    pipeSchedulerActivateRelevanceFashionRelevanceFashionMain(): apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq;
    /**
     * Sample request for pipeSchedulerDeactivateRelevanceFashionRelevanceFashionMain
     * @returns {apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq}
     */
    pipeSchedulerDeactivateRelevanceFashionRelevanceFashionMain(): apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq;
    /**
     * Sample request for pipeSchedulerList
     * @returns {apiPipeSchedulerListReq}
     */
    pipeSchedulerList(): apiPipeSchedulerListReq;
    /**
     * Sample request for pipeStartRelevanceFashionRelevanceFashionBatchIngest
     * @returns {apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq}
     */
    pipeStartRelevanceFashionRelevanceFashionBatchIngest(): apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq;
    /**
     * Sample request for pipeStartRelevanceFashionRelevanceFashionMain
     * @returns {apiPipeStartRelevanceFashionRelevanceFashionMainReq}
     */
    pipeStartRelevanceFashionRelevanceFashionMain(): apiPipeStartRelevanceFashionRelevanceFashionMainReq;
    /**
     * Sample request for tfModelMetadata
     * @returns {apiTfModelMetadataReq}
     */
    tfModelMetadata(): apiTfModelMetadataReq;
    /**
     * Sample request for tfModelPredict
     * @returns {apiTfModelPredictReq}
     */
    tfModelPredict(): apiTfModelPredictReq;
    /**
     * Sample request for userAuthDeviceCode
     * @returns {apiUserAuthDeviceCodeReq}
     */
    userAuthDeviceCode(): apiUserAuthDeviceCodeReq;
    /**
     * Sample request for userAuthDeviceToken
     * @returns {apiUserAuthDeviceTokenReq}
     */
    userAuthDeviceToken(): apiUserAuthDeviceTokenReq;
    /**
     * Sample request for userAuthExchange
     * @returns {apiUserAuthExchangeReq}
     */
    userAuthExchange(): apiUserAuthExchangeReq;
    /**
     * Sample request for userAuthGoogle
     * @returns {apiUserAuthGoogleReq}
     */
    userAuthGoogle(): apiUserAuthGoogleReq;
    /**
     * Sample request for userAuthLogout
     * @returns {apiUserAuthLogoutReq}
     */
    userAuthLogout(): apiUserAuthLogoutReq;
    /**
     * Sample request for userAuthMe
     * @returns {apiUserAuthMeReq}
     */
    userAuthMe(): apiUserAuthMeReq;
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
     * Sample request for userConfSettings
     * @returns {apiUserConfSettingsReq}
     */
    userConfSettings(): apiUserConfSettingsReq;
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
declare class Apis {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    dataset: () => any;
    ingest: () => any;
    pipe: () => any;
    tf: () => any;
    user: () => any;
    /**
     * Constructs an Apis client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Create Customer Portal
     *
     * Creates a customer portal session for managing subscription and billing.
     *
     * @param {apiDatasetCreateCustomerPortalReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetCreateCustomerPortalResp>>}
     */
    datasetCreateCustomerPortal(req: apiDatasetCreateCustomerPortalReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetCreateCustomerPortalResp>>;
    /**
     * Create Store
     *
     * Registers a new store in a dataset.
     *
     * @param {apiDatasetCreateStoreReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetCreateStoreResp>>}
     */
    datasetCreateStore(req: apiDatasetCreateStoreReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetCreateStoreResp>>;
    /**
     * List Active Dataset Solutions
     *
     * Lists all active solution domains enabled for a dataset.
     *
     * @param {apiDatasetDatasetSolutionsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetDatasetSolutionsResp>>}
     */
    datasetDatasetSolutions(req: apiDatasetDatasetSolutionsReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetDatasetSolutionsResp>>;
    /**
     * Get Store Solution Domain
     *
     * Retrieves the solution domain for a store within a dataset.
     *
     * @param {apiDatasetDomainGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetDomainGetResp>>}
     */
    datasetDomainGet(req: apiDatasetDomainGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetDomainGetResp>>;
    /**
     * Get Subscription
     *
     * Gets the plan and status of the Stripe subscription for a dataset solution.
     *
     * @param {apiDatasetGetSubscriptionReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetGetSubscriptionResp>>}
     */
    datasetGetSubscription(req: apiDatasetGetSubscriptionReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetGetSubscriptionResp>>;
    /**
     * List Datasets
     *
     * Lists all datasets available to the user.
     *
     * @param {apiDatasetListDatasetsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListDatasetsResp>>}
     */
    datasetListDatasets(req: apiDatasetListDatasetsReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetListDatasetsResp>>;
    /**
     * List Payments
     *
     * Lists all Stripe payment records for a dataset.
     *
     * @param {apiDatasetListPaymentsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListPaymentsResp>>}
     */
    datasetListPayments(req: apiDatasetListPaymentsReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetListPaymentsResp>>;
    /**
     * List Subscription Plans
     *
     * Lists all available subscription pricing plans for a solution product.
     *
     * @param {apiDatasetListPlansReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListPlansResp>>}
     */
    datasetListPlans(req: apiDatasetListPlansReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetListPlansResp>>;
    /**
     * List Stores
     *
     * Lists all stores configured for a dataset.
     *
     * @param {apiDatasetListStoresReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListStoresResp>>}
     */
    datasetListStores(req: apiDatasetListStoresReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetListStoresResp>>;
    /**
     * Get Model Signed URLs
     *
     * Generates presigned URLs for accessing model files in the specified dataset.
     *
     * @param {apiDatasetModelGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetModelGetResp>>}
     */
    datasetModelGet(req: apiDatasetModelGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetModelGetResp>>;
    /**
     * Load Last Batch Summary Result
     *
     * Load a table file from the datalake as JSON and return it.
     *
     * @param {apiDatasetResultLastBatchSummaryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetResultLastBatchSummaryResp>>}
     */
    datasetResultLastBatchSummary(req: apiDatasetResultLastBatchSummaryReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetResultLastBatchSummaryResp>>;
    /**
     * Load Relevance Fashion Catalog Result
     *
     * Load a table file from the datalake as JSON and return it.
     *
     * @param {apiDatasetResultRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetResultRelevanceFashionCatalogResp>>}
     */
    datasetResultRelevanceFashionCatalog(req: apiDatasetResultRelevanceFashionCatalogReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetResultRelevanceFashionCatalogResp>>;
    /**
     * Generate Signed URLs
     *
     * Generates pre-signed storage URLs for dataset lake table paths.
     *
     * @param {apiDatasetSignedUrlReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetSignedUrlResp>>}
     */
    datasetSignedUrl(req: apiDatasetSignedUrlReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetSignedUrlResp>>;
    /**
     * Create Store Display
     *
     * Creates or updates a store display configuration.
     *
     * @param {apiDatasetStoreDisplayCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayCreateResp>>}
     */
    datasetStoreDisplayCreate(req: apiDatasetStoreDisplayCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayCreateResp>>;
    /**
     * List Store Displays
     *
     * Lists displays configured for a store in a dataset.
     *
     * @param {apiDatasetStoreDisplayListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayListResp>>}
     */
    datasetStoreDisplayList(req: apiDatasetStoreDisplayListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayListResp>>;
    /**
     * Create Stripe Checkout
     *
     * Creates a Stripe checkout session for a subscription and returns its ID and URL.
     *
     * @param {apiDatasetStripeCheckoutReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStripeCheckoutResp>>}
     */
    datasetStripeCheckout(req: apiDatasetStripeCheckoutReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetStripeCheckoutResp>>;
    /**
     * Get Dataset Table File
     *
     * Get table file by redirecting to its signed URL.
     *
     * @param {apiDatasetTableGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetTableGetResp>>}
     */
    datasetTableGet(req: apiDatasetTableGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetTableGetResp>>;
    /**
     * List Dataset Tables
     *
     * Lists files and tables in the specified dataset.
     *
     * @param {apiDatasetTableListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetTableListResp>>}
     */
    datasetTableList(req: apiDatasetTableListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetTableListResp>>;
    /**
     * Update Payment Auto-Renew
     *
     * Updates the auto-renewal status for a dataset subscription solution.
     *
     * @param {apiDatasetUpdatePaymentAutoRenewReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetUpdatePaymentAutoRenewResp>>}
     */
    datasetUpdatePaymentAutoRenew(req: apiDatasetUpdatePaymentAutoRenewReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetUpdatePaymentAutoRenewResp>>;
    /**
     * Update Subscription Plan
     *
     * Updates the plan (price) of the Stripe subscription for a dataset product/solution.
     *
     * @param {apiDatasetUpdateSubscriptionPlanReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetUpdateSubscriptionPlanResp>>}
     */
    datasetUpdateSubscriptionPlan(req: apiDatasetUpdateSubscriptionPlanReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetUpdateSubscriptionPlanResp>>;
    /**
     * Ingest Relevance Fashion Catalog Event
     *
     * Ingests catalog item data into the dataset catalog table.
     *
     * @param {apiIngestEventRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestEventRelevanceFashionCatalogResp>>}
     */
    ingestEventRelevanceFashionCatalog(req: apiIngestEventRelevanceFashionCatalogReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestEventRelevanceFashionCatalogResp>>;
    /**
     * Ingest Relevance Fashion Event
     *
     * Ingests telemetry event data into the dataset event table.
     *
     * @param {apiIngestEventRelevanceFashionEventReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestEventRelevanceFashionEventResp>>}
     */
    ingestEventRelevanceFashionEvent(req: apiIngestEventRelevanceFashionEventReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestEventRelevanceFashionEventResp>>;
    /**
     * Get Ingestion Upload URLs
     *
     * Generates presigned PUT URLs and an ingestion token for uploading files into a target dataset table and partitions.
     *
     * @param {apiIngestGetUrlReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestGetUrlResp>>}
     */
    ingestGetUrl(req: apiIngestGetUrlReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestGetUrlResp>>;
    /**
     * Get Last Successful Ingestion Data Summary
     *
     * Returns the date of ingestion, rows count and distinct and null columns count.
     *
     * @param {apiIngestLastBatchSummaryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestLastBatchSummaryResp>>}
     */
    ingestLastBatchSummary(req: apiIngestLastBatchSummaryReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestLastBatchSummaryResp>>;
    /**
     * Ingest Relevance Fashion Catalog Stream
     *
     * Ingests a batch of catalog items into the dataset catalog table.
     *
     * @param {apiIngestStreamRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionCatalogResp>>}
     */
    ingestStreamRelevanceFashionCatalog(req: apiIngestStreamRelevanceFashionCatalogReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionCatalogResp>>;
    /**
     * Ingest Relevance Fashion Event Stream
     *
     * Ingests a batch of telemetry events into the dataset event table.
     *
     * @param {apiIngestStreamRelevanceFashionEventReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionEventResp>>}
     */
    ingestStreamRelevanceFashionEvent(req: apiIngestStreamRelevanceFashionEventReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionEventResp>>;
    /**
     * Get Pipeline
     *
     * Gets a pipeline of a dataset by its id.
     *
     * @param {apiPipeGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeGetResp>>}
     */
    pipeGet(req: apiPipeGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeGetResp>>;
    /**
     * List Pipelines
     *
     * Lists the pipelines of a dataset, optionally filtered, with cursor pagination.
     *
     * @param {apiPipeListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeListResp>>}
     */
    pipeList(req: apiPipeListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeListResp>>;
    /**
     * Activate Relevance Fashion Main Pipeline Scheduler
     *
     * Activates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainResp>>}
     */
    pipeSchedulerActivateRelevanceFashionRelevanceFashionMain(req: apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainResp>>;
    /**
     * Deactivate Relevance Fashion Main Pipeline Scheduler
     *
     * Deactivates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp>>}
     */
    pipeSchedulerDeactivateRelevanceFashionRelevanceFashionMain(req: apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp>>;
    /**
     * List Pipeline Schedulers
     *
     * Lists all pipeline schedulers configured for a dataset.
     *
     * @param {apiPipeSchedulerListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerListResp>>}
     */
    pipeSchedulerList(req: apiPipeSchedulerListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerListResp>>;
    /**
     * Start Batch Ingestion Pipeline
     *
     * Starts a batch ingestion pipeline on a dataset with the given params and returns its id.
     *
     * @param {apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeStartRelevanceFashionRelevanceFashionBatchIngestResp>>}
     */
    pipeStartRelevanceFashionRelevanceFashionBatchIngest(req: apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeStartRelevanceFashionRelevanceFashionBatchIngestResp>>;
    /**
     * Start Main Pipeline
     *
     * Starts the main relevance fashion pipeline on a dataset and returns its id.
     *
     * @param {apiPipeStartRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeStartRelevanceFashionRelevanceFashionMainResp>>}
     */
    pipeStartRelevanceFashionRelevanceFashionMain(req: apiPipeStartRelevanceFashionRelevanceFashionMainReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeStartRelevanceFashionRelevanceFashionMainResp>>;
    /**
     * Get Model Metadata
     *
     * Gets the input and output tensors of a model version.
     *
     * @param {apiTfModelMetadataReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfModelMetadataResp>>}
     */
    tfModelMetadata(req: apiTfModelMetadataReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiTfModelMetadataResp>>;
    /**
     * Model Predict
     *
     * Runs a prediction of a dataset model version on the inference service (tfinfer), sending the model inputs and the model partitions and returning the model outputs.
     *
     * @param {apiTfModelPredictReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfModelPredictResp>>}
     */
    tfModelPredict(req: apiTfModelPredictReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiTfModelPredictResp>>;
    /**
     * Device Authorization Code Initiation
     *
     * Initiates an RFC 8628 device authorization flow for CLI and remote headless SSH sessions.
     *
     * @param {apiUserAuthDeviceCodeReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceCodeResp>>}
     */
    userAuthDeviceCode(req: apiUserAuthDeviceCodeReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceCodeResp>>;
    /**
     * Device Token Polling & Exchange
     *
     * Polled by CLI clients to check status and exchange an authorized device code for active user tokens.
     *
     * @param {apiUserAuthDeviceTokenReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceTokenResp>>}
     */
    userAuthDeviceToken(req: apiUserAuthDeviceTokenReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceTokenResp>>;
    /**
     * OAuth 2.0 PKCE Code Exchange
     *
     * Exchanges an authorization code and PKCE code_verifier for authenticated user tokens.
     *
     * @param {apiUserAuthExchangeReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthExchangeResp>>}
     */
    userAuthExchange(req: apiUserAuthExchangeReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthExchangeResp>>;
    /**
     * Google One-Tap / ID Token Sign-In
     *
     * Authenticates a user via verified Google ID token / GIS One-Tap credentials.
     *
     * @param {apiUserAuthGoogleReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthGoogleResp>>}
     */
    userAuthGoogle(req: apiUserAuthGoogleReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthGoogleResp>>;
    /**
     * User Logout
     *
     * Revokes an active human user refresh token and terminates session.
     *
     * @param {apiUserAuthLogoutReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthLogoutResp>>}
     */
    userAuthLogout(req: apiUserAuthLogoutReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthLogoutResp>>;
    /**
     * Current User Profile
     *
     * Retrieves current authenticated user identity profile metadata.
     *
     * @param {apiUserAuthMeReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthMeResp>>}
     */
    userAuthMe(req: apiUserAuthMeReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthMeResp>>;
    /**
     * Password Reset Initiation
     *
     * Initiates an out-of-band password reset email delivery.
     *
     * @param {apiUserAuthPasswordResetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordResetResp>>}
     */
    userAuthPasswordReset(req: apiUserAuthPasswordResetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordResetResp>>;
    /**
     * Email/Password Sign-In
     *
     * Authenticates a user via email and password credentials.
     *
     * @param {apiUserAuthPasswordSigninReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSigninResp>>}
     */
    userAuthPasswordSignin(req: apiUserAuthPasswordSigninReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSigninResp>>;
    /**
     * Email/Password Registration
     *
     * Registers a new user account with email and password credentials.
     *
     * @param {apiUserAuthPasswordSignupReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSignupResp>>}
     */
    userAuthPasswordSignup(req: apiUserAuthPasswordSignupReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSignupResp>>;
    /**
     * Human User Session Refresh
     *
     * Exchanges a human user refresh token for fresh access and rotated refresh tokens.
     *
     * @param {apiUserAuthRefreshReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthRefreshResp>>}
     */
    userAuthRefresh(req: apiUserAuthRefreshReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthRefreshResp>>;
    /**
     * Public Settings Discovery
     *
     * Retrieves public operational policies and token expiration parameters.
     *
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserConfSettingsResp>>}
     */
    userConfSettings(opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserConfSettingsResp>>;
    /**
     * Attenuate Dataset Access Token
     *
     * Derives an in-flight attenuated child access token with dropped privileges from an active access token.
     *
     * @param {apiUserDatasetTokenAccessAttenuateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessAttenuateResp>>}
     */
    userDatasetTokenAccessAttenuate(req: apiUserDatasetTokenAccessAttenuateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessAttenuateResp>>;
    /**
     * Create Dataset Access Token
     *
     * Mints a short-lived dataset access token for an authenticated user.
     *
     * @param {apiUserDatasetTokenAccessCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessCreateResp>>}
     */
    userDatasetTokenAccessCreate(req: apiUserDatasetTokenAccessCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessCreateResp>>;
    /**
     * Refresh Dataset Access Token
     *
     * Refreshes and attenuates a dataset access token using an Ed25519 signature assertion.
     *
     * @param {apiUserDatasetTokenRefreshReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshResp>>}
     */
    userDatasetTokenRefresh(req: apiUserDatasetTokenRefreshReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshResp>>;
    /**
     * Provision Dataset Refresh Token
     *
     * Provisions a long-lived machine dataset refresh token.
     *
     * @param {apiUserDatasetTokenRefreshCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshCreateResp>>}
     */
    userDatasetTokenRefreshCreate(req: apiUserDatasetTokenRefreshCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshCreateResp>>;
    /**
     * Revoke Dataset Refresh Token
     *
     * Instantly revokes a machine dataset refresh token by JTI.
     *
     * @param {apiUserDatasetTokenRefreshDeleteReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshDeleteResp>>}
     */
    userDatasetTokenRefreshDelete(req: apiUserDatasetTokenRefreshDeleteReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshDeleteResp>>;
    /**
     * List Dataset Refresh Tokens
     *
     * Lists all active machine refresh tokens provisioned for a dataset.
     *
     * @param {apiUserDatasetTokenRefreshListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshListResp>>}
     */
    userDatasetTokenRefreshList(req: apiUserDatasetTokenRefreshListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshListResp>>;
    /**
     * Universal Token & Signature Diagnostics
     *
     * Auto-detects, validates, and diagnoses any credential supported by authz.Filter without state side-effects.
     *
     * @param {apiUserTokenCheckReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserTokenCheckResp>>}
     */
    userTokenCheck(req: apiUserTokenCheckReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserTokenCheckResp>>;
    /**
     * Sample Fraction
     *
     * Sample API that performs a fraction operation
     *
     * @param {apiSampleFractionReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiSampleFractionResp>>}
     */
    sampleFraction(req: apiSampleFractionReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiSampleFractionResp>>;
}
export { Apis, ApiSamples, DatasetApis, DatasetApiSamples, IngestApis, IngestApiSamples, PipeApis, PipeApiSamples, TfApis, TfApiSamples, UserApis, UserApiSamples };
declare class AuthFuncSamples {
    /**
     * Sample request for meV1
     * @returns {sdkFuncAuthMeReq}
     */
    meV1(): sdkFuncAuthMeReq;
    /**
     * Sample request for signInV1
     * @returns {sdkFuncAuthSignInReq}
     */
    signInV1(): sdkFuncAuthSignInReq;
    /**
     * Sample request for signOutV1
     * @returns {sdkFuncAuthSignOutReq}
     */
    signOutV1(): sdkFuncAuthSignOutReq;
    /**
     * Sample request for signUpV1
     * @returns {sdkFuncAuthSignUpReq}
     */
    signUpV1(): sdkFuncAuthSignUpReq;
}
declare class AuthFuncs {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a AuthFuncs client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Auth Me
     *
     * Retrieves authenticated user profile metadata and identity information.
     *
     * @param {sdkFuncAuthMeReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthMeOutput>}
     */
    meV1(req: sdkFuncAuthMeReq, opts?: ServiceOptions): Promise<sdkFuncAuthMeOutput>;
    /**
     * Auth Sign In
     *
     * Authenticates a user with email and password via PKCE and caches credentials.
     *
     * @param {sdkFuncAuthSignInReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthSignInOutput>}
     */
    signInV1(req: sdkFuncAuthSignInReq, opts?: ServiceOptions): Promise<sdkFuncAuthSignInOutput>;
    /**
     * Auth Sign Out
     *
     * Revokes active user session on the server and removes stored credentials.
     *
     * @param {sdkFuncAuthSignOutReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthSignOutOutput>}
     */
    signOutV1(req: sdkFuncAuthSignOutReq, opts?: ServiceOptions): Promise<sdkFuncAuthSignOutOutput>;
    /**
     * Auth Sign Up
     *
     * Registers a new user account with email and password credentials.
     *
     * @param {sdkFuncAuthSignUpReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthSignUpOutput>}
     */
    signUpV1(req: sdkFuncAuthSignUpReq, opts?: ServiceOptions): Promise<sdkFuncAuthSignUpOutput>;
}
declare class DashFuncSamples {
    /**
     * Sample request for queryV1
     * @returns {sdkFuncDashQueryReq}
     */
    queryV1(): sdkFuncDashQueryReq;
}
declare class DashFuncs {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a DashFuncs client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Dash Query
     *
     * Executes pre-aggregated analytical SQL queries against local SQLite dashboard bundles.
     *
     * @param {sdkFuncDashQueryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncDashQueryOutput>}
     */
    queryV1(req: sdkFuncDashQueryReq, opts?: ServiceOptions): Promise<sdkFuncDashQueryOutput>;
}
declare class InferFuncSamples {
    /**
     * Sample request for metadataV1
     * @returns {sdkFuncInferMetadataReq}
     */
    metadataV1(): sdkFuncInferMetadataReq;
    /**
     * Sample request for runV1
     * @returns {sdkFuncInferRunReq}
     */
    runV1(): sdkFuncInferRunReq;
}
declare class InferFuncs {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a InferFuncs client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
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
    metadataV1(req: sdkFuncInferMetadataReq, selectResults?: (req: sdkFuncInferMetadataReq, results: sdkFuncInferMetadataOutput) => Promise<sdkFuncInferMetadataSelected>, opts?: ServiceOptions): Promise<sdkFuncInferMetadataSelected>;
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
    runV1(req: sdkFuncInferRunReq, selectResults?: (req: sdkFuncInferRunReq, results: sdkFuncInferRunOutput) => Promise<sdkFuncInferRunSelected>, opts?: ServiceOptions): Promise<sdkFuncInferRunSelected>;
}
declare class IngestFuncSamples {
    /**
     * Sample request for uploadV1
     * @returns {sdkFuncIngestUploadReq}
     */
    uploadV1(): sdkFuncIngestUploadReq;
}
declare class IngestFuncs {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a IngestFuncs client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Ingest Upload
     *
     * Streams records or NDJSON files into the platform data lake.
     *
     * @param {sdkFuncIngestUploadReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncIngestUploadOutput>}
     */
    uploadV1(req: sdkFuncIngestUploadReq, opts?: ServiceOptions): Promise<sdkFuncIngestUploadOutput>;
}
declare class RelevanceFuncSamples {
    /**
     * Sample request for fashionDashAttachedRevenueV1
     * @returns {sdkFuncRelevanceFashionDashAttachedRevenueReq}
     */
    fashionDashAttachedRevenueV1(): sdkFuncRelevanceFashionDashAttachedRevenueReq;
    /**
     * Sample request for fashionDashCoverageV1
     * @returns {sdkFuncRelevanceFashionDashCoverageReq}
     */
    fashionDashCoverageV1(): sdkFuncRelevanceFashionDashCoverageReq;
    /**
     * Sample request for fashionDashDisplayMetricsStatusV1
     * @returns {sdkFuncRelevanceFashionDashDisplayMetricsStatusReq}
     */
    fashionDashDisplayMetricsStatusV1(): sdkFuncRelevanceFashionDashDisplayMetricsStatusReq;
    /**
     * Sample request for fashionDashFunnelV1
     * @returns {sdkFuncRelevanceFashionDashFunnelReq}
     */
    fashionDashFunnelV1(): sdkFuncRelevanceFashionDashFunnelReq;
    /**
     * Sample request for fashionDashImpactedMetricsByShowcaseCategoryV1
     * @returns {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq}
     */
    fashionDashImpactedMetricsByShowcaseCategoryV1(): sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq;
    /**
     * Sample request for fashionDashImpactedMetricsBySkuV1
     * @returns {sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq}
     */
    fashionDashImpactedMetricsBySkuV1(): sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq;
    /**
     * Sample request for fashionDashListShowcaseCategoriesV1
     * @returns {sdkFuncRelevanceFashionDashListShowcaseCategoriesReq}
     */
    fashionDashListShowcaseCategoriesV1(): sdkFuncRelevanceFashionDashListShowcaseCategoriesReq;
    /**
     * Sample request for fashionFbtV1
     * @returns {sdkFuncRelevanceFashionFbtReq}
     */
    fashionFbtV1(): sdkFuncRelevanceFashionFbtReq;
}
declare class RelevanceFuncs {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a RelevanceFuncs client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Get Attached Revenue
     *
     * Gets the revenue attached to recommendations for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashAttachedRevenueReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashAttachedRevenueOutput>}
     */
    fashionDashAttachedRevenueV1(req: sdkFuncRelevanceFashionDashAttachedRevenueReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashAttachedRevenueOutput>;
    /**
     * Get Coverage
     *
     * Gets the recommendation coverage of the catalog for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashCoverageReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashCoverageOutput>}
     */
    fashionDashCoverageV1(req: sdkFuncRelevanceFashionDashCoverageReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashCoverageOutput>;
    /**
     * Get Display Metrics Status
     *
     * Gets recommendation metrics, revenue, session counts, and uplift status by display for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashDisplayMetricsStatusReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput>}
     */
    fashionDashDisplayMetricsStatusV1(req: sdkFuncRelevanceFashionDashDisplayMetricsStatusReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput>;
    /**
     * Get Funnel
     *
     * Gets the event counts of the recommendation funnel for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashFunnelReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashFunnelOutput>}
     */
    fashionDashFunnelV1(req: sdkFuncRelevanceFashionDashFunnelReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashFunnelOutput>;
    /**
     * Get Metrics by Category
     *
     * Gets the metrics impacted by recommendations by showcase category for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput>}
     */
    fashionDashImpactedMetricsByShowcaseCategoryV1(req: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput>;
    /**
     * Get Metrics by SKU
     *
     * Gets the metrics impacted by recommendations by SKU for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput>}
     */
    fashionDashImpactedMetricsBySkuV1(req: sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput>;
    /**
     * List Showcase Categories
     *
     * Lists the showcase categories of a store.
     *
     * @param {sdkFuncRelevanceFashionDashListShowcaseCategoriesReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput>}
     */
    fashionDashListShowcaseCategoriesV1(req: sdkFuncRelevanceFashionDashListShowcaseCategoriesReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput>;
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
    fashionFbtV1(req: sdkFuncRelevanceFashionFbtReq, selectResults?: (req: sdkFuncRelevanceFashionFbtReq, results: sdkFuncRelevanceFashionFbtOutput) => Promise<sdkFuncRelevanceFashionFbtSelected>, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionFbtSelected>;
}
declare class TokensFuncSamples {
    /**
     * Sample request for accessV1
     * @returns {sdkFuncTokensAccessReq}
     */
    accessV1(): sdkFuncTokensAccessReq;
    /**
     * Sample request for ingestV1
     * @returns {sdkFuncTokensIngestReq}
     */
    ingestV1(): sdkFuncTokensIngestReq;
}
declare class TokensFuncs {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a TokensFuncs client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Tokens Access
     *
     * Retrieves a guaranteed-valid user access token string, silently refreshing if expired.
     *
     * @param {sdkFuncTokensAccessReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncTokensAccessOutput>}
     */
    accessV1(req: sdkFuncTokensAccessReq, opts?: ServiceOptions): Promise<sdkFuncTokensAccessOutput>;
    /**
     * Tokens Ingest
     *
     * Retrieves and caches a signed ingest token for a target dataset.
     *
     * @param {sdkFuncTokensIngestReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncTokensIngestOutput>}
     */
    ingestV1(req: sdkFuncTokensIngestReq, opts?: ServiceOptions): Promise<sdkFuncTokensIngestOutput>;
}
declare class FuncSamples {
    auth: () => any;
    dash: () => any;
    infer: () => any;
    ingest: () => any;
    relevance: () => any;
    tokens: () => any;
    constructor();
    /**
     * Sample request for authMeV1
     * @returns {sdkFuncAuthMeReq}
     */
    authMeV1(): sdkFuncAuthMeReq;
    /**
     * Sample request for authSignInV1
     * @returns {sdkFuncAuthSignInReq}
     */
    authSignInV1(): sdkFuncAuthSignInReq;
    /**
     * Sample request for authSignOutV1
     * @returns {sdkFuncAuthSignOutReq}
     */
    authSignOutV1(): sdkFuncAuthSignOutReq;
    /**
     * Sample request for authSignUpV1
     * @returns {sdkFuncAuthSignUpReq}
     */
    authSignUpV1(): sdkFuncAuthSignUpReq;
    /**
     * Sample request for dashQueryV1
     * @returns {sdkFuncDashQueryReq}
     */
    dashQueryV1(): sdkFuncDashQueryReq;
    /**
     * Sample request for inferMetadataV1
     * @returns {sdkFuncInferMetadataReq}
     */
    inferMetadataV1(): sdkFuncInferMetadataReq;
    /**
     * Sample request for inferRunV1
     * @returns {sdkFuncInferRunReq}
     */
    inferRunV1(): sdkFuncInferRunReq;
    /**
     * Sample request for ingestUploadV1
     * @returns {sdkFuncIngestUploadReq}
     */
    ingestUploadV1(): sdkFuncIngestUploadReq;
    /**
     * Sample request for relevanceFashionDashAttachedRevenueV1
     * @returns {sdkFuncRelevanceFashionDashAttachedRevenueReq}
     */
    relevanceFashionDashAttachedRevenueV1(): sdkFuncRelevanceFashionDashAttachedRevenueReq;
    /**
     * Sample request for relevanceFashionDashCoverageV1
     * @returns {sdkFuncRelevanceFashionDashCoverageReq}
     */
    relevanceFashionDashCoverageV1(): sdkFuncRelevanceFashionDashCoverageReq;
    /**
     * Sample request for relevanceFashionDashDisplayMetricsStatusV1
     * @returns {sdkFuncRelevanceFashionDashDisplayMetricsStatusReq}
     */
    relevanceFashionDashDisplayMetricsStatusV1(): sdkFuncRelevanceFashionDashDisplayMetricsStatusReq;
    /**
     * Sample request for relevanceFashionDashFunnelV1
     * @returns {sdkFuncRelevanceFashionDashFunnelReq}
     */
    relevanceFashionDashFunnelV1(): sdkFuncRelevanceFashionDashFunnelReq;
    /**
     * Sample request for relevanceFashionDashImpactedMetricsByShowcaseCategoryV1
     * @returns {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq}
     */
    relevanceFashionDashImpactedMetricsByShowcaseCategoryV1(): sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq;
    /**
     * Sample request for relevanceFashionDashImpactedMetricsBySkuV1
     * @returns {sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq}
     */
    relevanceFashionDashImpactedMetricsBySkuV1(): sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq;
    /**
     * Sample request for relevanceFashionDashListShowcaseCategoriesV1
     * @returns {sdkFuncRelevanceFashionDashListShowcaseCategoriesReq}
     */
    relevanceFashionDashListShowcaseCategoriesV1(): sdkFuncRelevanceFashionDashListShowcaseCategoriesReq;
    /**
     * Sample request for relevanceFashionFbtV1
     * @returns {sdkFuncRelevanceFashionFbtReq}
     */
    relevanceFashionFbtV1(): sdkFuncRelevanceFashionFbtReq;
    /**
     * Sample request for tokensAccessV1
     * @returns {sdkFuncTokensAccessReq}
     */
    tokensAccessV1(): sdkFuncTokensAccessReq;
    /**
     * Sample request for tokensIngestV1
     * @returns {sdkFuncTokensIngestReq}
     */
    tokensIngestV1(): sdkFuncTokensIngestReq;
}
declare class SdkFuncs {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    auth: () => any;
    dash: () => any;
    infer: () => any;
    ingest: () => any;
    relevance: () => any;
    tokens: () => any;
    /**
     * Constructs an SdkFuncs instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Auth Me
     *
     * Retrieves authenticated user profile metadata and identity information.
     *
     * @param {sdkFuncAuthMeReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthMeOutput>}
     */
    authMeV1(req: sdkFuncAuthMeReq, opts?: ServiceOptions): Promise<sdkFuncAuthMeOutput>;
    /**
     * Auth Sign In
     *
     * Authenticates a user with email and password via PKCE and caches credentials.
     *
     * @param {sdkFuncAuthSignInReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthSignInOutput>}
     */
    authSignInV1(req: sdkFuncAuthSignInReq, opts?: ServiceOptions): Promise<sdkFuncAuthSignInOutput>;
    /**
     * Auth Sign Out
     *
     * Revokes active user session on the server and removes stored credentials.
     *
     * @param {sdkFuncAuthSignOutReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthSignOutOutput>}
     */
    authSignOutV1(req: sdkFuncAuthSignOutReq, opts?: ServiceOptions): Promise<sdkFuncAuthSignOutOutput>;
    /**
     * Auth Sign Up
     *
     * Registers a new user account with email and password credentials.
     *
     * @param {sdkFuncAuthSignUpReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthSignUpOutput>}
     */
    authSignUpV1(req: sdkFuncAuthSignUpReq, opts?: ServiceOptions): Promise<sdkFuncAuthSignUpOutput>;
    /**
     * Dash Query
     *
     * Executes pre-aggregated analytical SQL queries against local SQLite dashboard bundles.
     *
     * @param {sdkFuncDashQueryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncDashQueryOutput>}
     */
    dashQueryV1(req: sdkFuncDashQueryReq, opts?: ServiceOptions): Promise<sdkFuncDashQueryOutput>;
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
    inferMetadataV1(req: sdkFuncInferMetadataReq, selectResults?: (req: sdkFuncInferMetadataReq, results: sdkFuncInferMetadataOutput) => Promise<sdkFuncInferMetadataSelected>, opts?: ServiceOptions): Promise<sdkFuncInferMetadataSelected>;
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
    inferRunV1(req: sdkFuncInferRunReq, selectResults?: (req: sdkFuncInferRunReq, results: sdkFuncInferRunOutput) => Promise<sdkFuncInferRunSelected>, opts?: ServiceOptions): Promise<sdkFuncInferRunSelected>;
    /**
     * Ingest Upload
     *
     * Streams records or NDJSON files into the platform data lake.
     *
     * @param {sdkFuncIngestUploadReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncIngestUploadOutput>}
     */
    ingestUploadV1(req: sdkFuncIngestUploadReq, opts?: ServiceOptions): Promise<sdkFuncIngestUploadOutput>;
    /**
     * Get Attached Revenue
     *
     * Gets the revenue attached to recommendations for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashAttachedRevenueReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashAttachedRevenueOutput>}
     */
    relevanceFashionDashAttachedRevenueV1(req: sdkFuncRelevanceFashionDashAttachedRevenueReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashAttachedRevenueOutput>;
    /**
     * Get Coverage
     *
     * Gets the recommendation coverage of the catalog for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashCoverageReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashCoverageOutput>}
     */
    relevanceFashionDashCoverageV1(req: sdkFuncRelevanceFashionDashCoverageReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashCoverageOutput>;
    /**
     * Get Display Metrics Status
     *
     * Gets recommendation metrics, revenue, session counts, and uplift status by display for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashDisplayMetricsStatusReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput>}
     */
    relevanceFashionDashDisplayMetricsStatusV1(req: sdkFuncRelevanceFashionDashDisplayMetricsStatusReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput>;
    /**
     * Get Funnel
     *
     * Gets the event counts of the recommendation funnel for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashFunnelReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashFunnelOutput>}
     */
    relevanceFashionDashFunnelV1(req: sdkFuncRelevanceFashionDashFunnelReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashFunnelOutput>;
    /**
     * Get Metrics by Category
     *
     * Gets the metrics impacted by recommendations by showcase category for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput>}
     */
    relevanceFashionDashImpactedMetricsByShowcaseCategoryV1(req: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput>;
    /**
     * Get Metrics by SKU
     *
     * Gets the metrics impacted by recommendations by SKU for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput>}
     */
    relevanceFashionDashImpactedMetricsBySkuV1(req: sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput>;
    /**
     * List Showcase Categories
     *
     * Lists the showcase categories of a store.
     *
     * @param {sdkFuncRelevanceFashionDashListShowcaseCategoriesReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput>}
     */
    relevanceFashionDashListShowcaseCategoriesV1(req: sdkFuncRelevanceFashionDashListShowcaseCategoriesReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput>;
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
    relevanceFashionFbtV1(req: sdkFuncRelevanceFashionFbtReq, selectResults?: (req: sdkFuncRelevanceFashionFbtReq, results: sdkFuncRelevanceFashionFbtOutput) => Promise<sdkFuncRelevanceFashionFbtSelected>, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionFbtSelected>;
    /**
     * Tokens Access
     *
     * Retrieves a guaranteed-valid user access token string, silently refreshing if expired.
     *
     * @param {sdkFuncTokensAccessReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncTokensAccessOutput>}
     */
    tokensAccessV1(req: sdkFuncTokensAccessReq, opts?: ServiceOptions): Promise<sdkFuncTokensAccessOutput>;
    /**
     * Tokens Ingest
     *
     * Retrieves and caches a signed ingest token for a target dataset.
     *
     * @param {sdkFuncTokensIngestReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncTokensIngestOutput>}
     */
    tokensIngestV1(req: sdkFuncTokensIngestReq, opts?: ServiceOptions): Promise<sdkFuncTokensIngestOutput>;
}
export { SdkFuncs, FuncSamples, AuthFuncs, AuthFuncSamples, DashFuncs, DashFuncSamples, InferFuncs, InferFuncSamples, IngestFuncs, IngestFuncSamples, RelevanceFuncs, RelevanceFuncSamples, TokensFuncs, TokensFuncSamples };
