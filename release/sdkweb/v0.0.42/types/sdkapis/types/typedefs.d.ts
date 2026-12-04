type Services = import("../services/services.js").Services;
type ServiceOptions = import("../invoker/invoker.js").ServiceOptions;
type i6JsonEmbedded<T> = T;
type Grant = 1 | 2 | 4 | 8 | number;
type apiDatasetCreateCustomerPortalParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetCreateCustomerPortalReq = {
    params: apiDatasetCreateCustomerPortalParams;
    payload: apiDatasetCreateCustomerPortalReqPayload;
};
type apiDatasetCreateCustomerPortalReqPayload = {
    /**
     * - [Go: string] Preferred locale for customer portal.
     */
    locale: string;
    /**
     * - [Go: string] Return URL after customer portal session.
     */
    return_url: string;
};
type apiDatasetCreateCustomerPortalResp = {
    payload: apiDatasetCreateCustomerPortalRespPayload;
};
type apiDatasetCreateCustomerPortalRespPayload = {
    /**
     * - [Go: string] Stripe customer portal URL.
     */
    url: string;
};
type apiDatasetCreateStoreParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetCreateStoreReq = {
    params: apiDatasetCreateStoreParams;
    payload: apiDatasetCreateStoreReqPayload;
};
type apiDatasetCreateStoreReqPayload = {
    /**
     * - Store details.
     */
    store: apiDatasetCreateStoreReqPayloadStore;
};
type apiDatasetCreateStoreReqPayloadStore = {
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
type apiDatasetCreateStoreReqPayloadStoreSolutionDomainsElement = string;
type apiDatasetCreateStoreResp = object;
type apiDatasetDatasetSolutionsParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetDatasetSolutionsReq = {
    params: apiDatasetDatasetSolutionsParams;
};
type apiDatasetDatasetSolutionsResp = {
    payload: apiDatasetDatasetSolutionsRespPayload;
};
type apiDatasetDatasetSolutionsRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Active solutions enabled on the dataset.
     */
    solutions: Array<apiDatasetDatasetSolutionsRespPayloadSolutionsElement>;
};
type apiDatasetDatasetSolutionsRespPayloadSolutionsElement = string;
type apiDatasetDomainGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetDomainGetQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
};
type apiDatasetDomainGetReq = {
    params: apiDatasetDomainGetParams;
    query: apiDatasetDomainGetQuery;
};
type apiDatasetDomainGetResp = {
    payload: apiDatasetDomainGetRespPayload;
};
type apiDatasetDomainGetRespPayload = {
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
type apiDatasetDomainGetRespPayloadSolutionsElement = {
    /**
     * - [Go: domain.Domain]
     */
    domain: string;
    /**
     * - [Go: solution.Solution]
     */
    solution: string;
};
type apiDatasetGetSubscriptionParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution product.
     */
    solution: string;
};
type apiDatasetGetSubscriptionReq = {
    params: apiDatasetGetSubscriptionParams;
};
type apiDatasetGetSubscriptionResp = {
    payload: apiDatasetGetSubscriptionRespPayload;
};
type apiDatasetGetSubscriptionRespPayload = {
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
type apiDatasetListDatasetsParams = {
    /**
     * - [Go: string] User identifier (id).
     */
    userId: string;
};
type apiDatasetListDatasetsReq = {
    params: apiDatasetListDatasetsParams;
};
type apiDatasetListDatasetsResp = {
    payload: apiDatasetListDatasetsRespPayload;
};
type apiDatasetListDatasetsRespPayload = {
    /**
     * - List of datasets available to the user.
     */
    datasets: Array<apiDatasetListDatasetsRespPayloadDatasetsElement>;
};
type apiDatasetListDatasetsRespPayloadDatasetsElement = {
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
type apiDatasetListPaymentsParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetListPaymentsReq = {
    params: apiDatasetListPaymentsParams;
};
type apiDatasetListPaymentsResp = {
    payload: apiDatasetListPaymentsRespPayload;
};
type apiDatasetListPaymentsRespPayload = {
    /**
     * - Payment invoice records.
     */
    payments: Array<apiDatasetListPaymentsRespPayloadPaymentsElement>;
};
type apiDatasetListPaymentsRespPayloadPaymentsElement = {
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
type apiDatasetListPaymentsRespPayloadPaymentsElementLinesElement = {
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
type apiDatasetListPlansParams = {
    /**
     * - [Go: solution.Solution] Solution product identifier.
     */
    solution: string;
};
type apiDatasetListPlansReq = {
    params: apiDatasetListPlansParams;
};
type apiDatasetListPlansResp = {
    payload: apiDatasetListPlansRespPayload;
};
type apiDatasetListPlansRespPayload = {
    /**
     * - Available subscription plans.
     */
    plans: Array<apiDatasetListPlansRespPayloadPlansElement>;
};
type apiDatasetListPlansRespPayloadPlansElement = {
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
type apiDatasetListStoresParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetListStoresReq = {
    params: apiDatasetListStoresParams;
};
type apiDatasetListStoresResp = {
    payload: apiDatasetListStoresRespPayload;
};
type apiDatasetListStoresRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Stores configured for the dataset.
     */
    stores: Array<apiDatasetListStoresRespPayloadStoresElement>;
};
type apiDatasetListStoresRespPayloadStoresElement = {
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
type apiDatasetListStoresRespPayloadStoresElementSolutionDomainsElement = string;
type apiDatasetModelGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Model name.
     */
    model_name: string;
};
type apiDatasetModelGetReq = {
    params: apiDatasetModelGetParams;
    payload: apiDatasetModelGetReqPayload;
};
type apiDatasetModelGetReqPayload = {
    /**
     * - Partition key-value pairs.
     */
    model_partitions: Record<apiDatasetModelGetReqPayloadModelPartitionsKey, apiDatasetModelGetReqPayloadModelPartitionsValue>;
    /**
     * - [Go: string] Model version.
     */
    model_version: string;
};
type apiDatasetModelGetReqPayloadModelPartitionsKey = string;
type apiDatasetModelGetReqPayloadModelPartitionsValue = string;
type apiDatasetModelGetResp = {
    payload: apiDatasetModelGetRespPayload;
};
type apiDatasetModelGetRespPayload = {
    /**
     * - List of model files with signed access URLs.
     */
    urls: Array<apiDatasetModelGetRespPayloadUrlsElement>;
};
type apiDatasetModelGetRespPayloadUrlsElement = {
    /**
     * - [Go: string] File name.
     */
    name: string;
    /**
     * - [Go: string] Signed URL.
     */
    url: string;
};
type apiDatasetResultLastBatchSummaryParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset.
     */
    dataset: string;
};
type apiDatasetResultLastBatchSummaryQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
    /**
     * - [Go: laketbnamez.TableName] Table of the batch in question.
     */
    table: string;
};
type apiDatasetResultLastBatchSummaryReq = {
    params: apiDatasetResultLastBatchSummaryParams;
    query: apiDatasetResultLastBatchSummaryQuery;
};
type apiDatasetResultLastBatchSummaryResp = {
    payload: apiDatasetResultLastBatchSummaryRespPayload;
};
type apiDatasetResultLastBatchSummaryRespPayload = {
    /**
     * - Summary of the batch data loaded into the store datalake.
     */
    data: apiDatasetResultLastBatchSummaryRespPayloadData;
};
type apiDatasetResultLastBatchSummaryRespPayloadData = {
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
type apiDatasetResultLastBatchSummaryRespPayloadDataColumnSummariesElement = {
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
type apiDatasetResultRelevanceFashionCatalogParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset.
     */
    dataset: string;
};
type apiDatasetResultRelevanceFashionCatalogQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
};
type apiDatasetResultRelevanceFashionCatalogReq = {
    params: apiDatasetResultRelevanceFashionCatalogParams;
    query: apiDatasetResultRelevanceFashionCatalogQuery;
};
type apiDatasetResultRelevanceFashionCatalogResp = {
    payload: apiDatasetResultRelevanceFashionCatalogRespPayload;
};
type apiDatasetResultRelevanceFashionCatalogRespPayload = {
    /**
     * - Store simple catalog loaded from the datalake file.
     */
    data: Array<apiDatasetResultRelevanceFashionCatalogRespPayloadDataElement>;
};
type apiDatasetResultRelevanceFashionCatalogRespPayloadDataElement = {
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
type apiDatasetSignedUrlParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetSignedUrlReq = {
    params: apiDatasetSignedUrlParams;
    payload: apiDatasetSignedUrlReqPayload;
};
type apiDatasetSignedUrlReqPayload = {
    /**
     * - Paths to sign.
     */
    paths: Array<apiDatasetSignedUrlReqPayloadPathsElement>;
};
type apiDatasetSignedUrlReqPayloadPathsElement = {
    /**
     * - [Go: fszsignmethod.SignMethod]
     */
    method: string;
    /**
     * - [Go: laketbpathz.Path]
     */
    path: string;
};
type apiDatasetSignedUrlResp = {
    payload: apiDatasetSignedUrlRespPayload;
};
type apiDatasetSignedUrlRespPayload = {
    /**
     * - Signed URLs.
     */
    urls: Array<apiDatasetSignedUrlRespPayloadUrlsElement>;
};
type apiDatasetSignedUrlRespPayloadUrlsElement = {
    /**
     * - [Go: string]
     */
    url: string;
};
type apiDatasetStoreDisplayCreateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetStoreDisplayCreateReq = {
    params: apiDatasetStoreDisplayCreateParams;
    payload: apiDatasetStoreDisplayCreateReqPayload;
};
type apiDatasetStoreDisplayCreateReqPayload = {
    /**
     * - Store display details.
     */
    display: apiDatasetStoreDisplayCreateReqPayloadDisplay;
    /**
     * - [Go: storeid.StoreId] Store ID.
     */
    store_id: string;
};
type apiDatasetStoreDisplayCreateReqPayloadDisplay = {
    /**
     * - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store display.
     */
    name: string;
};
type apiDatasetStoreDisplayCreateResp = {
    payload: apiDatasetStoreDisplayCreateRespPayload;
};
type apiDatasetStoreDisplayCreateRespPayload = {
    /**
     * - Created store display details.
     */
    display: apiDatasetStoreDisplayCreateRespPayloadDisplay;
};
type apiDatasetStoreDisplayCreateRespPayloadDisplay = {
    /**
     * - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store display.
     */
    name: string;
};
type apiDatasetStoreDisplayListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetStoreDisplayListQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to filter displays.
     */
    store_id: string;
};
type apiDatasetStoreDisplayListReq = {
    params: apiDatasetStoreDisplayListParams;
    query: apiDatasetStoreDisplayListQuery;
};
type apiDatasetStoreDisplayListResp = {
    payload: apiDatasetStoreDisplayListRespPayload;
};
type apiDatasetStoreDisplayListRespPayload = {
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
type apiDatasetStoreDisplayListRespPayloadDisplaysElement = {
    /**
     * - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store display.
     */
    name: string;
};
type apiDatasetStripeCheckoutReq = {
    payload: apiDatasetStripeCheckoutReqPayload;
};
type apiDatasetStripeCheckoutReqPayload = {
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
type apiDatasetStripeCheckoutResp = {
    payload: apiDatasetStripeCheckoutRespPayload;
};
type apiDatasetStripeCheckoutRespPayload = {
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
type apiDatasetTableGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Table file path without scheme.
     */
    path: string;
};
type apiDatasetTableGetReq = {
    params: apiDatasetTableGetParams;
};
type apiDatasetTableGetResp = {
    headers: apiDatasetTableGetRespHeaders;
};
type apiDatasetTableGetRespHeaders = {
    /**
     * - [Go: string] Redirect location URL.
     */
    location: string;
};
type apiDatasetTableListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetTableListQuery = {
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
type apiDatasetTableListReq = {
    params: apiDatasetTableListParams;
    query: apiDatasetTableListQuery;
};
type apiDatasetTableListResp = {
    payload: apiDatasetTableListRespPayload;
};
type apiDatasetTableListRespPayload = {
    /**
     * - Files and tables found.
     */
    files: Array<apiDatasetTableListRespPayloadFilesElement>;
    /**
     * - [Go: string] Next page pagination cursor.
     */
    next_cursor: string;
};
type apiDatasetTableListRespPayloadFilesElement = {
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
type apiDatasetUpdatePaymentAutoRenewParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution domain.
     */
    solution: string;
};
type apiDatasetUpdatePaymentAutoRenewReq = {
    params: apiDatasetUpdatePaymentAutoRenewParams;
    payload: apiDatasetUpdatePaymentAutoRenewReqPayload;
};
type apiDatasetUpdatePaymentAutoRenewReqPayload = {
    /**
     * - [Go: bool] Auto-renew preference flag.
     */
    auto_renew: boolean;
};
type apiDatasetUpdatePaymentAutoRenewResp = object;
type apiDatasetUpdateSubscriptionPlanParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution product.
     */
    solution: string;
};
type apiDatasetUpdateSubscriptionPlanReq = {
    params: apiDatasetUpdateSubscriptionPlanParams;
    payload: apiDatasetUpdateSubscriptionPlanReqPayload;
};
type apiDatasetUpdateSubscriptionPlanReqPayload = {
    /**
     * - [Go: string] Lookup key of new Stripe price.
     */
    plan: string;
};
type apiDatasetUpdateSubscriptionPlanResp = object;
type apiIngestEventRelevanceFashionCatalogParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the catalog data.
     */
    dataset: string;
};
type apiIngestEventRelevanceFashionCatalogReq = {
    params: apiIngestEventRelevanceFashionCatalogParams;
    payload: apiIngestEventRelevanceFashionCatalogReqPayload;
};
type apiIngestEventRelevanceFashionCatalogReqPayload = {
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
type apiIngestEventRelevanceFashionCatalogResp = object;
type apiIngestEventRelevanceFashionEventParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the event data.
     */
    dataset: string;
};
type apiIngestEventRelevanceFashionEventReq = {
    params: apiIngestEventRelevanceFashionEventParams;
    payload: apiIngestEventRelevanceFashionEventReqPayload;
};
type apiIngestEventRelevanceFashionEventReqPayload = {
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
type apiIngestEventRelevanceFashionEventReqPayloadAddToCart = {
    /**
     * - [Go: float64] Price of the added SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
type apiIngestEventRelevanceFashionEventReqPayloadClick = {
    /**
     * - [Go: float64] Price of the clicked SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
type apiIngestEventRelevanceFashionEventReqPayloadPurchase = {
    /**
     * - [Go: string] Order identifier (required).
     */
    order_id: string;
    /**
     * - List of purchased SKUs (must not be empty).
     */
    skus: Array<apiIngestEventRelevanceFashionEventReqPayloadPurchaseSkusElement>;
};
type apiIngestEventRelevanceFashionEventReqPayloadPurchaseSkusElement = {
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
type apiIngestEventRelevanceFashionEventReqPayloadRecraw = {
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
type apiIngestEventRelevanceFashionEventReqPayloadRecshow = {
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
type apiIngestEventRelevanceFashionEventReqPayloadRemoveFromCart = {
    /**
     * - [Go: float64] Price of the removed SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
type apiIngestEventRelevanceFashionEventReqPayloadSearch = {
    /**
     * - [Go: string] Search query text (required).
     */
    text: string;
};
type apiIngestEventRelevanceFashionEventResp = object;
type apiIngestGetUrlParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
     */
    dataset: string;
};
type apiIngestGetUrlReq = {
    params: apiIngestGetUrlParams;
    payload: apiIngestGetUrlReqPayload;
};
type apiIngestGetUrlReqPayload = {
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
type apiIngestGetUrlReqPayloadPartitionsKey = string;
type apiIngestGetUrlReqPayloadPartitionsValue = string;
type apiIngestGetUrlResp = {
    payload: apiIngestGetUrlRespPayload;
};
type apiIngestGetUrlRespPayload = {
    /**
     * - [Go: string] Ingestion token that identifies this ingestion and ties the uploaded files together.
     */
    ingest_id: string;
    /**
     * - Presigned PUT URLs, one per requested file; upload each file to its URL.
     */
    uploads: Array<apiIngestGetUrlRespPayloadUploadsElement>;
};
type apiIngestGetUrlRespPayloadUploadsElement = string;
type apiIngestLastBatchSummaryParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
     */
    dataset: string;
};
type apiIngestLastBatchSummaryQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID associated with the ingestion.
     */
    store_id: string;
    /**
     * - [Go: laketbnamez.TableName] Name of the table inside the dataset.
     */
    table: string;
};
type apiIngestLastBatchSummaryReq = {
    params: apiIngestLastBatchSummaryParams;
    query: apiIngestLastBatchSummaryQuery;
};
type apiIngestLastBatchSummaryResp = {
    payload: apiIngestLastBatchSummaryRespPayload;
};
type apiIngestLastBatchSummaryRespPayload = {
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
type apiIngestLastBatchSummaryRespPayloadColumnSummariesElement = {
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
type apiIngestStreamRelevanceFashionCatalogParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the stream data.
     */
    dataset: string;
};
type apiIngestStreamRelevanceFashionCatalogReq = {
    params: apiIngestStreamRelevanceFashionCatalogParams;
    payload: apiIngestStreamRelevanceFashionCatalogReqPayload;
};
type apiIngestStreamRelevanceFashionCatalogReqPayload = {
    /**
     * - Catalog items to ingest.
     */
    data: Array<apiIngestStreamRelevanceFashionCatalogReqPayloadDataElement>;
};
type apiIngestStreamRelevanceFashionCatalogReqPayloadDataElement = {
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
type apiIngestStreamRelevanceFashionCatalogResp = {
    payload: apiIngestStreamRelevanceFashionCatalogRespPayload;
};
type apiIngestStreamRelevanceFashionCatalogRespPayload = {
    /**
     * - [Go: int] Number of ingested catalog items.
     */
    count: number;
};
type apiIngestStreamRelevanceFashionEventParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the stream data.
     */
    dataset: string;
};
type apiIngestStreamRelevanceFashionEventReq = {
    params: apiIngestStreamRelevanceFashionEventParams;
    payload: apiIngestStreamRelevanceFashionEventReqPayload;
};
type apiIngestStreamRelevanceFashionEventReqPayload = {
    /**
     * - Telemetry events to ingest.
     */
    data: Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElement>;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElement = {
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
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementAddToCart = {
    /**
     * - [Go: float64] Price of the added SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementClick = {
    /**
     * - [Go: float64] Price of the clicked SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchase = {
    /**
     * - [Go: string] Order identifier (required).
     */
    order_id: string;
    /**
     * - List of purchased SKUs (must not be empty).
     */
    skus: Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement>;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement = {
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
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecraw = {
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
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecshow = {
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
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart = {
    /**
     * - [Go: float64] Price of the removed SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementSearch = {
    /**
     * - [Go: string] Search query text (required).
     */
    text: string;
};
type apiIngestStreamRelevanceFashionEventResp = {
    payload: apiIngestStreamRelevanceFashionEventRespPayload;
};
type apiIngestStreamRelevanceFashionEventRespPayload = {
    /**
     * - [Go: int] Number of ingested telemetry events.
     */
    count: number;
};
type apiPipeGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Pipeline id.
     */
    id: string;
};
type apiPipeGetReq = {
    params: apiPipeGetParams;
};
type apiPipeGetResp = {
    payload: apiPipeGetRespPayload;
};
type apiPipeGetRespPayload = {
    pipeline: apiPipeGetRespPayloadPipeline;
};
type apiPipeGetRespPayloadPipeline = {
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
type apiPipeGetRespPayloadPipelineStatesElement = {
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
type apiPipeGetRespPayloadPipelineStatesElementParamsKey = string;
type apiPipeGetRespPayloadPipelineStatesElementParamsValue = any;
type apiPipeListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiPipeListQuery = {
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
type apiPipeListReq = {
    params: apiPipeListParams;
    query: apiPipeListQuery;
};
type apiPipeListResp = {
    payload: apiPipeListRespPayload;
};
type apiPipeListRespPayload = {
    /**
     * - [Go: string] Cursor for the next page.
     */
    cursor: string;
    /**
     * - List of pipelines.
     */
    pipelines: Array<apiPipeListRespPayloadPipelinesElement>;
};
type apiPipeListRespPayloadPipelinesElement = {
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
type apiPipeListRespPayloadPipelinesElementStatesElement = {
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
type apiPipeListRespPayloadPipelinesElementStatesElementParamsKey = string;
type apiPipeListRespPayloadPipelinesElementStatesElementParamsValue = any;
type apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq = {
    params: apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainParams;
};
type apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainResp = object;
type apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq = {
    params: apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainParams;
};
type apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp = object;
type apiPipeSchedulerListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiPipeSchedulerListReq = {
    params: apiPipeSchedulerListParams;
};
type apiPipeSchedulerListResp = {
    payload: apiPipeSchedulerListRespPayload;
};
type apiPipeSchedulerListRespPayload = {
    /**
     * - Schedulers configured for the dataset.
     */
    schedulers: Array<apiPipeSchedulerListRespPayloadSchedulersElement>;
};
type apiPipeSchedulerListRespPayloadSchedulersElement = {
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
type apiPipeSchedulerListRespPayloadSchedulersElementParamsKey = string;
type apiPipeSchedulerListRespPayloadSchedulersElementParamsValue = string;
type apiPipeStartRelevanceFashionRelevanceFashionBatchIngestParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq = {
    params: apiPipeStartRelevanceFashionRelevanceFashionBatchIngestParams;
    payload: apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReqPayload;
};
type apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReqPayload = {
    /**
     * - [Go: string] Batch ingestion id.
     */
    ingest_id: string;
    /**
     * - [Go: laketbnamez.TableName] Table that received the batch.
     */
    table: string;
};
type apiPipeStartRelevanceFashionRelevanceFashionBatchIngestResp = {
    payload: apiPipeStartRelevanceFashionRelevanceFashionBatchIngestRespPayload;
};
type apiPipeStartRelevanceFashionRelevanceFashionBatchIngestRespPayload = {
    /**
     * - [Go: string] Pipeline run identifier.
     */
    id: string;
};
type apiPipeStartRelevanceFashionRelevanceFashionMainParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiPipeStartRelevanceFashionRelevanceFashionMainReq = {
    params: apiPipeStartRelevanceFashionRelevanceFashionMainParams;
};
type apiPipeStartRelevanceFashionRelevanceFashionMainResp = {
    payload: apiPipeStartRelevanceFashionRelevanceFashionMainRespPayload;
};
type apiPipeStartRelevanceFashionRelevanceFashionMainRespPayload = {
    /**
     * - [Go: string] Pipeline run identifier.
     */
    id: string;
};
type apiSampleFractionParams = {
    /**
     * - [Go: float64] Fraction Denominator
     */
    denominator: number;
    /**
     * - [Go: float64] Fraction Numerator
     */
    numerator: number;
};
type apiSampleFractionQuery = {
    /**
     * - [Go: int] Fraction max precision
     */
    precision: number;
    smsg: apiSampleFractionQuerySmsg;
};
type apiSampleFractionQuerySmsg = {
    /**
     * - [Go: string] message string
     */
    message: string;
};
type apiSampleFractionReq = {
    params: apiSampleFractionParams;
    query: apiSampleFractionQuery;
    headers: apiSampleFractionReqHeaders;
    payload: apiSampleFractionReqPayload;
};
type apiSampleFractionReqHeaders = {
    /**
     * - [Go: string] Sample of Trace Id
     */
    x_i6_trace_id: string;
};
type apiSampleFractionReqPayload = {
    messages: Array<apiSampleFractionReqPayloadMessagesElement>;
    /**
     * - [Go: string] Sample reason of this fraction
     */
    reason: string;
};
type apiSampleFractionReqPayloadMessagesElement = {
    /**
     * - [Go: string] message string
     */
    message: string;
};
type apiSampleFractionResp = {
    headers: apiSampleFractionRespHeaders;
    payload: apiSampleFractionRespPayload;
};
type apiSampleFractionRespHeaders = {
    x_i6_smsg: apiSampleFractionRespHeadersXI6Smsg;
    /**
     * - [Go: string] Sample of any trace message
     */
    x_i6_trace_message: string;
};
type apiSampleFractionRespHeadersXI6Smsg = {
    /**
     * - [Go: string] message string
     */
    message: string;
};
type apiSampleFractionRespPayload = {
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
type apiSampleFractionRespPayloadMessagesElement = string;
type apiTfModelMetadataParams = {
    /**
     * - [Go: string] Model name.
     */
    model_name: string;
    /**
     * - [Go: string] Model version.
     */
    version: string;
};
type apiTfModelMetadataReq = {
    params: apiTfModelMetadataParams;
};
type apiTfModelMetadataResp = {
    payload: apiTfModelMetadataRespPayload;
};
type apiTfModelMetadataRespPayload = {
    /**
     * - Model input tensors.
     */
    inputs: Array<apiTfModelMetadataRespPayloadInputsElement>;
    /**
     * - Model output tensors.
     */
    outputs: Array<apiTfModelMetadataRespPayloadOutputsElement>;
};
type apiTfModelMetadataRespPayloadInputsElement = {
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
type apiTfModelMetadataRespPayloadInputsElementShapeElement = number;
type apiTfModelMetadataRespPayloadOutputsElement = {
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
type apiTfModelMetadataRespPayloadOutputsElementShapeElement = number;
type apiTfModelPredictParams = {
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
type apiTfModelPredictReq = {
    params: apiTfModelPredictParams;
    payload: apiTfModelPredictReqPayload;
};
type apiTfModelPredictReqPayload = {
    /**
     * - [Go: string] Model inputs.
     */
    inputs: string;
    /**
     * - Model partition key/value pairs.
     */
    model_partitions: Record<apiTfModelPredictReqPayloadModelPartitionsKey, apiTfModelPredictReqPayloadModelPartitionsValue>;
};
type apiTfModelPredictReqPayloadModelPartitionsKey = string;
type apiTfModelPredictReqPayloadModelPartitionsValue = string;
type apiTfModelPredictResp = {
    payload: apiTfModelPredictRespPayload;
};
type apiTfModelPredictRespPayload = {
    /**
     * - [Go: string] Model outputs.
     */
    outputs: string;
};
type apiUserAuthDeviceCodeReq = {
    payload: apiUserAuthDeviceCodeReqPayload;
};
type apiUserAuthDeviceCodeReqPayload = {
    /**
     * - [Go: string] CLI client identifier requesting device authorization.
     */
    app: string;
};
type apiUserAuthDeviceCodeResp = {
    payload: apiUserAuthDeviceCodeRespPayload;
};
type apiUserAuthDeviceCodeRespPayload = {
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
type apiUserAuthDeviceTokenReq = {
    payload: apiUserAuthDeviceTokenReqPayload;
};
type apiUserAuthDeviceTokenReqPayload = {
    /**
     * - [Go: string] Secret device code returned by /auth/device/code.
     */
    device_code: string;
};
type apiUserAuthDeviceTokenResp = {
    payload: apiUserAuthDeviceTokenRespPayload;
};
type apiUserAuthDeviceTokenRespPayload = {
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
type apiUserAuthExchangeReq = {
    payload: apiUserAuthExchangeReqPayload;
};
type apiUserAuthExchangeReqPayload = {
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
type apiUserAuthExchangeResp = {
    payload: apiUserAuthExchangeRespPayload;
};
type apiUserAuthExchangeRespPayload = {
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
type apiUserAuthGoogleReq = {
    payload: apiUserAuthGoogleReqPayload;
};
type apiUserAuthGoogleReqPayload = {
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
type apiUserAuthGoogleResp = {
    payload: apiUserAuthGoogleRespPayload;
};
type apiUserAuthGoogleRespPayload = {
    /**
     * - [Go: string] Authorization code to be exchanged for tokens.
     */
    code: string;
};
type apiUserAuthLogoutReq = {
    payload: apiUserAuthLogoutReqPayload;
};
type apiUserAuthLogoutReqPayload = {
    /**
     * - [Go: string] Human user refresh token to revoke.
     */
    refresh_token: string;
};
type apiUserAuthLogoutResp = {
    payload: apiUserAuthLogoutRespPayload;
};
type apiUserAuthLogoutRespPayload = {
    /**
     * - [Go: bool] Confirmation flag that refresh token was successfully revoked.
     */
    success: boolean;
};
type apiUserAuthMeReq = {
    headers: apiUserAuthMeReqHeaders;
};
type apiUserAuthMeReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token.
     */
    authorization: string;
};
type apiUserAuthMeResp = {
    payload: apiUserAuthMeRespPayload;
};
type apiUserAuthMeRespPayload = {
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
type apiUserAuthMeRespPayloadProvidersElement = string;
type apiUserAuthPasswordResetReq = {
    payload: apiUserAuthPasswordResetReqPayload;
};
type apiUserAuthPasswordResetReqPayload = {
    /**
     * - [Go: string] Account email address requesting password reset.
     */
    email: string;
};
type apiUserAuthPasswordResetResp = {
    payload: apiUserAuthPasswordResetRespPayload;
};
type apiUserAuthPasswordResetRespPayload = {
    /**
     * - [Go: string] Target account email address.
     */
    email: string;
    /**
     * - [Go: string] Status of password reset request: password_reset_email_sent.
     */
    status: string;
};
type apiUserAuthPasswordSigninReq = {
    payload: apiUserAuthPasswordSigninReqPayload;
};
type apiUserAuthPasswordSigninReqPayload = {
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
type apiUserAuthPasswordSigninResp = {
    payload: apiUserAuthPasswordSigninRespPayload;
};
type apiUserAuthPasswordSigninRespPayload = {
    /**
     * - [Go: string] Authorization code to be exchanged for tokens.
     */
    code: string;
};
type apiUserAuthPasswordSignupReq = {
    payload: apiUserAuthPasswordSignupReqPayload;
};
type apiUserAuthPasswordSignupReqPayload = {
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
type apiUserAuthPasswordSignupResp = {
    payload: apiUserAuthPasswordSignupRespPayload;
};
type apiUserAuthPasswordSignupRespPayload = {
    /**
     * - [Go: string] Target account email address.
     */
    email: string;
    /**
     * - [Go: string] Status of user registration: verification_email_sent.
     */
    status: string;
};
type apiUserAuthRefreshReq = {
    payload: apiUserAuthRefreshReqPayload;
};
type apiUserAuthRefreshReqPayload = {
    /**
     * - [Go: string] Opaque user refresh token in format <jti>.<secret>.
     */
    refresh_token: string;
};
type apiUserAuthRefreshResp = {
    payload: apiUserAuthRefreshRespPayload;
};
type apiUserAuthRefreshRespPayload = {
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
type apiUserConfSettingsResp = {
    payload: apiUserConfSettingsRespPayload;
};
type apiUserConfSettingsRespPayload = {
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
type apiUserDatasetTokenAccessAttenuateReq = {
    headers: apiUserDatasetTokenAccessAttenuateReqHeaders;
    payload: apiUserDatasetTokenAccessAttenuateReqPayload;
};
type apiUserDatasetTokenAccessAttenuateReqHeaders = {
    /**
     * - [Go: string] Parent Bearer dataset access token.
     */
    authorization: string;
};
type apiUserDatasetTokenAccessAttenuateReqPayload = {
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
type apiUserDatasetTokenAccessAttenuateReqPayloadNewlabelsKey = string;
type apiUserDatasetTokenAccessAttenuateReqPayloadNewlabelsValue = string;
type apiUserDatasetTokenAccessAttenuateResp = {
    payload: apiUserDatasetTokenAccessAttenuateRespPayload;
};
type apiUserDatasetTokenAccessAttenuateRespPayload = {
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
type apiUserDatasetTokenAccessAttenuateRespPayloadLabelsKey = string;
type apiUserDatasetTokenAccessAttenuateRespPayloadLabelsValue = string;
type apiUserDatasetTokenAccessCreateParams = {
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
};
type apiUserDatasetTokenAccessCreateReq = {
    params: apiUserDatasetTokenAccessCreateParams;
    headers: apiUserDatasetTokenAccessCreateReqHeaders;
    payload: apiUserDatasetTokenAccessCreateReqPayload;
};
type apiUserDatasetTokenAccessCreateReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token.
     */
    authorization: string;
};
type apiUserDatasetTokenAccessCreateReqPayload = {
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
type apiUserDatasetTokenAccessCreateReqPayloadLabelsKey = string;
type apiUserDatasetTokenAccessCreateReqPayloadLabelsValue = string;
type apiUserDatasetTokenAccessCreateResp = {
    payload: apiUserDatasetTokenAccessCreateRespPayload;
};
type apiUserDatasetTokenAccessCreateRespPayload = {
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
type apiUserDatasetTokenAccessCreateRespPayloadLabelsKey = string;
type apiUserDatasetTokenAccessCreateRespPayloadLabelsValue = string;
type apiUserDatasetTokenRefreshCreateParams = {
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
};
type apiUserDatasetTokenRefreshCreateReq = {
    params: apiUserDatasetTokenRefreshCreateParams;
    headers: apiUserDatasetTokenRefreshCreateReqHeaders;
    payload: apiUserDatasetTokenRefreshCreateReqPayload;
};
type apiUserDatasetTokenRefreshCreateReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token.
     */
    authorization: string;
};
type apiUserDatasetTokenRefreshCreateReqPayload = {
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
type apiUserDatasetTokenRefreshCreateReqPayloadLabelsKey = string;
type apiUserDatasetTokenRefreshCreateReqPayloadLabelsValue = string;
type apiUserDatasetTokenRefreshCreateResp = {
    payload: apiUserDatasetTokenRefreshCreateRespPayload;
};
type apiUserDatasetTokenRefreshCreateRespPayload = {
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
type apiUserDatasetTokenRefreshCreateRespPayloadLabelsKey = string;
type apiUserDatasetTokenRefreshCreateRespPayloadLabelsValue = string;
type apiUserDatasetTokenRefreshDeleteParams = {
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: string] Token JTI (public key identifier) to revoke.
     */
    jti: string;
};
type apiUserDatasetTokenRefreshDeleteReq = {
    params: apiUserDatasetTokenRefreshDeleteParams;
    headers: apiUserDatasetTokenRefreshDeleteReqHeaders;
};
type apiUserDatasetTokenRefreshDeleteReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token.
     */
    authorization: string;
};
type apiUserDatasetTokenRefreshDeleteResp = object;
type apiUserDatasetTokenRefreshListParams = {
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
};
type apiUserDatasetTokenRefreshListReq = {
    params: apiUserDatasetTokenRefreshListParams;
    headers: apiUserDatasetTokenRefreshListReqHeaders;
};
type apiUserDatasetTokenRefreshListReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token.
     */
    authorization: string;
};
type apiUserDatasetTokenRefreshListResp = {
    payload: apiUserDatasetTokenRefreshListRespPayload;
};
type apiUserDatasetTokenRefreshListRespPayload = {
    /**
     * - List of refresh token records.
     */
    tokens: Array<apiUserDatasetTokenRefreshListRespPayloadTokensElement>;
};
type apiUserDatasetTokenRefreshListRespPayloadTokensElement = {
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
type apiUserDatasetTokenRefreshListRespPayloadTokensElementLabelsKey = string;
type apiUserDatasetTokenRefreshListRespPayloadTokensElementLabelsValue = string;
type apiUserDatasetTokenRefreshReq = {
    headers: apiUserDatasetTokenRefreshReqHeaders;
    payload: apiUserDatasetTokenRefreshReqPayload;
};
type apiUserDatasetTokenRefreshReqHeaders = {
    /**
     * - [Go: string] Standalone 121-byte RefreshAssertion Ed25519 signature.
     */
    x_i6_signature: string;
};
type apiUserDatasetTokenRefreshReqPayload = {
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
type apiUserDatasetTokenRefreshReqPayloadNewlabelsKey = string;
type apiUserDatasetTokenRefreshReqPayloadNewlabelsValue = string;
type apiUserDatasetTokenRefreshResp = {
    payload: apiUserDatasetTokenRefreshRespPayload;
};
type apiUserDatasetTokenRefreshRespPayload = {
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
type apiUserDatasetTokenRefreshRespPayloadLabelsKey = string;
type apiUserDatasetTokenRefreshRespPayloadLabelsValue = string;
type apiUserTokenCheckReq = {
    headers: apiUserTokenCheckReqHeaders;
    payload: apiUserTokenCheckReqPayload;
};
type apiUserTokenCheckReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token or dataset token.
     */
    authorization: string;
    /**
     * - [Go: string] Standalone 121-byte RefreshAssertion Ed25519 signature.
     */
    x_i6_signature: string;
};
type apiUserTokenCheckReqPayload = {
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
type apiUserTokenCheckResp = {
    payload: apiUserTokenCheckRespPayload;
};
type apiUserTokenCheckRespPayload = {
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
type apiUserTokenCheckRespPayloadDiagnostics = {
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
type apiUserTokenCheckRespPayloadDiagnosticsBreakdown = {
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
type apiUserTokenCheckRespPayloadDiagnosticsCryptoCheck = {
    /**
     * - [Go: bool] Reports whether Ed25519 verification succeeded.
     */
    match: boolean;
    /**
     * - [Go: string] Client public key used to verify signature.
     */
    verified_against_pubkey: string;
};
type apiUserTokenCheckRespPayloadDiagnosticsEmbeddedToken = {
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
type apiUserTokenCheckRespPayloadDiagnosticsEnvelope = {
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
type dszFileStat = {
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
type dszTime = string;
type sdkFuncAuthMeInput = {
    /**
     * - [Go: string] Optional bearer access token override.
     */
    access_token: string;
};
type sdkFuncAuthMeOutput = {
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
type sdkFuncAuthMeOutputProvidersElement = string;
type sdkFuncAuthMeReq = {
    input: sdkFuncAuthMeInput;
};
type sdkFuncAuthMeResp = {
    output: sdkFuncAuthMeOutput;
};
type sdkFuncAuthSignInInput = {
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
type sdkFuncAuthSignInOutput = {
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
type sdkFuncAuthSignInReq = {
    input: sdkFuncAuthSignInInput;
};
type sdkFuncAuthSignInResp = {
    output: sdkFuncAuthSignInOutput;
};
type sdkFuncAuthSignOutInput = {
    /**
     * - [Go: string] Optional refresh token to revoke on the server.
     */
    refresh_token: string;
};
type sdkFuncAuthSignOutOutput = {
    /**
     * - [Go: bool] Whether sign out and credential clearance succeeded.
     */
    ok: boolean;
};
type sdkFuncAuthSignOutReq = {
    input: sdkFuncAuthSignOutInput;
};
type sdkFuncAuthSignOutResp = {
    output: sdkFuncAuthSignOutOutput;
};
type sdkFuncAuthSignUpInput = {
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
type sdkFuncAuthSignUpOutput = {
    /**
     * - [Go: string] Registration status (e.g. verification_email_sent).
     */
    status: string;
    /**
     * - [Go: string] Registered user identifier.
     */
    user_id: string;
};
type sdkFuncAuthSignUpReq = {
    input: sdkFuncAuthSignUpInput;
};
type sdkFuncAuthSignUpResp = {
    output: sdkFuncAuthSignUpOutput;
};
type sdkFuncDashQueryInput = {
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
type sdkFuncDashQueryInputParamsKey = string;
type sdkFuncDashQueryInputParamsValue = any;
type sdkFuncDashQueryOutput = {
    /**
     * - [Go: any] Raw hydrated analytical results.
     */
    results: any;
    /**
     * - Analytical query result rows.
     */
    rows: Array<sdkFuncDashQueryOutputRowsElement>;
};
type sdkFuncDashQueryOutputRowsElement = any;
type sdkFuncDashQueryPartitions = {
    /**
     * - Partition values for filtering the analytical query.
     */
    partitions: Record<sdkFuncDashQueryPartitionsPartitionsKey, sdkFuncDashQueryPartitionsPartitionsValue>;
    /**
     * - [Go: string] Store or domain partition identifier.
     */
    store_id: string;
};
type sdkFuncDashQueryPartitionsPartitionsKey = string;
type sdkFuncDashQueryPartitionsPartitionsValue = string;
type sdkFuncDashQueryReq = {
    input: sdkFuncDashQueryInput;
    partitions: sdkFuncDashQueryPartitions;
};
type sdkFuncDashQueryResp = {
    output: sdkFuncDashQueryOutput;
};
type sdkFuncInferMetadataInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Registered ML model name.
     */
    model_name: string;
};
type sdkFuncInferMetadataOutput = {
    /**
     * - Model input tensors.
     */
    inputs: Array<sdkFuncInferMetadataOutputInputsElement>;
    /**
     * - Model output tensors.
     */
    outputs: Array<sdkFuncInferMetadataOutputOutputsElement>;
};
type sdkFuncInferMetadataOutputInputsElement = {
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
type sdkFuncInferMetadataOutputInputsElementShapeElement = number;
type sdkFuncInferMetadataOutputOutputsElement = {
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
type sdkFuncInferMetadataOutputOutputsElementShapeElement = number;
type sdkFuncInferMetadataOutputResultsElementSkusElementEnriched = {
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
type sdkFuncInferMetadataPartitions = {
    /**
     * - [Go: string] Model version (e.g. v1).
     */
    version: string;
};
type sdkFuncInferMetadataReq = {
    input: sdkFuncInferMetadataInput;
    partitions: sdkFuncInferMetadataPartitions;
};
type sdkFuncInferMetadataResp = {
    output: sdkFuncInferMetadataOutput;
};
type sdkFuncInferMetadataSelected = {
    /**
     * - Skus to show, in the order selectResults returned them
     */
    results: Array<sdkFuncInferMetadataOutputResultsElementSkusElementEnriched>;
};
type sdkFuncInferRunInput = {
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
type sdkFuncInferRunInputParamsKey = string;
type sdkFuncInferRunInputParamsValue = any;
type sdkFuncInferRunOutput = {
    /**
     * - [Go: string] Unique recommendation batch identifier.
     */
    rec_id: string;
    /**
     * - [Go: any] Raw hydrated inference results.
     */
    results: any;
};
type sdkFuncInferRunOutputResultsElementSkusElementEnriched = {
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
type sdkFuncInferRunPartitions = {
    /**
     * - [Go: string] Store or domain partition identifier.
     */
    store_id: string;
    /**
     * - [Go: string] Model version (e.g. v1).
     */
    version: string;
};
type sdkFuncInferRunReq = {
    input: sdkFuncInferRunInput;
    partitions: sdkFuncInferRunPartitions;
};
type sdkFuncInferRunResp = {
    output: sdkFuncInferRunOutput;
};
type sdkFuncInferRunSelected = {
    /**
     * - Skus to show, in the order selectResults returned them
     */
    results: Array<sdkFuncInferRunOutputResultsElementSkusElementEnriched>;
};
type sdkFuncIngestUploadInput = {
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
type sdkFuncIngestUploadInputRecordsElement = any;
type sdkFuncIngestUploadOutput = {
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
type sdkFuncIngestUploadPartitions = {
    /**
     * - Partition values for the ingested data batch.
     */
    partitions: Record<sdkFuncIngestUploadPartitionsPartitionsKey, sdkFuncIngestUploadPartitionsPartitionsValue>;
};
type sdkFuncIngestUploadPartitionsPartitionsKey = string;
type sdkFuncIngestUploadPartitionsPartitionsValue = string;
type sdkFuncIngestUploadReq = {
    input: sdkFuncIngestUploadInput;
    partitions: sdkFuncIngestUploadPartitions;
};
type sdkFuncIngestUploadResp = {
    output: sdkFuncIngestUploadOutput;
};
type sdkFuncRelevanceFashionDashAttachedRevenueInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncRelevanceFashionDashAttachedRevenueInputParams;
};
type sdkFuncRelevanceFashionDashAttachedRevenueInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
type sdkFuncRelevanceFashionDashAttachedRevenueOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashAttachedRevenueOutputResults;
};
type sdkFuncRelevanceFashionDashAttachedRevenueOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashAttachedRevenueOutputResultsRowsElement>;
};
type sdkFuncRelevanceFashionDashAttachedRevenueOutputResultsRowsElement = {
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
type sdkFuncRelevanceFashionDashAttachedRevenuePartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type sdkFuncRelevanceFashionDashAttachedRevenueReq = {
    input: sdkFuncRelevanceFashionDashAttachedRevenueInput;
    partitions: sdkFuncRelevanceFashionDashAttachedRevenuePartitions;
};
type sdkFuncRelevanceFashionDashAttachedRevenueResp = {
    output: sdkFuncRelevanceFashionDashAttachedRevenueOutput;
};
type sdkFuncRelevanceFashionDashCoverageInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncRelevanceFashionDashCoverageInputParams;
};
type sdkFuncRelevanceFashionDashCoverageInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
type sdkFuncRelevanceFashionDashCoverageOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashCoverageOutputResults;
};
type sdkFuncRelevanceFashionDashCoverageOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashCoverageOutputResultsRowsElement>;
};
type sdkFuncRelevanceFashionDashCoverageOutputResultsRowsElement = {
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
type sdkFuncRelevanceFashionDashCoveragePartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type sdkFuncRelevanceFashionDashCoverageReq = {
    input: sdkFuncRelevanceFashionDashCoverageInput;
    partitions: sdkFuncRelevanceFashionDashCoveragePartitions;
};
type sdkFuncRelevanceFashionDashCoverageResp = {
    output: sdkFuncRelevanceFashionDashCoverageOutput;
};
type sdkFuncRelevanceFashionDashDisplayMetricsStatusInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncRelevanceFashionDashDisplayMetricsStatusInputParams;
};
type sdkFuncRelevanceFashionDashDisplayMetricsStatusInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
type sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashDisplayMetricsStatusOutputResults;
};
type sdkFuncRelevanceFashionDashDisplayMetricsStatusOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashDisplayMetricsStatusOutputResultsRowsElement>;
};
type sdkFuncRelevanceFashionDashDisplayMetricsStatusOutputResultsRowsElement = {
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
type sdkFuncRelevanceFashionDashDisplayMetricsStatusPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type sdkFuncRelevanceFashionDashDisplayMetricsStatusReq = {
    input: sdkFuncRelevanceFashionDashDisplayMetricsStatusInput;
    partitions: sdkFuncRelevanceFashionDashDisplayMetricsStatusPartitions;
};
type sdkFuncRelevanceFashionDashDisplayMetricsStatusResp = {
    output: sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput;
};
type sdkFuncRelevanceFashionDashFunnelInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncRelevanceFashionDashFunnelInputParams;
};
type sdkFuncRelevanceFashionDashFunnelInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
type sdkFuncRelevanceFashionDashFunnelOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashFunnelOutputResults;
};
type sdkFuncRelevanceFashionDashFunnelOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashFunnelOutputResultsRowsElement>;
};
type sdkFuncRelevanceFashionDashFunnelOutputResultsRowsElement = {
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
type sdkFuncRelevanceFashionDashFunnelPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type sdkFuncRelevanceFashionDashFunnelReq = {
    input: sdkFuncRelevanceFashionDashFunnelInput;
    partitions: sdkFuncRelevanceFashionDashFunnelPartitions;
};
type sdkFuncRelevanceFashionDashFunnelResp = {
    output: sdkFuncRelevanceFashionDashFunnelOutput;
};
type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryInputParams;
};
type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResults;
};
type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResultsRowsElement>;
};
type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResultsRowsElement = {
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
type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq = {
    input: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryInput;
    partitions: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryPartitions;
};
type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryResp = {
    output: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput;
};
type sdkFuncRelevanceFashionDashImpactedMetricsBySkuInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncRelevanceFashionDashImpactedMetricsBySkuInputParams;
};
type sdkFuncRelevanceFashionDashImpactedMetricsBySkuInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
type sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutputResults;
};
type sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutputResultsRowsElement>;
};
type sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutputResultsRowsElement = {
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
type sdkFuncRelevanceFashionDashImpactedMetricsBySkuPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq = {
    input: sdkFuncRelevanceFashionDashImpactedMetricsBySkuInput;
    partitions: sdkFuncRelevanceFashionDashImpactedMetricsBySkuPartitions;
};
type sdkFuncRelevanceFashionDashImpactedMetricsBySkuResp = {
    output: sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput;
};
type sdkFuncRelevanceFashionDashListShowcaseCategoriesInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashListShowcaseCategoriesOutputResults;
};
type sdkFuncRelevanceFashionDashListShowcaseCategoriesOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashListShowcaseCategoriesOutputResultsRowsElement>;
};
type sdkFuncRelevanceFashionDashListShowcaseCategoriesOutputResultsRowsElement = {
    /**
     * - [Go: string] Showcase category name.
     */
    showcase_category: string;
};
type sdkFuncRelevanceFashionDashListShowcaseCategoriesPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type sdkFuncRelevanceFashionDashListShowcaseCategoriesReq = {
    input: sdkFuncRelevanceFashionDashListShowcaseCategoriesInput;
    partitions: sdkFuncRelevanceFashionDashListShowcaseCategoriesPartitions;
};
type sdkFuncRelevanceFashionDashListShowcaseCategoriesResp = {
    output: sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput;
};
type sdkFuncRelevanceFashionFbtInput = {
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
type sdkFuncRelevanceFashionFbtInputSkusElement = {
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
};
type sdkFuncRelevanceFashionFbtOutput = {
    /**
     * - Inference results.
     */
    results: Array<sdkFuncRelevanceFashionFbtOutputResultsElement>;
};
type sdkFuncRelevanceFashionFbtOutputResultsElement = {
    /**
     * - [Go: float64] Result rating.
     */
    rating: number;
    /**
     * - Matching SKUs.
     */
    skus: Array<sdkFuncRelevanceFashionFbtOutputResultsElementSkusElement>;
};
type sdkFuncRelevanceFashionFbtOutputResultsElementSkusElement = {
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
};
type sdkFuncRelevanceFashionFbtOutputResultsElementSkusElementEnriched = {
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
type sdkFuncRelevanceFashionFbtPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type sdkFuncRelevanceFashionFbtReq = {
    input: sdkFuncRelevanceFashionFbtInput;
    partitions: sdkFuncRelevanceFashionFbtPartitions;
};
type sdkFuncRelevanceFashionFbtResp = {
    output: sdkFuncRelevanceFashionFbtOutput;
};
type sdkFuncRelevanceFashionFbtSelected = {
    /**
     * - Skus to show, in the order selectResults returned them
     */
    results: Array<sdkFuncRelevanceFashionFbtOutputResultsElementSkusElementEnriched>;
};
type sdkFuncTokensAccessInput = {
    /**
     * - [Go: float64] Clock skew allowance in seconds.
     */
    skew_seconds: number;
};
type sdkFuncTokensAccessOutput = {
    /**
     * - [Go: string] Guaranteed-valid access token string.
     */
    access_token: string;
    /**
     * - [Go: int64] Expiration timestamp in seconds since epoch.
     */
    expires_at: number;
};
type sdkFuncTokensAccessReq = {
    input: sdkFuncTokensAccessInput;
};
type sdkFuncTokensAccessResp = {
    output: sdkFuncTokensAccessOutput;
};
type sdkFuncTokensIngestInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type sdkFuncTokensIngestOutput = {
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
type sdkFuncTokensIngestReq = {
    input: sdkFuncTokensIngestInput;
};
type sdkFuncTokensIngestResp = {
    output: sdkFuncTokensIngestOutput;
};
/**
 * @typedef {import("../services/services.js").Services} Services
 */
/**
 * @typedef {import("../invoker/invoker.js").ServiceOptions} ServiceOptions
 */
/**
 * @template T
 * @typedef {T} i6JsonEmbedded
 */
/**
 * [Go: grants.Grant] Compact permission bitmask: 1=System, 2=Admin, 4=Write, 8=Read, 15=All. Combine using bitwise OR (|) or bitmapz.join(...).
 * @typedef {1 | 2 | 4 | 8 | number} Grant
 */
/**
 * apiDatasetCreateCustomerPortal params
 * @typedef {object} apiDatasetCreateCustomerPortalParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetCreateCustomerPortal Request
 * @typedef {object} apiDatasetCreateCustomerPortalReq
 * @property {apiDatasetCreateCustomerPortalParams} params
 * @property {apiDatasetCreateCustomerPortalReqPayload} payload
 */
/**
 * apiDatasetCreateCustomerPortal reqPayload
 * @typedef {object} apiDatasetCreateCustomerPortalReqPayload
 * @property {string} locale - [Go: string] Preferred locale for customer portal.
 * @property {string} return_url - [Go: string] Return URL after customer portal session.
 */
/**
 * apiDatasetCreateCustomerPortal Response
 * @typedef {object} apiDatasetCreateCustomerPortalResp
 * @property {apiDatasetCreateCustomerPortalRespPayload} payload
 */
/**
 * apiDatasetCreateCustomerPortal respPayload
 * @typedef {object} apiDatasetCreateCustomerPortalRespPayload
 * @property {string} url - [Go: string] Stripe customer portal URL.
 */
/**
 * apiDatasetCreateStore params
 * @typedef {object} apiDatasetCreateStoreParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetCreateStore Request
 * @typedef {object} apiDatasetCreateStoreReq
 * @property {apiDatasetCreateStoreParams} params
 * @property {apiDatasetCreateStoreReqPayload} payload
 */
/**
 * apiDatasetCreateStore reqPayload
 * @typedef {object} apiDatasetCreateStoreReqPayload
 * @property {apiDatasetCreateStoreReqPayloadStore} store - Store details.
 */
/**
 * Store details.
 * @typedef {object} apiDatasetCreateStoreReqPayloadStore
 * @property {string} id - [Go: storeid.StoreId] Unique identifier of the store.
 * @property {string} name - [Go: string] Human-readable name of the store.
 * @property {Array<apiDatasetCreateStoreReqPayloadStoreSolutionDomainsElement>} solution_domains - Solution domains associated with this store.
 */
/**
 * [Go: solutiondomain.SolutionDomain] Solution domain association.
 * @typedef {string} apiDatasetCreateStoreReqPayloadStoreSolutionDomainsElement
 */
/**
 * apiDatasetCreateStore Response
 * @typedef {object} apiDatasetCreateStoreResp
 */
/**
 * apiDatasetDatasetSolutions params
 * @typedef {object} apiDatasetDatasetSolutionsParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetDatasetSolutions Request
 * @typedef {object} apiDatasetDatasetSolutionsReq
 * @property {apiDatasetDatasetSolutionsParams} params
 */
/**
 * apiDatasetDatasetSolutions Response
 * @typedef {object} apiDatasetDatasetSolutionsResp
 * @property {apiDatasetDatasetSolutionsRespPayload} payload
 */
/**
 * apiDatasetDatasetSolutions respPayload
 * @typedef {object} apiDatasetDatasetSolutionsRespPayload
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {Array<apiDatasetDatasetSolutionsRespPayloadSolutionsElement>} solutions - Active solutions enabled on the dataset.
 */
/**
 * [Go: solution.Solution]
 * @typedef {string} apiDatasetDatasetSolutionsRespPayloadSolutionsElement
 */
/**
 * apiDatasetDomainGet params
 * @typedef {object} apiDatasetDomainGetParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetDomainGet query
 * @typedef {object} apiDatasetDomainGetQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID to query.
 */
/**
 * apiDatasetDomainGet Request
 * @typedef {object} apiDatasetDomainGetReq
 * @property {apiDatasetDomainGetParams} params
 * @property {apiDatasetDomainGetQuery} query
 */
/**
 * apiDatasetDomainGet Response
 * @typedef {object} apiDatasetDomainGetResp
 * @property {apiDatasetDomainGetRespPayload} payload
 */
/**
 * apiDatasetDomainGet respPayload
 * @typedef {object} apiDatasetDomainGetRespPayload
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {Array<apiDatasetDomainGetRespPayloadSolutionsElement>} solutions - Solution domain mappings.
 * @property {string} store_id - [Go: storeid.StoreId] Store ID queried.
 */
/**
 * @typedef {object} apiDatasetDomainGetRespPayloadSolutionsElement
 * @property {string} domain - [Go: domain.Domain]
 * @property {string} solution - [Go: solution.Solution]
 */
/**
 * apiDatasetGetSubscription params
 * @typedef {object} apiDatasetGetSubscriptionParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} solution - [Go: solution.Solution] Solution product.
 */
/**
 * apiDatasetGetSubscription Request
 * @typedef {object} apiDatasetGetSubscriptionReq
 * @property {apiDatasetGetSubscriptionParams} params
 */
/**
 * apiDatasetGetSubscription Response
 * @typedef {object} apiDatasetGetSubscriptionResp
 * @property {apiDatasetGetSubscriptionRespPayload} payload
 */
/**
 * apiDatasetGetSubscription respPayload
 * @typedef {object} apiDatasetGetSubscriptionRespPayload
 * @property {dszTime} cancel_at - [Go: time.Time] Cancellation timestamp in UTC.
 * @property {boolean} cancel_at_period_end - [Go: bool] Whether subscription will be canceled at period end.
 * @property {dszTime} created_at - [Go: time.Time] Subscription creation timestamp in UTC.
 * @property {dszTime} current_period_end_at - [Go: time.Time] Current billing period end timestamp in UTC.
 * @property {dszTime} current_period_start_at - [Go: time.Time] Current billing period start timestamp in UTC.
 * @property {dszTime} next_invoice_at - [Go: time.Time] Next invoice timestamp in UTC.
 * @property {string} plan_key - [Go: string] Lookup key of base price in Stripe.
 * @property {string} status - [Go: string] Subscription status in Stripe.
 * @property {dszTime} trial_end_at - [Go: time.Time] Trial end timestamp in UTC.
 * @property {dszTime} trial_start_at - [Go: time.Time] Trial start timestamp in UTC.
 */
/**
 * apiDatasetListDatasets params
 * @typedef {object} apiDatasetListDatasetsParams
 * @property {string} userId - [Go: string] User identifier (id).
 */
/**
 * apiDatasetListDatasets Request
 * @typedef {object} apiDatasetListDatasetsReq
 * @property {apiDatasetListDatasetsParams} params
 */
/**
 * apiDatasetListDatasets Response
 * @typedef {object} apiDatasetListDatasetsResp
 * @property {apiDatasetListDatasetsRespPayload} payload
 */
/**
 * apiDatasetListDatasets respPayload
 * @typedef {object} apiDatasetListDatasetsRespPayload
 * @property {Array<apiDatasetListDatasetsRespPayloadDatasetsElement>} datasets - List of datasets available to the user.
 */
/**
 * Dataset represents an Infinity6 dataset container and permissions.
 * @typedef {object} apiDatasetListDatasetsRespPayloadDatasetsElement
 * @property {Grant} grants - [Go: grants.Grant] Compact grant bitmask held by the user on this dataset.
 * @property {string} id - [Go: string] Unique identifier of the dataset.
 * @property {string} name - [Go: string] Human-readable name of the dataset.
 */
/**
 * apiDatasetListPayments params
 * @typedef {object} apiDatasetListPaymentsParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetListPayments Request
 * @typedef {object} apiDatasetListPaymentsReq
 * @property {apiDatasetListPaymentsParams} params
 */
/**
 * apiDatasetListPayments Response
 * @typedef {object} apiDatasetListPaymentsResp
 * @property {apiDatasetListPaymentsRespPayload} payload
 */
/**
 * apiDatasetListPayments respPayload
 * @typedef {object} apiDatasetListPaymentsRespPayload
 * @property {Array<apiDatasetListPaymentsRespPayloadPaymentsElement>} payments - Payment invoice records.
 */
/**
 * @typedef {object} apiDatasetListPaymentsRespPayloadPaymentsElement
 * @property {number} amount_due - [Go: int64]
 * @property {number} amount_paid - [Go: int64]
 * @property {dszTime} created - [Go: time.Time]
 * @property {string} currency - [Go: string]
 * @property {string} id - [Go: string]
 * @property {string} invoice_pdf_url - [Go: string]
 * @property {Array<apiDatasetListPaymentsRespPayloadPaymentsElementLinesElement>} lines
 * @property {string} number - [Go: string]
 * @property {dszTime} period_end - [Go: time.Time]
 * @property {dszTime} period_start - [Go: time.Time]
 * @property {string} receipt_pdf_url - [Go: string]
 * @property {string} status - [Go: string]
 */
/**
 * @typedef {object} apiDatasetListPaymentsRespPayloadPaymentsElementLinesElement
 * @property {number} amount - [Go: int64]
 * @property {string} description - [Go: string]
 * @property {string} id - [Go: string]
 * @property {string} solution - [Go: solution.Solution]
 */
/**
 * apiDatasetListPlans params
 * @typedef {object} apiDatasetListPlansParams
 * @property {string} solution - [Go: solution.Solution] Solution product identifier.
 */
/**
 * apiDatasetListPlans Request
 * @typedef {object} apiDatasetListPlansReq
 * @property {apiDatasetListPlansParams} params
 */
/**
 * apiDatasetListPlans Response
 * @typedef {object} apiDatasetListPlansResp
 * @property {apiDatasetListPlansRespPayload} payload
 */
/**
 * apiDatasetListPlans respPayload
 * @typedef {object} apiDatasetListPlansRespPayload
 * @property {Array<apiDatasetListPlansRespPayloadPlansElement>} plans - Available subscription plans.
 */
/**
 * @typedef {object} apiDatasetListPlansRespPayloadPlansElement
 * @property {number} amount - [Go: int64]
 * @property {string} currency - [Go: string]
 * @property {string} description - [Go: string]
 * @property {string} frequency - [Go: string]
 * @property {number} included_requests - [Go: int64]
 * @property {boolean} included_requests_unlimited - [Go: bool]
 * @property {string} key - [Go: string]
 * @property {number} lic_amount - [Go: int64]
 * @property {string} name - [Go: string]
 * @property {number} req_amount - [Go: int64]
 * @property {string} req_amount_decimal - [Go: string]
 * @property {string} tier - [Go: string]
 */
/**
 * apiDatasetListStores params
 * @typedef {object} apiDatasetListStoresParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetListStores Request
 * @typedef {object} apiDatasetListStoresReq
 * @property {apiDatasetListStoresParams} params
 */
/**
 * apiDatasetListStores Response
 * @typedef {object} apiDatasetListStoresResp
 * @property {apiDatasetListStoresRespPayload} payload
 */
/**
 * apiDatasetListStores respPayload
 * @typedef {object} apiDatasetListStoresRespPayload
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {Array<apiDatasetListStoresRespPayloadStoresElement>} stores - Stores configured for the dataset.
 */
/**
 * Store configuration object details.
 * @typedef {object} apiDatasetListStoresRespPayloadStoresElement
 * @property {string} id - [Go: storeid.StoreId] Unique identifier of the store.
 * @property {string} name - [Go: string] Human-readable name of the store.
 * @property {Array<apiDatasetListStoresRespPayloadStoresElementSolutionDomainsElement>} solution_domains - Solution domains associated with this store.
 */
/**
 * [Go: solutiondomain.SolutionDomain] Solution domain association.
 * @typedef {string} apiDatasetListStoresRespPayloadStoresElementSolutionDomainsElement
 */
/**
 * apiDatasetModelGet params
 * @typedef {object} apiDatasetModelGetParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} model_name - [Go: string] Model name.
 */
/**
 * apiDatasetModelGet Request
 * @typedef {object} apiDatasetModelGetReq
 * @property {apiDatasetModelGetParams} params
 * @property {apiDatasetModelGetReqPayload} payload
 */
/**
 * apiDatasetModelGet reqPayload
 * @typedef {object} apiDatasetModelGetReqPayload
 * @property {Record<apiDatasetModelGetReqPayloadModelPartitionsKey, apiDatasetModelGetReqPayloadModelPartitionsValue>} model_partitions - Partition key-value pairs.
 * @property {string} model_version - [Go: string] Model version.
 */
/**
 * [Go: string]
 * @typedef {string} apiDatasetModelGetReqPayloadModelPartitionsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiDatasetModelGetReqPayloadModelPartitionsValue
 */
/**
 * apiDatasetModelGet Response
 * @typedef {object} apiDatasetModelGetResp
 * @property {apiDatasetModelGetRespPayload} payload
 */
/**
 * apiDatasetModelGet respPayload
 * @typedef {object} apiDatasetModelGetRespPayload
 * @property {Array<apiDatasetModelGetRespPayloadUrlsElement>} urls - List of model files with signed access URLs.
 */
/**
 * @typedef {object} apiDatasetModelGetRespPayloadUrlsElement
 * @property {string} name - [Go: string] File name.
 * @property {string} url - [Go: string] Signed URL.
 */
/**
 * apiDatasetResultLastBatchSummary params
 * @typedef {object} apiDatasetResultLastBatchSummaryParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset.
 */
/**
 * apiDatasetResultLastBatchSummary query
 * @typedef {object} apiDatasetResultLastBatchSummaryQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID to query.
 * @property {string} table - [Go: laketbnamez.TableName] Table of the batch in question.
 */
/**
 * apiDatasetResultLastBatchSummary Request
 * @typedef {object} apiDatasetResultLastBatchSummaryReq
 * @property {apiDatasetResultLastBatchSummaryParams} params
 * @property {apiDatasetResultLastBatchSummaryQuery} query
 */
/**
 * apiDatasetResultLastBatchSummary Response
 * @typedef {object} apiDatasetResultLastBatchSummaryResp
 * @property {apiDatasetResultLastBatchSummaryRespPayload} payload
 */
/**
 * apiDatasetResultLastBatchSummary respPayload
 * @typedef {object} apiDatasetResultLastBatchSummaryRespPayload
 * @property {apiDatasetResultLastBatchSummaryRespPayloadData} data - Summary of the batch data loaded into the store datalake.
 */
/**
 * Summary of the batch data loaded into the store datalake.
 * @typedef {object} apiDatasetResultLastBatchSummaryRespPayloadData
 * @property {Array<apiDatasetResultLastBatchSummaryRespPayloadDataColumnSummariesElement>} column_summaries - Summaries of distinct and null counts per column.
 * @property {string} ingested_at - [Go: string] Batch ingestion date.
 * @property {number} row_count - [Go: int] Number of rows in the batch.
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * @typedef {object} apiDatasetResultLastBatchSummaryRespPayloadDataColumnSummariesElement
 * @property {string} column_name - [Go: string] Name of the column.
 * @property {number} distinct_count - [Go: int] Number of distinct values in the column.
 * @property {number} null_count - [Go: int] Number of null values in the column.
 */
/**
 * apiDatasetResultRelevanceFashionCatalog params
 * @typedef {object} apiDatasetResultRelevanceFashionCatalogParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset.
 */
/**
 * apiDatasetResultRelevanceFashionCatalog query
 * @typedef {object} apiDatasetResultRelevanceFashionCatalogQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID to query.
 */
/**
 * apiDatasetResultRelevanceFashionCatalog Request
 * @typedef {object} apiDatasetResultRelevanceFashionCatalogReq
 * @property {apiDatasetResultRelevanceFashionCatalogParams} params
 * @property {apiDatasetResultRelevanceFashionCatalogQuery} query
 */
/**
 * apiDatasetResultRelevanceFashionCatalog Response
 * @typedef {object} apiDatasetResultRelevanceFashionCatalogResp
 * @property {apiDatasetResultRelevanceFashionCatalogRespPayload} payload
 */
/**
 * apiDatasetResultRelevanceFashionCatalog respPayload
 * @typedef {object} apiDatasetResultRelevanceFashionCatalogRespPayload
 * @property {Array<apiDatasetResultRelevanceFashionCatalogRespPayloadDataElement>} data - Store simple catalog loaded from the datalake file.
 */
/**
 * @typedef {object} apiDatasetResultRelevanceFashionCatalogRespPayloadDataElement
 * @property {string} sku_ds - [Go: string] SKU description.
 * @property {string} sku_id - [Go: string] SKU identifier.
 * @property {string} store_id - [Go: storeid.StoreId] Store identifier.
 */
/**
 * apiDatasetSignedUrl params
 * @typedef {object} apiDatasetSignedUrlParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetSignedUrl Request
 * @typedef {object} apiDatasetSignedUrlReq
 * @property {apiDatasetSignedUrlParams} params
 * @property {apiDatasetSignedUrlReqPayload} payload
 */
/**
 * apiDatasetSignedUrl reqPayload
 * @typedef {object} apiDatasetSignedUrlReqPayload
 * @property {Array<apiDatasetSignedUrlReqPayloadPathsElement>} paths - Paths to sign.
 */
/**
 * @typedef {object} apiDatasetSignedUrlReqPayloadPathsElement
 * @property {string} method - [Go: fszsignmethod.SignMethod]
 * @property {string} path - [Go: laketbpathz.Path]
 */
/**
 * apiDatasetSignedUrl Response
 * @typedef {object} apiDatasetSignedUrlResp
 * @property {apiDatasetSignedUrlRespPayload} payload
 */
/**
 * apiDatasetSignedUrl respPayload
 * @typedef {object} apiDatasetSignedUrlRespPayload
 * @property {Array<apiDatasetSignedUrlRespPayloadUrlsElement>} urls - Signed URLs.
 */
/**
 * @typedef {object} apiDatasetSignedUrlRespPayloadUrlsElement
 * @property {string} url - [Go: string]
 */
/**
 * apiDatasetStoreDisplayCreate params
 * @typedef {object} apiDatasetStoreDisplayCreateParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetStoreDisplayCreate Request
 * @typedef {object} apiDatasetStoreDisplayCreateReq
 * @property {apiDatasetStoreDisplayCreateParams} params
 * @property {apiDatasetStoreDisplayCreateReqPayload} payload
 */
/**
 * apiDatasetStoreDisplayCreate reqPayload
 * @typedef {object} apiDatasetStoreDisplayCreateReqPayload
 * @property {apiDatasetStoreDisplayCreateReqPayloadDisplay} display - Store display details.
 * @property {string} store_id - [Go: storeid.StoreId] Store ID.
 */
/**
 * Store display details.
 * @typedef {object} apiDatasetStoreDisplayCreateReqPayloadDisplay
 * @property {string} id - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
 * @property {string} name - [Go: string] Human-readable name of the store display.
 */
/**
 * apiDatasetStoreDisplayCreate Response
 * @typedef {object} apiDatasetStoreDisplayCreateResp
 * @property {apiDatasetStoreDisplayCreateRespPayload} payload
 */
/**
 * apiDatasetStoreDisplayCreate respPayload
 * @typedef {object} apiDatasetStoreDisplayCreateRespPayload
 * @property {apiDatasetStoreDisplayCreateRespPayloadDisplay} display - Created store display details.
 */
/**
 * Created store display details.
 * @typedef {object} apiDatasetStoreDisplayCreateRespPayloadDisplay
 * @property {string} id - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
 * @property {string} name - [Go: string] Human-readable name of the store display.
 */
/**
 * apiDatasetStoreDisplayList params
 * @typedef {object} apiDatasetStoreDisplayListParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetStoreDisplayList query
 * @typedef {object} apiDatasetStoreDisplayListQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID to filter displays.
 */
/**
 * apiDatasetStoreDisplayList Request
 * @typedef {object} apiDatasetStoreDisplayListReq
 * @property {apiDatasetStoreDisplayListParams} params
 * @property {apiDatasetStoreDisplayListQuery} query
 */
/**
 * apiDatasetStoreDisplayList Response
 * @typedef {object} apiDatasetStoreDisplayListResp
 * @property {apiDatasetStoreDisplayListRespPayload} payload
 */
/**
 * apiDatasetStoreDisplayList respPayload
 * @typedef {object} apiDatasetStoreDisplayListRespPayload
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {Array<apiDatasetStoreDisplayListRespPayloadDisplaysElement>} displays - Displays configured for the store.
 * @property {string} store_id - [Go: storeid.StoreId] Store ID queried.
 */
/**
 * Store display configuration details.
 * @typedef {object} apiDatasetStoreDisplayListRespPayloadDisplaysElement
 * @property {string} id - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
 * @property {string} name - [Go: string] Human-readable name of the store display.
 */
/**
 * apiDatasetStripeCheckout Request
 * @typedef {object} apiDatasetStripeCheckoutReq
 * @property {apiDatasetStripeCheckoutReqPayload} payload
 */
/**
 * apiDatasetStripeCheckout reqPayload
 * @typedef {object} apiDatasetStripeCheckoutReqPayload
 * @property {string} campaign_state - [Go: string] Base64 state token with checkout metadata.
 * @property {string} cancel_url - [Go: string] URL to redirect after canceled checkout.
 * @property {string} dataset_name - [Go: string] Dataset name.
 * @property {string} document - [Go: string] Document/tax ID of buyer.
 * @property {string} payment_email - [Go: string] Email of buyer in Stripe.
 * @property {string} payment_phone - [Go: string] Phone of buyer.
 * @property {string} plan - [Go: string] Plan key to buy.
 * @property {string} success_url - [Go: string] URL to redirect after successful checkout.
 * @property {string} user_exchange_callback_url - [Go: string] Optional callback URL for redeeming checkout artifact ticket.
 */
/**
 * apiDatasetStripeCheckout Response
 * @typedef {object} apiDatasetStripeCheckoutResp
 * @property {apiDatasetStripeCheckoutRespPayload} payload
 */
/**
 * apiDatasetStripeCheckout respPayload
 * @typedef {object} apiDatasetStripeCheckoutRespPayload
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier created after payment.
 * @property {string} id - [Go: string] Checkout session ID.
 * @property {string} url - [Go: string] Checkout session URL.
 */
/**
 * apiDatasetTableGet params
 * @typedef {object} apiDatasetTableGetParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} path - [Go: string] Table file path without scheme.
 */
/**
 * apiDatasetTableGet Request
 * @typedef {object} apiDatasetTableGetReq
 * @property {apiDatasetTableGetParams} params
 */
/**
 * apiDatasetTableGet Response
 * @typedef {object} apiDatasetTableGetResp
 * @property {apiDatasetTableGetRespHeaders} headers
 */
/**
 * apiDatasetTableGet respHeaders
 * @typedef {object} apiDatasetTableGetRespHeaders
 * @property {string} location - [Go: string] Redirect location URL.
 */
/**
 * apiDatasetTableList params
 * @typedef {object} apiDatasetTableListParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetTableList query
 * @typedef {object} apiDatasetTableListQuery
 * @property {string} from_cursor - [Go: string] Pagination cursor.
 * @property {number} limit - [Go: int] Limit results count.
 * @property {string} path - [Go: laketbpathz.Path] Path to list.
 * @property {boolean} recursive - [Go: bool] Whether to list recursively.
 * @property {string} sign_method - [Go: fszsignmethod.SignMethod] Sign method for presigned URLs.
 * @property {boolean} stat - [Go: bool] Whether to include file stats.
 */
/**
 * apiDatasetTableList Request
 * @typedef {object} apiDatasetTableListReq
 * @property {apiDatasetTableListParams} params
 * @property {apiDatasetTableListQuery} query
 */
/**
 * apiDatasetTableList Response
 * @typedef {object} apiDatasetTableListResp
 * @property {apiDatasetTableListRespPayload} payload
 */
/**
 * apiDatasetTableList respPayload
 * @typedef {object} apiDatasetTableListRespPayload
 * @property {Array<apiDatasetTableListRespPayloadFilesElement>} files - Files and tables found.
 * @property {string} next_cursor - [Go: string] Next page pagination cursor.
 */
/**
 * @typedef {object} apiDatasetTableListRespPayloadFilesElement
 * @property {string} path - [Go: laketbpathz.Path] Path of file or table.
 * @property {string} signed_url - [Go: string] Presigned access URL.
 * @property {dszFileStat} stat - [Go: fsz.FileStat] File metadata and stats.
 */
/**
 * apiDatasetUpdatePaymentAutoRenew params
 * @typedef {object} apiDatasetUpdatePaymentAutoRenewParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} solution - [Go: solution.Solution] Solution domain.
 */
/**
 * apiDatasetUpdatePaymentAutoRenew Request
 * @typedef {object} apiDatasetUpdatePaymentAutoRenewReq
 * @property {apiDatasetUpdatePaymentAutoRenewParams} params
 * @property {apiDatasetUpdatePaymentAutoRenewReqPayload} payload
 */
/**
 * apiDatasetUpdatePaymentAutoRenew reqPayload
 * @typedef {object} apiDatasetUpdatePaymentAutoRenewReqPayload
 * @property {boolean} auto_renew - [Go: bool] Auto-renew preference flag.
 */
/**
 * apiDatasetUpdatePaymentAutoRenew Response
 * @typedef {object} apiDatasetUpdatePaymentAutoRenewResp
 */
/**
 * apiDatasetUpdateSubscriptionPlan params
 * @typedef {object} apiDatasetUpdateSubscriptionPlanParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} solution - [Go: solution.Solution] Solution product.
 */
/**
 * apiDatasetUpdateSubscriptionPlan Request
 * @typedef {object} apiDatasetUpdateSubscriptionPlanReq
 * @property {apiDatasetUpdateSubscriptionPlanParams} params
 * @property {apiDatasetUpdateSubscriptionPlanReqPayload} payload
 */
/**
 * apiDatasetUpdateSubscriptionPlan reqPayload
 * @typedef {object} apiDatasetUpdateSubscriptionPlanReqPayload
 * @property {string} plan - [Go: string] Lookup key of new Stripe price.
 */
/**
 * apiDatasetUpdateSubscriptionPlan Response
 * @typedef {object} apiDatasetUpdateSubscriptionPlanResp
 */
/**
 * apiIngestEventRelevanceFashionCatalog params
 * @typedef {object} apiIngestEventRelevanceFashionCatalogParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset that receives the catalog data.
 */
/**
 * apiIngestEventRelevanceFashionCatalog Request
 * @typedef {object} apiIngestEventRelevanceFashionCatalogReq
 * @property {apiIngestEventRelevanceFashionCatalogParams} params
 * @property {apiIngestEventRelevanceFashionCatalogReqPayload} payload
 */
/**
 * apiIngestEventRelevanceFashionCatalog reqPayload
 * @typedef {object} apiIngestEventRelevanceFashionCatalogReqPayload
 * @property {string} id - [Go: string] Catalog entry id.
 * @property {boolean} inactive - [Go: bool] Whether the SKU is inactive.
 * @property {string} product_id - [Go: string] Product identifier.
 * @property {string} sku_ds - [Go: string] SKU description.
 * @property {string} sku_id - [Go: string] SKU identifier.
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * apiIngestEventRelevanceFashionCatalog Response
 * @typedef {object} apiIngestEventRelevanceFashionCatalogResp
 */
/**
 * apiIngestEventRelevanceFashionEvent params
 * @typedef {object} apiIngestEventRelevanceFashionEventParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset that receives the event data.
 */
/**
 * apiIngestEventRelevanceFashionEvent Request
 * @typedef {object} apiIngestEventRelevanceFashionEventReq
 * @property {apiIngestEventRelevanceFashionEventParams} params
 * @property {apiIngestEventRelevanceFashionEventReqPayload} payload
 */
/**
 * apiIngestEventRelevanceFashionEvent reqPayload
 * @typedef {object} apiIngestEventRelevanceFashionEventReqPayload
 * @property {apiIngestEventRelevanceFashionEventReqPayloadAddToCart} add_to_cart - AddToCart event payload. SkuId is required; price must be non-negative.
 * @property {apiIngestEventRelevanceFashionEventReqPayloadClick} click - Click event payload. SkuId is required; price must be non-negative.
 * @property {dszTime} created_at - [Go: time.Time] Timestamp of event creation (required).
 * @property {string} display_id - [Go: string] Optional display identifier.
 * @property {string} id - [Go: string] Unique identifier for the event (required).
 * @property {apiIngestEventRelevanceFashionEventReqPayloadPurchase} purchase - Purchase event payload. OrderId is required and skus must not be empty.
 * @property {apiIngestEventRelevanceFashionEventReqPayloadRecraw} recraw - Recraw event payload representing raw recommendations. RecId, ModelId, and Payload are required.
 * @property {apiIngestEventRelevanceFashionEventReqPayloadRecshow} recshow - Recshow event payload representing displayed recommendations. RecId and Payload are required.
 * @property {apiIngestEventRelevanceFashionEventReqPayloadRemoveFromCart} remove_from_cart - RemoveFromCart event payload. SkuId is required; price must be non-negative.
 * @property {apiIngestEventRelevanceFashionEventReqPayloadSearch} search - Search event payload. Text is required.
 * @property {string} session_id - [Go: string] Identifier of the user session (required).
 * @property {string} store_id - [Go: string] Identifier of the store (required).
 * @property {string} user_id - [Go: string] Optional user identifier.
 */
/**
 * AddToCart event payload. SkuId is required; price must be non-negative.
 * @typedef {object} apiIngestEventRelevanceFashionEventReqPayloadAddToCart
 * @property {number} price - [Go: float64] Price of the added SKU (non-negative).
 * @property {string} sku_id - [Go: string] SKU identifier (required).
 */
/**
 * Click event payload. SkuId is required; price must be non-negative.
 * @typedef {object} apiIngestEventRelevanceFashionEventReqPayloadClick
 * @property {number} price - [Go: float64] Price of the clicked SKU (non-negative).
 * @property {string} sku_id - [Go: string] SKU identifier (required).
 */
/**
 * Purchase event payload. OrderId is required and skus must not be empty.
 * @typedef {object} apiIngestEventRelevanceFashionEventReqPayloadPurchase
 * @property {string} order_id - [Go: string] Order identifier (required).
 * @property {Array<apiIngestEventRelevanceFashionEventReqPayloadPurchaseSkusElement>} skus - List of purchased SKUs (must not be empty).
 */
/**
 * PurchaseSku represents an individual item in a purchase. SkuId is required, unit_price must be non-negative, and qtty must be greater than 0.
 * @typedef {object} apiIngestEventRelevanceFashionEventReqPayloadPurchaseSkusElement
 * @property {number} qtty - [Go: int64] Quantity of the purchased item (must be greater than 0).
 * @property {string} sku_id - [Go: string] SKU identifier (required).
 * @property {number} unit_price - [Go: float64] Unit price of the item (non-negative).
 */
/**
 * Recraw event payload representing raw recommendations. RecId, ModelId, and Payload are required.
 * @typedef {object} apiIngestEventRelevanceFashionEventReqPayloadRecraw
 * @property {string} model_id - [Go: string] Model identifier (required).
 * @property {string} model_version - [Go: string] Model version string.
 * @property {string} payload - [Go: string] Raw recommendation payload (required).
 * @property {string} rec_id - [Go: string] Recommendation identifier (required).
 */
/**
 * Recshow event payload representing displayed recommendations. RecId and Payload are required.
 * @typedef {object} apiIngestEventRelevanceFashionEventReqPayloadRecshow
 * @property {string} model_id - [Go: string] Model identifier.
 * @property {string} model_version - [Go: string] Model version string.
 * @property {string} payload - [Go: string] Displayed recommendation payload (required).
 * @property {string} rec_id - [Go: string] Recommendation identifier (required).
 */
/**
 * RemoveFromCart event payload. SkuId is required; price must be non-negative.
 * @typedef {object} apiIngestEventRelevanceFashionEventReqPayloadRemoveFromCart
 * @property {number} price - [Go: float64] Price of the removed SKU (non-negative).
 * @property {string} sku_id - [Go: string] SKU identifier (required).
 */
/**
 * Search event payload. Text is required.
 * @typedef {object} apiIngestEventRelevanceFashionEventReqPayloadSearch
 * @property {string} text - [Go: string] Search query text (required).
 */
/**
 * apiIngestEventRelevanceFashionEvent Response
 * @typedef {object} apiIngestEventRelevanceFashionEventResp
 */
/**
 * apiIngestGetUrl params
 * @typedef {object} apiIngestGetUrlParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
 */
/**
 * apiIngestGetUrl Request
 * @typedef {object} apiIngestGetUrlReq
 * @property {apiIngestGetUrlParams} params
 * @property {apiIngestGetUrlReqPayload} payload
 */
/**
 * apiIngestGetUrl reqPayload
 * @typedef {object} apiIngestGetUrlReqPayload
 * @property {number} amount - [Go: int] Number of presigned upload URLs to generate.
 * @property {Record<apiIngestGetUrlReqPayloadPartitionsKey, apiIngestGetUrlReqPayloadPartitionsValue>} partitions - Partition key/value pairs that select the table partition the files are ingested into.
 * @property {string} table - [Go: laketbnamez.TableName] Name of the table, inside the dataset, that receives the uploaded files.
 */
/**
 * [Go: string]
 * @typedef {string} apiIngestGetUrlReqPayloadPartitionsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiIngestGetUrlReqPayloadPartitionsValue
 */
/**
 * apiIngestGetUrl Response
 * @typedef {object} apiIngestGetUrlResp
 * @property {apiIngestGetUrlRespPayload} payload
 */
/**
 * apiIngestGetUrl respPayload
 * @typedef {object} apiIngestGetUrlRespPayload
 * @property {string} ingest_id - [Go: string] Ingestion token that identifies this ingestion and ties the uploaded files together.
 * @property {Array<apiIngestGetUrlRespPayloadUploadsElement>} uploads - Presigned PUT URLs, one per requested file; upload each file to its URL.
 */
/**
 * [Go: string]
 * @typedef {string} apiIngestGetUrlRespPayloadUploadsElement
 */
/**
 * apiIngestLastBatchSummary params
 * @typedef {object} apiIngestLastBatchSummaryParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
 */
/**
 * apiIngestLastBatchSummary query
 * @typedef {object} apiIngestLastBatchSummaryQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID associated with the ingestion.
 * @property {string} table - [Go: laketbnamez.TableName] Name of the table inside the dataset.
 */
/**
 * apiIngestLastBatchSummary Request
 * @typedef {object} apiIngestLastBatchSummaryReq
 * @property {apiIngestLastBatchSummaryParams} params
 * @property {apiIngestLastBatchSummaryQuery} query
 */
/**
 * apiIngestLastBatchSummary Response
 * @typedef {object} apiIngestLastBatchSummaryResp
 * @property {apiIngestLastBatchSummaryRespPayload} payload
 */
/**
 * apiIngestLastBatchSummary respPayload
 * @typedef {object} apiIngestLastBatchSummaryRespPayload
 * @property {Array<apiIngestLastBatchSummaryRespPayloadColumnSummariesElement>} column_summaries - Summaries of distinct and null counts per column.
 * @property {string} ingested_at - [Go: string] Timestamp when the batch was successfully ingested.
 * @property {number} row_count - [Go: int] Total number of successfully ingested rows.
 * @property {string} store_id - [Go: storeid.StoreId] Store ID associated with the ingestion.
 */
/**
 * Summary of distinct and null counts for a single column.
 * @typedef {object} apiIngestLastBatchSummaryRespPayloadColumnSummariesElement
 * @property {string} column_name - [Go: string] Name of the column.
 * @property {number} distinct_count - [Go: int] Number of distinct values in the column.
 * @property {number} null_count - [Go: int] Number of null values in the column.
 */
/**
 * apiIngestStreamRelevanceFashionCatalog params
 * @typedef {object} apiIngestStreamRelevanceFashionCatalogParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset that receives the stream data.
 */
/**
 * apiIngestStreamRelevanceFashionCatalog Request
 * @typedef {object} apiIngestStreamRelevanceFashionCatalogReq
 * @property {apiIngestStreamRelevanceFashionCatalogParams} params
 * @property {apiIngestStreamRelevanceFashionCatalogReqPayload} payload
 */
/**
 * apiIngestStreamRelevanceFashionCatalog reqPayload
 * @typedef {object} apiIngestStreamRelevanceFashionCatalogReqPayload
 * @property {Array<apiIngestStreamRelevanceFashionCatalogReqPayloadDataElement>} data - Catalog items to ingest.
 */
/**
 * @typedef {object} apiIngestStreamRelevanceFashionCatalogReqPayloadDataElement
 * @property {string} id - [Go: string] Catalog entry id.
 * @property {boolean} inactive - [Go: bool] Whether the SKU is inactive.
 * @property {string} product_id - [Go: string] Product identifier.
 * @property {string} sku_ds - [Go: string] SKU description.
 * @property {string} sku_id - [Go: string] SKU identifier.
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * apiIngestStreamRelevanceFashionCatalog Response
 * @typedef {object} apiIngestStreamRelevanceFashionCatalogResp
 * @property {apiIngestStreamRelevanceFashionCatalogRespPayload} payload
 */
/**
 * apiIngestStreamRelevanceFashionCatalog respPayload
 * @typedef {object} apiIngestStreamRelevanceFashionCatalogRespPayload
 * @property {number} count - [Go: int] Number of ingested catalog items.
 */
/**
 * apiIngestStreamRelevanceFashionEvent params
 * @typedef {object} apiIngestStreamRelevanceFashionEventParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset that receives the stream data.
 */
/**
 * apiIngestStreamRelevanceFashionEvent Request
 * @typedef {object} apiIngestStreamRelevanceFashionEventReq
 * @property {apiIngestStreamRelevanceFashionEventParams} params
 * @property {apiIngestStreamRelevanceFashionEventReqPayload} payload
 */
/**
 * apiIngestStreamRelevanceFashionEvent reqPayload
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayload
 * @property {Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElement>} data - Telemetry events to ingest.
 */
/**
 * Event represents an interaction in the Relevance Fashion domain. ID, StoreId, SessionId, and CreatedAt are required. Exactly one payload (Click, AddToCart, RemoveFromCart, Search, Purchase, Recraw, Recshow) must be set. Read-only fields like dataset and ingested_at are set by the system.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElement
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementAddToCart} add_to_cart - AddToCart event payload. Mutually exclusive with other payloads.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementClick} click - Click event payload. Mutually exclusive with other payloads.
 * @property {dszTime} created_at - [Go: time.Time] Timestamp of event creation (required).
 * @property {string} display_id - [Go: string] Optional display identifier.
 * @property {string} id - [Go: string] Unique identifier for the event (required).
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchase} purchase - Purchase event payload. Mutually exclusive with other payloads.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecraw} recraw - Recraw event payload. Mutually exclusive with other payloads.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecshow} recshow - Recshow event payload. Mutually exclusive with other payloads.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart} remove_from_cart - RemoveFromCart event payload. Mutually exclusive with other payloads.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementSearch} search - Search event payload. Mutually exclusive with other payloads.
 * @property {string} session_id - [Go: string] Identifier of the user session (required).
 * @property {string} store_id - [Go: string] Identifier of the store (required).
 * @property {string} user_id - [Go: string] Optional user identifier.
 */
/**
 * AddToCart event payload. Mutually exclusive with other payloads.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementAddToCart
 * @property {number} price - [Go: float64] Price of the added SKU (non-negative).
 * @property {string} sku_id - [Go: string] SKU identifier (required).
 */
/**
 * Click event payload. Mutually exclusive with other payloads.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementClick
 * @property {number} price - [Go: float64] Price of the clicked SKU (non-negative).
 * @property {string} sku_id - [Go: string] SKU identifier (required).
 */
/**
 * Purchase event payload. Mutually exclusive with other payloads.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchase
 * @property {string} order_id - [Go: string] Order identifier (required).
 * @property {Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement>} skus - List of purchased SKUs (must not be empty).
 */
/**
 * PurchaseSku represents an individual item in a purchase. SkuId is required, unit_price must be non-negative, and qtty must be greater than 0.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement
 * @property {number} qtty - [Go: int64] Quantity of the purchased item (must be greater than 0).
 * @property {string} sku_id - [Go: string] SKU identifier (required).
 * @property {number} unit_price - [Go: float64] Unit price of the item (non-negative).
 */
/**
 * Recraw event payload. Mutually exclusive with other payloads.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecraw
 * @property {string} model_id - [Go: string] Model identifier (required).
 * @property {string} model_version - [Go: string] Model version string.
 * @property {string} payload - [Go: string] Raw recommendation payload (required).
 * @property {string} rec_id - [Go: string] Recommendation identifier (required).
 */
/**
 * Recshow event payload. Mutually exclusive with other payloads.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecshow
 * @property {string} model_id - [Go: string] Model identifier.
 * @property {string} model_version - [Go: string] Model version string.
 * @property {string} payload - [Go: string] Displayed recommendation payload (required).
 * @property {string} rec_id - [Go: string] Recommendation identifier (required).
 */
/**
 * RemoveFromCart event payload. Mutually exclusive with other payloads.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart
 * @property {number} price - [Go: float64] Price of the removed SKU (non-negative).
 * @property {string} sku_id - [Go: string] SKU identifier (required).
 */
/**
 * Search event payload. Mutually exclusive with other payloads.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementSearch
 * @property {string} text - [Go: string] Search query text (required).
 */
/**
 * apiIngestStreamRelevanceFashionEvent Response
 * @typedef {object} apiIngestStreamRelevanceFashionEventResp
 * @property {apiIngestStreamRelevanceFashionEventRespPayload} payload
 */
/**
 * apiIngestStreamRelevanceFashionEvent respPayload
 * @typedef {object} apiIngestStreamRelevanceFashionEventRespPayload
 * @property {number} count - [Go: int] Number of ingested telemetry events.
 */
/**
 * apiPipeGet params
 * @typedef {object} apiPipeGetParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} id - [Go: string] Pipeline id.
 */
/**
 * apiPipeGet Request
 * @typedef {object} apiPipeGetReq
 * @property {apiPipeGetParams} params
 */
/**
 * apiPipeGet Response
 * @typedef {object} apiPipeGetResp
 * @property {apiPipeGetRespPayload} payload
 */
/**
 * apiPipeGet respPayload
 * @typedef {object} apiPipeGetRespPayload
 * @property {apiPipeGetRespPayloadPipeline} pipeline
 */
/**
 * @typedef {object} apiPipeGetRespPayloadPipeline
 * @property {string} concurrent_id - [Go: string] Key identifying runs that cannot overlap.
 * @property {string} dataset - [Go: string] Dataset identifier.
 * @property {string} id - [Go: string] Pipeline id.
 * @property {string} name - [Go: string] Pipeline name.
 * @property {string} solution_domain - [Go: solutiondomain.SolutionDomain] Solution domain of the pipeline.
 * @property {Array<apiPipeGetRespPayloadPipelineStatesElement>} states - Pipeline states, one per status change.
 */
/**
 * @typedef {object} apiPipeGetRespPayloadPipelineStatesElement
 * @property {string} created_at - [Go: string] State creation time.
 * @property {Record<apiPipeGetRespPayloadPipelineStatesElementParamsKey, apiPipeGetRespPayloadPipelineStatesElementParamsValue>} params - Params of the run at this state.
 * @property {string} status - [Go: string] State status.
 */
/**
 * [Go: string]
 * @typedef {string} apiPipeGetRespPayloadPipelineStatesElementParamsKey
 */
/**
 * [Go: any]
 * @typedef {any} apiPipeGetRespPayloadPipelineStatesElementParamsValue
 */
/**
 * apiPipeList params
 * @typedef {object} apiPipeListParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiPipeList query
 * @typedef {object} apiPipeListQuery
 * @property {string} cursor - [Go: string] Cursor to fetch the next page.
 * @property {number} limit - [Go: int] Maximum number of results.
 * @property {string} name - [Go: string] Filter by pipeline name.
 * @property {string} solution_domain - [Go: solutiondomain.SolutionDomain] Filter by solution domain.
 * @property {string} status - [Go: string] Filter by pipeline status.
 */
/**
 * apiPipeList Request
 * @typedef {object} apiPipeListReq
 * @property {apiPipeListParams} params
 * @property {apiPipeListQuery} query
 */
/**
 * apiPipeList Response
 * @typedef {object} apiPipeListResp
 * @property {apiPipeListRespPayload} payload
 */
/**
 * apiPipeList respPayload
 * @typedef {object} apiPipeListRespPayload
 * @property {string} cursor - [Go: string] Cursor for the next page.
 * @property {Array<apiPipeListRespPayloadPipelinesElement>} pipelines - List of pipelines.
 */
/**
 * @typedef {object} apiPipeListRespPayloadPipelinesElement
 * @property {string} concurrent_id - [Go: string] Key identifying runs that cannot overlap.
 * @property {string} dataset - [Go: string] Dataset identifier.
 * @property {string} id - [Go: string] Pipeline id.
 * @property {string} name - [Go: string] Pipeline name.
 * @property {string} solution_domain - [Go: solutiondomain.SolutionDomain] Solution domain of the pipeline.
 * @property {Array<apiPipeListRespPayloadPipelinesElementStatesElement>} states - Pipeline states, one per status change.
 */
/**
 * @typedef {object} apiPipeListRespPayloadPipelinesElementStatesElement
 * @property {string} created_at - [Go: string] State creation time.
 * @property {Record<apiPipeListRespPayloadPipelinesElementStatesElementParamsKey, apiPipeListRespPayloadPipelinesElementStatesElementParamsValue>} params - Params of the run at this state.
 * @property {string} status - [Go: string] State status.
 */
/**
 * [Go: string]
 * @typedef {string} apiPipeListRespPayloadPipelinesElementStatesElementParamsKey
 */
/**
 * [Go: any]
 * @typedef {any} apiPipeListRespPayloadPipelinesElementStatesElementParamsValue
 */
/**
 * apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMain params
 * @typedef {object} apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMain Request
 * @typedef {object} apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq
 * @property {apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainParams} params
 */
/**
 * apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMain Response
 * @typedef {object} apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainResp
 */
/**
 * apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMain params
 * @typedef {object} apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMain Request
 * @typedef {object} apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq
 * @property {apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainParams} params
 */
/**
 * apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMain Response
 * @typedef {object} apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp
 */
/**
 * apiPipeSchedulerList params
 * @typedef {object} apiPipeSchedulerListParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiPipeSchedulerList Request
 * @typedef {object} apiPipeSchedulerListReq
 * @property {apiPipeSchedulerListParams} params
 */
/**
 * apiPipeSchedulerList Response
 * @typedef {object} apiPipeSchedulerListResp
 * @property {apiPipeSchedulerListRespPayload} payload
 */
/**
 * apiPipeSchedulerList respPayload
 * @typedef {object} apiPipeSchedulerListRespPayload
 * @property {Array<apiPipeSchedulerListRespPayloadSchedulersElement>} schedulers - Schedulers configured for the dataset.
 */
/**
 * @typedef {object} apiPipeSchedulerListRespPayloadSchedulersElement
 * @property {boolean} active - [Go: bool] Whether the scheduler is active.
 * @property {string} dataset - [Go: string] Dataset identifier.
 * @property {Record<apiPipeSchedulerListRespPayloadSchedulersElementParamsKey, apiPipeSchedulerListRespPayloadSchedulersElementParamsValue>} params - Parameters configured for the scheduler.
 * @property {string} pipename - [Go: string] Pipeline name.
 * @property {string} solution_domain - [Go: solutiondomain.SolutionDomain] Solution domain of the pipeline.
 */
/**
 * [Go: string]
 * @typedef {string} apiPipeSchedulerListRespPayloadSchedulersElementParamsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiPipeSchedulerListRespPayloadSchedulersElementParamsValue
 */
/**
 * apiPipeStartRelevanceFashionRelevanceFashionBatchIngest params
 * @typedef {object} apiPipeStartRelevanceFashionRelevanceFashionBatchIngestParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiPipeStartRelevanceFashionRelevanceFashionBatchIngest Request
 * @typedef {object} apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq
 * @property {apiPipeStartRelevanceFashionRelevanceFashionBatchIngestParams} params
 * @property {apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReqPayload} payload
 */
/**
 * apiPipeStartRelevanceFashionRelevanceFashionBatchIngest reqPayload
 * @typedef {object} apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReqPayload
 * @property {string} ingest_id - [Go: string] Batch ingestion id.
 * @property {string} table - [Go: laketbnamez.TableName] Table that received the batch.
 */
/**
 * apiPipeStartRelevanceFashionRelevanceFashionBatchIngest Response
 * @typedef {object} apiPipeStartRelevanceFashionRelevanceFashionBatchIngestResp
 * @property {apiPipeStartRelevanceFashionRelevanceFashionBatchIngestRespPayload} payload
 */
/**
 * apiPipeStartRelevanceFashionRelevanceFashionBatchIngest respPayload
 * @typedef {object} apiPipeStartRelevanceFashionRelevanceFashionBatchIngestRespPayload
 * @property {string} id - [Go: string] Pipeline run identifier.
 */
/**
 * apiPipeStartRelevanceFashionRelevanceFashionMain params
 * @typedef {object} apiPipeStartRelevanceFashionRelevanceFashionMainParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiPipeStartRelevanceFashionRelevanceFashionMain Request
 * @typedef {object} apiPipeStartRelevanceFashionRelevanceFashionMainReq
 * @property {apiPipeStartRelevanceFashionRelevanceFashionMainParams} params
 */
/**
 * apiPipeStartRelevanceFashionRelevanceFashionMain Response
 * @typedef {object} apiPipeStartRelevanceFashionRelevanceFashionMainResp
 * @property {apiPipeStartRelevanceFashionRelevanceFashionMainRespPayload} payload
 */
/**
 * apiPipeStartRelevanceFashionRelevanceFashionMain respPayload
 * @typedef {object} apiPipeStartRelevanceFashionRelevanceFashionMainRespPayload
 * @property {string} id - [Go: string] Pipeline run identifier.
 */
/**
 * apiSampleFraction params
 * @typedef {object} apiSampleFractionParams
 * @property {number} denominator - [Go: float64] Fraction Denominator
 * @property {number} numerator - [Go: float64] Fraction Numerator
 */
/**
 * apiSampleFraction query
 * @typedef {object} apiSampleFractionQuery
 * @property {number} precision - [Go: int] Fraction max precision
 * @property {apiSampleFractionQuerySmsg} smsg
 */
/**
 * @typedef {object} apiSampleFractionQuerySmsg
 * @property {string} message - [Go: string] message string
 */
/**
 * apiSampleFraction Request
 * @typedef {object} apiSampleFractionReq
 * @property {apiSampleFractionParams} params
 * @property {apiSampleFractionQuery} query
 * @property {apiSampleFractionReqHeaders} headers
 * @property {apiSampleFractionReqPayload} payload
 */
/**
 * apiSampleFraction reqHeaders
 * @typedef {object} apiSampleFractionReqHeaders
 * @property {string} x_i6_trace_id - [Go: string] Sample of Trace Id
 */
/**
 * apiSampleFraction reqPayload
 * @typedef {object} apiSampleFractionReqPayload
 * @property {Array<apiSampleFractionReqPayloadMessagesElement>} messages
 * @property {string} reason - [Go: string] Sample reason of this fraction
 */
/**
 * message
 * @typedef {object} apiSampleFractionReqPayloadMessagesElement
 * @property {string} message - [Go: string] message string
 */
/**
 * apiSampleFraction Response
 * @typedef {object} apiSampleFractionResp
 * @property {apiSampleFractionRespHeaders} headers
 * @property {apiSampleFractionRespPayload} payload
 */
/**
 * apiSampleFraction respHeaders
 * @typedef {object} apiSampleFractionRespHeaders
 * @property {apiSampleFractionRespHeadersXI6Smsg} x_i6_smsg
 * @property {string} x_i6_trace_message - [Go: string] Sample of any trace message
 */
/**
 * @typedef {object} apiSampleFractionRespHeadersXI6Smsg
 * @property {string} message - [Go: string] message string
 */
/**
 * apiSampleFraction respPayload
 * @typedef {object} apiSampleFractionRespPayload
 * @property {string} display - [Go: string] Human Fraction Representation
 * @property {Array<apiSampleFractionRespPayloadMessagesElement>} messages - Output Messages
 * @property {string} result - [Go: string] Fraction Result
 */
/**
 * [Go: string]
 * @typedef {string} apiSampleFractionRespPayloadMessagesElement
 */
/**
 * apiTfModelMetadata params
 * @typedef {object} apiTfModelMetadataParams
 * @property {string} model_name - [Go: string] Model name.
 * @property {string} version - [Go: string] Model version.
 */
/**
 * apiTfModelMetadata Request
 * @typedef {object} apiTfModelMetadataReq
 * @property {apiTfModelMetadataParams} params
 */
/**
 * apiTfModelMetadata Response
 * @typedef {object} apiTfModelMetadataResp
 * @property {apiTfModelMetadataRespPayload} payload
 */
/**
 * apiTfModelMetadata respPayload
 * @typedef {object} apiTfModelMetadataRespPayload
 * @property {Array<apiTfModelMetadataRespPayloadInputsElement>} inputs - Model input tensors.
 * @property {Array<apiTfModelMetadataRespPayloadOutputsElement>} outputs - Model output tensors.
 */
/**
 * TensorDetail describes an input or output tensor of a model.
 * @typedef {object} apiTfModelMetadataRespPayloadInputsElement
 * @property {string} dtype - [Go: string] Tensor data type.
 * @property {number} index - [Go: int] Tensor index.
 * @property {string} name - [Go: string] Tensor name.
 * @property {Array<apiTfModelMetadataRespPayloadInputsElementShapeElement>} shape - Tensor dimensions.
 */
/**
 * [Go: int]
 * @typedef {number} apiTfModelMetadataRespPayloadInputsElementShapeElement
 */
/**
 * TensorDetail describes an input or output tensor of a model.
 * @typedef {object} apiTfModelMetadataRespPayloadOutputsElement
 * @property {string} dtype - [Go: string] Tensor data type.
 * @property {number} index - [Go: int] Tensor index.
 * @property {string} name - [Go: string] Tensor name.
 * @property {Array<apiTfModelMetadataRespPayloadOutputsElementShapeElement>} shape - Tensor dimensions.
 */
/**
 * [Go: int]
 * @typedef {number} apiTfModelMetadataRespPayloadOutputsElementShapeElement
 */
/**
 * apiTfModelPredict params
 * @typedef {object} apiTfModelPredictParams
 * @property {string} dataset - [Go: string] Dataset identifier.
 * @property {string} model_name - [Go: string] Model name.
 * @property {string} version - [Go: string] Model version.
 */
/**
 * apiTfModelPredict Request
 * @typedef {object} apiTfModelPredictReq
 * @property {apiTfModelPredictParams} params
 * @property {apiTfModelPredictReqPayload} payload
 */
/**
 * apiTfModelPredict reqPayload
 * @typedef {object} apiTfModelPredictReqPayload
 * @property {string} inputs - [Go: string] Model inputs.
 * @property {Record<apiTfModelPredictReqPayloadModelPartitionsKey, apiTfModelPredictReqPayloadModelPartitionsValue>} model_partitions - Model partition key/value pairs.
 */
/**
 * [Go: string]
 * @typedef {string} apiTfModelPredictReqPayloadModelPartitionsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiTfModelPredictReqPayloadModelPartitionsValue
 */
/**
 * apiTfModelPredict Response
 * @typedef {object} apiTfModelPredictResp
 * @property {apiTfModelPredictRespPayload} payload
 */
/**
 * apiTfModelPredict respPayload
 * @typedef {object} apiTfModelPredictRespPayload
 * @property {string} outputs - [Go: string] Model outputs.
 */
/**
 * apiUserAuthDeviceCode Request
 * @typedef {object} apiUserAuthDeviceCodeReq
 * @property {apiUserAuthDeviceCodeReqPayload} payload
 */
/**
 * apiUserAuthDeviceCode reqPayload
 * @typedef {object} apiUserAuthDeviceCodeReqPayload
 * @property {string} app - [Go: string] CLI client identifier requesting device authorization.
 */
/**
 * apiUserAuthDeviceCode Response
 * @typedef {object} apiUserAuthDeviceCodeResp
 * @property {apiUserAuthDeviceCodeRespPayload} payload
 */
/**
 * apiUserAuthDeviceCode respPayload
 * @typedef {object} apiUserAuthDeviceCodeRespPayload
 * @property {string} device_code - [Go: string] High-entropy internal device verification code for polling.
 * @property {number} expires_in_sec - [Go: int64] Lifetime of device and user codes in seconds.
 * @property {number} interval_sec - [Go: int] Minimum polling interval in seconds.
 * @property {string} user_code - [Go: string] Human-friendly verification code displayed to the user.
 * @property {string} verification_uri - [Go: string] Base browser verification URL.
 * @property {string} verification_uri_complete - [Go: string] Pre-filled browser verification URL including the user_code.
 */
/**
 * apiUserAuthDeviceToken Request
 * @typedef {object} apiUserAuthDeviceTokenReq
 * @property {apiUserAuthDeviceTokenReqPayload} payload
 */
/**
 * apiUserAuthDeviceToken reqPayload
 * @typedef {object} apiUserAuthDeviceTokenReqPayload
 * @property {string} device_code - [Go: string] Secret device code returned by /auth/device/code.
 */
/**
 * apiUserAuthDeviceToken Response
 * @typedef {object} apiUserAuthDeviceTokenResp
 * @property {apiUserAuthDeviceTokenRespPayload} payload
 */
/**
 * apiUserAuthDeviceToken respPayload
 * @typedef {object} apiUserAuthDeviceTokenRespPayload
 * @property {number} expires_at - [Go: int64] Access token expiration epoch millis.
 * @property {number} refresh_token_expires_at - [Go: int64] User refresh token expiration epoch millis (30 days).
 * @property {string} status - [Go: string] Status of the device code: pending | authorized | denied | expired.
 * @property {string} user_access_token - [Go: string] Signed user access token JWT (when authorized).
 * @property {string} user_id - [Go: string] Authenticated user UUID.
 * @property {string} user_refresh_token - [Go: string] Opaque user refresh token session (when authorized).
 */
/**
 * apiUserAuthExchange Request
 * @typedef {object} apiUserAuthExchangeReq
 * @property {apiUserAuthExchangeReqPayload} payload
 */
/**
 * apiUserAuthExchange reqPayload
 * @typedef {object} apiUserAuthExchangeReqPayload
 * @property {string} code - [Go: string] Authorization code issued by OAuth identity provider callback.
 * @property {string} code_verifier - [Go: string] PKCE code_verifier corresponding to the original code_challenge.
 * @property {string} ext - [Go: string] Optional extension parameter.
 */
/**
 * apiUserAuthExchange Response
 * @typedef {object} apiUserAuthExchangeResp
 * @property {apiUserAuthExchangeRespPayload} payload
 */
/**
 * apiUserAuthExchange respPayload
 * @typedef {object} apiUserAuthExchangeRespPayload
 * @property {number} expires_at - [Go: int64] Access token expiration epoch millis.
 * @property {number} refresh_token_expires_at - [Go: int64] User refresh token expiration epoch millis.
 * @property {string} user_access_token - [Go: string] Signed user access token JWT.
 * @property {string} user_id - [Go: string] Authenticated user UUID.
 * @property {string} user_refresh_token - [Go: string] Opaque user refresh token with new secret.
 */
/**
 * apiUserAuthGoogle Request
 * @typedef {object} apiUserAuthGoogleReq
 * @property {apiUserAuthGoogleReqPayload} payload
 */
/**
 * apiUserAuthGoogle reqPayload
 * @typedef {object} apiUserAuthGoogleReqPayload
 * @property {string} app - [Go: string] Optional client application identifier.
 * @property {string} code_challenge - [Go: string] PKCE code_challenge for authorization flow.
 * @property {string} id_token - [Go: string] Google OpenID Connect ID token credential string.
 */
/**
 * apiUserAuthGoogle Response
 * @typedef {object} apiUserAuthGoogleResp
 * @property {apiUserAuthGoogleRespPayload} payload
 */
/**
 * apiUserAuthGoogle respPayload
 * @typedef {object} apiUserAuthGoogleRespPayload
 * @property {string} code - [Go: string] Authorization code to be exchanged for tokens.
 */
/**
 * apiUserAuthLogout Request
 * @typedef {object} apiUserAuthLogoutReq
 * @property {apiUserAuthLogoutReqPayload} payload
 */
/**
 * apiUserAuthLogout reqPayload
 * @typedef {object} apiUserAuthLogoutReqPayload
 * @property {string} refresh_token - [Go: string] Human user refresh token to revoke.
 */
/**
 * apiUserAuthLogout Response
 * @typedef {object} apiUserAuthLogoutResp
 * @property {apiUserAuthLogoutRespPayload} payload
 */
/**
 * apiUserAuthLogout respPayload
 * @typedef {object} apiUserAuthLogoutRespPayload
 * @property {boolean} success - [Go: bool] Confirmation flag that refresh token was successfully revoked.
 */
/**
 * apiUserAuthMe Request
 * @typedef {object} apiUserAuthMeReq
 * @property {apiUserAuthMeReqHeaders} headers
 */
/**
 * apiUserAuthMe reqHeaders
 * @typedef {object} apiUserAuthMeReqHeaders
 * @property {string} authorization - [Go: string] User Bearer JWT access token.
 */
/**
 * apiUserAuthMe Response
 * @typedef {object} apiUserAuthMeResp
 * @property {apiUserAuthMeRespPayload} payload
 */
/**
 * apiUserAuthMe respPayload
 * @typedef {object} apiUserAuthMeRespPayload
 * @property {number} created_at - [Go: int64] Account creation timestamp in epoch milliseconds.
 * @property {string} email_redacted - [Go: string] Redacted email address for display.
 * @property {Array<apiUserAuthMeRespPayloadProvidersElement>} providers - List of linked identity providers.
 * @property {string} user_id - [Go: string] User unique identifier.
 */
/**
 * [Go: string]
 * @typedef {string} apiUserAuthMeRespPayloadProvidersElement
 */
/**
 * apiUserAuthPasswordReset Request
 * @typedef {object} apiUserAuthPasswordResetReq
 * @property {apiUserAuthPasswordResetReqPayload} payload
 */
/**
 * apiUserAuthPasswordReset reqPayload
 * @typedef {object} apiUserAuthPasswordResetReqPayload
 * @property {string} email - [Go: string] Account email address requesting password reset.
 */
/**
 * apiUserAuthPasswordReset Response
 * @typedef {object} apiUserAuthPasswordResetResp
 * @property {apiUserAuthPasswordResetRespPayload} payload
 */
/**
 * apiUserAuthPasswordReset respPayload
 * @typedef {object} apiUserAuthPasswordResetRespPayload
 * @property {string} email - [Go: string] Target account email address.
 * @property {string} status - [Go: string] Status of password reset request: password_reset_email_sent.
 */
/**
 * apiUserAuthPasswordSignin Request
 * @typedef {object} apiUserAuthPasswordSigninReq
 * @property {apiUserAuthPasswordSigninReqPayload} payload
 */
/**
 * apiUserAuthPasswordSignin reqPayload
 * @typedef {object} apiUserAuthPasswordSigninReqPayload
 * @property {string} app - [Go: string] Optional client application identifier.
 * @property {string} code_challenge - [Go: string] PKCE code_challenge for authorization flow.
 * @property {string} email - [Go: string] Account email address.
 * @property {string} password - [Go: string] Account plaintext password.
 */
/**
 * apiUserAuthPasswordSignin Response
 * @typedef {object} apiUserAuthPasswordSigninResp
 * @property {apiUserAuthPasswordSigninRespPayload} payload
 */
/**
 * apiUserAuthPasswordSignin respPayload
 * @typedef {object} apiUserAuthPasswordSigninRespPayload
 * @property {string} code - [Go: string] Authorization code to be exchanged for tokens.
 */
/**
 * apiUserAuthPasswordSignup Request
 * @typedef {object} apiUserAuthPasswordSignupReq
 * @property {apiUserAuthPasswordSignupReqPayload} payload
 */
/**
 * apiUserAuthPasswordSignup reqPayload
 * @typedef {object} apiUserAuthPasswordSignupReqPayload
 * @property {string} app - [Go: string] Optional client application identifier.
 * @property {string} code_challenge - [Go: string] Optional PKCE code_challenge.
 * @property {string} email - [Go: string] Desired account email address.
 * @property {string} password - [Go: string] Desired account plaintext password.
 */
/**
 * apiUserAuthPasswordSignup Response
 * @typedef {object} apiUserAuthPasswordSignupResp
 * @property {apiUserAuthPasswordSignupRespPayload} payload
 */
/**
 * apiUserAuthPasswordSignup respPayload
 * @typedef {object} apiUserAuthPasswordSignupRespPayload
 * @property {string} email - [Go: string] Target account email address.
 * @property {string} status - [Go: string] Status of user registration: verification_email_sent.
 */
/**
 * apiUserAuthRefresh Request
 * @typedef {object} apiUserAuthRefreshReq
 * @property {apiUserAuthRefreshReqPayload} payload
 */
/**
 * apiUserAuthRefresh reqPayload
 * @typedef {object} apiUserAuthRefreshReqPayload
 * @property {string} refresh_token - [Go: string] Opaque user refresh token in format <jti>.<secret>.
 */
/**
 * apiUserAuthRefresh Response
 * @typedef {object} apiUserAuthRefreshResp
 * @property {apiUserAuthRefreshRespPayload} payload
 */
/**
 * apiUserAuthRefresh respPayload
 * @typedef {object} apiUserAuthRefreshRespPayload
 * @property {number} expires_at - [Go: int64] Access token expiration epoch millis (1 hour).
 * @property {number} refresh_token_expires_at - [Go: int64] User refresh token expiration epoch millis (30 days).
 * @property {string} user_access_token - [Go: string] Fresh signed user access token JWT.
 * @property {string} user_id - [Go: string] Authenticated user UUID.
 * @property {string} user_refresh_token - [Go: string] Rotated opaque user refresh token with new secret.
 */
/**
 * apiUserConfSettings Response
 * @typedef {object} apiUserConfSettingsResp
 * @property {apiUserConfSettingsRespPayload} payload
 */
/**
 * apiUserConfSettings respPayload
 * @typedef {object} apiUserConfSettingsRespPayload
 * @property {number} dataset_access_token_ttl_seconds - [Go: int64] Time-to-live for dataset access tokens in seconds.
 * @property {number} device_code_ttl_seconds - [Go: int64] Time-to-live for RFC 8628 device codes in seconds.
 * @property {number} refresh_token_max_idle_seconds - [Go: int64] Maximum idle duration for refresh tokens in seconds before expiration.
 * @property {number} signed_request_max_ttl_seconds - [Go: int64] Maximum allowed future expiration for Ed25519 request signatures in seconds.
 * @property {number} user_access_token_ttl_seconds - [Go: int64] Time-to-live for human user access tokens in seconds.
 */
/**
 * apiUserDatasetTokenAccessAttenuate Request
 * @typedef {object} apiUserDatasetTokenAccessAttenuateReq
 * @property {apiUserDatasetTokenAccessAttenuateReqHeaders} headers
 * @property {apiUserDatasetTokenAccessAttenuateReqPayload} payload
 */
/**
 * apiUserDatasetTokenAccessAttenuate reqHeaders
 * @typedef {object} apiUserDatasetTokenAccessAttenuateReqHeaders
 * @property {string} authorization - [Go: string] Parent Bearer dataset access token.
 */
/**
 * apiUserDatasetTokenAccessAttenuate reqPayload
 * @typedef {object} apiUserDatasetTokenAccessAttenuateReqPayload
 * @property {number} exp_seconds - [Go: int64] Requested lifetime in seconds (capped at parent exp).
 * @property {Record<apiUserDatasetTokenAccessAttenuateReqPayloadNewlabelsKey, apiUserDatasetTokenAccessAttenuateReqPayloadNewlabelsValue>} newlabels - Additional restrictive label constraints.
 * @property {Grant} subgrants - [Go: grants.Grant] Reduced uint8 grant bitmask.
 * @property {string} subsolution - [Go: solution.Solution] Narrowed solution domain.
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenAccessAttenuateReqPayloadNewlabelsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenAccessAttenuateReqPayloadNewlabelsValue
 */
/**
 * apiUserDatasetTokenAccessAttenuate Response
 * @typedef {object} apiUserDatasetTokenAccessAttenuateResp
 * @property {apiUserDatasetTokenAccessAttenuateRespPayload} payload
 */
/**
 * apiUserDatasetTokenAccessAttenuate respPayload
 * @typedef {object} apiUserDatasetTokenAccessAttenuateRespPayload
 * @property {string} access_token - [Go: string] Attenuated Base64URL dataset access token.
 * @property {string} dataset - [Go: lakedsz.Dataset] Target dataset ID.
 * @property {number} expires_at - [Go: int64] Expiration epoch milliseconds.
 * @property {Grant} grants - [Go: grants.Grant] Effective uint8 grant bitmask.
 * @property {Record<apiUserDatasetTokenAccessAttenuateRespPayloadLabelsKey, apiUserDatasetTokenAccessAttenuateRespPayloadLabelsValue>} labels - Effective metadata labels.
 * @property {string} solution - [Go: solution.Solution] Effective solution domain.
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenAccessAttenuateRespPayloadLabelsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenAccessAttenuateRespPayloadLabelsValue
 */
/**
 * apiUserDatasetTokenAccessCreate params
 * @typedef {object} apiUserDatasetTokenAccessCreateParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Target dataset ID.
 */
/**
 * apiUserDatasetTokenAccessCreate Request
 * @typedef {object} apiUserDatasetTokenAccessCreateReq
 * @property {apiUserDatasetTokenAccessCreateParams} params
 * @property {apiUserDatasetTokenAccessCreateReqHeaders} headers
 * @property {apiUserDatasetTokenAccessCreateReqPayload} payload
 */
/**
 * apiUserDatasetTokenAccessCreate reqHeaders
 * @typedef {object} apiUserDatasetTokenAccessCreateReqHeaders
 * @property {string} authorization - [Go: string] User Bearer JWT access token.
 */
/**
 * apiUserDatasetTokenAccessCreate reqPayload
 * @typedef {object} apiUserDatasetTokenAccessCreateReqPayload
 * @property {string} client_pub_key - [Go: string] Base64URL client public key for PoP binding (empty for unbound bearer).
 * @property {number} exp_seconds - [Go: int64] Requested lifetime in seconds.
 * @property {Grant} grants - [Go: grants.Grant] Compact uint8 grant bitmask.
 * @property {Record<apiUserDatasetTokenAccessCreateReqPayloadLabelsKey, apiUserDatasetTokenAccessCreateReqPayloadLabelsValue>} labels - Contextual metadata labels.
 * @property {string} solution - [Go: solution.Solution] Target solution domain restriction (empty for all).
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenAccessCreateReqPayloadLabelsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenAccessCreateReqPayloadLabelsValue
 */
/**
 * apiUserDatasetTokenAccessCreate Response
 * @typedef {object} apiUserDatasetTokenAccessCreateResp
 * @property {apiUserDatasetTokenAccessCreateRespPayload} payload
 */
/**
 * apiUserDatasetTokenAccessCreate respPayload
 * @typedef {object} apiUserDatasetTokenAccessCreateRespPayload
 * @property {string} access_token - [Go: string] Binary-packed Base64URL dataset access token.
 * @property {string} dataset - [Go: lakedsz.Dataset] Target dataset ID.
 * @property {number} expires_at - [Go: int64] Expiration epoch milliseconds.
 * @property {Grant} grants - [Go: grants.Grant] Effective uint8 grant bitmask.
 * @property {Record<apiUserDatasetTokenAccessCreateRespPayloadLabelsKey, apiUserDatasetTokenAccessCreateRespPayloadLabelsValue>} labels - Contextual metadata labels.
 * @property {string} solution - [Go: solution.Solution] Solution domain restriction.
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenAccessCreateRespPayloadLabelsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenAccessCreateRespPayloadLabelsValue
 */
/**
 * apiUserDatasetTokenRefreshCreate params
 * @typedef {object} apiUserDatasetTokenRefreshCreateParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Target dataset ID.
 */
/**
 * apiUserDatasetTokenRefreshCreate Request
 * @typedef {object} apiUserDatasetTokenRefreshCreateReq
 * @property {apiUserDatasetTokenRefreshCreateParams} params
 * @property {apiUserDatasetTokenRefreshCreateReqHeaders} headers
 * @property {apiUserDatasetTokenRefreshCreateReqPayload} payload
 */
/**
 * apiUserDatasetTokenRefreshCreate reqHeaders
 * @typedef {object} apiUserDatasetTokenRefreshCreateReqHeaders
 * @property {string} authorization - [Go: string] User Bearer JWT access token.
 */
/**
 * apiUserDatasetTokenRefreshCreate reqPayload
 * @typedef {object} apiUserDatasetTokenRefreshCreateReqPayload
 * @property {string} annotation - [Go: string] Optional description for token management.
 * @property {number} exp_seconds - [Go: int64] Requested expiration duration in seconds.
 * @property {Grant} grants - [Go: grants.Grant] Grants bitmask.
 * @property {Record<apiUserDatasetTokenRefreshCreateReqPayloadLabelsKey, apiUserDatasetTokenRefreshCreateReqPayloadLabelsValue>} labels - Metadata labels.
 * @property {string} solution - [Go: solution.Solution] Solution domain restriction.
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenRefreshCreateReqPayloadLabelsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenRefreshCreateReqPayloadLabelsValue
 */
/**
 * apiUserDatasetTokenRefreshCreate Response
 * @typedef {object} apiUserDatasetTokenRefreshCreateResp
 * @property {apiUserDatasetTokenRefreshCreateRespPayload} payload
 */
/**
 * apiUserDatasetTokenRefreshCreate respPayload
 * @typedef {object} apiUserDatasetTokenRefreshCreateRespPayload
 * @property {string} annotation - [Go: string] Description note.
 * @property {string} dataset - [Go: lakedsz.Dataset] Target dataset ID.
 * @property {number} expires_at - [Go: int64] Expiration epoch milliseconds.
 * @property {Grant} grants - [Go: grants.Grant] Granted permissions.
 * @property {string} jti - [Go: string] Token JTI public identifier.
 * @property {Record<apiUserDatasetTokenRefreshCreateRespPayloadLabelsKey, apiUserDatasetTokenRefreshCreateRespPayloadLabelsValue>} labels - Metadata labels.
 * @property {string} priv_key - [Go: string] Base64URL-encoded Ed25519 private key (returned once only).
 * @property {string} solution - [Go: solution.Solution] Solution domain restriction.
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenRefreshCreateRespPayloadLabelsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenRefreshCreateRespPayloadLabelsValue
 */
/**
 * apiUserDatasetTokenRefreshDelete params
 * @typedef {object} apiUserDatasetTokenRefreshDeleteParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Target dataset ID.
 * @property {string} jti - [Go: string] Token JTI (public key identifier) to revoke.
 */
/**
 * apiUserDatasetTokenRefreshDelete Request
 * @typedef {object} apiUserDatasetTokenRefreshDeleteReq
 * @property {apiUserDatasetTokenRefreshDeleteParams} params
 * @property {apiUserDatasetTokenRefreshDeleteReqHeaders} headers
 */
/**
 * apiUserDatasetTokenRefreshDelete reqHeaders
 * @typedef {object} apiUserDatasetTokenRefreshDeleteReqHeaders
 * @property {string} authorization - [Go: string] User Bearer JWT access token.
 */
/**
 * apiUserDatasetTokenRefreshDelete Response
 * @typedef {object} apiUserDatasetTokenRefreshDeleteResp
 */
/**
 * apiUserDatasetTokenRefreshList params
 * @typedef {object} apiUserDatasetTokenRefreshListParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Target dataset ID.
 */
/**
 * apiUserDatasetTokenRefreshList Request
 * @typedef {object} apiUserDatasetTokenRefreshListReq
 * @property {apiUserDatasetTokenRefreshListParams} params
 * @property {apiUserDatasetTokenRefreshListReqHeaders} headers
 */
/**
 * apiUserDatasetTokenRefreshList reqHeaders
 * @typedef {object} apiUserDatasetTokenRefreshListReqHeaders
 * @property {string} authorization - [Go: string] User Bearer JWT access token.
 */
/**
 * apiUserDatasetTokenRefreshList Response
 * @typedef {object} apiUserDatasetTokenRefreshListResp
 * @property {apiUserDatasetTokenRefreshListRespPayload} payload
 */
/**
 * apiUserDatasetTokenRefreshList respPayload
 * @typedef {object} apiUserDatasetTokenRefreshListRespPayload
 * @property {Array<apiUserDatasetTokenRefreshListRespPayloadTokensElement>} tokens - List of refresh token records.
 */
/**
 * @typedef {object} apiUserDatasetTokenRefreshListRespPayloadTokensElement
 * @property {string} annotation - [Go: string] Description note.
 * @property {number} created_at - [Go: int64] Creation timestamp in millis.
 * @property {string} created_by - [Go: string] User ID who created the token.
 * @property {string} dataset - [Go: lakedsz.Dataset] Target dataset ID.
 * @property {number} expires_at - [Go: int64] Expiration timestamp in millis.
 * @property {Grant} grants - [Go: grants.Grant] Grants bitmask.
 * @property {string} jti - [Go: string] Token JTI.
 * @property {Record<apiUserDatasetTokenRefreshListRespPayloadTokensElementLabelsKey, apiUserDatasetTokenRefreshListRespPayloadTokensElementLabelsValue>} labels - Metadata labels.
 * @property {number} last_used_at - [Go: int64] Epoch milliseconds when token was last refreshed (0 = never used).
 * @property {boolean} revoked - [Go: bool] Revocation status flag.
 * @property {string} solution - [Go: solution.Solution] Solution domain restriction.
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenRefreshListRespPayloadTokensElementLabelsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenRefreshListRespPayloadTokensElementLabelsValue
 */
/**
 * apiUserDatasetTokenRefresh Request
 * @typedef {object} apiUserDatasetTokenRefreshReq
 * @property {apiUserDatasetTokenRefreshReqHeaders} headers
 * @property {apiUserDatasetTokenRefreshReqPayload} payload
 */
/**
 * apiUserDatasetTokenRefresh reqHeaders
 * @typedef {object} apiUserDatasetTokenRefreshReqHeaders
 * @property {string} x_i6_signature - [Go: string] Standalone 121-byte RefreshAssertion Ed25519 signature.
 */
/**
 * apiUserDatasetTokenRefresh reqPayload
 * @typedef {object} apiUserDatasetTokenRefreshReqPayload
 * @property {string} dataset - [Go: lakedsz.Dataset] Target dataset ID.
 * @property {number} exp_seconds - [Go: int64] Requested lifetime in seconds.
 * @property {Record<apiUserDatasetTokenRefreshReqPayloadNewlabelsKey, apiUserDatasetTokenRefreshReqPayloadNewlabelsValue>} newlabels - Additional restrictive label constraints.
 * @property {Grant} subgrants - [Go: grants.Grant] Optional reduced grant bitmask.
 * @property {string} subsolution - [Go: solution.Solution] Optional sub-solution restriction.
 * @property {boolean} unbound - [Go: bool] If true, mints an unbound bearer token usable with Authorization: Bearer.
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenRefreshReqPayloadNewlabelsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenRefreshReqPayloadNewlabelsValue
 */
/**
 * apiUserDatasetTokenRefresh Response
 * @typedef {object} apiUserDatasetTokenRefreshResp
 * @property {apiUserDatasetTokenRefreshRespPayload} payload
 */
/**
 * apiUserDatasetTokenRefresh respPayload
 * @typedef {object} apiUserDatasetTokenRefreshRespPayload
 * @property {string} access_token - [Go: string] Binary-packed Base64URL dataset access token.
 * @property {string} dataset - [Go: lakedsz.Dataset] Target dataset ID.
 * @property {number} expires_at - [Go: int64] Expiration epoch milliseconds.
 * @property {Grant} grants - [Go: grants.Grant] Effective uint8 grant bitmask.
 * @property {Record<apiUserDatasetTokenRefreshRespPayloadLabelsKey, apiUserDatasetTokenRefreshRespPayloadLabelsValue>} labels - Effective metadata labels.
 * @property {string} solution - [Go: solution.Solution] Effective solution domain.
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenRefreshRespPayloadLabelsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenRefreshRespPayloadLabelsValue
 */
/**
 * apiUserTokenCheck Request
 * @typedef {object} apiUserTokenCheckReq
 * @property {apiUserTokenCheckReqHeaders} headers
 * @property {apiUserTokenCheckReqPayload} payload
 */
/**
 * apiUserTokenCheck reqHeaders
 * @typedef {object} apiUserTokenCheckReqHeaders
 * @property {string} authorization - [Go: string] User Bearer JWT access token or dataset token.
 * @property {string} x_i6_signature - [Go: string] Standalone 121-byte RefreshAssertion Ed25519 signature.
 */
/**
 * apiUserTokenCheck reqPayload
 * @typedef {object} apiUserTokenCheckReqPayload
 * @property {string} body - [Go: string] Target request body.
 * @property {string} method - [Go: string] Target HTTP method.
 * @property {string} path - [Go: string] Target URL path.
 * @property {string} query - [Go: string] Target URL query string.
 * @property {string} signature - [Go: string] Request signature (envelope + token) in payload mode.
 * @property {string} token - [Go: string] Bearer token in payload mode (User JWT or Dataset Access Token).
 */
/**
 * apiUserTokenCheck Response
 * @typedef {object} apiUserTokenCheckResp
 * @property {apiUserTokenCheckRespPayload} payload
 */
/**
 * apiUserTokenCheck respPayload
 * @typedef {object} apiUserTokenCheckRespPayload
 * @property {apiUserTokenCheckRespPayloadDiagnostics} diagnostics - Detailed diagnostic breakdown and server-computed values.
 * @property {string} error_code - [Go: string] Standard error code if invalid.
 * @property {string} summary - [Go: string] High-level summary of verification status.
 * @property {string} token_kind - [Go: string] Detected credential type: request_signature, user_jwt, or dataset_access_token.
 * @property {boolean} valid - [Go: bool] Indicates whether credential was mathematically verified.
 */
/**
 * Detailed diagnostic breakdown and server-computed values.
 * @typedef {object} apiUserTokenCheckRespPayloadDiagnostics
 * @property {string} audience - [Go: string] Audience client app extracted from User JWT.
 * @property {apiUserTokenCheckRespPayloadDiagnosticsBreakdown} breakdown - Component fields of canonical string.
 * @property {string} client_pub_key_hex - [Go: string] Client Ed25519 public key in lowercase hex.
 * @property {apiUserTokenCheckRespPayloadDiagnosticsCryptoCheck} crypto_check - Cryptographic signature verification results.
 * @property {string} dataset - [Go: string] Dataset ID from dataset access token.
 * @property {apiUserTokenCheckRespPayloadDiagnosticsEmbeddedToken} embedded_token - Embedded dataset access token details.
 * @property {apiUserTokenCheckRespPayloadDiagnosticsEnvelope} envelope - Envelope metadata.
 * @property {number} expires_at - [Go: int64] Expiration timestamp.
 * @property {number} grants - [Go: uint8] Permission bitmask.
 * @property {string} hint - [Go: string] Actionable troubleshooting guidance.
 * @property {boolean} is_expired - [Go: bool] Reports whether credential has expired.
 * @property {string} mode - [Go: string] Dataset token mode: unbound_bearer or sender_constrained.
 * @property {string} server_canonical_string - [Go: string] Server-computed canonical string for signatures.
 * @property {number} solutions - [Go: uint8] Solutions bitmask.
 * @property {number} time_remaining_seconds - [Go: int64] Seconds remaining until expiration.
 * @property {string} user_id - [Go: string] User ID extracted from User JWT.
 */
/**
 * Component fields of canonical string.
 * @typedef {object} apiUserTokenCheckRespPayloadDiagnosticsBreakdown
 * @property {string} body_sha256 - [Go: string] SHA-256 digest of request body.
 * @property {string} canonical_query - [Go: string] Canonical sorted query string.
 * @property {number} exp - [Go: uint64] Expiration timestamp in epoch seconds.
 * @property {string} method - [Go: string] HTTP method.
 * @property {string} nonce - [Go: string] Nonce in lowercase hex.
 * @property {string} path - [Go: string] Normalized URL path.
 * @property {string} token_sha256 - [Go: string] SHA-256 digest of access token.
 * @property {boolean} unsigned_body - [Go: bool] Reports whether unsigned body flag was enabled.
 */
/**
 * Cryptographic signature verification results.
 * @typedef {object} apiUserTokenCheckRespPayloadDiagnosticsCryptoCheck
 * @property {boolean} match - [Go: bool] Reports whether Ed25519 verification succeeded.
 * @property {string} verified_against_pubkey - [Go: string] Client public key used to verify signature.
 */
/**
 * Embedded dataset access token details.
 * @typedef {object} apiUserTokenCheckRespPayloadDiagnosticsEmbeddedToken
 * @property {string} client_pub_key_hex - [Go: string] Client Ed25519 public key in lowercase hex.
 * @property {string} dataset - [Go: string] Target dataset ID.
 * @property {number} expires_at - [Go: int64] Expiration in epoch milliseconds.
 * @property {number} grants - [Go: uint8] Permission bitmask.
 * @property {number} solutions - [Go: uint8] Solutions bitmask.
 */
/**
 * Envelope metadata.
 * @typedef {object} apiUserTokenCheckRespPayloadDiagnosticsEnvelope
 * @property {number} exp - [Go: uint64] Expiration epoch seconds.
 * @property {boolean} is_expired - [Go: bool] Reports whether envelope has expired.
 * @property {boolean} is_time_windowed - [Go: bool] Reports whether time-windowed replay mode is active.
 * @property {string} nonce_hex - [Go: string] Nonce in lowercase hex.
 * @property {number} time_remaining_seconds - [Go: int64] Seconds remaining until expiration.
 * @property {number} token_type - [Go: uint8] Wire token type identifier.
 */
/**
 * @typedef {object} dszFileStat
 * @property {string} url - missing summary
 * @property {string} content_type - missing summary
 * @property {string} md5 - missing summary
 * @property {string} size - missing summary
 * @property {string} etag - missing summary
 * @property {dszTime} created_at - missing summary
 * @property {dszTime} updated_at - missing summary
 */
/**
 * Missing Summary
 * @typedef {string} dszTime
 */
/**
 * sdkFuncAuthMe input
 * @typedef {object} sdkFuncAuthMeInput
 * @property {string} access_token - [Go: string] Optional bearer access token override.
 */
/**
 * sdkFuncAuthMe output
 * @typedef {object} sdkFuncAuthMeOutput
 * @property {number} created_at - [Go: int64] Account creation timestamp in milliseconds since epoch.
 * @property {string} email_redacted - [Go: string] Redacted user email address.
 * @property {Array<sdkFuncAuthMeOutputProvidersElement>} providers - Linked authentication providers (e.g. password, google).
 * @property {string} user_id - [Go: string] Unique user identifier.
 */
/**
 * [Go: string]
 * @typedef {string} sdkFuncAuthMeOutputProvidersElement
 */
/**
 * sdkFuncAuthMe Request
 * @typedef {object} sdkFuncAuthMeReq
 * @property {sdkFuncAuthMeInput} input
 */
/**
 * sdkFuncAuthMe Response
 * @typedef {object} sdkFuncAuthMeResp
 * @property {sdkFuncAuthMeOutput} output
 */
/**
 * sdkFuncAuthSignIn input
 * @typedef {object} sdkFuncAuthSignInInput
 * @property {string} app - [Go: string] Client application identifier.
 * @property {string} email - [Go: string] Account email address.
 * @property {string} password - [Go: string] Account password.
 */
/**
 * sdkFuncAuthSignIn output
 * @typedef {object} sdkFuncAuthSignInOutput
 * @property {number} expires_at - [Go: int64] Expiration timestamp in seconds since epoch.
 * @property {string} user_access_token - [Go: string] User access token string.
 * @property {string} user_id - [Go: string] Authenticated user identifier.
 * @property {string} user_refresh_token - [Go: string] User refresh token string.
 */
/**
 * sdkFuncAuthSignIn Request
 * @typedef {object} sdkFuncAuthSignInReq
 * @property {sdkFuncAuthSignInInput} input
 */
/**
 * sdkFuncAuthSignIn Response
 * @typedef {object} sdkFuncAuthSignInResp
 * @property {sdkFuncAuthSignInOutput} output
 */
/**
 * sdkFuncAuthSignOut input
 * @typedef {object} sdkFuncAuthSignOutInput
 * @property {string} refresh_token - [Go: string] Optional refresh token to revoke on the server.
 */
/**
 * sdkFuncAuthSignOut output
 * @typedef {object} sdkFuncAuthSignOutOutput
 * @property {boolean} ok - [Go: bool] Whether sign out and credential clearance succeeded.
 */
/**
 * sdkFuncAuthSignOut Request
 * @typedef {object} sdkFuncAuthSignOutReq
 * @property {sdkFuncAuthSignOutInput} input
 */
/**
 * sdkFuncAuthSignOut Response
 * @typedef {object} sdkFuncAuthSignOutResp
 * @property {sdkFuncAuthSignOutOutput} output
 */
/**
 * sdkFuncAuthSignUp input
 * @typedef {object} sdkFuncAuthSignUpInput
 * @property {string} app - [Go: string] Client application identifier.
 * @property {string} email - [Go: string] Account email address.
 * @property {string} password - [Go: string] Account password.
 */
/**
 * sdkFuncAuthSignUp output
 * @typedef {object} sdkFuncAuthSignUpOutput
 * @property {string} status - [Go: string] Registration status (e.g. verification_email_sent).
 * @property {string} user_id - [Go: string] Registered user identifier.
 */
/**
 * sdkFuncAuthSignUp Request
 * @typedef {object} sdkFuncAuthSignUpReq
 * @property {sdkFuncAuthSignUpInput} input
 */
/**
 * sdkFuncAuthSignUp Response
 * @typedef {object} sdkFuncAuthSignUpResp
 * @property {sdkFuncAuthSignUpOutput} output
 */
/**
 * sdkFuncDashQuery input
 * @typedef {object} sdkFuncDashQueryInput
 * @property {string} dash_name - [Go: string] Named query identifier within the analytical dashboard table.
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {Record<sdkFuncDashQueryInputParamsKey, sdkFuncDashQueryInputParamsValue>} params - Optional dynamic query parameter values.
 */
/**
 * [Go: string]
 * @typedef {string} sdkFuncDashQueryInputParamsKey
 */
/**
 * [Go: any]
 * @typedef {any} sdkFuncDashQueryInputParamsValue
 */
/**
 * sdkFuncDashQuery output
 * @typedef {object} sdkFuncDashQueryOutput
 * @property {any} results - [Go: any] Raw hydrated analytical results.
 * @property {Array<sdkFuncDashQueryOutputRowsElement>} rows - Analytical query result rows.
 */
/**
 * [Go: any]
 * @typedef {any} sdkFuncDashQueryOutputRowsElement
 */
/**
 * sdkFuncDashQuery partitions
 * @typedef {object} sdkFuncDashQueryPartitions
 * @property {Record<sdkFuncDashQueryPartitionsPartitionsKey, sdkFuncDashQueryPartitionsPartitionsValue>} partitions - Partition values for filtering the analytical query.
 * @property {string} store_id - [Go: string] Store or domain partition identifier.
 */
/**
 * [Go: string]
 * @typedef {string} sdkFuncDashQueryPartitionsPartitionsKey
 */
/**
 * [Go: string]
 * @typedef {string} sdkFuncDashQueryPartitionsPartitionsValue
 */
/**
 * sdkFuncDashQuery Request
 * @typedef {object} sdkFuncDashQueryReq
 * @property {sdkFuncDashQueryInput} input
 * @property {sdkFuncDashQueryPartitions} partitions
 */
/**
 * sdkFuncDashQuery Response
 * @typedef {object} sdkFuncDashQueryResp
 * @property {sdkFuncDashQueryOutput} output
 */
/**
 * sdkFuncInferMetadata input
 * @typedef {object} sdkFuncInferMetadataInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} model_name - [Go: string] Registered ML model name.
 */
/**
 * sdkFuncInferMetadata output
 * @typedef {object} sdkFuncInferMetadataOutput
 * @property {Array<sdkFuncInferMetadataOutputInputsElement>} inputs - Model input tensors.
 * @property {Array<sdkFuncInferMetadataOutputOutputsElement>} outputs - Model output tensors.
 */
/**
 * TensorDetail describes an input or output tensor signature of a model.
 * @typedef {object} sdkFuncInferMetadataOutputInputsElement
 * @property {string} dtype - [Go: string] Tensor data type.
 * @property {number} index - [Go: int] Tensor index.
 * @property {string} name - [Go: string] Tensor name.
 * @property {Array<sdkFuncInferMetadataOutputInputsElementShapeElement>} shape - Tensor dimensions.
 */
/**
 * [Go: int]
 * @typedef {number} sdkFuncInferMetadataOutputInputsElementShapeElement
 */
/**
 * TensorDetail describes an input or output tensor signature of a model.
 * @typedef {object} sdkFuncInferMetadataOutputOutputsElement
 * @property {string} dtype - [Go: string] Tensor data type.
 * @property {number} index - [Go: int] Tensor index.
 * @property {string} name - [Go: string] Tensor name.
 * @property {Array<sdkFuncInferMetadataOutputOutputsElementShapeElement>} shape - Tensor dimensions.
 */
/**
 * [Go: int]
 * @typedef {number} sdkFuncInferMetadataOutputOutputsElementShapeElement
 */
/**
 * One recommended sku to show, as picked by selectResults
 * @typedef {object} sdkFuncInferMetadataOutputResultsElementSkusElementEnriched
 * @property {string} sku_id - Id of the sku. Required; the only field sent to i6 (in the recshow event)
 * @property {number} rating - Model rating, higher is more relevant. The default selectResults sets the rating of the result the sku was picked from
 * @property {*} enriched - Optional: any data your selectResults attaches to the sku (e.g. name, price, image). Returned to you as is, never sent to i6. The default selectResults does not set it
 */
/**
 * sdkFuncInferMetadata partitions
 * @typedef {object} sdkFuncInferMetadataPartitions
 * @property {string} version - [Go: string] Model version (e.g. v1).
 */
/**
 * sdkFuncInferMetadata Request
 * @typedef {object} sdkFuncInferMetadataReq
 * @property {sdkFuncInferMetadataInput} input
 * @property {sdkFuncInferMetadataPartitions} partitions
 */
/**
 * sdkFuncInferMetadata Response
 * @typedef {object} sdkFuncInferMetadataResp
 * @property {sdkFuncInferMetadataOutput} output
 */
/**
 * sdkFuncInferMetadata Selected: the skus to show, as returned by selectResults
 * @typedef {object} sdkFuncInferMetadataSelected
 * @property {Array<sdkFuncInferMetadataOutputResultsElementSkusElementEnriched>} results - Skus to show, in the order selectResults returned them
 */
/**
 * sdkFuncInferRun input
 * @typedef {object} sdkFuncInferRunInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {number} limit - [Go: int] Maximum recommendation candidates.
 * @property {string} model_name - [Go: string] Registered ML model name.
 * @property {Record<sdkFuncInferRunInputParamsKey, sdkFuncInferRunInputParamsValue>} params - Dynamic model feature parameters.
 * @property {string} session_id - [Go: string] Active user session identifier.
 * @property {string} user_id - [Go: string] Active user identifier.
 */
/**
 * [Go: string]
 * @typedef {string} sdkFuncInferRunInputParamsKey
 */
/**
 * [Go: any]
 * @typedef {any} sdkFuncInferRunInputParamsValue
 */
/**
 * sdkFuncInferRun output
 * @typedef {object} sdkFuncInferRunOutput
 * @property {string} rec_id - [Go: string] Unique recommendation batch identifier.
 * @property {any} results - [Go: any] Raw hydrated inference results.
 */
/**
 * One recommended sku to show, as picked by selectResults
 * @typedef {object} sdkFuncInferRunOutputResultsElementSkusElementEnriched
 * @property {string} sku_id - Id of the sku. Required; the only field sent to i6 (in the recshow event)
 * @property {number} rating - Model rating, higher is more relevant. The default selectResults sets the rating of the result the sku was picked from
 * @property {*} enriched - Optional: any data your selectResults attaches to the sku (e.g. name, price, image). Returned to you as is, never sent to i6. The default selectResults does not set it
 */
/**
 * sdkFuncInferRun partitions
 * @typedef {object} sdkFuncInferRunPartitions
 * @property {string} store_id - [Go: string] Store or domain partition identifier.
 * @property {string} version - [Go: string] Model version (e.g. v1).
 */
/**
 * sdkFuncInferRun Request
 * @typedef {object} sdkFuncInferRunReq
 * @property {sdkFuncInferRunInput} input
 * @property {sdkFuncInferRunPartitions} partitions
 */
/**
 * sdkFuncInferRun Response
 * @typedef {object} sdkFuncInferRunResp
 * @property {sdkFuncInferRunOutput} output
 */
/**
 * sdkFuncInferRun Selected: the skus to show, as returned by selectResults
 * @typedef {object} sdkFuncInferRunSelected
 * @property {Array<sdkFuncInferRunOutputResultsElementSkusElementEnriched>} results - Skus to show, in the order selectResults returned them
 */
/**
 * sdkFuncIngestUpload input
 * @typedef {object} sdkFuncIngestUploadInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} file - [Go: string] Path to data file to stream into the lake.
 * @property {Array<sdkFuncIngestUploadInputRecordsElement>} records - In-memory data records.
 * @property {string} table - [Go: laketbnamez.TableName] Target table name.
 */
/**
 * [Go: any]
 * @typedef {any} sdkFuncIngestUploadInputRecordsElement
 */
/**
 * sdkFuncIngestUpload output
 * @typedef {object} sdkFuncIngestUploadOutput
 * @property {string} batch_id - [Go: string] Lake ingestion batch identifier.
 * @property {number} records_count - [Go: int] Total records uploaded.
 * @property {string} status - [Go: string] Ingestion batch status.
 */
/**
 * sdkFuncIngestUpload partitions
 * @typedef {object} sdkFuncIngestUploadPartitions
 * @property {Record<sdkFuncIngestUploadPartitionsPartitionsKey, sdkFuncIngestUploadPartitionsPartitionsValue>} partitions - Partition values for the ingested data batch.
 */
/**
 * [Go: string]
 * @typedef {string} sdkFuncIngestUploadPartitionsPartitionsKey
 */
/**
 * [Go: string]
 * @typedef {string} sdkFuncIngestUploadPartitionsPartitionsValue
 */
/**
 * sdkFuncIngestUpload Request
 * @typedef {object} sdkFuncIngestUploadReq
 * @property {sdkFuncIngestUploadInput} input
 * @property {sdkFuncIngestUploadPartitions} partitions
 */
/**
 * sdkFuncIngestUpload Response
 * @typedef {object} sdkFuncIngestUploadResp
 * @property {sdkFuncIngestUploadOutput} output
 */
/**
 * sdkFuncRelevanceFashionDashAttachedRevenue input
 * @typedef {object} sdkFuncRelevanceFashionDashAttachedRevenueInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {sdkFuncRelevanceFashionDashAttachedRevenueInputParams} params - Query params.
 */
/**
 * Query params.
 * @typedef {object} sdkFuncRelevanceFashionDashAttachedRevenueInputParams
 * @property {string} max_year_month - [Go: string] Last year-month of period (e.g. 2026-11).
 * @property {string} min_year_month - [Go: string] First year-month of period (e.g. 2026-07).
 */
/**
 * sdkFuncRelevanceFashionDashAttachedRevenue output
 * @typedef {object} sdkFuncRelevanceFashionDashAttachedRevenueOutput
 * @property {sdkFuncRelevanceFashionDashAttachedRevenueOutputResults} results - Query results.
 */
/**
 * Query results.
 * @typedef {object} sdkFuncRelevanceFashionDashAttachedRevenueOutputResults
 * @property {Array<sdkFuncRelevanceFashionDashAttachedRevenueOutputResultsRowsElement>} rows - Result rows.
 */
/**
 * @typedef {object} sdkFuncRelevanceFashionDashAttachedRevenueOutputResultsRowsElement
 * @property {number} attached_purchases - [Go: float64] Number of purchases attached to recommendations.
 * @property {number} attached_revenue - [Go: float64] Revenue attached to recommendations.
 * @property {number} attached_skus - [Go: float64] Number of distinct SKUs attached to recommendations.
 * @property {number} avg_ticket - [Go: float64] Average ticket value for attached purchases.
 */
/**
 * sdkFuncRelevanceFashionDashAttachedRevenue partitions
 * @typedef {object} sdkFuncRelevanceFashionDashAttachedRevenuePartitions
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * sdkFuncRelevanceFashionDashAttachedRevenue Request
 * @typedef {object} sdkFuncRelevanceFashionDashAttachedRevenueReq
 * @property {sdkFuncRelevanceFashionDashAttachedRevenueInput} input
 * @property {sdkFuncRelevanceFashionDashAttachedRevenuePartitions} partitions
 */
/**
 * sdkFuncRelevanceFashionDashAttachedRevenue Response
 * @typedef {object} sdkFuncRelevanceFashionDashAttachedRevenueResp
 * @property {sdkFuncRelevanceFashionDashAttachedRevenueOutput} output
 */
/**
 * sdkFuncRelevanceFashionDashCoverage input
 * @typedef {object} sdkFuncRelevanceFashionDashCoverageInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {sdkFuncRelevanceFashionDashCoverageInputParams} params - Query params.
 */
/**
 * Query params.
 * @typedef {object} sdkFuncRelevanceFashionDashCoverageInputParams
 * @property {string} max_year_month - [Go: string] Last year-month of period (e.g. 2026-11).
 * @property {string} min_year_month - [Go: string] First year-month of period (e.g. 2026-07).
 */
/**
 * sdkFuncRelevanceFashionDashCoverage output
 * @typedef {object} sdkFuncRelevanceFashionDashCoverageOutput
 * @property {sdkFuncRelevanceFashionDashCoverageOutputResults} results - Query results.
 */
/**
 * Query results.
 * @typedef {object} sdkFuncRelevanceFashionDashCoverageOutputResults
 * @property {Array<sdkFuncRelevanceFashionDashCoverageOutputResultsRowsElement>} rows - Result rows.
 */
/**
 * @typedef {object} sdkFuncRelevanceFashionDashCoverageOutputResultsRowsElement
 * @property {number} bottom_90_coverage - [Go: float64] Bottom 90 coverage percentage.
 * @property {number} long_tail_coverage - [Go: float64] Long-tail coverage percentage.
 * @property {number} recomendation_coverage - [Go: float64] Catalog recommendation coverage percentage.
 * @property {number} recommendable_items - [Go: float64] Recommendable items count.
 * @property {number} recommended_items - [Go: float64] Recommended items count.
 * @property {number} top_1_coverage - [Go: float64] Top 1 coverage percentage.
 * @property {number} top_1_to_5_coverage - [Go: float64] Top 1 to 5 coverage percentage.
 * @property {number} top_5_to_10_coverage - [Go: float64] Top 5 to 10 coverage percentage.
 */
/**
 * sdkFuncRelevanceFashionDashCoverage partitions
 * @typedef {object} sdkFuncRelevanceFashionDashCoveragePartitions
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * sdkFuncRelevanceFashionDashCoverage Request
 * @typedef {object} sdkFuncRelevanceFashionDashCoverageReq
 * @property {sdkFuncRelevanceFashionDashCoverageInput} input
 * @property {sdkFuncRelevanceFashionDashCoveragePartitions} partitions
 */
/**
 * sdkFuncRelevanceFashionDashCoverage Response
 * @typedef {object} sdkFuncRelevanceFashionDashCoverageResp
 * @property {sdkFuncRelevanceFashionDashCoverageOutput} output
 */
/**
 * sdkFuncRelevanceFashionDashDisplayMetricsStatus input
 * @typedef {object} sdkFuncRelevanceFashionDashDisplayMetricsStatusInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {sdkFuncRelevanceFashionDashDisplayMetricsStatusInputParams} params - Query params.
 */
/**
 * Query params.
 * @typedef {object} sdkFuncRelevanceFashionDashDisplayMetricsStatusInputParams
 * @property {string} max_year_month - [Go: string] Last year-month of period (e.g. 2026-11).
 * @property {string} min_year_month - [Go: string] First year-month of period (e.g. 2026-07).
 */
/**
 * sdkFuncRelevanceFashionDashDisplayMetricsStatus output
 * @typedef {object} sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput
 * @property {sdkFuncRelevanceFashionDashDisplayMetricsStatusOutputResults} results - Query results.
 */
/**
 * Query results.
 * @typedef {object} sdkFuncRelevanceFashionDashDisplayMetricsStatusOutputResults
 * @property {Array<sdkFuncRelevanceFashionDashDisplayMetricsStatusOutputResultsRowsElement>} rows - Result rows.
 */
/**
 * @typedef {object} sdkFuncRelevanceFashionDashDisplayMetricsStatusOutputResultsRowsElement
 * @property {number} cart_adds - [Go: float64] Number of cart adds.
 * @property {number} clicks - [Go: float64] Number of clicks.
 * @property {number} conversion_rate - [Go: float64] Conversion rate.
 * @property {number} ctr - [Go: float64] Click-through rate.
 * @property {string} last_display_activity - [Go: string] ISO-8601 timestamp of last display activity.
 * @property {number} purchases - [Go: float64] Number of purchases.
 * @property {number} rec_raws - [Go: float64] Number of raw recommendations.
 * @property {number} rec_shows - [Go: float64] Number of recommendations shown.
 * @property {number} revenue - [Go: float64] Total revenue generated.
 * @property {string} src_display_id - [Go: string] Source display identifier.
 * @property {number} unique_sessions - [Go: float64] Unique sessions count.
 * @property {number} uplift - [Go: float64] Performance uplift value.
 * @property {string} uplift_color - [Go: string] Status indicator color for uplift.
 */
/**
 * sdkFuncRelevanceFashionDashDisplayMetricsStatus partitions
 * @typedef {object} sdkFuncRelevanceFashionDashDisplayMetricsStatusPartitions
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * sdkFuncRelevanceFashionDashDisplayMetricsStatus Request
 * @typedef {object} sdkFuncRelevanceFashionDashDisplayMetricsStatusReq
 * @property {sdkFuncRelevanceFashionDashDisplayMetricsStatusInput} input
 * @property {sdkFuncRelevanceFashionDashDisplayMetricsStatusPartitions} partitions
 */
/**
 * sdkFuncRelevanceFashionDashDisplayMetricsStatus Response
 * @typedef {object} sdkFuncRelevanceFashionDashDisplayMetricsStatusResp
 * @property {sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput} output
 */
/**
 * sdkFuncRelevanceFashionDashFunnel input
 * @typedef {object} sdkFuncRelevanceFashionDashFunnelInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {sdkFuncRelevanceFashionDashFunnelInputParams} params - Query params.
 */
/**
 * Query params.
 * @typedef {object} sdkFuncRelevanceFashionDashFunnelInputParams
 * @property {string} max_year_month - [Go: string] Last year-month of period (e.g. 2026-11).
 * @property {string} min_year_month - [Go: string] First year-month of period (e.g. 2026-07).
 */
/**
 * sdkFuncRelevanceFashionDashFunnel output
 * @typedef {object} sdkFuncRelevanceFashionDashFunnelOutput
 * @property {sdkFuncRelevanceFashionDashFunnelOutputResults} results - Query results.
 */
/**
 * Query results.
 * @typedef {object} sdkFuncRelevanceFashionDashFunnelOutputResults
 * @property {Array<sdkFuncRelevanceFashionDashFunnelOutputResultsRowsElement>} rows - Result rows.
 */
/**
 * @typedef {object} sdkFuncRelevanceFashionDashFunnelOutputResultsRowsElement
 * @property {string} event_type - [Go: string] Event type name.
 * @property {string} from_rec - [Go: string] Whether event originated from recommendation.
 * @property {string} qt_events - [Go: string] Event count.
 */
/**
 * sdkFuncRelevanceFashionDashFunnel partitions
 * @typedef {object} sdkFuncRelevanceFashionDashFunnelPartitions
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * sdkFuncRelevanceFashionDashFunnel Request
 * @typedef {object} sdkFuncRelevanceFashionDashFunnelReq
 * @property {sdkFuncRelevanceFashionDashFunnelInput} input
 * @property {sdkFuncRelevanceFashionDashFunnelPartitions} partitions
 */
/**
 * sdkFuncRelevanceFashionDashFunnel Response
 * @typedef {object} sdkFuncRelevanceFashionDashFunnelResp
 * @property {sdkFuncRelevanceFashionDashFunnelOutput} output
 */
/**
 * sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategory input
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryInputParams} params - Query params.
 */
/**
 * Query params.
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryInputParams
 * @property {string} max_year_month - [Go: string] Last year-month of period (e.g. 2026-11).
 * @property {string} min_year_month - [Go: string] First year-month of period (e.g. 2026-07).
 */
/**
 * sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategory output
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput
 * @property {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResults} results - Query results.
 */
/**
 * Query results.
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResults
 * @property {Array<sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResultsRowsElement>} rows - Result rows.
 */
/**
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResultsRowsElement
 * @property {number} cart_adds - [Go: float64] Number of cart adds.
 * @property {number} clicks - [Go: float64] Number of clicks.
 * @property {number} conversion_rate - [Go: float64] Conversion rate.
 * @property {number} participation - [Go: float64] Participation rate.
 * @property {number} purchases - [Go: float64] Number of purchases.
 * @property {number} recomendations - [Go: float64] Number of recommendations.
 * @property {number} revenue - [Go: float64] Total revenue generated.
 * @property {string} showcase_category - [Go: string] Showcase category name.
 */
/**
 * sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategory partitions
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryPartitions
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategory Request
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq
 * @property {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryInput} input
 * @property {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryPartitions} partitions
 */
/**
 * sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategory Response
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryResp
 * @property {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput} output
 */
/**
 * sdkFuncRelevanceFashionDashImpactedMetricsBySku input
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsBySkuInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {sdkFuncRelevanceFashionDashImpactedMetricsBySkuInputParams} params - Query params.
 */
/**
 * Query params.
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsBySkuInputParams
 * @property {string} max_year_month - [Go: string] Last year-month of period (e.g. 2026-11).
 * @property {string} min_year_month - [Go: string] First year-month of period (e.g. 2026-07).
 */
/**
 * sdkFuncRelevanceFashionDashImpactedMetricsBySku output
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput
 * @property {sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutputResults} results - Query results.
 */
/**
 * Query results.
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutputResults
 * @property {Array<sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutputResultsRowsElement>} rows - Result rows.
 */
/**
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutputResultsRowsElement
 * @property {number} cart_adds - [Go: float64] Number of cart adds.
 * @property {number} clicks - [Go: float64] Number of clicks.
 * @property {number} conversion_rate - [Go: float64] Conversion rate.
 * @property {string} description - [Go: string] SKU description.
 * @property {number} engagement_rate - [Go: float64] Engagement rate.
 * @property {number} participation - [Go: float64] Participation rate.
 * @property {number} purchases - [Go: float64] Number of purchases.
 * @property {number} recomendations - [Go: float64] Number of recommendations.
 * @property {number} revenue - [Go: float64] Total revenue generated.
 * @property {string} showcase_category - [Go: string] Showcase category name.
 * @property {string} sku_id - [Go: string] SKU identifier.
 */
/**
 * sdkFuncRelevanceFashionDashImpactedMetricsBySku partitions
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsBySkuPartitions
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * sdkFuncRelevanceFashionDashImpactedMetricsBySku Request
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq
 * @property {sdkFuncRelevanceFashionDashImpactedMetricsBySkuInput} input
 * @property {sdkFuncRelevanceFashionDashImpactedMetricsBySkuPartitions} partitions
 */
/**
 * sdkFuncRelevanceFashionDashImpactedMetricsBySku Response
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsBySkuResp
 * @property {sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput} output
 */
/**
 * sdkFuncRelevanceFashionDashListShowcaseCategories input
 * @typedef {object} sdkFuncRelevanceFashionDashListShowcaseCategoriesInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * sdkFuncRelevanceFashionDashListShowcaseCategories output
 * @typedef {object} sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput
 * @property {sdkFuncRelevanceFashionDashListShowcaseCategoriesOutputResults} results - Query results.
 */
/**
 * Query results.
 * @typedef {object} sdkFuncRelevanceFashionDashListShowcaseCategoriesOutputResults
 * @property {Array<sdkFuncRelevanceFashionDashListShowcaseCategoriesOutputResultsRowsElement>} rows - Result rows.
 */
/**
 * @typedef {object} sdkFuncRelevanceFashionDashListShowcaseCategoriesOutputResultsRowsElement
 * @property {string} showcase_category - [Go: string] Showcase category name.
 */
/**
 * sdkFuncRelevanceFashionDashListShowcaseCategories partitions
 * @typedef {object} sdkFuncRelevanceFashionDashListShowcaseCategoriesPartitions
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * sdkFuncRelevanceFashionDashListShowcaseCategories Request
 * @typedef {object} sdkFuncRelevanceFashionDashListShowcaseCategoriesReq
 * @property {sdkFuncRelevanceFashionDashListShowcaseCategoriesInput} input
 * @property {sdkFuncRelevanceFashionDashListShowcaseCategoriesPartitions} partitions
 */
/**
 * sdkFuncRelevanceFashionDashListShowcaseCategories Response
 * @typedef {object} sdkFuncRelevanceFashionDashListShowcaseCategoriesResp
 * @property {sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput} output
 */
/**
 * sdkFuncRelevanceFashionFbt input
 * @typedef {object} sdkFuncRelevanceFashionFbtInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} session_id - [Go: string] Session identifier.
 * @property {Array<sdkFuncRelevanceFashionFbtInputSkusElement>} skus - SKUs to find matches for.
 * @property {string} user_id - [Go: string] User identifier.
 */
/**
 * @typedef {object} sdkFuncRelevanceFashionFbtInputSkusElement
 * @property {string} sku_id - [Go: string] SKU identifier.
 */
/**
 * sdkFuncRelevanceFashionFbt output
 * @typedef {object} sdkFuncRelevanceFashionFbtOutput
 * @property {Array<sdkFuncRelevanceFashionFbtOutputResultsElement>} results - Inference results.
 */
/**
 * @typedef {object} sdkFuncRelevanceFashionFbtOutputResultsElement
 * @property {number} rating - [Go: float64] Result rating.
 * @property {Array<sdkFuncRelevanceFashionFbtOutputResultsElementSkusElement>} skus - Matching SKUs.
 */
/**
 * @typedef {object} sdkFuncRelevanceFashionFbtOutputResultsElementSkusElement
 * @property {string} sku_id - [Go: string] SKU identifier.
 */
/**
 * One recommended sku to show, as picked by selectResults
 * @typedef {object} sdkFuncRelevanceFashionFbtOutputResultsElementSkusElementEnriched
 * @property {string} sku_id - Id of the sku. Required; the only field sent to i6 (in the recshow event)
 * @property {number} rating - Model rating, higher is more relevant. The default selectResults sets the rating of the result the sku was picked from
 * @property {*} enriched - Optional: any data your selectResults attaches to the sku (e.g. name, price, image). Returned to you as is, never sent to i6. The default selectResults does not set it
 */
/**
 * sdkFuncRelevanceFashionFbt partitions
 * @typedef {object} sdkFuncRelevanceFashionFbtPartitions
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * sdkFuncRelevanceFashionFbt Request
 * @typedef {object} sdkFuncRelevanceFashionFbtReq
 * @property {sdkFuncRelevanceFashionFbtInput} input
 * @property {sdkFuncRelevanceFashionFbtPartitions} partitions
 */
/**
 * sdkFuncRelevanceFashionFbt Response
 * @typedef {object} sdkFuncRelevanceFashionFbtResp
 * @property {sdkFuncRelevanceFashionFbtOutput} output
 */
/**
 * sdkFuncRelevanceFashionFbt Selected: the skus to show, as returned by selectResults
 * @typedef {object} sdkFuncRelevanceFashionFbtSelected
 * @property {Array<sdkFuncRelevanceFashionFbtOutputResultsElementSkusElementEnriched>} results - Skus to show, in the order selectResults returned them
 */
/**
 * sdkFuncTokensAccess input
 * @typedef {object} sdkFuncTokensAccessInput
 * @property {number} skew_seconds - [Go: float64] Clock skew allowance in seconds.
 */
/**
 * sdkFuncTokensAccess output
 * @typedef {object} sdkFuncTokensAccessOutput
 * @property {string} access_token - [Go: string] Guaranteed-valid access token string.
 * @property {number} expires_at - [Go: int64] Expiration timestamp in seconds since epoch.
 */
/**
 * sdkFuncTokensAccess Request
 * @typedef {object} sdkFuncTokensAccessReq
 * @property {sdkFuncTokensAccessInput} input
 */
/**
 * sdkFuncTokensAccess Response
 * @typedef {object} sdkFuncTokensAccessResp
 * @property {sdkFuncTokensAccessOutput} output
 */
/**
 * sdkFuncTokensIngest input
 * @typedef {object} sdkFuncTokensIngestInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * sdkFuncTokensIngest output
 * @typedef {object} sdkFuncTokensIngestOutput
 * @property {string} dataset - [Go: string] Target dataset identifier.
 * @property {number} expires_at - [Go: int64] Expiration timestamp in seconds since epoch.
 * @property {string} ingest_token - [Go: string] Signed dataset ingestion token.
 */
/**
 * sdkFuncTokensIngest Request
 * @typedef {object} sdkFuncTokensIngestReq
 * @property {sdkFuncTokensIngestInput} input
 */
/**
 * sdkFuncTokensIngest Response
 * @typedef {object} sdkFuncTokensIngestResp
 * @property {sdkFuncTokensIngestOutput} output
 */
