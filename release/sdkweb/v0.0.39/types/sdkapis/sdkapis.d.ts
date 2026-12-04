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
export type apiDszCreateCustomerPortalParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDszCreateCustomerPortalReq = {
    params: apiDszCreateCustomerPortalParams;
    payload: apiDszCreateCustomerPortalReqPayload;
};
export type apiDszCreateCustomerPortalReqPayload = {
    /**
     * - [Go: string] Preferred locale for customer portal.
     */
    locale: string;
    /**
     * - [Go: string] Return URL after customer portal session.
     */
    return_url: string;
};
export type apiDszCreateCustomerPortalResp = {
    payload: apiDszCreateCustomerPortalRespPayload;
};
export type apiDszCreateCustomerPortalRespPayload = {
    /**
     * - [Go: string] Stripe customer portal URL.
     */
    url: string;
};
export type apiDszCreateStoreParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDszCreateStoreReq = {
    params: apiDszCreateStoreParams;
    payload: apiDszCreateStoreReqPayload;
};
export type apiDszCreateStoreReqPayload = {
    /**
     * - Store details.
     */
    store: apiDszCreateStoreReqPayloadStore;
};
export type apiDszCreateStoreReqPayloadStore = {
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
    solution_domains: Array<apiDszCreateStoreReqPayloadStoreSolutionDomainsElement>;
};
export type apiDszCreateStoreReqPayloadStoreSolutionDomainsElement = string;
export type apiDszCreateStoreResp = object;
export type apiDszDatasetSolutionsParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDszDatasetSolutionsReq = {
    params: apiDszDatasetSolutionsParams;
};
export type apiDszDatasetSolutionsResp = {
    payload: apiDszDatasetSolutionsRespPayload;
};
export type apiDszDatasetSolutionsRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Active solutions enabled on the dataset.
     */
    solutions: Array<apiDszDatasetSolutionsRespPayloadSolutionsElement>;
};
export type apiDszDatasetSolutionsRespPayloadSolutionsElement = string;
export type apiDszDomainGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDszDomainGetQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
};
export type apiDszDomainGetReq = {
    params: apiDszDomainGetParams;
    query: apiDszDomainGetQuery;
};
export type apiDszDomainGetResp = {
    payload: apiDszDomainGetRespPayload;
};
export type apiDszDomainGetRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Solution domain mappings.
     */
    solutions: Array<apiDszDomainGetRespPayloadSolutionsElement>;
    /**
     * - [Go: storeid.StoreId] Store ID queried.
     */
    store_id: string;
};
export type apiDszDomainGetRespPayloadSolutionsElement = {
    /**
     * - [Go: domain.Domain]
     */
    domain: string;
    /**
     * - [Go: solution.Solution]
     */
    solution: string;
};
export type apiDszGetSubscriptionParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution product.
     */
    solution: string;
};
export type apiDszGetSubscriptionReq = {
    params: apiDszGetSubscriptionParams;
};
export type apiDszGetSubscriptionResp = {
    payload: apiDszGetSubscriptionRespPayload;
};
export type apiDszGetSubscriptionRespPayload = {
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
export type apiDszListDatasetsParams = {
    /**
     * - [Go: string] User identifier (id).
     */
    userId: string;
};
export type apiDszListDatasetsReq = {
    params: apiDszListDatasetsParams;
};
export type apiDszListDatasetsResp = {
    payload: apiDszListDatasetsRespPayload;
};
export type apiDszListDatasetsRespPayload = {
    /**
     * - List of datasets available to the user.
     */
    datasets: Array<apiDszListDatasetsRespPayloadDatasetsElement>;
};
export type apiDszListDatasetsRespPayloadDatasetsElement = {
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
export type apiDszListPaymentsParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDszListPaymentsReq = {
    params: apiDszListPaymentsParams;
};
export type apiDszListPaymentsResp = {
    payload: apiDszListPaymentsRespPayload;
};
export type apiDszListPaymentsRespPayload = {
    /**
     * - Payment invoice records.
     */
    payments: Array<apiDszListPaymentsRespPayloadPaymentsElement>;
};
export type apiDszListPaymentsRespPayloadPaymentsElement = {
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
    lines: Array<apiDszListPaymentsRespPayloadPaymentsElementLinesElement>;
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
export type apiDszListPaymentsRespPayloadPaymentsElementLinesElement = {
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
export type apiDszListPlansParams = {
    /**
     * - [Go: solution.Solution] Solution product identifier.
     */
    solution: string;
};
export type apiDszListPlansReq = {
    params: apiDszListPlansParams;
};
export type apiDszListPlansResp = {
    payload: apiDszListPlansRespPayload;
};
export type apiDszListPlansRespPayload = {
    /**
     * - Available subscription plans.
     */
    plans: Array<apiDszListPlansRespPayloadPlansElement>;
};
export type apiDszListPlansRespPayloadPlansElement = {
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
export type apiDszListStoresParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDszListStoresReq = {
    params: apiDszListStoresParams;
};
export type apiDszListStoresResp = {
    payload: apiDszListStoresRespPayload;
};
export type apiDszListStoresRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Stores configured for the dataset.
     */
    stores: Array<apiDszListStoresRespPayloadStoresElement>;
};
export type apiDszListStoresRespPayloadStoresElement = {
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
    solution_domains: Array<apiDszListStoresRespPayloadStoresElementSolutionDomainsElement>;
};
export type apiDszListStoresRespPayloadStoresElementSolutionDomainsElement = string;
export type apiDszModelGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Model name.
     */
    model_name: string;
};
export type apiDszModelGetReq = {
    params: apiDszModelGetParams;
    payload: apiDszModelGetReqPayload;
};
export type apiDszModelGetReqPayload = {
    /**
     * - Partition key-value pairs.
     */
    model_partitions: Record<apiDszModelGetReqPayloadModelPartitionsKey, apiDszModelGetReqPayloadModelPartitionsValue>;
    /**
     * - [Go: string] Model version.
     */
    model_version: string;
};
export type apiDszModelGetReqPayloadModelPartitionsKey = string;
export type apiDszModelGetReqPayloadModelPartitionsValue = string;
export type apiDszModelGetResp = {
    payload: apiDszModelGetRespPayload;
};
export type apiDszModelGetRespPayload = {
    /**
     * - List of model files with signed access URLs.
     */
    urls: Array<apiDszModelGetRespPayloadUrlsElement>;
};
export type apiDszModelGetRespPayloadUrlsElement = {
    /**
     * - [Go: string] File name.
     */
    name: string;
    /**
     * - [Go: string] Signed URL.
     */
    url: string;
};
export type apiDszResultLastBatchSummaryParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset.
     */
    dataset: string;
};
export type apiDszResultLastBatchSummaryQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
    /**
     * - [Go: laketbnamez.TableName] Table of the batch in question.
     */
    table: string;
};
export type apiDszResultLastBatchSummaryReq = {
    params: apiDszResultLastBatchSummaryParams;
    query: apiDszResultLastBatchSummaryQuery;
};
export type apiDszResultLastBatchSummaryResp = {
    payload: apiDszResultLastBatchSummaryRespPayload;
};
export type apiDszResultLastBatchSummaryRespPayload = {
    /**
     * - Summary of the batch data loaded into the store datalake.
     */
    data: apiDszResultLastBatchSummaryRespPayloadData;
};
export type apiDszResultLastBatchSummaryRespPayloadData = {
    /**
     * - Summaries of distinct and null counts per column.
     */
    column_summaries: Array<apiDszResultLastBatchSummaryRespPayloadDataColumnSummariesElement>;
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
export type apiDszResultLastBatchSummaryRespPayloadDataColumnSummariesElement = {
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
export type apiDszResultRelevanceFashionCatalogParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset.
     */
    dataset: string;
};
export type apiDszResultRelevanceFashionCatalogQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
};
export type apiDszResultRelevanceFashionCatalogReq = {
    params: apiDszResultRelevanceFashionCatalogParams;
    query: apiDszResultRelevanceFashionCatalogQuery;
};
export type apiDszResultRelevanceFashionCatalogResp = {
    payload: apiDszResultRelevanceFashionCatalogRespPayload;
};
export type apiDszResultRelevanceFashionCatalogRespPayload = {
    /**
     * - Store simple catalog loaded from the datalake file.
     */
    data: Array<apiDszResultRelevanceFashionCatalogRespPayloadDataElement>;
};
export type apiDszResultRelevanceFashionCatalogRespPayloadDataElement = {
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
export type apiDszSignedUrlParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDszSignedUrlReq = {
    params: apiDszSignedUrlParams;
    payload: apiDszSignedUrlReqPayload;
};
export type apiDszSignedUrlReqPayload = {
    /**
     * - Paths to sign.
     */
    paths: Array<apiDszSignedUrlReqPayloadPathsElement>;
};
export type apiDszSignedUrlReqPayloadPathsElement = {
    /**
     * - [Go: fszsignmethod.SignMethod]
     */
    method: string;
    /**
     * - [Go: laketbpathz.Path]
     */
    path: string;
};
export type apiDszSignedUrlResp = {
    payload: apiDszSignedUrlRespPayload;
};
export type apiDszSignedUrlRespPayload = {
    /**
     * - Signed URLs.
     */
    urls: Array<apiDszSignedUrlRespPayloadUrlsElement>;
};
export type apiDszSignedUrlRespPayloadUrlsElement = {
    /**
     * - [Go: string]
     */
    url: string;
};
export type apiDszStoreDisplayCreateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDszStoreDisplayCreateReq = {
    params: apiDszStoreDisplayCreateParams;
    payload: apiDszStoreDisplayCreateReqPayload;
};
export type apiDszStoreDisplayCreateReqPayload = {
    /**
     * - Store display details.
     */
    display: apiDszStoreDisplayCreateReqPayloadDisplay;
    /**
     * - [Go: storeid.StoreId] Store ID.
     */
    store_id: string;
};
export type apiDszStoreDisplayCreateReqPayloadDisplay = {
    /**
     * - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store display.
     */
    name: string;
};
export type apiDszStoreDisplayCreateResp = {
    payload: apiDszStoreDisplayCreateRespPayload;
};
export type apiDszStoreDisplayCreateRespPayload = {
    /**
     * - Created store display details.
     */
    display: apiDszStoreDisplayCreateRespPayloadDisplay;
};
export type apiDszStoreDisplayCreateRespPayloadDisplay = {
    /**
     * - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store display.
     */
    name: string;
};
export type apiDszStoreDisplayListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDszStoreDisplayListQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to filter displays.
     */
    store_id: string;
};
export type apiDszStoreDisplayListReq = {
    params: apiDszStoreDisplayListParams;
    query: apiDszStoreDisplayListQuery;
};
export type apiDszStoreDisplayListResp = {
    payload: apiDszStoreDisplayListRespPayload;
};
export type apiDszStoreDisplayListRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Displays configured for the store.
     */
    displays: Array<apiDszStoreDisplayListRespPayloadDisplaysElement>;
    /**
     * - [Go: storeid.StoreId] Store ID queried.
     */
    store_id: string;
};
export type apiDszStoreDisplayListRespPayloadDisplaysElement = {
    /**
     * - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store display.
     */
    name: string;
};
export type apiDszStripeCheckoutReq = {
    payload: apiDszStripeCheckoutReqPayload;
};
export type apiDszStripeCheckoutReqPayload = {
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
export type apiDszStripeCheckoutResp = {
    payload: apiDszStripeCheckoutRespPayload;
};
export type apiDszStripeCheckoutRespPayload = {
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
export type apiDszTableGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Table file path without scheme.
     */
    path: string;
};
export type apiDszTableGetReq = {
    params: apiDszTableGetParams;
};
export type apiDszTableGetResp = {
    headers: apiDszTableGetRespHeaders;
};
export type apiDszTableGetRespHeaders = {
    /**
     * - [Go: string] Redirect location URL.
     */
    location: string;
};
export type apiDszTableListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDszTableListQuery = {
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
export type apiDszTableListReq = {
    params: apiDszTableListParams;
    query: apiDszTableListQuery;
};
export type apiDszTableListResp = {
    payload: apiDszTableListRespPayload;
};
export type apiDszTableListRespPayload = {
    /**
     * - Files and tables found.
     */
    files: Array<apiDszTableListRespPayloadFilesElement>;
    /**
     * - [Go: string] Next page pagination cursor.
     */
    next_cursor: string;
};
export type apiDszTableListRespPayloadFilesElement = {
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
export type apiDszUpdatePaymentAutoRenewParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution domain.
     */
    solution: string;
};
export type apiDszUpdatePaymentAutoRenewReq = {
    params: apiDszUpdatePaymentAutoRenewParams;
    payload: apiDszUpdatePaymentAutoRenewReqPayload;
};
export type apiDszUpdatePaymentAutoRenewReqPayload = {
    /**
     * - [Go: bool] Auto-renew preference flag.
     */
    auto_renew: boolean;
};
export type apiDszUpdatePaymentAutoRenewResp = object;
export type apiDszUpdateSubscriptionPlanParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution product.
     */
    solution: string;
};
export type apiDszUpdateSubscriptionPlanReq = {
    params: apiDszUpdateSubscriptionPlanParams;
    payload: apiDszUpdateSubscriptionPlanReqPayload;
};
export type apiDszUpdateSubscriptionPlanReqPayload = {
    /**
     * - [Go: string] Lookup key of new Stripe price.
     */
    plan: string;
};
export type apiDszUpdateSubscriptionPlanResp = object;
export type apiIngestzEventRelevanceFashionCatalogParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the catalog data.
     */
    dataset: string;
};
export type apiIngestzEventRelevanceFashionCatalogReq = {
    params: apiIngestzEventRelevanceFashionCatalogParams;
    payload: apiIngestzEventRelevanceFashionCatalogReqPayload;
};
export type apiIngestzEventRelevanceFashionCatalogReqPayload = {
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
export type apiIngestzEventRelevanceFashionCatalogResp = object;
export type apiIngestzEventRelevanceFashionEventParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the event data.
     */
    dataset: string;
};
export type apiIngestzEventRelevanceFashionEventReq = {
    params: apiIngestzEventRelevanceFashionEventParams;
    payload: apiIngestzEventRelevanceFashionEventReqPayload;
};
export type apiIngestzEventRelevanceFashionEventReqPayload = {
    /**
     * - AddToCart event payload. SkuId is required; price must be non-negative.
     */
    add_to_cart: apiIngestzEventRelevanceFashionEventReqPayloadAddToCart;
    /**
     * - Click event payload. SkuId is required; price must be non-negative.
     */
    click: apiIngestzEventRelevanceFashionEventReqPayloadClick;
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
    purchase: apiIngestzEventRelevanceFashionEventReqPayloadPurchase;
    /**
     * - Recraw event payload representing raw recommendations. RecId, ModelId, and Payload are required.
     */
    recraw: apiIngestzEventRelevanceFashionEventReqPayloadRecraw;
    /**
     * - Recshow event payload representing displayed recommendations. RecId and Payload are required.
     */
    recshow: apiIngestzEventRelevanceFashionEventReqPayloadRecshow;
    /**
     * - RemoveFromCart event payload. SkuId is required; price must be non-negative.
     */
    remove_from_cart: apiIngestzEventRelevanceFashionEventReqPayloadRemoveFromCart;
    /**
     * - Search event payload. Text is required.
     */
    search: apiIngestzEventRelevanceFashionEventReqPayloadSearch;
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
export type apiIngestzEventRelevanceFashionEventReqPayloadAddToCart = {
    /**
     * - [Go: float64] Price of the added SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
export type apiIngestzEventRelevanceFashionEventReqPayloadClick = {
    /**
     * - [Go: float64] Price of the clicked SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
export type apiIngestzEventRelevanceFashionEventReqPayloadPurchase = {
    /**
     * - [Go: string] Order identifier (required).
     */
    order_id: string;
    /**
     * - List of purchased SKUs (must not be empty).
     */
    skus: Array<apiIngestzEventRelevanceFashionEventReqPayloadPurchaseSkusElement>;
};
export type apiIngestzEventRelevanceFashionEventReqPayloadPurchaseSkusElement = {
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
export type apiIngestzEventRelevanceFashionEventReqPayloadRecraw = {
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
export type apiIngestzEventRelevanceFashionEventReqPayloadRecshow = {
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
export type apiIngestzEventRelevanceFashionEventReqPayloadRemoveFromCart = {
    /**
     * - [Go: float64] Price of the removed SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
export type apiIngestzEventRelevanceFashionEventReqPayloadSearch = {
    /**
     * - [Go: string] Search query text (required).
     */
    text: string;
};
export type apiIngestzEventRelevanceFashionEventResp = object;
export type apiIngestzGetUrlParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
     */
    dataset: string;
};
export type apiIngestzGetUrlReq = {
    params: apiIngestzGetUrlParams;
    payload: apiIngestzGetUrlReqPayload;
};
export type apiIngestzGetUrlReqPayload = {
    /**
     * - [Go: int] Number of presigned upload URLs to generate.
     */
    amount: number;
    /**
     * - Partition key/value pairs that select the table partition the files are ingested into.
     */
    partitions: Record<apiIngestzGetUrlReqPayloadPartitionsKey, apiIngestzGetUrlReqPayloadPartitionsValue>;
    /**
     * - [Go: laketbnamez.TableName] Name of the table, inside the dataset, that receives the uploaded files.
     */
    table: string;
};
export type apiIngestzGetUrlReqPayloadPartitionsKey = string;
export type apiIngestzGetUrlReqPayloadPartitionsValue = string;
export type apiIngestzGetUrlResp = {
    payload: apiIngestzGetUrlRespPayload;
};
export type apiIngestzGetUrlRespPayload = {
    /**
     * - [Go: string] Ingestion token that identifies this ingestion and ties the uploaded files together.
     */
    ingest_id: string;
    /**
     * - Presigned PUT URLs, one per requested file; upload each file to its URL.
     */
    uploads: Array<apiIngestzGetUrlRespPayloadUploadsElement>;
};
export type apiIngestzGetUrlRespPayloadUploadsElement = string;
export type apiIngestzLastBatchSummaryParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
     */
    dataset: string;
};
export type apiIngestzLastBatchSummaryQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID associated with the ingestion.
     */
    store_id: string;
    /**
     * - [Go: laketbnamez.TableName] Name of the table inside the dataset.
     */
    table: string;
};
export type apiIngestzLastBatchSummaryReq = {
    params: apiIngestzLastBatchSummaryParams;
    query: apiIngestzLastBatchSummaryQuery;
};
export type apiIngestzLastBatchSummaryResp = {
    payload: apiIngestzLastBatchSummaryRespPayload;
};
export type apiIngestzLastBatchSummaryRespPayload = {
    /**
     * - Summaries of distinct and null counts per column.
     */
    column_summaries: Array<apiIngestzLastBatchSummaryRespPayloadColumnSummariesElement>;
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
export type apiIngestzLastBatchSummaryRespPayloadColumnSummariesElement = {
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
export type apiIngestzStreamRelevanceFashionCatalogParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the stream data.
     */
    dataset: string;
};
export type apiIngestzStreamRelevanceFashionCatalogReq = {
    params: apiIngestzStreamRelevanceFashionCatalogParams;
    payload: apiIngestzStreamRelevanceFashionCatalogReqPayload;
};
export type apiIngestzStreamRelevanceFashionCatalogReqPayload = {
    /**
     * - Catalog items to ingest.
     */
    data: Array<apiIngestzStreamRelevanceFashionCatalogReqPayloadDataElement>;
};
export type apiIngestzStreamRelevanceFashionCatalogReqPayloadDataElement = {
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
export type apiIngestzStreamRelevanceFashionCatalogResp = {
    payload: apiIngestzStreamRelevanceFashionCatalogRespPayload;
};
export type apiIngestzStreamRelevanceFashionCatalogRespPayload = {
    /**
     * - [Go: int] Number of ingested catalog items.
     */
    count: number;
};
export type apiIngestzStreamRelevanceFashionEventParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the stream data.
     */
    dataset: string;
};
export type apiIngestzStreamRelevanceFashionEventReq = {
    params: apiIngestzStreamRelevanceFashionEventParams;
    payload: apiIngestzStreamRelevanceFashionEventReqPayload;
};
export type apiIngestzStreamRelevanceFashionEventReqPayload = {
    /**
     * - Telemetry events to ingest.
     */
    data: Array<apiIngestzStreamRelevanceFashionEventReqPayloadDataElement>;
};
export type apiIngestzStreamRelevanceFashionEventReqPayloadDataElement = {
    /**
     * - AddToCart event payload. Mutually exclusive with other payloads.
     */
    add_to_cart: apiIngestzStreamRelevanceFashionEventReqPayloadDataElementAddToCart;
    /**
     * - Click event payload. Mutually exclusive with other payloads.
     */
    click: apiIngestzStreamRelevanceFashionEventReqPayloadDataElementClick;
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
    purchase: apiIngestzStreamRelevanceFashionEventReqPayloadDataElementPurchase;
    /**
     * - Recraw event payload. Mutually exclusive with other payloads.
     */
    recraw: apiIngestzStreamRelevanceFashionEventReqPayloadDataElementRecraw;
    /**
     * - Recshow event payload. Mutually exclusive with other payloads.
     */
    recshow: apiIngestzStreamRelevanceFashionEventReqPayloadDataElementRecshow;
    /**
     * - RemoveFromCart event payload. Mutually exclusive with other payloads.
     */
    remove_from_cart: apiIngestzStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart;
    /**
     * - Search event payload. Mutually exclusive with other payloads.
     */
    search: apiIngestzStreamRelevanceFashionEventReqPayloadDataElementSearch;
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
export type apiIngestzStreamRelevanceFashionEventReqPayloadDataElementAddToCart = {
    /**
     * - [Go: float64] Price of the added SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
export type apiIngestzStreamRelevanceFashionEventReqPayloadDataElementClick = {
    /**
     * - [Go: float64] Price of the clicked SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
export type apiIngestzStreamRelevanceFashionEventReqPayloadDataElementPurchase = {
    /**
     * - [Go: string] Order identifier (required).
     */
    order_id: string;
    /**
     * - List of purchased SKUs (must not be empty).
     */
    skus: Array<apiIngestzStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement>;
};
export type apiIngestzStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement = {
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
export type apiIngestzStreamRelevanceFashionEventReqPayloadDataElementRecraw = {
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
export type apiIngestzStreamRelevanceFashionEventReqPayloadDataElementRecshow = {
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
export type apiIngestzStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart = {
    /**
     * - [Go: float64] Price of the removed SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
export type apiIngestzStreamRelevanceFashionEventReqPayloadDataElementSearch = {
    /**
     * - [Go: string] Search query text (required).
     */
    text: string;
};
export type apiIngestzStreamRelevanceFashionEventResp = {
    payload: apiIngestzStreamRelevanceFashionEventRespPayload;
};
export type apiIngestzStreamRelevanceFashionEventRespPayload = {
    /**
     * - [Go: int] Number of ingested telemetry events.
     */
    count: number;
};
export type apiPipezGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Pipeline id.
     */
    id: string;
};
export type apiPipezGetReq = {
    params: apiPipezGetParams;
};
export type apiPipezGetResp = {
    payload: apiPipezGetRespPayload;
};
export type apiPipezGetRespPayload = {
    pipeline: apiPipezGetRespPayloadPipeline;
};
export type apiPipezGetRespPayloadPipeline = {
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
    states: Array<apiPipezGetRespPayloadPipelineStatesElement>;
};
export type apiPipezGetRespPayloadPipelineStatesElement = {
    /**
     * - [Go: string] State creation time.
     */
    created_at: string;
    /**
     * - Params of the run at this state.
     */
    params: Record<apiPipezGetRespPayloadPipelineStatesElementParamsKey, apiPipezGetRespPayloadPipelineStatesElementParamsValue>;
    /**
     * - [Go: string] State status.
     */
    status: string;
};
export type apiPipezGetRespPayloadPipelineStatesElementParamsKey = string;
export type apiPipezGetRespPayloadPipelineStatesElementParamsValue = any;
export type apiPipezListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipezListQuery = {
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
export type apiPipezListReq = {
    params: apiPipezListParams;
    query: apiPipezListQuery;
};
export type apiPipezListResp = {
    payload: apiPipezListRespPayload;
};
export type apiPipezListRespPayload = {
    /**
     * - [Go: string] Cursor for the next page.
     */
    cursor: string;
    /**
     * - List of pipelines.
     */
    pipelines: Array<apiPipezListRespPayloadPipelinesElement>;
};
export type apiPipezListRespPayloadPipelinesElement = {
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
    states: Array<apiPipezListRespPayloadPipelinesElementStatesElement>;
};
export type apiPipezListRespPayloadPipelinesElementStatesElement = {
    /**
     * - [Go: string] State creation time.
     */
    created_at: string;
    /**
     * - Params of the run at this state.
     */
    params: Record<apiPipezListRespPayloadPipelinesElementStatesElementParamsKey, apiPipezListRespPayloadPipelinesElementStatesElementParamsValue>;
    /**
     * - [Go: string] State status.
     */
    status: string;
};
export type apiPipezListRespPayloadPipelinesElementStatesElementParamsKey = string;
export type apiPipezListRespPayloadPipelinesElementStatesElementParamsValue = any;
export type apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainReq = {
    params: apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainParams;
};
export type apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainResp = object;
export type apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq = {
    params: apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainParams;
};
export type apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp = object;
export type apiPipezSchedulerListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipezSchedulerListReq = {
    params: apiPipezSchedulerListParams;
};
export type apiPipezSchedulerListResp = {
    payload: apiPipezSchedulerListRespPayload;
};
export type apiPipezSchedulerListRespPayload = {
    /**
     * - Schedulers configured for the dataset.
     */
    schedulers: Array<apiPipezSchedulerListRespPayloadSchedulersElement>;
};
export type apiPipezSchedulerListRespPayloadSchedulersElement = {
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
    params: Record<apiPipezSchedulerListRespPayloadSchedulersElementParamsKey, apiPipezSchedulerListRespPayloadSchedulersElementParamsValue>;
    /**
     * - [Go: string] Pipeline name.
     */
    pipename: string;
    /**
     * - [Go: solutiondomain.SolutionDomain] Solution domain of the pipeline.
     */
    solution_domain: string;
};
export type apiPipezSchedulerListRespPayloadSchedulersElementParamsKey = string;
export type apiPipezSchedulerListRespPayloadSchedulersElementParamsValue = string;
export type apiPipezStartRelevanceFashionRelevanceFashionBatchIngestParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReq = {
    params: apiPipezStartRelevanceFashionRelevanceFashionBatchIngestParams;
    payload: apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReqPayload;
};
export type apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReqPayload = {
    /**
     * - [Go: string] Batch ingestion id.
     */
    ingest_id: string;
    /**
     * - [Go: laketbnamez.TableName] Table that received the batch.
     */
    table: string;
};
export type apiPipezStartRelevanceFashionRelevanceFashionBatchIngestResp = {
    payload: apiPipezStartRelevanceFashionRelevanceFashionBatchIngestRespPayload;
};
export type apiPipezStartRelevanceFashionRelevanceFashionBatchIngestRespPayload = {
    /**
     * - [Go: string] Pipeline run identifier.
     */
    id: string;
};
export type apiPipezStartRelevanceFashionRelevanceFashionMainParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipezStartRelevanceFashionRelevanceFashionMainReq = {
    params: apiPipezStartRelevanceFashionRelevanceFashionMainParams;
};
export type apiPipezStartRelevanceFashionRelevanceFashionMainResp = {
    payload: apiPipezStartRelevanceFashionRelevanceFashionMainRespPayload;
};
export type apiPipezStartRelevanceFashionRelevanceFashionMainRespPayload = {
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
export type apiTfzModelMetadataParams = {
    /**
     * - [Go: string] Model name.
     */
    model_name: string;
    /**
     * - [Go: string] Model version.
     */
    version: string;
};
export type apiTfzModelMetadataReq = {
    params: apiTfzModelMetadataParams;
};
export type apiTfzModelMetadataResp = {
    payload: apiTfzModelMetadataRespPayload;
};
export type apiTfzModelMetadataRespPayload = {
    /**
     * - Model input tensors.
     */
    inputs: Array<apiTfzModelMetadataRespPayloadInputsElement>;
    /**
     * - Model output tensors.
     */
    outputs: Array<apiTfzModelMetadataRespPayloadOutputsElement>;
};
export type apiTfzModelMetadataRespPayloadInputsElement = {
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
    shape: Array<apiTfzModelMetadataRespPayloadInputsElementShapeElement>;
};
export type apiTfzModelMetadataRespPayloadInputsElementShapeElement = number;
export type apiTfzModelMetadataRespPayloadOutputsElement = {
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
    shape: Array<apiTfzModelMetadataRespPayloadOutputsElementShapeElement>;
};
export type apiTfzModelMetadataRespPayloadOutputsElementShapeElement = number;
export type apiTfzModelPredictParams = {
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
export type apiTfzModelPredictReq = {
    params: apiTfzModelPredictParams;
    payload: apiTfzModelPredictReqPayload;
};
export type apiTfzModelPredictReqPayload = {
    /**
     * - [Go: string] Model inputs.
     */
    inputs: string;
    /**
     * - Model partition key/value pairs.
     */
    model_partitions: Record<apiTfzModelPredictReqPayloadModelPartitionsKey, apiTfzModelPredictReqPayloadModelPartitionsValue>;
};
export type apiTfzModelPredictReqPayloadModelPartitionsKey = string;
export type apiTfzModelPredictReqPayloadModelPartitionsValue = string;
export type apiTfzModelPredictResp = {
    payload: apiTfzModelPredictRespPayload;
};
export type apiTfzModelPredictRespPayload = {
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
export type sdkFuncProductRelevanceFashionDashAttachedRevenueInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncProductRelevanceFashionDashAttachedRevenueInputParams;
};
export type sdkFuncProductRelevanceFashionDashAttachedRevenueInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
export type sdkFuncProductRelevanceFashionDashAttachedRevenueOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncProductRelevanceFashionDashAttachedRevenueOutputResults;
};
export type sdkFuncProductRelevanceFashionDashAttachedRevenueOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncProductRelevanceFashionDashAttachedRevenueOutputResultsRowsElement>;
};
export type sdkFuncProductRelevanceFashionDashAttachedRevenueOutputResultsRowsElement = {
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
export type sdkFuncProductRelevanceFashionDashAttachedRevenuePartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncProductRelevanceFashionDashAttachedRevenueReq = {
    input: sdkFuncProductRelevanceFashionDashAttachedRevenueInput;
    partitions: sdkFuncProductRelevanceFashionDashAttachedRevenuePartitions;
};
export type sdkFuncProductRelevanceFashionDashAttachedRevenueResp = {
    output: sdkFuncProductRelevanceFashionDashAttachedRevenueOutput;
};
export type sdkFuncProductRelevanceFashionDashCoverageInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncProductRelevanceFashionDashCoverageInputParams;
};
export type sdkFuncProductRelevanceFashionDashCoverageInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
export type sdkFuncProductRelevanceFashionDashCoverageOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncProductRelevanceFashionDashCoverageOutputResults;
};
export type sdkFuncProductRelevanceFashionDashCoverageOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncProductRelevanceFashionDashCoverageOutputResultsRowsElement>;
};
export type sdkFuncProductRelevanceFashionDashCoverageOutputResultsRowsElement = {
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
export type sdkFuncProductRelevanceFashionDashCoveragePartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncProductRelevanceFashionDashCoverageReq = {
    input: sdkFuncProductRelevanceFashionDashCoverageInput;
    partitions: sdkFuncProductRelevanceFashionDashCoveragePartitions;
};
export type sdkFuncProductRelevanceFashionDashCoverageResp = {
    output: sdkFuncProductRelevanceFashionDashCoverageOutput;
};
export type sdkFuncProductRelevanceFashionDashDisplayMetricsStatusInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncProductRelevanceFashionDashDisplayMetricsStatusInputParams;
};
export type sdkFuncProductRelevanceFashionDashDisplayMetricsStatusInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
export type sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutputResults;
};
export type sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutputResultsRowsElement>;
};
export type sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutputResultsRowsElement = {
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
export type sdkFuncProductRelevanceFashionDashDisplayMetricsStatusPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncProductRelevanceFashionDashDisplayMetricsStatusReq = {
    input: sdkFuncProductRelevanceFashionDashDisplayMetricsStatusInput;
    partitions: sdkFuncProductRelevanceFashionDashDisplayMetricsStatusPartitions;
};
export type sdkFuncProductRelevanceFashionDashDisplayMetricsStatusResp = {
    output: sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutput;
};
export type sdkFuncProductRelevanceFashionDashFunnelInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncProductRelevanceFashionDashFunnelInputParams;
};
export type sdkFuncProductRelevanceFashionDashFunnelInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
export type sdkFuncProductRelevanceFashionDashFunnelOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncProductRelevanceFashionDashFunnelOutputResults;
};
export type sdkFuncProductRelevanceFashionDashFunnelOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncProductRelevanceFashionDashFunnelOutputResultsRowsElement>;
};
export type sdkFuncProductRelevanceFashionDashFunnelOutputResultsRowsElement = {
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
export type sdkFuncProductRelevanceFashionDashFunnelPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncProductRelevanceFashionDashFunnelReq = {
    input: sdkFuncProductRelevanceFashionDashFunnelInput;
    partitions: sdkFuncProductRelevanceFashionDashFunnelPartitions;
};
export type sdkFuncProductRelevanceFashionDashFunnelResp = {
    output: sdkFuncProductRelevanceFashionDashFunnelOutput;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryInputParams;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResults;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResultsRowsElement>;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResultsRowsElement = {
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
export type sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq = {
    input: sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryInput;
    partitions: sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryPartitions;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryResp = {
    output: sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuInputParams;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutputResults;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutputResultsRowsElement>;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutputResultsRowsElement = {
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
export type sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuReq = {
    input: sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuInput;
    partitions: sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuPartitions;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuResp = {
    output: sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutput;
};
export type sdkFuncProductRelevanceFashionDashListShowcaseCategoriesInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutputResults;
};
export type sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutputResultsRowsElement>;
};
export type sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutputResultsRowsElement = {
    /**
     * - [Go: string] Showcase category name.
     */
    showcase_category: string;
};
export type sdkFuncProductRelevanceFashionDashListShowcaseCategoriesPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncProductRelevanceFashionDashListShowcaseCategoriesReq = {
    input: sdkFuncProductRelevanceFashionDashListShowcaseCategoriesInput;
    partitions: sdkFuncProductRelevanceFashionDashListShowcaseCategoriesPartitions;
};
export type sdkFuncProductRelevanceFashionDashListShowcaseCategoriesResp = {
    output: sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutput;
};
export type sdkFuncProductRelevanceFashionFbtInput = {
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
    skus: Array<sdkFuncProductRelevanceFashionFbtInputSkusElement>;
    /**
     * - [Go: string] User identifier.
     */
    user_id: string;
};
export type sdkFuncProductRelevanceFashionFbtInputSkusElement = {
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
};
export type sdkFuncProductRelevanceFashionFbtOutput = {
    /**
     * - Inference results.
     */
    results: Array<sdkFuncProductRelevanceFashionFbtOutputResultsElement>;
};
export type sdkFuncProductRelevanceFashionFbtOutputResultsElement = {
    /**
     * - [Go: float64] Result rating.
     */
    rating: number;
    /**
     * - Matching SKUs.
     */
    skus: Array<sdkFuncProductRelevanceFashionFbtOutputResultsElementSkusElement>;
};
export type sdkFuncProductRelevanceFashionFbtOutputResultsElementSkusElement = {
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
};
export type sdkFuncProductRelevanceFashionFbtOutputResultsElementSkusElementEnriched = {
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
export type sdkFuncProductRelevanceFashionFbtPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncProductRelevanceFashionFbtReq = {
    input: sdkFuncProductRelevanceFashionFbtInput;
    partitions: sdkFuncProductRelevanceFashionFbtPartitions;
};
export type sdkFuncProductRelevanceFashionFbtResp = {
    output: sdkFuncProductRelevanceFashionFbtOutput;
};
export type sdkFuncProductRelevanceFashionFbtSelected = {
    /**
     * - Skus to show, in the order selectResults returned them
     */
    results: Array<sdkFuncProductRelevanceFashionFbtOutputResultsElementSkusElementEnriched>;
};
declare class DatasetApiSamples {
    /**
     * Sample request for createCustomerPortal
     * @returns {apiDszCreateCustomerPortalReq}
     */
    createCustomerPortal(): apiDszCreateCustomerPortalReq;
    /**
     * Sample request for createStore
     * @returns {apiDszCreateStoreReq}
     */
    createStore(): apiDszCreateStoreReq;
    /**
     * Sample request for datasetSolutions
     * @returns {apiDszDatasetSolutionsReq}
     */
    datasetSolutions(): apiDszDatasetSolutionsReq;
    /**
     * Sample request for domainGet
     * @returns {apiDszDomainGetReq}
     */
    domainGet(): apiDszDomainGetReq;
    /**
     * Sample request for getSubscription
     * @returns {apiDszGetSubscriptionReq}
     */
    getSubscription(): apiDszGetSubscriptionReq;
    /**
     * Sample request for listDatasets
     * @returns {apiDszListDatasetsReq}
     */
    listDatasets(): apiDszListDatasetsReq;
    /**
     * Sample request for listPayments
     * @returns {apiDszListPaymentsReq}
     */
    listPayments(): apiDszListPaymentsReq;
    /**
     * Sample request for listPlans
     * @returns {apiDszListPlansReq}
     */
    listPlans(): apiDszListPlansReq;
    /**
     * Sample request for listStores
     * @returns {apiDszListStoresReq}
     */
    listStores(): apiDszListStoresReq;
    /**
     * Sample request for modelGet
     * @returns {apiDszModelGetReq}
     */
    modelGet(): apiDszModelGetReq;
    /**
     * Sample request for resultLastBatchSummary
     * @returns {apiDszResultLastBatchSummaryReq}
     */
    resultLastBatchSummary(): apiDszResultLastBatchSummaryReq;
    /**
     * Sample request for resultRelevanceFashionCatalog
     * @returns {apiDszResultRelevanceFashionCatalogReq}
     */
    resultRelevanceFashionCatalog(): apiDszResultRelevanceFashionCatalogReq;
    /**
     * Sample request for signedUrl
     * @returns {apiDszSignedUrlReq}
     */
    signedUrl(): apiDszSignedUrlReq;
    /**
     * Sample request for storeDisplayCreate
     * @returns {apiDszStoreDisplayCreateReq}
     */
    storeDisplayCreate(): apiDszStoreDisplayCreateReq;
    /**
     * Sample request for storeDisplayList
     * @returns {apiDszStoreDisplayListReq}
     */
    storeDisplayList(): apiDszStoreDisplayListReq;
    /**
     * Sample request for stripeCheckout
     * @returns {apiDszStripeCheckoutReq}
     */
    stripeCheckout(): apiDszStripeCheckoutReq;
    /**
     * Sample request for tableGet
     * @returns {apiDszTableGetReq}
     */
    tableGet(): apiDszTableGetReq;
    /**
     * Sample request for tableList
     * @returns {apiDszTableListReq}
     */
    tableList(): apiDszTableListReq;
    /**
     * Sample request for updatePaymentAutoRenew
     * @returns {apiDszUpdatePaymentAutoRenewReq}
     */
    updatePaymentAutoRenew(): apiDszUpdatePaymentAutoRenewReq;
    /**
     * Sample request for updateSubscriptionPlan
     * @returns {apiDszUpdateSubscriptionPlanReq}
     */
    updateSubscriptionPlan(): apiDszUpdateSubscriptionPlanReq;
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
     * @param {apiDszCreateCustomerPortalReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszCreateCustomerPortalResp>>}
     */
    createCustomerPortal(req: apiDszCreateCustomerPortalReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszCreateCustomerPortalResp>>;
    /**
     * Create Store
     *
     * Registers a new store in a dataset.
     *
     * @param {apiDszCreateStoreReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszCreateStoreResp>>}
     */
    createStore(req: apiDszCreateStoreReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszCreateStoreResp>>;
    /**
     * List Active Dataset Solutions
     *
     * Lists all active solution domains enabled for a dataset.
     *
     * @param {apiDszDatasetSolutionsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszDatasetSolutionsResp>>}
     */
    datasetSolutions(req: apiDszDatasetSolutionsReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszDatasetSolutionsResp>>;
    /**
     * Get Store Solution Domain
     *
     * Retrieves the solution domain for a store within a dataset.
     *
     * @param {apiDszDomainGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszDomainGetResp>>}
     */
    domainGet(req: apiDszDomainGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszDomainGetResp>>;
    /**
     * Get Subscription
     *
     * Gets the plan and status of the Stripe subscription for a dataset solution.
     *
     * @param {apiDszGetSubscriptionReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszGetSubscriptionResp>>}
     */
    getSubscription(req: apiDszGetSubscriptionReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszGetSubscriptionResp>>;
    /**
     * List Datasets
     *
     * Lists all datasets available to the user.
     *
     * @param {apiDszListDatasetsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszListDatasetsResp>>}
     */
    listDatasets(req: apiDszListDatasetsReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszListDatasetsResp>>;
    /**
     * List Payments
     *
     * Lists all Stripe payment records for a dataset.
     *
     * @param {apiDszListPaymentsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszListPaymentsResp>>}
     */
    listPayments(req: apiDszListPaymentsReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszListPaymentsResp>>;
    /**
     * List Subscription Plans
     *
     * Lists all available subscription pricing plans for a solution product.
     *
     * @param {apiDszListPlansReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszListPlansResp>>}
     */
    listPlans(req: apiDszListPlansReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszListPlansResp>>;
    /**
     * List Stores
     *
     * Lists all stores configured for a dataset.
     *
     * @param {apiDszListStoresReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszListStoresResp>>}
     */
    listStores(req: apiDszListStoresReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszListStoresResp>>;
    /**
     * Get Model Signed URLs
     *
     * Generates presigned URLs for accessing model files in the specified dataset.
     *
     * @param {apiDszModelGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszModelGetResp>>}
     */
    modelGet(req: apiDszModelGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszModelGetResp>>;
    /**
     * Load Last Batch Summary Result
     *
     * Load a table file from the datalake as JSON and return it.
     *
     * @param {apiDszResultLastBatchSummaryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszResultLastBatchSummaryResp>>}
     */
    resultLastBatchSummary(req: apiDszResultLastBatchSummaryReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszResultLastBatchSummaryResp>>;
    /**
     * Load Relevance Fashion Catalog Result
     *
     * Load a table file from the datalake as JSON and return it.
     *
     * @param {apiDszResultRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszResultRelevanceFashionCatalogResp>>}
     */
    resultRelevanceFashionCatalog(req: apiDszResultRelevanceFashionCatalogReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszResultRelevanceFashionCatalogResp>>;
    /**
     * Generate Signed URLs
     *
     * Generates pre-signed storage URLs for dataset lake table paths.
     *
     * @param {apiDszSignedUrlReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszSignedUrlResp>>}
     */
    signedUrl(req: apiDszSignedUrlReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszSignedUrlResp>>;
    /**
     * Create Store Display
     *
     * Creates or updates a store display configuration.
     *
     * @param {apiDszStoreDisplayCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszStoreDisplayCreateResp>>}
     */
    storeDisplayCreate(req: apiDszStoreDisplayCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszStoreDisplayCreateResp>>;
    /**
     * List Store Displays
     *
     * Lists displays configured for a store in a dataset.
     *
     * @param {apiDszStoreDisplayListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszStoreDisplayListResp>>}
     */
    storeDisplayList(req: apiDszStoreDisplayListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszStoreDisplayListResp>>;
    /**
     * Create Stripe Checkout
     *
     * Creates a Stripe checkout session for a subscription and returns its ID and URL.
     *
     * @param {apiDszStripeCheckoutReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszStripeCheckoutResp>>}
     */
    stripeCheckout(req: apiDszStripeCheckoutReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszStripeCheckoutResp>>;
    /**
     * Get Dataset Table File
     *
     * Get table file by redirecting to its signed URL.
     *
     * @param {apiDszTableGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszTableGetResp>>}
     */
    tableGet(req: apiDszTableGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszTableGetResp>>;
    /**
     * List Dataset Tables
     *
     * Lists files and tables in the specified dataset.
     *
     * @param {apiDszTableListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszTableListResp>>}
     */
    tableList(req: apiDszTableListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszTableListResp>>;
    /**
     * Update Payment Auto-Renew
     *
     * Updates the auto-renewal status for a dataset subscription solution.
     *
     * @param {apiDszUpdatePaymentAutoRenewReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszUpdatePaymentAutoRenewResp>>}
     */
    updatePaymentAutoRenew(req: apiDszUpdatePaymentAutoRenewReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszUpdatePaymentAutoRenewResp>>;
    /**
     * Update Subscription Plan
     *
     * Updates the plan (price) of the Stripe subscription for a dataset product/solution.
     *
     * @param {apiDszUpdateSubscriptionPlanReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszUpdateSubscriptionPlanResp>>}
     */
    updateSubscriptionPlan(req: apiDszUpdateSubscriptionPlanReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszUpdateSubscriptionPlanResp>>;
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
     * @returns {apiIngestzEventRelevanceFashionCatalogReq}
     */
    eventRelevanceFashionCatalog(): apiIngestzEventRelevanceFashionCatalogReq;
    /**
     * Sample request for eventRelevanceFashionEvent
     * @returns {apiIngestzEventRelevanceFashionEventReq}
     */
    eventRelevanceFashionEvent(): apiIngestzEventRelevanceFashionEventReq;
    /**
     * Sample request for getUrl
     * @returns {apiIngestzGetUrlReq}
     */
    getUrl(): apiIngestzGetUrlReq;
    /**
     * Sample request for lastBatchSummary
     * @returns {apiIngestzLastBatchSummaryReq}
     */
    lastBatchSummary(): apiIngestzLastBatchSummaryReq;
    /**
     * Sample request for streamRelevanceFashionCatalog
     * @returns {apiIngestzStreamRelevanceFashionCatalogReq}
     */
    streamRelevanceFashionCatalog(): apiIngestzStreamRelevanceFashionCatalogReq;
    /**
     * Sample request for streamRelevanceFashionEvent
     * @returns {apiIngestzStreamRelevanceFashionEventReq}
     */
    streamRelevanceFashionEvent(): apiIngestzStreamRelevanceFashionEventReq;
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
     * @param {apiIngestzEventRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestzEventRelevanceFashionCatalogResp>>}
     */
    eventRelevanceFashionCatalog(req: apiIngestzEventRelevanceFashionCatalogReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestzEventRelevanceFashionCatalogResp>>;
    /**
     * Ingest Relevance Fashion Event
     *
     * Ingests telemetry event data into the dataset event table.
     *
     * @param {apiIngestzEventRelevanceFashionEventReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestzEventRelevanceFashionEventResp>>}
     */
    eventRelevanceFashionEvent(req: apiIngestzEventRelevanceFashionEventReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestzEventRelevanceFashionEventResp>>;
    /**
     * Get Ingestion Upload URLs
     *
     * Generates presigned PUT URLs and an ingestion token for uploading files into a target dataset table and partitions.
     *
     * @param {apiIngestzGetUrlReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestzGetUrlResp>>}
     */
    getUrl(req: apiIngestzGetUrlReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestzGetUrlResp>>;
    /**
     * Get Last Successful Ingestion Data Summary
     *
     * Returns the date of ingestion, rows count and distinct and null columns count.
     *
     * @param {apiIngestzLastBatchSummaryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestzLastBatchSummaryResp>>}
     */
    lastBatchSummary(req: apiIngestzLastBatchSummaryReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestzLastBatchSummaryResp>>;
    /**
     * Ingest Relevance Fashion Catalog Stream
     *
     * Ingests a batch of catalog items into the dataset catalog table.
     *
     * @param {apiIngestzStreamRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestzStreamRelevanceFashionCatalogResp>>}
     */
    streamRelevanceFashionCatalog(req: apiIngestzStreamRelevanceFashionCatalogReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestzStreamRelevanceFashionCatalogResp>>;
    /**
     * Ingest Relevance Fashion Event Stream
     *
     * Ingests a batch of telemetry events into the dataset event table.
     *
     * @param {apiIngestzStreamRelevanceFashionEventReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestzStreamRelevanceFashionEventResp>>}
     */
    streamRelevanceFashionEvent(req: apiIngestzStreamRelevanceFashionEventReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestzStreamRelevanceFashionEventResp>>;
}
declare class PipeApiSamples {
    /**
     * Sample request for get
     * @returns {apiPipezGetReq}
     */
    get(): apiPipezGetReq;
    /**
     * Sample request for list
     * @returns {apiPipezListReq}
     */
    list(): apiPipezListReq;
    /**
     * Sample request for schedulerActivateRelevanceFashionRelevanceFashionMain
     * @returns {apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainReq}
     */
    schedulerActivateRelevanceFashionRelevanceFashionMain(): apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainReq;
    /**
     * Sample request for schedulerDeactivateRelevanceFashionRelevanceFashionMain
     * @returns {apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq}
     */
    schedulerDeactivateRelevanceFashionRelevanceFashionMain(): apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq;
    /**
     * Sample request for schedulerList
     * @returns {apiPipezSchedulerListReq}
     */
    schedulerList(): apiPipezSchedulerListReq;
    /**
     * Sample request for startRelevanceFashionRelevanceFashionBatchIngest
     * @returns {apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReq}
     */
    startRelevanceFashionRelevanceFashionBatchIngest(): apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReq;
    /**
     * Sample request for startRelevanceFashionRelevanceFashionMain
     * @returns {apiPipezStartRelevanceFashionRelevanceFashionMainReq}
     */
    startRelevanceFashionRelevanceFashionMain(): apiPipezStartRelevanceFashionRelevanceFashionMainReq;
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
     * @param {apiPipezGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezGetResp>>}
     */
    get(req: apiPipezGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezGetResp>>;
    /**
     * List Pipelines
     *
     * Lists the pipelines of a dataset, optionally filtered, with cursor pagination.
     *
     * @param {apiPipezListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezListResp>>}
     */
    list(req: apiPipezListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezListResp>>;
    /**
     * Activate Relevance Fashion Main Pipeline Scheduler
     *
     * Activates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainResp>>}
     */
    schedulerActivateRelevanceFashionRelevanceFashionMain(req: apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainResp>>;
    /**
     * Deactivate Relevance Fashion Main Pipeline Scheduler
     *
     * Deactivates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp>>}
     */
    schedulerDeactivateRelevanceFashionRelevanceFashionMain(req: apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp>>;
    /**
     * List Pipeline Schedulers
     *
     * Lists all pipeline schedulers configured for a dataset.
     *
     * @param {apiPipezSchedulerListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezSchedulerListResp>>}
     */
    schedulerList(req: apiPipezSchedulerListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezSchedulerListResp>>;
    /**
     * Start Batch Ingestion Pipeline
     *
     * Starts a batch ingestion pipeline on a dataset with the given params and returns its id.
     *
     * @param {apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezStartRelevanceFashionRelevanceFashionBatchIngestResp>>}
     */
    startRelevanceFashionRelevanceFashionBatchIngest(req: apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezStartRelevanceFashionRelevanceFashionBatchIngestResp>>;
    /**
     * Start Main Pipeline
     *
     * Starts the main relevance fashion pipeline on a dataset and returns its id.
     *
     * @param {apiPipezStartRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezStartRelevanceFashionRelevanceFashionMainResp>>}
     */
    startRelevanceFashionRelevanceFashionMain(req: apiPipezStartRelevanceFashionRelevanceFashionMainReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezStartRelevanceFashionRelevanceFashionMainResp>>;
}
declare class TfApiSamples {
    /**
     * Sample request for modelMetadata
     * @returns {apiTfzModelMetadataReq}
     */
    modelMetadata(): apiTfzModelMetadataReq;
    /**
     * Sample request for modelPredict
     * @returns {apiTfzModelPredictReq}
     */
    modelPredict(): apiTfzModelPredictReq;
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
     * @param {apiTfzModelMetadataReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfzModelMetadataResp>>}
     */
    modelMetadata(req: apiTfzModelMetadataReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiTfzModelMetadataResp>>;
    /**
     * Model Predict
     *
     * Runs a prediction of a dataset model version on the inference service (tfinfer), sending the model inputs and the model partitions and returning the model outputs.
     *
     * @param {apiTfzModelPredictReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfzModelPredictResp>>}
     */
    modelPredict(req: apiTfzModelPredictReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiTfzModelPredictResp>>;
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
     * Sample request for dszCreateCustomerPortal
     * @returns {apiDszCreateCustomerPortalReq}
     */
    dszCreateCustomerPortal(): apiDszCreateCustomerPortalReq;
    /**
     * Sample request for dszCreateStore
     * @returns {apiDszCreateStoreReq}
     */
    dszCreateStore(): apiDszCreateStoreReq;
    /**
     * Sample request for dszDatasetSolutions
     * @returns {apiDszDatasetSolutionsReq}
     */
    dszDatasetSolutions(): apiDszDatasetSolutionsReq;
    /**
     * Sample request for dszDomainGet
     * @returns {apiDszDomainGetReq}
     */
    dszDomainGet(): apiDszDomainGetReq;
    /**
     * Sample request for dszGetSubscription
     * @returns {apiDszGetSubscriptionReq}
     */
    dszGetSubscription(): apiDszGetSubscriptionReq;
    /**
     * Sample request for dszListDatasets
     * @returns {apiDszListDatasetsReq}
     */
    dszListDatasets(): apiDszListDatasetsReq;
    /**
     * Sample request for dszListPayments
     * @returns {apiDszListPaymentsReq}
     */
    dszListPayments(): apiDszListPaymentsReq;
    /**
     * Sample request for dszListPlans
     * @returns {apiDszListPlansReq}
     */
    dszListPlans(): apiDszListPlansReq;
    /**
     * Sample request for dszListStores
     * @returns {apiDszListStoresReq}
     */
    dszListStores(): apiDszListStoresReq;
    /**
     * Sample request for dszModelGet
     * @returns {apiDszModelGetReq}
     */
    dszModelGet(): apiDszModelGetReq;
    /**
     * Sample request for dszResultLastBatchSummary
     * @returns {apiDszResultLastBatchSummaryReq}
     */
    dszResultLastBatchSummary(): apiDszResultLastBatchSummaryReq;
    /**
     * Sample request for dszResultRelevanceFashionCatalog
     * @returns {apiDszResultRelevanceFashionCatalogReq}
     */
    dszResultRelevanceFashionCatalog(): apiDszResultRelevanceFashionCatalogReq;
    /**
     * Sample request for dszSignedUrl
     * @returns {apiDszSignedUrlReq}
     */
    dszSignedUrl(): apiDszSignedUrlReq;
    /**
     * Sample request for dszStoreDisplayCreate
     * @returns {apiDszStoreDisplayCreateReq}
     */
    dszStoreDisplayCreate(): apiDszStoreDisplayCreateReq;
    /**
     * Sample request for dszStoreDisplayList
     * @returns {apiDszStoreDisplayListReq}
     */
    dszStoreDisplayList(): apiDszStoreDisplayListReq;
    /**
     * Sample request for dszStripeCheckout
     * @returns {apiDszStripeCheckoutReq}
     */
    dszStripeCheckout(): apiDszStripeCheckoutReq;
    /**
     * Sample request for dszTableGet
     * @returns {apiDszTableGetReq}
     */
    dszTableGet(): apiDszTableGetReq;
    /**
     * Sample request for dszTableList
     * @returns {apiDszTableListReq}
     */
    dszTableList(): apiDszTableListReq;
    /**
     * Sample request for dszUpdatePaymentAutoRenew
     * @returns {apiDszUpdatePaymentAutoRenewReq}
     */
    dszUpdatePaymentAutoRenew(): apiDszUpdatePaymentAutoRenewReq;
    /**
     * Sample request for dszUpdateSubscriptionPlan
     * @returns {apiDszUpdateSubscriptionPlanReq}
     */
    dszUpdateSubscriptionPlan(): apiDszUpdateSubscriptionPlanReq;
    /**
     * Sample request for ingestzEventRelevanceFashionCatalog
     * @returns {apiIngestzEventRelevanceFashionCatalogReq}
     */
    ingestzEventRelevanceFashionCatalog(): apiIngestzEventRelevanceFashionCatalogReq;
    /**
     * Sample request for ingestzEventRelevanceFashionEvent
     * @returns {apiIngestzEventRelevanceFashionEventReq}
     */
    ingestzEventRelevanceFashionEvent(): apiIngestzEventRelevanceFashionEventReq;
    /**
     * Sample request for ingestzGetUrl
     * @returns {apiIngestzGetUrlReq}
     */
    ingestzGetUrl(): apiIngestzGetUrlReq;
    /**
     * Sample request for ingestzLastBatchSummary
     * @returns {apiIngestzLastBatchSummaryReq}
     */
    ingestzLastBatchSummary(): apiIngestzLastBatchSummaryReq;
    /**
     * Sample request for ingestzStreamRelevanceFashionCatalog
     * @returns {apiIngestzStreamRelevanceFashionCatalogReq}
     */
    ingestzStreamRelevanceFashionCatalog(): apiIngestzStreamRelevanceFashionCatalogReq;
    /**
     * Sample request for ingestzStreamRelevanceFashionEvent
     * @returns {apiIngestzStreamRelevanceFashionEventReq}
     */
    ingestzStreamRelevanceFashionEvent(): apiIngestzStreamRelevanceFashionEventReq;
    /**
     * Sample request for pipezGet
     * @returns {apiPipezGetReq}
     */
    pipezGet(): apiPipezGetReq;
    /**
     * Sample request for pipezList
     * @returns {apiPipezListReq}
     */
    pipezList(): apiPipezListReq;
    /**
     * Sample request for pipezSchedulerActivateRelevanceFashionRelevanceFashionMain
     * @returns {apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainReq}
     */
    pipezSchedulerActivateRelevanceFashionRelevanceFashionMain(): apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainReq;
    /**
     * Sample request for pipezSchedulerDeactivateRelevanceFashionRelevanceFashionMain
     * @returns {apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq}
     */
    pipezSchedulerDeactivateRelevanceFashionRelevanceFashionMain(): apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq;
    /**
     * Sample request for pipezSchedulerList
     * @returns {apiPipezSchedulerListReq}
     */
    pipezSchedulerList(): apiPipezSchedulerListReq;
    /**
     * Sample request for pipezStartRelevanceFashionRelevanceFashionBatchIngest
     * @returns {apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReq}
     */
    pipezStartRelevanceFashionRelevanceFashionBatchIngest(): apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReq;
    /**
     * Sample request for pipezStartRelevanceFashionRelevanceFashionMain
     * @returns {apiPipezStartRelevanceFashionRelevanceFashionMainReq}
     */
    pipezStartRelevanceFashionRelevanceFashionMain(): apiPipezStartRelevanceFashionRelevanceFashionMainReq;
    /**
     * Sample request for tfzModelMetadata
     * @returns {apiTfzModelMetadataReq}
     */
    tfzModelMetadata(): apiTfzModelMetadataReq;
    /**
     * Sample request for tfzModelPredict
     * @returns {apiTfzModelPredictReq}
     */
    tfzModelPredict(): apiTfzModelPredictReq;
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
     * @param {apiDszCreateCustomerPortalReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszCreateCustomerPortalResp>>}
     */
    dszCreateCustomerPortal(req: apiDszCreateCustomerPortalReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszCreateCustomerPortalResp>>;
    /**
     * Create Store
     *
     * Registers a new store in a dataset.
     *
     * @param {apiDszCreateStoreReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszCreateStoreResp>>}
     */
    dszCreateStore(req: apiDszCreateStoreReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszCreateStoreResp>>;
    /**
     * List Active Dataset Solutions
     *
     * Lists all active solution domains enabled for a dataset.
     *
     * @param {apiDszDatasetSolutionsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszDatasetSolutionsResp>>}
     */
    dszDatasetSolutions(req: apiDszDatasetSolutionsReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszDatasetSolutionsResp>>;
    /**
     * Get Store Solution Domain
     *
     * Retrieves the solution domain for a store within a dataset.
     *
     * @param {apiDszDomainGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszDomainGetResp>>}
     */
    dszDomainGet(req: apiDszDomainGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszDomainGetResp>>;
    /**
     * Get Subscription
     *
     * Gets the plan and status of the Stripe subscription for a dataset solution.
     *
     * @param {apiDszGetSubscriptionReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszGetSubscriptionResp>>}
     */
    dszGetSubscription(req: apiDszGetSubscriptionReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszGetSubscriptionResp>>;
    /**
     * List Datasets
     *
     * Lists all datasets available to the user.
     *
     * @param {apiDszListDatasetsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszListDatasetsResp>>}
     */
    dszListDatasets(req: apiDszListDatasetsReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszListDatasetsResp>>;
    /**
     * List Payments
     *
     * Lists all Stripe payment records for a dataset.
     *
     * @param {apiDszListPaymentsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszListPaymentsResp>>}
     */
    dszListPayments(req: apiDszListPaymentsReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszListPaymentsResp>>;
    /**
     * List Subscription Plans
     *
     * Lists all available subscription pricing plans for a solution product.
     *
     * @param {apiDszListPlansReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszListPlansResp>>}
     */
    dszListPlans(req: apiDszListPlansReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszListPlansResp>>;
    /**
     * List Stores
     *
     * Lists all stores configured for a dataset.
     *
     * @param {apiDszListStoresReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszListStoresResp>>}
     */
    dszListStores(req: apiDszListStoresReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszListStoresResp>>;
    /**
     * Get Model Signed URLs
     *
     * Generates presigned URLs for accessing model files in the specified dataset.
     *
     * @param {apiDszModelGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszModelGetResp>>}
     */
    dszModelGet(req: apiDszModelGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszModelGetResp>>;
    /**
     * Load Last Batch Summary Result
     *
     * Load a table file from the datalake as JSON and return it.
     *
     * @param {apiDszResultLastBatchSummaryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszResultLastBatchSummaryResp>>}
     */
    dszResultLastBatchSummary(req: apiDszResultLastBatchSummaryReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszResultLastBatchSummaryResp>>;
    /**
     * Load Relevance Fashion Catalog Result
     *
     * Load a table file from the datalake as JSON and return it.
     *
     * @param {apiDszResultRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszResultRelevanceFashionCatalogResp>>}
     */
    dszResultRelevanceFashionCatalog(req: apiDszResultRelevanceFashionCatalogReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszResultRelevanceFashionCatalogResp>>;
    /**
     * Generate Signed URLs
     *
     * Generates pre-signed storage URLs for dataset lake table paths.
     *
     * @param {apiDszSignedUrlReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszSignedUrlResp>>}
     */
    dszSignedUrl(req: apiDszSignedUrlReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszSignedUrlResp>>;
    /**
     * Create Store Display
     *
     * Creates or updates a store display configuration.
     *
     * @param {apiDszStoreDisplayCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszStoreDisplayCreateResp>>}
     */
    dszStoreDisplayCreate(req: apiDszStoreDisplayCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszStoreDisplayCreateResp>>;
    /**
     * List Store Displays
     *
     * Lists displays configured for a store in a dataset.
     *
     * @param {apiDszStoreDisplayListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszStoreDisplayListResp>>}
     */
    dszStoreDisplayList(req: apiDszStoreDisplayListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszStoreDisplayListResp>>;
    /**
     * Create Stripe Checkout
     *
     * Creates a Stripe checkout session for a subscription and returns its ID and URL.
     *
     * @param {apiDszStripeCheckoutReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszStripeCheckoutResp>>}
     */
    dszStripeCheckout(req: apiDszStripeCheckoutReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszStripeCheckoutResp>>;
    /**
     * Get Dataset Table File
     *
     * Get table file by redirecting to its signed URL.
     *
     * @param {apiDszTableGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszTableGetResp>>}
     */
    dszTableGet(req: apiDszTableGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszTableGetResp>>;
    /**
     * List Dataset Tables
     *
     * Lists files and tables in the specified dataset.
     *
     * @param {apiDszTableListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszTableListResp>>}
     */
    dszTableList(req: apiDszTableListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszTableListResp>>;
    /**
     * Update Payment Auto-Renew
     *
     * Updates the auto-renewal status for a dataset subscription solution.
     *
     * @param {apiDszUpdatePaymentAutoRenewReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszUpdatePaymentAutoRenewResp>>}
     */
    dszUpdatePaymentAutoRenew(req: apiDszUpdatePaymentAutoRenewReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszUpdatePaymentAutoRenewResp>>;
    /**
     * Update Subscription Plan
     *
     * Updates the plan (price) of the Stripe subscription for a dataset product/solution.
     *
     * @param {apiDszUpdateSubscriptionPlanReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszUpdateSubscriptionPlanResp>>}
     */
    dszUpdateSubscriptionPlan(req: apiDszUpdateSubscriptionPlanReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszUpdateSubscriptionPlanResp>>;
    /**
     * Ingest Relevance Fashion Catalog Event
     *
     * Ingests catalog item data into the dataset catalog table.
     *
     * @param {apiIngestzEventRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestzEventRelevanceFashionCatalogResp>>}
     */
    ingestzEventRelevanceFashionCatalog(req: apiIngestzEventRelevanceFashionCatalogReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestzEventRelevanceFashionCatalogResp>>;
    /**
     * Ingest Relevance Fashion Event
     *
     * Ingests telemetry event data into the dataset event table.
     *
     * @param {apiIngestzEventRelevanceFashionEventReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestzEventRelevanceFashionEventResp>>}
     */
    ingestzEventRelevanceFashionEvent(req: apiIngestzEventRelevanceFashionEventReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestzEventRelevanceFashionEventResp>>;
    /**
     * Get Ingestion Upload URLs
     *
     * Generates presigned PUT URLs and an ingestion token for uploading files into a target dataset table and partitions.
     *
     * @param {apiIngestzGetUrlReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestzGetUrlResp>>}
     */
    ingestzGetUrl(req: apiIngestzGetUrlReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestzGetUrlResp>>;
    /**
     * Get Last Successful Ingestion Data Summary
     *
     * Returns the date of ingestion, rows count and distinct and null columns count.
     *
     * @param {apiIngestzLastBatchSummaryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestzLastBatchSummaryResp>>}
     */
    ingestzLastBatchSummary(req: apiIngestzLastBatchSummaryReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestzLastBatchSummaryResp>>;
    /**
     * Ingest Relevance Fashion Catalog Stream
     *
     * Ingests a batch of catalog items into the dataset catalog table.
     *
     * @param {apiIngestzStreamRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestzStreamRelevanceFashionCatalogResp>>}
     */
    ingestzStreamRelevanceFashionCatalog(req: apiIngestzStreamRelevanceFashionCatalogReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestzStreamRelevanceFashionCatalogResp>>;
    /**
     * Ingest Relevance Fashion Event Stream
     *
     * Ingests a batch of telemetry events into the dataset event table.
     *
     * @param {apiIngestzStreamRelevanceFashionEventReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestzStreamRelevanceFashionEventResp>>}
     */
    ingestzStreamRelevanceFashionEvent(req: apiIngestzStreamRelevanceFashionEventReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestzStreamRelevanceFashionEventResp>>;
    /**
     * Get Pipeline
     *
     * Gets a pipeline of a dataset by its id.
     *
     * @param {apiPipezGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezGetResp>>}
     */
    pipezGet(req: apiPipezGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezGetResp>>;
    /**
     * List Pipelines
     *
     * Lists the pipelines of a dataset, optionally filtered, with cursor pagination.
     *
     * @param {apiPipezListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezListResp>>}
     */
    pipezList(req: apiPipezListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezListResp>>;
    /**
     * Activate Relevance Fashion Main Pipeline Scheduler
     *
     * Activates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainResp>>}
     */
    pipezSchedulerActivateRelevanceFashionRelevanceFashionMain(req: apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainResp>>;
    /**
     * Deactivate Relevance Fashion Main Pipeline Scheduler
     *
     * Deactivates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp>>}
     */
    pipezSchedulerDeactivateRelevanceFashionRelevanceFashionMain(req: apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp>>;
    /**
     * List Pipeline Schedulers
     *
     * Lists all pipeline schedulers configured for a dataset.
     *
     * @param {apiPipezSchedulerListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezSchedulerListResp>>}
     */
    pipezSchedulerList(req: apiPipezSchedulerListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezSchedulerListResp>>;
    /**
     * Start Batch Ingestion Pipeline
     *
     * Starts a batch ingestion pipeline on a dataset with the given params and returns its id.
     *
     * @param {apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezStartRelevanceFashionRelevanceFashionBatchIngestResp>>}
     */
    pipezStartRelevanceFashionRelevanceFashionBatchIngest(req: apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezStartRelevanceFashionRelevanceFashionBatchIngestResp>>;
    /**
     * Start Main Pipeline
     *
     * Starts the main relevance fashion pipeline on a dataset and returns its id.
     *
     * @param {apiPipezStartRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezStartRelevanceFashionRelevanceFashionMainResp>>}
     */
    pipezStartRelevanceFashionRelevanceFashionMain(req: apiPipezStartRelevanceFashionRelevanceFashionMainReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezStartRelevanceFashionRelevanceFashionMainResp>>;
    /**
     * Get Model Metadata
     *
     * Gets the input and output tensors of a model version.
     *
     * @param {apiTfzModelMetadataReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfzModelMetadataResp>>}
     */
    tfzModelMetadata(req: apiTfzModelMetadataReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiTfzModelMetadataResp>>;
    /**
     * Model Predict
     *
     * Runs a prediction of a dataset model version on the inference service (tfinfer), sending the model inputs and the model partitions and returning the model outputs.
     *
     * @param {apiTfzModelPredictReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfzModelPredictResp>>}
     */
    tfzModelPredict(req: apiTfzModelPredictReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiTfzModelPredictResp>>;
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
declare class RelevanceFuncSamples {
    /**
     * Sample request for fashionDashAttachedRevenueV1
     * @returns {sdkFuncProductRelevanceFashionDashAttachedRevenueReq}
     */
    fashionDashAttachedRevenueV1(): sdkFuncProductRelevanceFashionDashAttachedRevenueReq;
    /**
     * Sample request for fashionDashCoverageV1
     * @returns {sdkFuncProductRelevanceFashionDashCoverageReq}
     */
    fashionDashCoverageV1(): sdkFuncProductRelevanceFashionDashCoverageReq;
    /**
     * Sample request for fashionDashDisplayMetricsStatusV1
     * @returns {sdkFuncProductRelevanceFashionDashDisplayMetricsStatusReq}
     */
    fashionDashDisplayMetricsStatusV1(): sdkFuncProductRelevanceFashionDashDisplayMetricsStatusReq;
    /**
     * Sample request for fashionDashFunnelV1
     * @returns {sdkFuncProductRelevanceFashionDashFunnelReq}
     */
    fashionDashFunnelV1(): sdkFuncProductRelevanceFashionDashFunnelReq;
    /**
     * Sample request for fashionDashImpactedMetricsByShowcaseCategoryV1
     * @returns {sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq}
     */
    fashionDashImpactedMetricsByShowcaseCategoryV1(): sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq;
    /**
     * Sample request for fashionDashImpactedMetricsBySkuV1
     * @returns {sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuReq}
     */
    fashionDashImpactedMetricsBySkuV1(): sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuReq;
    /**
     * Sample request for fashionDashListShowcaseCategoriesV1
     * @returns {sdkFuncProductRelevanceFashionDashListShowcaseCategoriesReq}
     */
    fashionDashListShowcaseCategoriesV1(): sdkFuncProductRelevanceFashionDashListShowcaseCategoriesReq;
    /**
     * Sample request for fashionFbtV1
     * @returns {sdkFuncProductRelevanceFashionFbtReq}
     */
    fashionFbtV1(): sdkFuncProductRelevanceFashionFbtReq;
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
     * @param {sdkFuncProductRelevanceFashionDashAttachedRevenueReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashAttachedRevenueOutput>}
     */
    fashionDashAttachedRevenueV1(req: sdkFuncProductRelevanceFashionDashAttachedRevenueReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashAttachedRevenueOutput>;
    /**
     * Get Coverage
     *
     * Gets the recommendation coverage of the catalog for a store and period.
     *
     * @param {sdkFuncProductRelevanceFashionDashCoverageReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashCoverageOutput>}
     */
    fashionDashCoverageV1(req: sdkFuncProductRelevanceFashionDashCoverageReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashCoverageOutput>;
    /**
     * Get Display Metrics Status
     *
     * Gets recommendation metrics, revenue, session counts, and uplift status by display for a store and period.
     *
     * @param {sdkFuncProductRelevanceFashionDashDisplayMetricsStatusReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutput>}
     */
    fashionDashDisplayMetricsStatusV1(req: sdkFuncProductRelevanceFashionDashDisplayMetricsStatusReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutput>;
    /**
     * Get Funnel
     *
     * Gets the event counts of the recommendation funnel for a store and period.
     *
     * @param {sdkFuncProductRelevanceFashionDashFunnelReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashFunnelOutput>}
     */
    fashionDashFunnelV1(req: sdkFuncProductRelevanceFashionDashFunnelReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashFunnelOutput>;
    /**
     * Get Metrics by Category
     *
     * Gets the metrics impacted by recommendations by showcase category for a store and period.
     *
     * @param {sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput>}
     */
    fashionDashImpactedMetricsByShowcaseCategoryV1(req: sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput>;
    /**
     * Get Metrics by SKU
     *
     * Gets the metrics impacted by recommendations by SKU for a store and period.
     *
     * @param {sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutput>}
     */
    fashionDashImpactedMetricsBySkuV1(req: sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutput>;
    /**
     * List Showcase Categories
     *
     * Lists the showcase categories of a store.
     *
     * @param {sdkFuncProductRelevanceFashionDashListShowcaseCategoriesReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutput>}
     */
    fashionDashListShowcaseCategoriesV1(req: sdkFuncProductRelevanceFashionDashListShowcaseCategoriesReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutput>;
    /**
     * Get Bought Together
     *
     * Infers the SKUs frequently bought together with the given SKUs for a store.
     *
     * @param {sdkFuncProductRelevanceFashionFbtReq} req
     * @param {(req: sdkFuncProductRelevanceFashionFbtReq, results: sdkFuncProductRelevanceFashionFbtOutput) => Promise<sdkFuncProductRelevanceFashionFbtSelected>} [selectResults] - picks which of the recommended skus are shown and may attach your own data to each in enriched; default: for each result, in order, the first sku not in req.input.skus (the cart) and not already picked, with the rating of that result; no duplicates, and results with no such sku are skipped
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionFbtSelected>}
     */
    fashionFbtV1(req: sdkFuncProductRelevanceFashionFbtReq, selectResults?: (req: sdkFuncProductRelevanceFashionFbtReq, results: sdkFuncProductRelevanceFashionFbtOutput) => Promise<sdkFuncProductRelevanceFashionFbtSelected>, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionFbtSelected>;
}
declare class FuncSamples {
    relevance: () => any;
    constructor();
    /**
     * Sample request for productRelevanceFashionDashAttachedRevenueV1
     * @returns {sdkFuncProductRelevanceFashionDashAttachedRevenueReq}
     */
    productRelevanceFashionDashAttachedRevenueV1(): sdkFuncProductRelevanceFashionDashAttachedRevenueReq;
    /**
     * Sample request for productRelevanceFashionDashCoverageV1
     * @returns {sdkFuncProductRelevanceFashionDashCoverageReq}
     */
    productRelevanceFashionDashCoverageV1(): sdkFuncProductRelevanceFashionDashCoverageReq;
    /**
     * Sample request for productRelevanceFashionDashDisplayMetricsStatusV1
     * @returns {sdkFuncProductRelevanceFashionDashDisplayMetricsStatusReq}
     */
    productRelevanceFashionDashDisplayMetricsStatusV1(): sdkFuncProductRelevanceFashionDashDisplayMetricsStatusReq;
    /**
     * Sample request for productRelevanceFashionDashFunnelV1
     * @returns {sdkFuncProductRelevanceFashionDashFunnelReq}
     */
    productRelevanceFashionDashFunnelV1(): sdkFuncProductRelevanceFashionDashFunnelReq;
    /**
     * Sample request for productRelevanceFashionDashImpactedMetricsByShowcaseCategoryV1
     * @returns {sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq}
     */
    productRelevanceFashionDashImpactedMetricsByShowcaseCategoryV1(): sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq;
    /**
     * Sample request for productRelevanceFashionDashImpactedMetricsBySkuV1
     * @returns {sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuReq}
     */
    productRelevanceFashionDashImpactedMetricsBySkuV1(): sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuReq;
    /**
     * Sample request for productRelevanceFashionDashListShowcaseCategoriesV1
     * @returns {sdkFuncProductRelevanceFashionDashListShowcaseCategoriesReq}
     */
    productRelevanceFashionDashListShowcaseCategoriesV1(): sdkFuncProductRelevanceFashionDashListShowcaseCategoriesReq;
    /**
     * Sample request for productRelevanceFashionFbtV1
     * @returns {sdkFuncProductRelevanceFashionFbtReq}
     */
    productRelevanceFashionFbtV1(): sdkFuncProductRelevanceFashionFbtReq;
}
declare class SdkFuncs {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    relevance: () => any;
    /**
     * Constructs an SdkFuncs instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Get Attached Revenue
     *
     * Gets the revenue attached to recommendations for a store and period.
     *
     * @param {sdkFuncProductRelevanceFashionDashAttachedRevenueReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashAttachedRevenueOutput>}
     */
    productRelevanceFashionDashAttachedRevenueV1(req: sdkFuncProductRelevanceFashionDashAttachedRevenueReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashAttachedRevenueOutput>;
    /**
     * Get Coverage
     *
     * Gets the recommendation coverage of the catalog for a store and period.
     *
     * @param {sdkFuncProductRelevanceFashionDashCoverageReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashCoverageOutput>}
     */
    productRelevanceFashionDashCoverageV1(req: sdkFuncProductRelevanceFashionDashCoverageReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashCoverageOutput>;
    /**
     * Get Display Metrics Status
     *
     * Gets recommendation metrics, revenue, session counts, and uplift status by display for a store and period.
     *
     * @param {sdkFuncProductRelevanceFashionDashDisplayMetricsStatusReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutput>}
     */
    productRelevanceFashionDashDisplayMetricsStatusV1(req: sdkFuncProductRelevanceFashionDashDisplayMetricsStatusReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutput>;
    /**
     * Get Funnel
     *
     * Gets the event counts of the recommendation funnel for a store and period.
     *
     * @param {sdkFuncProductRelevanceFashionDashFunnelReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashFunnelOutput>}
     */
    productRelevanceFashionDashFunnelV1(req: sdkFuncProductRelevanceFashionDashFunnelReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashFunnelOutput>;
    /**
     * Get Metrics by Category
     *
     * Gets the metrics impacted by recommendations by showcase category for a store and period.
     *
     * @param {sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput>}
     */
    productRelevanceFashionDashImpactedMetricsByShowcaseCategoryV1(req: sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput>;
    /**
     * Get Metrics by SKU
     *
     * Gets the metrics impacted by recommendations by SKU for a store and period.
     *
     * @param {sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutput>}
     */
    productRelevanceFashionDashImpactedMetricsBySkuV1(req: sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutput>;
    /**
     * List Showcase Categories
     *
     * Lists the showcase categories of a store.
     *
     * @param {sdkFuncProductRelevanceFashionDashListShowcaseCategoriesReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutput>}
     */
    productRelevanceFashionDashListShowcaseCategoriesV1(req: sdkFuncProductRelevanceFashionDashListShowcaseCategoriesReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutput>;
    /**
     * Get Bought Together
     *
     * Infers the SKUs frequently bought together with the given SKUs for a store.
     *
     * @param {sdkFuncProductRelevanceFashionFbtReq} req
     * @param {(req: sdkFuncProductRelevanceFashionFbtReq, results: sdkFuncProductRelevanceFashionFbtOutput) => Promise<sdkFuncProductRelevanceFashionFbtSelected>} [selectResults] - picks which of the recommended skus are shown and may attach your own data to each in enriched; default: for each result, in order, the first sku not in req.input.skus (the cart) and not already picked, with the rating of that result; no duplicates, and results with no such sku are skipped
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionFbtSelected>}
     */
    productRelevanceFashionFbtV1(req: sdkFuncProductRelevanceFashionFbtReq, selectResults?: (req: sdkFuncProductRelevanceFashionFbtReq, results: sdkFuncProductRelevanceFashionFbtOutput) => Promise<sdkFuncProductRelevanceFashionFbtSelected>, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionFbtSelected>;
}
export { SdkFuncs, FuncSamples, RelevanceFuncs, RelevanceFuncSamples };
