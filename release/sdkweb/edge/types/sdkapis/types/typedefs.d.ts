type Services = import("../services/services.js").Services;
type ServiceOptions = import("../invoker/invoker.js").ServiceOptions;
type i6JsonEmbedded<T> = T;
type Grant = 1 | 2 | 4 | 8 | number;
type apiDatasetCustomerPortalCreateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetCustomerPortalCreateReq = {
    params: apiDatasetCustomerPortalCreateParams;
    payload: apiDatasetCustomerPortalCreateReqPayload;
};
type apiDatasetCustomerPortalCreateReqPayload = {
    /**
     * - [Go: string] Preferred locale for customer portal.
     */
    locale: string;
    /**
     * - [Go: string] Return URL after customer portal session.
     */
    return_url: string;
};
type apiDatasetCustomerPortalCreateResp = {
    payload: apiDatasetCustomerPortalCreateRespPayload;
};
type apiDatasetCustomerPortalCreateRespPayload = {
    /**
     * - [Go: string] Stripe customer portal URL.
     */
    url: string;
};
type apiDatasetDatasetsListParams = {
    /**
     * - [Go: string] User identifier (id).
     */
    userId: string;
};
type apiDatasetDatasetsListReq = {
    params: apiDatasetDatasetsListParams;
};
type apiDatasetDatasetsListResp = {
    payload: apiDatasetDatasetsListRespPayload;
};
type apiDatasetDatasetsListRespPayload = {
    /**
     * - List of datasets available to the user.
     */
    datasets: Array<apiDatasetDatasetsListRespPayloadDatasetsElement>;
};
type apiDatasetDatasetsListRespPayloadDatasetsElement = {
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
     * - [Go: domain.Domain] Business domain the solution runs on for the store, such as fashion.
     */
    domain: string;
    /**
     * - [Go: solution.Solution] Solution product of the store, such as relevance.
     */
    solution: string;
};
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
type apiDatasetPaymentAutoRenewUpdateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution domain.
     */
    solution: string;
};
type apiDatasetPaymentAutoRenewUpdateReq = {
    params: apiDatasetPaymentAutoRenewUpdateParams;
    payload: apiDatasetPaymentAutoRenewUpdateReqPayload;
};
type apiDatasetPaymentAutoRenewUpdateReqPayload = {
    /**
     * - [Go: bool] Auto-renew preference flag.
     */
    auto_renew: boolean;
};
type apiDatasetPaymentAutoRenewUpdateResp = object;
type apiDatasetPaymentsListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetPaymentsListReq = {
    params: apiDatasetPaymentsListParams;
};
type apiDatasetPaymentsListResp = {
    payload: apiDatasetPaymentsListRespPayload;
};
type apiDatasetPaymentsListRespPayload = {
    /**
     * - Payment invoice records.
     */
    payments: Array<apiDatasetPaymentsListRespPayloadPaymentsElement>;
};
type apiDatasetPaymentsListRespPayloadPaymentsElement = {
    /**
     * - [Go: int64] Amount due, in the minor unit of the currency.
     */
    amount_due: number;
    /**
     * - [Go: int64] Amount paid, in the minor unit of the currency.
     */
    amount_paid: number;
    /**
     * - [Go: time.Time] When the invoice was created (UTC).
     */
    created: dszTime;
    /**
     * - [Go: string] Three-letter ISO currency code, in lowercase.
     */
    currency: string;
    /**
     * - [Go: string] Stripe invoice identifier.
     */
    id: string;
    /**
     * - [Go: string] URL to download the invoice PDF.
     */
    invoice_pdf_url: string;
    /**
     * - Invoice line items.
     */
    lines: Array<apiDatasetPaymentsListRespPayloadPaymentsElementLinesElement>;
    /**
     * - [Go: string] Invoice number, as shown on the invoice.
     */
    number: string;
    /**
     * - [Go: time.Time] End of the billing period (UTC).
     */
    period_end: dszTime;
    /**
     * - [Go: time.Time] Start of the billing period (UTC).
     */
    period_start: dszTime;
    /**
     * - [Go: string] URL to download the receipt PDF.
     */
    receipt_pdf_url: string;
    /**
     * - [Go: string] Stripe invoice status: draft, open, paid, uncollectible or void.
     */
    status: string;
};
type apiDatasetPaymentsListRespPayloadPaymentsElementLinesElement = {
    /**
     * - [Go: int64] Line amount, in the minor unit of the currency.
     */
    amount: number;
    /**
     * - [Go: string] Line description, as shown on the invoice.
     */
    description: string;
    /**
     * - [Go: string] Stripe invoice line identifier.
     */
    id: string;
    /**
     * - [Go: solution.Solution] Solution product the line charges for.
     */
    solution: string;
};
type apiDatasetPlansListParams = {
    /**
     * - [Go: solution.Solution] Solution product identifier.
     */
    solution: string;
};
type apiDatasetPlansListReq = {
    params: apiDatasetPlansListParams;
};
type apiDatasetPlansListResp = {
    payload: apiDatasetPlansListRespPayload;
};
type apiDatasetPlansListRespPayload = {
    /**
     * - Available subscription plans.
     */
    plans: Array<apiDatasetPlansListRespPayloadPlansElement>;
};
type apiDatasetPlansListRespPayloadPlansElement = {
    /**
     * - [Go: int64] License price, in the minor unit of the currency. Kept for compatibility; equals lic_amount.
     */
    amount: number;
    /**
     * - [Go: string] Three-letter ISO currency code, in lowercase.
     */
    currency: string;
    /**
     * - [Go: string] Description of the license price, from Stripe.
     */
    description: string;
    /**
     * - [Go: string] Billing frequency, taken from the key.
     */
    frequency: string;
    /**
     * - [Go: int64] Requests included for free each period. Absent when not informed or unlimited.
     */
    included_requests: number;
    /**
     * - [Go: bool] Whether requests are free with no limit.
     */
    included_requests_unlimited: boolean;
    /**
     * - [Go: string] Plan lookup key, in the form {solution}_{tier}_{frequency}_{name}.
     */
    key: string;
    /**
     * - [Go: int64] License price, in the minor unit of the currency.
     */
    lic_amount: number;
    /**
     * - [Go: string] Plan name, taken from the key.
     */
    name: string;
    /**
     * - [Go: int64] Request price, in the minor unit of the currency.
     */
    req_amount: number;
    /**
     * - [Go: string] Price per request above the included requests, in cents with decimal places, as Stripe returns it. Empty when Stripe has no such value.
     */
    req_amount_decimal: string;
    /**
     * - [Go: string] Plan tier, taken from the key.
     */
    tier: string;
};
type apiDatasetResultLastBatchSummaryGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset.
     */
    dataset: string;
};
type apiDatasetResultLastBatchSummaryGetQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
    /**
     * - [Go: laketbnamez.TableName] Table of the batch in question.
     */
    table: string;
};
type apiDatasetResultLastBatchSummaryGetReq = {
    params: apiDatasetResultLastBatchSummaryGetParams;
    query: apiDatasetResultLastBatchSummaryGetQuery;
};
type apiDatasetResultLastBatchSummaryGetResp = {
    payload: apiDatasetResultLastBatchSummaryGetRespPayload;
};
type apiDatasetResultLastBatchSummaryGetRespPayload = {
    /**
     * - Summary of the batch data loaded into the store datalake.
     */
    data: apiDatasetResultLastBatchSummaryGetRespPayloadData;
};
type apiDatasetResultLastBatchSummaryGetRespPayloadData = {
    /**
     * - Summaries of distinct and null counts per column.
     */
    column_summaries: Array<apiDatasetResultLastBatchSummaryGetRespPayloadDataColumnSummariesElement>;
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
type apiDatasetResultLastBatchSummaryGetRespPayloadDataColumnSummariesElement = {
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
type apiDatasetResultRelevanceFashionCatalogGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset.
     */
    dataset: string;
};
type apiDatasetResultRelevanceFashionCatalogGetQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
};
type apiDatasetResultRelevanceFashionCatalogGetReq = {
    params: apiDatasetResultRelevanceFashionCatalogGetParams;
    query: apiDatasetResultRelevanceFashionCatalogGetQuery;
};
type apiDatasetResultRelevanceFashionCatalogGetResp = {
    payload: apiDatasetResultRelevanceFashionCatalogGetRespPayload;
};
type apiDatasetResultRelevanceFashionCatalogGetRespPayload = {
    /**
     * - Store simple catalog loaded from the datalake file.
     */
    data: Array<apiDatasetResultRelevanceFashionCatalogGetRespPayloadDataElement>;
};
type apiDatasetResultRelevanceFashionCatalogGetRespPayloadDataElement = {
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
type apiDatasetSignedUrlCreateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetSignedUrlCreateReq = {
    params: apiDatasetSignedUrlCreateParams;
    payload: apiDatasetSignedUrlCreateReqPayload;
};
type apiDatasetSignedUrlCreateReqPayload = {
    /**
     * - Paths to sign.
     */
    paths: Array<apiDatasetSignedUrlCreateReqPayloadPathsElement>;
};
type apiDatasetSignedUrlCreateReqPayloadPathsElement = {
    /**
     * - [Go: fszsignmethod.SignMethod] HTTP method the URL is signed for: GET, PUT or DELETE.
     */
    method: string;
    /**
     * - [Go: laketbpathz.Path] Lake table path to sign.
     */
    path: string;
};
type apiDatasetSignedUrlCreateResp = {
    payload: apiDatasetSignedUrlCreateRespPayload;
};
type apiDatasetSignedUrlCreateRespPayload = {
    /**
     * - Signed URLs.
     */
    urls: Array<apiDatasetSignedUrlCreateRespPayloadUrlsElement>;
};
type apiDatasetSignedUrlCreateRespPayloadUrlsElement = {
    /**
     * - [Go: string] Pre-signed storage URL.
     */
    url: string;
};
type apiDatasetSolutionsListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetSolutionsListReq = {
    params: apiDatasetSolutionsListParams;
};
type apiDatasetSolutionsListResp = {
    payload: apiDatasetSolutionsListRespPayload;
};
type apiDatasetSolutionsListRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Active solutions enabled on the dataset.
     */
    solutions: Array<apiDatasetSolutionsListRespPayloadSolutionsElement>;
};
type apiDatasetSolutionsListRespPayloadSolutionsElement = string;
type apiDatasetStoreCreateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetStoreCreateReq = {
    params: apiDatasetStoreCreateParams;
    payload: apiDatasetStoreCreateReqPayload;
};
type apiDatasetStoreCreateReqPayload = {
    /**
     * - Store details.
     */
    store: apiDatasetStoreCreateReqPayloadStore;
};
type apiDatasetStoreCreateReqPayloadStore = {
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
    solution_domains: Array<apiDatasetStoreCreateReqPayloadStoreSolutionDomainsElement>;
};
type apiDatasetStoreCreateReqPayloadStoreSolutionDomainsElement = string;
type apiDatasetStoreCreateResp = object;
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
type apiDatasetStoreListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetStoreListReq = {
    params: apiDatasetStoreListParams;
};
type apiDatasetStoreListResp = {
    payload: apiDatasetStoreListRespPayload;
};
type apiDatasetStoreListRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Stores configured for the dataset.
     */
    stores: Array<apiDatasetStoreListRespPayloadStoresElement>;
};
type apiDatasetStoreListRespPayloadStoresElement = {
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
    solution_domains: Array<apiDatasetStoreListRespPayloadStoresElementSolutionDomainsElement>;
};
type apiDatasetStoreListRespPayloadStoresElementSolutionDomainsElement = string;
type apiDatasetStripeCheckoutCreateReq = {
    payload: apiDatasetStripeCheckoutCreateReqPayload;
};
type apiDatasetStripeCheckoutCreateReqPayload = {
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
type apiDatasetStripeCheckoutCreateResp = {
    payload: apiDatasetStripeCheckoutCreateRespPayload;
};
type apiDatasetStripeCheckoutCreateRespPayload = {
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
type apiDatasetSubscriptionGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution product.
     */
    solution: string;
};
type apiDatasetSubscriptionGetReq = {
    params: apiDatasetSubscriptionGetParams;
};
type apiDatasetSubscriptionGetResp = {
    payload: apiDatasetSubscriptionGetRespPayload;
};
type apiDatasetSubscriptionGetRespPayload = {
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
type apiDatasetSubscriptionPlanUpdateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution product.
     */
    solution: string;
};
type apiDatasetSubscriptionPlanUpdateReq = {
    params: apiDatasetSubscriptionPlanUpdateParams;
    payload: apiDatasetSubscriptionPlanUpdateReqPayload;
};
type apiDatasetSubscriptionPlanUpdateReqPayload = {
    /**
     * - [Go: string] Lookup key of new Stripe price.
     */
    plan: string;
};
type apiDatasetSubscriptionPlanUpdateResp = object;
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
type apiIngestLastBatchSummaryGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
     */
    dataset: string;
};
type apiIngestLastBatchSummaryGetQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID associated with the ingestion.
     */
    store_id: string;
    /**
     * - [Go: laketbnamez.TableName] Name of the table inside the dataset.
     */
    table: string;
};
type apiIngestLastBatchSummaryGetReq = {
    params: apiIngestLastBatchSummaryGetParams;
    query: apiIngestLastBatchSummaryGetQuery;
};
type apiIngestLastBatchSummaryGetResp = {
    payload: apiIngestLastBatchSummaryGetRespPayload;
};
type apiIngestLastBatchSummaryGetRespPayload = {
    /**
     * - Summaries of distinct and null counts per column.
     */
    column_summaries: Array<apiIngestLastBatchSummaryGetRespPayloadColumnSummariesElement>;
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
type apiIngestLastBatchSummaryGetRespPayloadColumnSummariesElement = {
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
     * - AddToCart is the payload for add-to-cart events.
     */
    add_to_cart: apiIngestStreamRelevanceFashionEventReqPayloadDataElementAddToCart;
    /**
     * - Click is the payload for product click events.
     */
    click: apiIngestStreamRelevanceFashionEventReqPayloadDataElementClick;
    /**
     * - [Go: time.Time] CreatedAt is the timestamp when the event occurred.
     */
    created_at: dszTime;
    /**
     * - [Go: string] Dataset is the target dataset name populated during ingestion.
     */
    dataset: string;
    /**
     * - [Go: string] DisplayId is the optional showcase or display identifier where recommendations were presented. Deprecated: Use Params.DisplayId instead.
     */
    display_id: string;
    /**
     * - [Go: string] ID is the unique identifier for the event.
     */
    id: string;
    /**
     * - InferPostSelect is the payload for displayed recommendations after filtering and hydration. Deprecated: Use InferEventFbt instead.
     */
    infer_post_select: apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPostSelect;
    /**
     * - InferPreSelect is the payload for raw ML model recommendation candidate scoring. Deprecated: Use InferEventFbt instead.
     */
    infer_pre_select: apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPreSelect;
    /**
     * - [Go: string] IngestedAt is the timestamp when the event was ingested.
     */
    ingested_at: string;
    /**
     * - Params provides session parameters matching Func.Req.
     */
    params: apiIngestStreamRelevanceFashionEventReqPayloadDataElementParams;
    /**
     * - Partitions provides partition filters matching Func.Req.
     */
    partitions: apiIngestStreamRelevanceFashionEventReqPayloadDataElementPartitions;
    /**
     * - Purchase is the payload for purchase or order completion events.
     */
    purchase: apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchase;
    /**
     * - Recraw is the payload for raw recommendation model output events. Deprecated: Use InferEventFbt instead.
     */
    recraw: apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecraw;
    /**
     * - Recshow is the payload for recommendation display or impression events. Deprecated: Use InferEventFbt instead.
     */
    recshow: apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecshow;
    /**
     * - RemoveFromCart is the payload for remove-from-cart events.
     */
    remove_from_cart: apiIngestStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart;
    /**
     * - Search is the payload for search query events.
     */
    search: apiIngestStreamRelevanceFashionEventReqPayloadDataElementSearch;
    /**
     * - [Go: string] SessionId is the user browsing session identifier. Deprecated: Use Params.SessionId instead.
     */
    session_id: string;
    /**
     * - [Go: string] StoreId is the identifier of the store where the event occurred.
     */
    store_id: string;
    /**
     * - [Go: string] UserId is the optional identifier of the user who performed the action. Deprecated: Use Params.UserId instead.
     */
    user_id: string;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementAddToCart = {
    /**
     * - [Go: float64] Price is the SKU price at the time of adding to cart (must be non-negative).
     */
    price: number;
    /**
     * - [Go: string] SkuId is the SKU identifier added to the cart.
     */
    sku_id: string;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementClick = {
    /**
     * - [Go: float64] Price is the product/SKU price at the time of the click (must be non-negative).
     */
    price: number;
    /**
     * - [Go: string] SkuId is the SKU identifier that was clicked.
     */
    sku_id: string;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPostSelect = {
    /**
     * - Model is the recommendation model specification.
     */
    model: apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPostSelectModel;
    /**
     * - Payload contains recommendation selection metadata post business filtering.
     */
    payload: apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPostSelectPayload;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPostSelectModel = {
    /**
     * - [Go: string] Id is the identifier of the recommendation model.
     */
    id: string;
    /**
     * - [Go: string] Version is the version string of the model.
     */
    version: string;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPostSelectPayload = {
    /**
     * - [Go: string] RecId is the recommendation generation identifier.
     */
    rec_id: string;
    /**
     * - SelectedSkuIds is the list of SKU IDs selected for display to the user.
     */
    selected_sku_ids: Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPostSelectPayloadSelectedSkuIdsElement>;
    /**
     * - UnavailableSkuIds is the list of SKU IDs filtered out due to inventory or business rules.
     */
    unavailable_sku_ids: Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPostSelectPayloadUnavailableSkuIdsElement>;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPostSelectPayloadSelectedSkuIdsElement = string;
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPostSelectPayloadUnavailableSkuIdsElement = string;
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPreSelect = {
    /**
     * - Model is the recommendation model specification.
     */
    model: apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPreSelectModel;
    /**
     * - Payload contains candidate recommendations generated by the model.
     */
    payload: apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPreSelectPayload;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPreSelectModel = {
    /**
     * - [Go: string] Id is the identifier of the recommendation model.
     */
    id: string;
    /**
     * - [Go: string] Version is the version string of the model.
     */
    version: string;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPreSelectPayload = {
    /**
     * - [Go: string] RecId is the recommendation generation identifier.
     */
    rec_id: string;
    /**
     * - Results is the list of raw recommendation results evaluated by the model.
     */
    results: Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPreSelectPayloadResultsElement>;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPreSelectPayloadResultsElement = {
    /**
     * - [Go: float64] Rating is the association or prediction rating score.
     */
    rating: number;
    /**
     * - Skus is the list of matching SKUs.
     */
    skus: Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPreSelectPayloadResultsElementSkusElement>;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPreSelectPayloadResultsElementSkusElement = {
    /**
     * - [Go: string] SkuId is the SKU identifier.
     */
    sku_id: string;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementParams = {
    /**
     * - [Go: string] DisplayId is the optional showcase or display identifier where recommendations were presented.
     */
    display_id: string;
    /**
     * - [Go: string] SessionId is the user browsing session identifier.
     */
    session_id: string;
    /**
     * - [Go: string] UserId is the optional identifier of the user who performed the action.
     */
    user_id: string;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementPartitions = {
    /**
     * - [Go: string] StoreId is the identifier of the store where the event occurred.
     */
    store_id: string;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchase = {
    /**
     * - [Go: string] OrderId is the unique identifier for the purchase order.
     */
    order_id: string;
    /**
     * - Skus is the list of purchased SKU items in the order.
     */
    skus: Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement>;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement = {
    /**
     * - [Go: int64] Qtty is the quantity purchased (must be greater than 0).
     */
    qtty: number;
    /**
     * - [Go: string] SkuId is the purchased SKU identifier.
     */
    sku_id: string;
    /**
     * - [Go: float64] UnitPrice is the unit price of the SKU (must be non-negative).
     */
    unit_price: number;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecraw = {
    /**
     * - [Go: string] ModelId is the identifier of the recommendation model.
     */
    model_id: string;
    /**
     * - [Go: string] ModelVersion is the version string of the model.
     */
    model_version: string;
    /**
     * - [Go: string] Payload is the raw model recommendation output data.
     */
    payload: string;
    /**
     * - [Go: string] RecId is the recommendation generation identifier.
     */
    rec_id: string;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecshow = {
    /**
     * - [Go: string] ModelId is the identifier of the recommendation model.
     */
    model_id: string;
    /**
     * - [Go: string] ModelVersion is the version string of the model.
     */
    model_version: string;
    /**
     * - [Go: string] Payload is the recommendation display payload data.
     */
    payload: string;
    /**
     * - [Go: string] RecId is the recommendation generation identifier.
     */
    rec_id: string;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart = {
    /**
     * - [Go: float64] Price is the SKU price at the time of removal (must be non-negative).
     */
    price: number;
    /**
     * - [Go: string] SkuId is the SKU identifier removed from the cart.
     */
    sku_id: string;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementSearch = {
    /**
     * - [Go: string] Text is the search query text entered by the user.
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
type apiIngestUrlGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
     */
    dataset: string;
};
type apiIngestUrlGetReq = {
    params: apiIngestUrlGetParams;
    payload: apiIngestUrlGetReqPayload;
};
type apiIngestUrlGetReqPayload = {
    /**
     * - [Go: int] Number of presigned upload URLs to generate.
     */
    amount: number;
    /**
     * - [Go: string] Format of the files being uploaded into the lake.
     */
    format: string;
    /**
     * - Partition key/value pairs that select the table partition the files are ingested into.
     */
    partitions: Record<apiIngestUrlGetReqPayloadPartitionsKey, apiIngestUrlGetReqPayloadPartitionsValue>;
    /**
     * - [Go: laketbnamez.TableName] Name of the table, inside the dataset, that receives the uploaded files.
     */
    table: string;
};
type apiIngestUrlGetReqPayloadPartitionsKey = string;
type apiIngestUrlGetReqPayloadPartitionsValue = string;
type apiIngestUrlGetResp = {
    payload: apiIngestUrlGetRespPayload;
};
type apiIngestUrlGetRespPayload = {
    /**
     * - [Go: string] Ingestion token that identifies this ingestion and ties the uploaded files together.
     */
    ingest_id: string;
    /**
     * - Presigned PUT URLs, one per requested file; upload each file to its URL.
     */
    uploads: Array<apiIngestUrlGetRespPayloadUploadsElement>;
};
type apiIngestUrlGetRespPayloadUploadsElement = string;
type apiPipeClearStoreStartParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiPipeClearStoreStartReq = {
    params: apiPipeClearStoreStartParams;
    payload: apiPipeClearStoreStartReqPayload;
};
type apiPipeClearStoreStartReqPayload = {
    /**
     * - [Go: bool] Only log the partitions that would be deleted.
     */
    dry_run: boolean;
    /**
     * - [Go: bool] Required when the store id does not start with test.
     */
    force: boolean;
    /**
     * - [Go: string] Store whose data is deleted.
     */
    store_id: string;
};
type apiPipeClearStoreStartResp = {
    payload: apiPipeClearStoreStartRespPayload;
};
type apiPipeClearStoreStartRespPayload = {
    /**
     * - [Go: string] Pipeline run identifier.
     */
    id: string;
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
    /**
     * - Pipeline and its states.
     */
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
type apiRelevanceFashionPipeBatchIngestStartParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiRelevanceFashionPipeBatchIngestStartReq = {
    params: apiRelevanceFashionPipeBatchIngestStartParams;
    payload: apiRelevanceFashionPipeBatchIngestStartReqPayload;
};
type apiRelevanceFashionPipeBatchIngestStartReqPayload = {
    /**
     * - [Go: string] Batch ingestion id.
     */
    ingest_id: string;
    /**
     * - [Go: laketbnamez.TableName] Table that received the batch.
     */
    table: string;
};
type apiRelevanceFashionPipeBatchIngestStartResp = {
    payload: apiRelevanceFashionPipeBatchIngestStartRespPayload;
};
type apiRelevanceFashionPipeBatchIngestStartRespPayload = {
    /**
     * - [Go: string] Pipeline run identifier.
     */
    id: string;
};
type apiRelevanceFashionPipeMainStartParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiRelevanceFashionPipeMainStartReq = {
    params: apiRelevanceFashionPipeMainStartParams;
};
type apiRelevanceFashionPipeMainStartResp = {
    payload: apiRelevanceFashionPipeMainStartRespPayload;
};
type apiRelevanceFashionPipeMainStartRespPayload = {
    /**
     * - [Go: string] Pipeline run identifier.
     */
    id: string;
};
type apiRelevanceFashionSchedulerMainActivateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiRelevanceFashionSchedulerMainActivateReq = {
    params: apiRelevanceFashionSchedulerMainActivateParams;
};
type apiRelevanceFashionSchedulerMainActivateResp = object;
type apiRelevanceFashionSchedulerMainDeactivateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiRelevanceFashionSchedulerMainDeactivateReq = {
    params: apiRelevanceFashionSchedulerMainDeactivateParams;
};
type apiRelevanceFashionSchedulerMainDeactivateResp = object;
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
type apiStatecacheDeleteCacheParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: statecachename.Name] Objective/custom cache name.
     */
    name: string;
};
type apiStatecacheDeleteCacheQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID.
     */
    store_id: string;
};
type apiStatecacheDeleteCacheReq = {
    params: apiStatecacheDeleteCacheParams;
    query: apiStatecacheDeleteCacheQuery;
};
type apiStatecacheDeleteCacheResp = {
    payload: apiStatecacheDeleteCacheRespPayload;
};
type apiStatecacheDeleteCacheRespPayload = {
    /**
     * - [Go: bool] Whether the deletion succeeded.
     */
    success: boolean;
};
type apiStatecacheGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: statecachename.Name] Objective/custom cache name.
     */
    name: string;
};
type apiStatecacheGetQuery = {
    /**
     * - [Go: string] Client ETag for change validation.
     */
    etag: string;
    /**
     * - [Go: string] Client ETag (If-None-Match alias).
     */
    if_none_match: string;
    /**
     * - [Go: storeid.StoreId] Store ID.
     */
    store_id: string;
};
type apiStatecacheGetReq = {
    params: apiStatecacheGetParams;
    query: apiStatecacheGetQuery;
    headers: apiStatecacheGetReqHeaders;
};
type apiStatecacheGetReqHeaders = {
    /**
     * - [Go: string] Client ETag for conditional retrieval.
     */
    if_none_match: string;
};
type apiStatecacheGetResp = {
    headers: apiStatecacheGetRespHeaders;
    payload: apiStatecacheGetRespPayload;
};
type apiStatecacheGetRespHeaders = {
    /**
     * - [Go: string] Response ETag hash representing current cache state.
     */
    etag: string;
};
type apiStatecacheGetRespPayload = {
    /**
     * - [Go: string] Response ETag hash representing current cache state.
     */
    etag: string;
    /**
     * - [Go: bool] True if cache has not changed relative to client ETag.
     */
    no_change: boolean;
    /**
     * - Active rows in the state cache.
     */
    rows: Array<apiStatecacheGetRespPayloadRowsElement>;
};
type apiStatecacheGetRespPayloadRowsElement = {
    /**
     * - [Go: string] String payload.
     */
    data: string;
    /**
     * - [Go: int64] Unix epoch in milliseconds when row expires (nil = never expires).
     */
    expires: number;
    /**
     * - [Go: string] Unique row ID.
     */
    id: string;
    /**
     * - [Go: int64] Unix epoch in milliseconds when row was updated.
     */
    updated_at: number;
};
type apiStatecacheGetSqliteParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: statecachename.Name] Objective/custom cache name.
     */
    name: string;
};
type apiStatecacheGetSqliteQuery = {
    /**
     * - [Go: string] Client ETag for change validation.
     */
    etag: string;
    /**
     * - [Go: string] Client ETag (If-None-Match alias).
     */
    if_none_match: string;
    /**
     * - [Go: storeid.StoreId] Store ID.
     */
    store_id: string;
};
type apiStatecacheGetSqliteReq = {
    params: apiStatecacheGetSqliteParams;
    query: apiStatecacheGetSqliteQuery;
    headers: apiStatecacheGetSqliteReqHeaders;
};
type apiStatecacheGetSqliteReqHeaders = {
    /**
     * - [Go: string] Client ETag for conditional retrieval.
     */
    if_none_match: string;
};
type apiStatecacheGetSqliteResp = {
    headers: apiStatecacheGetSqliteRespHeaders;
};
type apiStatecacheGetSqliteRespHeaders = {
    /**
     * - [Go: string] Response ETag hash representing current cache state.
     */
    etag: string;
};
type apiStatecacheInitParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: statecachename.Name] Objective/custom cache name.
     */
    name: string;
};
type apiStatecacheInitQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID.
     */
    store_id: string;
};
type apiStatecacheInitReq = {
    params: apiStatecacheInitParams;
    query: apiStatecacheInitQuery;
    payload: apiStatecacheInitReqPayload;
};
type apiStatecacheInitReqPayload = {
    /**
     * - [Go: int] Maximum row size in bytes (calculated from JSON of the row object).
     */
    max_row_size: number;
    /**
     * - [Go: int] Maximum rows capacity.
     */
    max_rows: number;
};
type apiStatecacheInitResp = {
    payload: apiStatecacheInitRespPayload;
};
type apiStatecacheInitRespPayload = {
    /**
     * - [Go: bool] Whether the initialization succeeded.
     */
    success: boolean;
};
type apiStatecacheListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiStatecacheListQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID.
     */
    store_id: string;
};
type apiStatecacheListReq = {
    params: apiStatecacheListParams;
    query: apiStatecacheListQuery;
};
type apiStatecacheListResp = {
    payload: apiStatecacheListRespPayload;
};
type apiStatecacheListRespPayload = {
    /**
     * - Metadata list of matching state caches.
     */
    caches: Array<apiStatecacheListRespPayloadCachesElement>;
};
type apiStatecacheListRespPayloadCachesElement = {
    /**
     * - [Go: string] The stateCacheId.
     */
    id: string;
    /**
     * - [Go: int] The persisted max row size in bytes.
     */
    max_row_size: number;
    /**
     * - [Go: int] The persisted max capacity.
     */
    max_rows: number;
    /**
     * - [Go: int64] Unix epoch in milliseconds when the state cache was last updated.
     */
    updated_at: number;
};
type apiStatecacheUpdateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: statecachename.Name] Objective/custom cache name.
     */
    name: string;
};
type apiStatecacheUpdateQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID.
     */
    store_id: string;
};
type apiStatecacheUpdateReq = {
    params: apiStatecacheUpdateParams;
    query: apiStatecacheUpdateQuery;
    payload: apiStatecacheUpdateReqPayload;
};
type apiStatecacheUpdateReqPayload = {
    /**
     * - Row IDs to delete from the state cache.
     */
    deletes: Array<apiStatecacheUpdateReqPayloadDeletesElement>;
    /**
     * - Rows to insert or update.
     */
    puts: Array<apiStatecacheUpdateReqPayloadPutsElement>;
};
type apiStatecacheUpdateReqPayloadDeletesElement = string;
type apiStatecacheUpdateReqPayloadPutsElement = {
    /**
     * - [Go: string] String payload.
     */
    data: string;
    /**
     * - [Go: int64] Unix epoch in milliseconds when row expires (nil = never expires).
     */
    expires: number;
    /**
     * - [Go: string] Unique row ID.
     */
    id: string;
};
type apiStatecacheUpdateResp = {
    headers: apiStatecacheUpdateRespHeaders;
    payload: apiStatecacheUpdateRespPayload;
};
type apiStatecacheUpdateRespHeaders = {
    /**
     * - [Go: string] Response ETag hash representing current cache state.
     */
    etag: string;
};
type apiStatecacheUpdateRespPayload = {
    /**
     * - [Go: string] Response ETag hash representing current cache state.
     */
    etag: string;
};
type apiTfModelMetadataGetParams = {
    /**
     * - [Go: string] Model name.
     */
    model_name: string;
    /**
     * - [Go: string] Model version.
     */
    version: string;
};
type apiTfModelMetadataGetReq = {
    params: apiTfModelMetadataGetParams;
};
type apiTfModelMetadataGetResp = {
    payload: apiTfModelMetadataGetRespPayload;
};
type apiTfModelMetadataGetRespPayload = {
    /**
     * - Model input tensors.
     */
    inputs: Array<apiTfModelMetadataGetRespPayloadInputsElement>;
    /**
     * - Model output tensors.
     */
    outputs: Array<apiTfModelMetadataGetRespPayloadOutputsElement>;
};
type apiTfModelMetadataGetRespPayloadInputsElement = {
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
    shape: Array<apiTfModelMetadataGetRespPayloadInputsElementShapeElement>;
};
type apiTfModelMetadataGetRespPayloadInputsElementShapeElement = number;
type apiTfModelMetadataGetRespPayloadOutputsElement = {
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
    shape: Array<apiTfModelMetadataGetRespPayloadOutputsElementShapeElement>;
};
type apiTfModelMetadataGetRespPayloadOutputsElementShapeElement = number;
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
type apiUserAuthDeviceCodeCreateReq = {
    payload: apiUserAuthDeviceCodeCreateReqPayload;
};
type apiUserAuthDeviceCodeCreateReqPayload = {
    /**
     * - [Go: string] CLI client identifier requesting device authorization.
     */
    app: string;
};
type apiUserAuthDeviceCodeCreateResp = {
    payload: apiUserAuthDeviceCodeCreateRespPayload;
};
type apiUserAuthDeviceCodeCreateRespPayload = {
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
type apiUserAuthDeviceTokenCreateReq = {
    payload: apiUserAuthDeviceTokenCreateReqPayload;
};
type apiUserAuthDeviceTokenCreateReqPayload = {
    /**
     * - [Go: string] Secret device code returned by /auth/device/code.
     */
    device_code: string;
};
type apiUserAuthDeviceTokenCreateResp = {
    payload: apiUserAuthDeviceTokenCreateRespPayload;
};
type apiUserAuthDeviceTokenCreateRespPayload = {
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
type apiUserAuthGoogleSigninReq = {
    payload: apiUserAuthGoogleSigninReqPayload;
};
type apiUserAuthGoogleSigninReqPayload = {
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
type apiUserAuthGoogleSigninResp = {
    payload: apiUserAuthGoogleSigninRespPayload;
};
type apiUserAuthGoogleSigninRespPayload = {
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
type apiUserAuthMeGetReq = {
    headers: apiUserAuthMeGetReqHeaders;
};
type apiUserAuthMeGetReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token.
     */
    authorization: string;
};
type apiUserAuthMeGetResp = {
    payload: apiUserAuthMeGetRespPayload;
};
type apiUserAuthMeGetRespPayload = {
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
    providers: Array<apiUserAuthMeGetRespPayloadProvidersElement>;
    /**
     * - [Go: string] User unique identifier.
     */
    user_id: string;
};
type apiUserAuthMeGetRespPayloadProvidersElement = string;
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
type apiUserConfSettingsGetResp = {
    payload: apiUserConfSettingsGetRespPayload;
};
type apiUserConfSettingsGetRespPayload = {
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
     * - [Go: int8] Whether event originated from recommendation.
     */
    from_rec: number;
    /**
     * - [Go: int64] Event count.
     */
    qt_events: number;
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
};
type sdkFuncRelevanceFashionFbtOutput = {
    /**
     * - Raw model recommendation predictions.
     */
    pre_select: sdkFuncRelevanceFashionFbtPre_select;
    /**
     * - Post-select showcase presentation data.
     */
    post_select: sdkFuncRelevanceFashionFbtPost_select;
    /**
     * - Recommendation generation identifier.
     */
    rec_id: string;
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
type sdkFuncRelevanceFashionFbtParams = {
    /**
     * - [Go: string] Showcase or display identifier.
     */
    display_id: string;
    /**
     * - [Go: int] Optional maximum number of candidates.
     */
    max_results: number;
    /**
     * - [Go: string] Session identifier.
     */
    session_id: string;
    /**
     * - Target SKUs to find matches for.
     */
    skus: Array<sdkFuncRelevanceFashionFbtParamsSkusElement>;
    /**
     * - [Go: string] User identifier.
     */
    user_id: string;
};
type sdkFuncRelevanceFashionFbtParamsSkusElement = {
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
};
type sdkFuncRelevanceFashionFbtPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
    /**
     * - [Go: string] Model version partition.
     */
    version: string;
};
type sdkFuncRelevanceFashionFbtPost_select = {
    /**
     * - [Go: any] Showcase-level display enrich metadata.
     */
    enrich: any;
    /**
     * - Selected SKU IDs displayed to the user.
     */
    selected_sku_ids: Array<sdkFuncRelevanceFashionFbtPost_selectSelectedSkuIdsElement>;
    /**
     * - Recommendation SKU IDs filtered out due to inventory or business rules.
     */
    unavailable_sku_ids: Array<sdkFuncRelevanceFashionFbtPost_selectUnavailableSkuIdsElement>;
};
type sdkFuncRelevanceFashionFbtPost_selectSelectedSkuIdsElement = string;
type sdkFuncRelevanceFashionFbtPost_selectUnavailableSkuIdsElement = string;
type sdkFuncRelevanceFashionFbtPre_select = {
    /**
     * - [Go: string] Recommendation generation identifier.
     */
    rec_id: string;
    /**
     * - Raw model recommendation results.
     */
    results: Array<sdkFuncRelevanceFashionFbtPre_selectResultsElement>;
};
type sdkFuncRelevanceFashionFbtPre_selectResultsElement = {
    /**
     * - [Go: float64] Result rating.
     */
    rating: number;
    /**
     * - Matching SKUs.
     */
    skus: Array<sdkFuncRelevanceFashionFbtPre_selectResultsElementSkusElement>;
};
type sdkFuncRelevanceFashionFbtPre_selectResultsElementSkusElement = {
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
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
    /**
     * - Recommendation generation identifier.
     */
    rec_id: string;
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
 * apiDatasetCustomerPortalCreate params
 * @typedef {object} apiDatasetCustomerPortalCreateParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetCustomerPortalCreate Request
 * @typedef {object} apiDatasetCustomerPortalCreateReq
 * @property {apiDatasetCustomerPortalCreateParams} params
 * @property {apiDatasetCustomerPortalCreateReqPayload} payload
 */
/**
 * apiDatasetCustomerPortalCreate reqPayload
 * @typedef {object} apiDatasetCustomerPortalCreateReqPayload
 * @property {string} locale - [Go: string] Preferred locale for customer portal.
 * @property {string} return_url - [Go: string] Return URL after customer portal session.
 */
/**
 * apiDatasetCustomerPortalCreate Response
 * @typedef {object} apiDatasetCustomerPortalCreateResp
 * @property {apiDatasetCustomerPortalCreateRespPayload} payload
 */
/**
 * apiDatasetCustomerPortalCreate respPayload
 * @typedef {object} apiDatasetCustomerPortalCreateRespPayload
 * @property {string} url - [Go: string] Stripe customer portal URL.
 */
/**
 * apiDatasetDatasetsList params
 * @typedef {object} apiDatasetDatasetsListParams
 * @property {string} userId - [Go: string] User identifier (id).
 */
/**
 * apiDatasetDatasetsList Request
 * @typedef {object} apiDatasetDatasetsListReq
 * @property {apiDatasetDatasetsListParams} params
 */
/**
 * apiDatasetDatasetsList Response
 * @typedef {object} apiDatasetDatasetsListResp
 * @property {apiDatasetDatasetsListRespPayload} payload
 */
/**
 * apiDatasetDatasetsList respPayload
 * @typedef {object} apiDatasetDatasetsListRespPayload
 * @property {Array<apiDatasetDatasetsListRespPayloadDatasetsElement>} datasets - List of datasets available to the user.
 */
/**
 * Dataset represents an Infinity6 dataset container and permissions.
 * @typedef {object} apiDatasetDatasetsListRespPayloadDatasetsElement
 * @property {Grant} grants - [Go: grants.Grant] Compact grant bitmask held by the user on this dataset.
 * @property {string} id - [Go: string] Unique identifier of the dataset.
 * @property {string} name - [Go: string] Human-readable name of the dataset.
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
 * @property {string} domain - [Go: domain.Domain] Business domain the solution runs on for the store, such as fashion.
 * @property {string} solution - [Go: solution.Solution] Solution product of the store, such as relevance.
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
 * apiDatasetPaymentAutoRenewUpdate params
 * @typedef {object} apiDatasetPaymentAutoRenewUpdateParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} solution - [Go: solution.Solution] Solution domain.
 */
/**
 * apiDatasetPaymentAutoRenewUpdate Request
 * @typedef {object} apiDatasetPaymentAutoRenewUpdateReq
 * @property {apiDatasetPaymentAutoRenewUpdateParams} params
 * @property {apiDatasetPaymentAutoRenewUpdateReqPayload} payload
 */
/**
 * apiDatasetPaymentAutoRenewUpdate reqPayload
 * @typedef {object} apiDatasetPaymentAutoRenewUpdateReqPayload
 * @property {boolean} auto_renew - [Go: bool] Auto-renew preference flag.
 */
/**
 * apiDatasetPaymentAutoRenewUpdate Response
 * @typedef {object} apiDatasetPaymentAutoRenewUpdateResp
 */
/**
 * apiDatasetPaymentsList params
 * @typedef {object} apiDatasetPaymentsListParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetPaymentsList Request
 * @typedef {object} apiDatasetPaymentsListReq
 * @property {apiDatasetPaymentsListParams} params
 */
/**
 * apiDatasetPaymentsList Response
 * @typedef {object} apiDatasetPaymentsListResp
 * @property {apiDatasetPaymentsListRespPayload} payload
 */
/**
 * apiDatasetPaymentsList respPayload
 * @typedef {object} apiDatasetPaymentsListRespPayload
 * @property {Array<apiDatasetPaymentsListRespPayloadPaymentsElement>} payments - Payment invoice records.
 */
/**
 * @typedef {object} apiDatasetPaymentsListRespPayloadPaymentsElement
 * @property {number} amount_due - [Go: int64] Amount due, in the minor unit of the currency.
 * @property {number} amount_paid - [Go: int64] Amount paid, in the minor unit of the currency.
 * @property {dszTime} created - [Go: time.Time] When the invoice was created (UTC).
 * @property {string} currency - [Go: string] Three-letter ISO currency code, in lowercase.
 * @property {string} id - [Go: string] Stripe invoice identifier.
 * @property {string} invoice_pdf_url - [Go: string] URL to download the invoice PDF.
 * @property {Array<apiDatasetPaymentsListRespPayloadPaymentsElementLinesElement>} lines - Invoice line items.
 * @property {string} number - [Go: string] Invoice number, as shown on the invoice.
 * @property {dszTime} period_end - [Go: time.Time] End of the billing period (UTC).
 * @property {dszTime} period_start - [Go: time.Time] Start of the billing period (UTC).
 * @property {string} receipt_pdf_url - [Go: string] URL to download the receipt PDF.
 * @property {string} status - [Go: string] Stripe invoice status: draft, open, paid, uncollectible or void.
 */
/**
 * @typedef {object} apiDatasetPaymentsListRespPayloadPaymentsElementLinesElement
 * @property {number} amount - [Go: int64] Line amount, in the minor unit of the currency.
 * @property {string} description - [Go: string] Line description, as shown on the invoice.
 * @property {string} id - [Go: string] Stripe invoice line identifier.
 * @property {string} solution - [Go: solution.Solution] Solution product the line charges for.
 */
/**
 * apiDatasetPlansList params
 * @typedef {object} apiDatasetPlansListParams
 * @property {string} solution - [Go: solution.Solution] Solution product identifier.
 */
/**
 * apiDatasetPlansList Request
 * @typedef {object} apiDatasetPlansListReq
 * @property {apiDatasetPlansListParams} params
 */
/**
 * apiDatasetPlansList Response
 * @typedef {object} apiDatasetPlansListResp
 * @property {apiDatasetPlansListRespPayload} payload
 */
/**
 * apiDatasetPlansList respPayload
 * @typedef {object} apiDatasetPlansListRespPayload
 * @property {Array<apiDatasetPlansListRespPayloadPlansElement>} plans - Available subscription plans.
 */
/**
 * @typedef {object} apiDatasetPlansListRespPayloadPlansElement
 * @property {number} amount - [Go: int64] License price, in the minor unit of the currency. Kept for compatibility; equals lic_amount.
 * @property {string} currency - [Go: string] Three-letter ISO currency code, in lowercase.
 * @property {string} description - [Go: string] Description of the license price, from Stripe.
 * @property {string} frequency - [Go: string] Billing frequency, taken from the key.
 * @property {number} included_requests - [Go: int64] Requests included for free each period. Absent when not informed or unlimited.
 * @property {boolean} included_requests_unlimited - [Go: bool] Whether requests are free with no limit.
 * @property {string} key - [Go: string] Plan lookup key, in the form {solution}_{tier}_{frequency}_{name}.
 * @property {number} lic_amount - [Go: int64] License price, in the minor unit of the currency.
 * @property {string} name - [Go: string] Plan name, taken from the key.
 * @property {number} req_amount - [Go: int64] Request price, in the minor unit of the currency.
 * @property {string} req_amount_decimal - [Go: string] Price per request above the included requests, in cents with decimal places, as Stripe returns it. Empty when Stripe has no such value.
 * @property {string} tier - [Go: string] Plan tier, taken from the key.
 */
/**
 * apiDatasetResultLastBatchSummaryGet params
 * @typedef {object} apiDatasetResultLastBatchSummaryGetParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset.
 */
/**
 * apiDatasetResultLastBatchSummaryGet query
 * @typedef {object} apiDatasetResultLastBatchSummaryGetQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID to query.
 * @property {string} table - [Go: laketbnamez.TableName] Table of the batch in question.
 */
/**
 * apiDatasetResultLastBatchSummaryGet Request
 * @typedef {object} apiDatasetResultLastBatchSummaryGetReq
 * @property {apiDatasetResultLastBatchSummaryGetParams} params
 * @property {apiDatasetResultLastBatchSummaryGetQuery} query
 */
/**
 * apiDatasetResultLastBatchSummaryGet Response
 * @typedef {object} apiDatasetResultLastBatchSummaryGetResp
 * @property {apiDatasetResultLastBatchSummaryGetRespPayload} payload
 */
/**
 * apiDatasetResultLastBatchSummaryGet respPayload
 * @typedef {object} apiDatasetResultLastBatchSummaryGetRespPayload
 * @property {apiDatasetResultLastBatchSummaryGetRespPayloadData} data - Summary of the batch data loaded into the store datalake.
 */
/**
 * Summary of the batch data loaded into the store datalake.
 * @typedef {object} apiDatasetResultLastBatchSummaryGetRespPayloadData
 * @property {Array<apiDatasetResultLastBatchSummaryGetRespPayloadDataColumnSummariesElement>} column_summaries - Summaries of distinct and null counts per column.
 * @property {string} ingested_at - [Go: string] Batch ingestion date.
 * @property {number} row_count - [Go: int] Number of rows in the batch.
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * @typedef {object} apiDatasetResultLastBatchSummaryGetRespPayloadDataColumnSummariesElement
 * @property {string} column_name - [Go: string] Name of the column.
 * @property {number} distinct_count - [Go: int] Number of distinct values in the column.
 * @property {number} null_count - [Go: int] Number of null values in the column.
 */
/**
 * apiDatasetResultRelevanceFashionCatalogGet params
 * @typedef {object} apiDatasetResultRelevanceFashionCatalogGetParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset.
 */
/**
 * apiDatasetResultRelevanceFashionCatalogGet query
 * @typedef {object} apiDatasetResultRelevanceFashionCatalogGetQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID to query.
 */
/**
 * apiDatasetResultRelevanceFashionCatalogGet Request
 * @typedef {object} apiDatasetResultRelevanceFashionCatalogGetReq
 * @property {apiDatasetResultRelevanceFashionCatalogGetParams} params
 * @property {apiDatasetResultRelevanceFashionCatalogGetQuery} query
 */
/**
 * apiDatasetResultRelevanceFashionCatalogGet Response
 * @typedef {object} apiDatasetResultRelevanceFashionCatalogGetResp
 * @property {apiDatasetResultRelevanceFashionCatalogGetRespPayload} payload
 */
/**
 * apiDatasetResultRelevanceFashionCatalogGet respPayload
 * @typedef {object} apiDatasetResultRelevanceFashionCatalogGetRespPayload
 * @property {Array<apiDatasetResultRelevanceFashionCatalogGetRespPayloadDataElement>} data - Store simple catalog loaded from the datalake file.
 */
/**
 * @typedef {object} apiDatasetResultRelevanceFashionCatalogGetRespPayloadDataElement
 * @property {string} sku_ds - [Go: string] SKU description.
 * @property {string} sku_id - [Go: string] SKU identifier.
 * @property {string} store_id - [Go: storeid.StoreId] Store identifier.
 */
/**
 * apiDatasetSignedUrlCreate params
 * @typedef {object} apiDatasetSignedUrlCreateParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetSignedUrlCreate Request
 * @typedef {object} apiDatasetSignedUrlCreateReq
 * @property {apiDatasetSignedUrlCreateParams} params
 * @property {apiDatasetSignedUrlCreateReqPayload} payload
 */
/**
 * apiDatasetSignedUrlCreate reqPayload
 * @typedef {object} apiDatasetSignedUrlCreateReqPayload
 * @property {Array<apiDatasetSignedUrlCreateReqPayloadPathsElement>} paths - Paths to sign.
 */
/**
 * @typedef {object} apiDatasetSignedUrlCreateReqPayloadPathsElement
 * @property {string} method - [Go: fszsignmethod.SignMethod] HTTP method the URL is signed for: GET, PUT or DELETE.
 * @property {string} path - [Go: laketbpathz.Path] Lake table path to sign.
 */
/**
 * apiDatasetSignedUrlCreate Response
 * @typedef {object} apiDatasetSignedUrlCreateResp
 * @property {apiDatasetSignedUrlCreateRespPayload} payload
 */
/**
 * apiDatasetSignedUrlCreate respPayload
 * @typedef {object} apiDatasetSignedUrlCreateRespPayload
 * @property {Array<apiDatasetSignedUrlCreateRespPayloadUrlsElement>} urls - Signed URLs.
 */
/**
 * @typedef {object} apiDatasetSignedUrlCreateRespPayloadUrlsElement
 * @property {string} url - [Go: string] Pre-signed storage URL.
 */
/**
 * apiDatasetSolutionsList params
 * @typedef {object} apiDatasetSolutionsListParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetSolutionsList Request
 * @typedef {object} apiDatasetSolutionsListReq
 * @property {apiDatasetSolutionsListParams} params
 */
/**
 * apiDatasetSolutionsList Response
 * @typedef {object} apiDatasetSolutionsListResp
 * @property {apiDatasetSolutionsListRespPayload} payload
 */
/**
 * apiDatasetSolutionsList respPayload
 * @typedef {object} apiDatasetSolutionsListRespPayload
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {Array<apiDatasetSolutionsListRespPayloadSolutionsElement>} solutions - Active solutions enabled on the dataset.
 */
/**
 * [Go: solution.Solution]
 * @typedef {string} apiDatasetSolutionsListRespPayloadSolutionsElement
 */
/**
 * apiDatasetStoreCreate params
 * @typedef {object} apiDatasetStoreCreateParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetStoreCreate Request
 * @typedef {object} apiDatasetStoreCreateReq
 * @property {apiDatasetStoreCreateParams} params
 * @property {apiDatasetStoreCreateReqPayload} payload
 */
/**
 * apiDatasetStoreCreate reqPayload
 * @typedef {object} apiDatasetStoreCreateReqPayload
 * @property {apiDatasetStoreCreateReqPayloadStore} store - Store details.
 */
/**
 * Store details.
 * @typedef {object} apiDatasetStoreCreateReqPayloadStore
 * @property {string} id - [Go: storeid.StoreId] Unique identifier of the store.
 * @property {string} name - [Go: string] Human-readable name of the store.
 * @property {Array<apiDatasetStoreCreateReqPayloadStoreSolutionDomainsElement>} solution_domains - Solution domains associated with this store.
 */
/**
 * [Go: solutiondomain.SolutionDomain] Solution domain association.
 * @typedef {string} apiDatasetStoreCreateReqPayloadStoreSolutionDomainsElement
 */
/**
 * apiDatasetStoreCreate Response
 * @typedef {object} apiDatasetStoreCreateResp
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
 * apiDatasetStoreList params
 * @typedef {object} apiDatasetStoreListParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetStoreList Request
 * @typedef {object} apiDatasetStoreListReq
 * @property {apiDatasetStoreListParams} params
 */
/**
 * apiDatasetStoreList Response
 * @typedef {object} apiDatasetStoreListResp
 * @property {apiDatasetStoreListRespPayload} payload
 */
/**
 * apiDatasetStoreList respPayload
 * @typedef {object} apiDatasetStoreListRespPayload
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {Array<apiDatasetStoreListRespPayloadStoresElement>} stores - Stores configured for the dataset.
 */
/**
 * Store configuration object details.
 * @typedef {object} apiDatasetStoreListRespPayloadStoresElement
 * @property {string} id - [Go: storeid.StoreId] Unique identifier of the store.
 * @property {string} name - [Go: string] Human-readable name of the store.
 * @property {Array<apiDatasetStoreListRespPayloadStoresElementSolutionDomainsElement>} solution_domains - Solution domains associated with this store.
 */
/**
 * [Go: solutiondomain.SolutionDomain] Solution domain association.
 * @typedef {string} apiDatasetStoreListRespPayloadStoresElementSolutionDomainsElement
 */
/**
 * apiDatasetStripeCheckoutCreate Request
 * @typedef {object} apiDatasetStripeCheckoutCreateReq
 * @property {apiDatasetStripeCheckoutCreateReqPayload} payload
 */
/**
 * apiDatasetStripeCheckoutCreate reqPayload
 * @typedef {object} apiDatasetStripeCheckoutCreateReqPayload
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
 * apiDatasetStripeCheckoutCreate Response
 * @typedef {object} apiDatasetStripeCheckoutCreateResp
 * @property {apiDatasetStripeCheckoutCreateRespPayload} payload
 */
/**
 * apiDatasetStripeCheckoutCreate respPayload
 * @typedef {object} apiDatasetStripeCheckoutCreateRespPayload
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier created after payment.
 * @property {string} id - [Go: string] Checkout session ID.
 * @property {string} url - [Go: string] Checkout session URL.
 */
/**
 * apiDatasetSubscriptionGet params
 * @typedef {object} apiDatasetSubscriptionGetParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} solution - [Go: solution.Solution] Solution product.
 */
/**
 * apiDatasetSubscriptionGet Request
 * @typedef {object} apiDatasetSubscriptionGetReq
 * @property {apiDatasetSubscriptionGetParams} params
 */
/**
 * apiDatasetSubscriptionGet Response
 * @typedef {object} apiDatasetSubscriptionGetResp
 * @property {apiDatasetSubscriptionGetRespPayload} payload
 */
/**
 * apiDatasetSubscriptionGet respPayload
 * @typedef {object} apiDatasetSubscriptionGetRespPayload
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
 * apiDatasetSubscriptionPlanUpdate params
 * @typedef {object} apiDatasetSubscriptionPlanUpdateParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} solution - [Go: solution.Solution] Solution product.
 */
/**
 * apiDatasetSubscriptionPlanUpdate Request
 * @typedef {object} apiDatasetSubscriptionPlanUpdateReq
 * @property {apiDatasetSubscriptionPlanUpdateParams} params
 * @property {apiDatasetSubscriptionPlanUpdateReqPayload} payload
 */
/**
 * apiDatasetSubscriptionPlanUpdate reqPayload
 * @typedef {object} apiDatasetSubscriptionPlanUpdateReqPayload
 * @property {string} plan - [Go: string] Lookup key of new Stripe price.
 */
/**
 * apiDatasetSubscriptionPlanUpdate Response
 * @typedef {object} apiDatasetSubscriptionPlanUpdateResp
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
 * apiIngestLastBatchSummaryGet params
 * @typedef {object} apiIngestLastBatchSummaryGetParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
 */
/**
 * apiIngestLastBatchSummaryGet query
 * @typedef {object} apiIngestLastBatchSummaryGetQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID associated with the ingestion.
 * @property {string} table - [Go: laketbnamez.TableName] Name of the table inside the dataset.
 */
/**
 * apiIngestLastBatchSummaryGet Request
 * @typedef {object} apiIngestLastBatchSummaryGetReq
 * @property {apiIngestLastBatchSummaryGetParams} params
 * @property {apiIngestLastBatchSummaryGetQuery} query
 */
/**
 * apiIngestLastBatchSummaryGet Response
 * @typedef {object} apiIngestLastBatchSummaryGetResp
 * @property {apiIngestLastBatchSummaryGetRespPayload} payload
 */
/**
 * apiIngestLastBatchSummaryGet respPayload
 * @typedef {object} apiIngestLastBatchSummaryGetRespPayload
 * @property {Array<apiIngestLastBatchSummaryGetRespPayloadColumnSummariesElement>} column_summaries - Summaries of distinct and null counts per column.
 * @property {string} ingested_at - [Go: string] Timestamp when the batch was successfully ingested.
 * @property {number} row_count - [Go: int] Total number of successfully ingested rows.
 * @property {string} store_id - [Go: storeid.StoreId] Store ID associated with the ingestion.
 */
/**
 * Summary of distinct and null counts for a single column.
 * @typedef {object} apiIngestLastBatchSummaryGetRespPayloadColumnSummariesElement
 * @property {string} column_name - [Go: string] Name of the column.
 * @property {number} distinct_count - [Go: int] Number of distinct values in the column.
 * @property {number} null_count - [Go: int] Number of null values in the column.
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
 * Event represents an interaction event in the Relevance Fashion domain. Validation rules: - ID, StoreId, and CreatedAt are required. - Exactly one event payload (Click, AddToCart, RemoveFromCart, Search, Purchase, Recraw, Recshow, InferPreSelect, InferPostSelect) must be set. - SessionId, DisplayId, and UserId are optional. - Dataset and IngestedAt are read-only fields populated by the system during ingestion.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElement
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementAddToCart} add_to_cart - AddToCart is the payload for add-to-cart events.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementClick} click - Click is the payload for product click events.
 * @property {dszTime} created_at - [Go: time.Time] CreatedAt is the timestamp when the event occurred.
 * @property {string} dataset - [Go: string] Dataset is the target dataset name populated during ingestion.
 * @property {string} display_id - [Go: string] DisplayId is the optional showcase or display identifier where recommendations were presented. Deprecated: Use Params.DisplayId instead.
 * @property {string} id - [Go: string] ID is the unique identifier for the event.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPostSelect} infer_post_select - InferPostSelect is the payload for displayed recommendations after filtering and hydration. Deprecated: Use InferEventFbt instead.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPreSelect} infer_pre_select - InferPreSelect is the payload for raw ML model recommendation candidate scoring. Deprecated: Use InferEventFbt instead.
 * @property {string} ingested_at - [Go: string] IngestedAt is the timestamp when the event was ingested.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementParams} params - Params provides session parameters matching Func.Req.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementPartitions} partitions - Partitions provides partition filters matching Func.Req.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchase} purchase - Purchase is the payload for purchase or order completion events.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecraw} recraw - Recraw is the payload for raw recommendation model output events. Deprecated: Use InferEventFbt instead.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecshow} recshow - Recshow is the payload for recommendation display or impression events. Deprecated: Use InferEventFbt instead.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart} remove_from_cart - RemoveFromCart is the payload for remove-from-cart events.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementSearch} search - Search is the payload for search query events.
 * @property {string} session_id - [Go: string] SessionId is the user browsing session identifier. Deprecated: Use Params.SessionId instead.
 * @property {string} store_id - [Go: string] StoreId is the identifier of the store where the event occurred.
 * @property {string} user_id - [Go: string] UserId is the optional identifier of the user who performed the action. Deprecated: Use Params.UserId instead.
 */
/**
 * AddToCart is the payload for add-to-cart events.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementAddToCart
 * @property {number} price - [Go: float64] Price is the SKU price at the time of adding to cart (must be non-negative).
 * @property {string} sku_id - [Go: string] SkuId is the SKU identifier added to the cart.
 */
/**
 * Click is the payload for product click events.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementClick
 * @property {number} price - [Go: float64] Price is the product/SKU price at the time of the click (must be non-negative).
 * @property {string} sku_id - [Go: string] SkuId is the SKU identifier that was clicked.
 */
/**
 * InferPostSelect is the payload for displayed recommendations after filtering and hydration. Deprecated: Use InferEventFbt instead.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPostSelect
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPostSelectModel} model - Model is the recommendation model specification.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPostSelectPayload} payload - Payload contains recommendation selection metadata post business filtering.
 */
/**
 * Model is the recommendation model specification.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPostSelectModel
 * @property {string} id - [Go: string] Id is the identifier of the recommendation model.
 * @property {string} version - [Go: string] Version is the version string of the model.
 */
/**
 * Payload contains recommendation selection metadata post business filtering.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPostSelectPayload
 * @property {string} rec_id - [Go: string] RecId is the recommendation generation identifier.
 * @property {Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPostSelectPayloadSelectedSkuIdsElement>} selected_sku_ids - SelectedSkuIds is the list of SKU IDs selected for display to the user.
 * @property {Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPostSelectPayloadUnavailableSkuIdsElement>} unavailable_sku_ids - UnavailableSkuIds is the list of SKU IDs filtered out due to inventory or business rules.
 */
/**
 * [Go: string]
 * @typedef {string} apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPostSelectPayloadSelectedSkuIdsElement
 */
/**
 * [Go: string]
 * @typedef {string} apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPostSelectPayloadUnavailableSkuIdsElement
 */
/**
 * InferPreSelect is the payload for raw ML model recommendation candidate scoring. Deprecated: Use InferEventFbt instead.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPreSelect
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPreSelectModel} model - Model is the recommendation model specification.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPreSelectPayload} payload - Payload contains candidate recommendations generated by the model.
 */
/**
 * Model is the recommendation model specification.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPreSelectModel
 * @property {string} id - [Go: string] Id is the identifier of the recommendation model.
 * @property {string} version - [Go: string] Version is the version string of the model.
 */
/**
 * Payload contains candidate recommendations generated by the model.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPreSelectPayload
 * @property {string} rec_id - [Go: string] RecId is the recommendation generation identifier.
 * @property {Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPreSelectPayloadResultsElement>} results - Results is the list of raw recommendation results evaluated by the model.
 */
/**
 * InferResult represents a single recommendation rating and matching SKUs. Deprecated: Use InferEventFbtResult instead.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPreSelectPayloadResultsElement
 * @property {number} rating - [Go: float64] Rating is the association or prediction rating score.
 * @property {Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPreSelectPayloadResultsElementSkusElement>} skus - Skus is the list of matching SKUs.
 */
/**
 * InferSku represents an individual SKU identifier within an inference result. Deprecated: Use InferEventFbtSku instead.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementInferPreSelectPayloadResultsElementSkusElement
 * @property {string} sku_id - [Go: string] SkuId is the SKU identifier.
 */
/**
 * Params provides session parameters matching Func.Req.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementParams
 * @property {string} display_id - [Go: string] DisplayId is the optional showcase or display identifier where recommendations were presented.
 * @property {string} session_id - [Go: string] SessionId is the user browsing session identifier.
 * @property {string} user_id - [Go: string] UserId is the optional identifier of the user who performed the action.
 */
/**
 * Partitions provides partition filters matching Func.Req.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementPartitions
 * @property {string} store_id - [Go: string] StoreId is the identifier of the store where the event occurred.
 */
/**
 * Purchase is the payload for purchase or order completion events.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchase
 * @property {string} order_id - [Go: string] OrderId is the unique identifier for the purchase order.
 * @property {Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement>} skus - Skus is the list of purchased SKU items in the order.
 */
/**
 * PurchaseSku represents an individual SKU line item in a purchase.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement
 * @property {number} qtty - [Go: int64] Qtty is the quantity purchased (must be greater than 0).
 * @property {string} sku_id - [Go: string] SkuId is the purchased SKU identifier.
 * @property {number} unit_price - [Go: float64] UnitPrice is the unit price of the SKU (must be non-negative).
 */
/**
 * Recraw is the payload for raw recommendation model output events. Deprecated: Use InferEventFbt instead.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecraw
 * @property {string} model_id - [Go: string] ModelId is the identifier of the recommendation model.
 * @property {string} model_version - [Go: string] ModelVersion is the version string of the model.
 * @property {string} payload - [Go: string] Payload is the raw model recommendation output data.
 * @property {string} rec_id - [Go: string] RecId is the recommendation generation identifier.
 */
/**
 * Recshow is the payload for recommendation display or impression events. Deprecated: Use InferEventFbt instead.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecshow
 * @property {string} model_id - [Go: string] ModelId is the identifier of the recommendation model.
 * @property {string} model_version - [Go: string] ModelVersion is the version string of the model.
 * @property {string} payload - [Go: string] Payload is the recommendation display payload data.
 * @property {string} rec_id - [Go: string] RecId is the recommendation generation identifier.
 */
/**
 * RemoveFromCart is the payload for remove-from-cart events.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart
 * @property {number} price - [Go: float64] Price is the SKU price at the time of removal (must be non-negative).
 * @property {string} sku_id - [Go: string] SkuId is the SKU identifier removed from the cart.
 */
/**
 * Search is the payload for search query events.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementSearch
 * @property {string} text - [Go: string] Text is the search query text entered by the user.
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
 * apiIngestUrlGet params
 * @typedef {object} apiIngestUrlGetParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
 */
/**
 * apiIngestUrlGet Request
 * @typedef {object} apiIngestUrlGetReq
 * @property {apiIngestUrlGetParams} params
 * @property {apiIngestUrlGetReqPayload} payload
 */
/**
 * apiIngestUrlGet reqPayload
 * @typedef {object} apiIngestUrlGetReqPayload
 * @property {number} amount - [Go: int] Number of presigned upload URLs to generate.
 * @property {string} format - [Go: string] Format of the files being uploaded into the lake.
 * @property {Record<apiIngestUrlGetReqPayloadPartitionsKey, apiIngestUrlGetReqPayloadPartitionsValue>} partitions - Partition key/value pairs that select the table partition the files are ingested into.
 * @property {string} table - [Go: laketbnamez.TableName] Name of the table, inside the dataset, that receives the uploaded files.
 */
/**
 * [Go: string]
 * @typedef {string} apiIngestUrlGetReqPayloadPartitionsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiIngestUrlGetReqPayloadPartitionsValue
 */
/**
 * apiIngestUrlGet Response
 * @typedef {object} apiIngestUrlGetResp
 * @property {apiIngestUrlGetRespPayload} payload
 */
/**
 * apiIngestUrlGet respPayload
 * @typedef {object} apiIngestUrlGetRespPayload
 * @property {string} ingest_id - [Go: string] Ingestion token that identifies this ingestion and ties the uploaded files together.
 * @property {Array<apiIngestUrlGetRespPayloadUploadsElement>} uploads - Presigned PUT URLs, one per requested file; upload each file to its URL.
 */
/**
 * [Go: string]
 * @typedef {string} apiIngestUrlGetRespPayloadUploadsElement
 */
/**
 * apiPipeClearStoreStart params
 * @typedef {object} apiPipeClearStoreStartParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiPipeClearStoreStart Request
 * @typedef {object} apiPipeClearStoreStartReq
 * @property {apiPipeClearStoreStartParams} params
 * @property {apiPipeClearStoreStartReqPayload} payload
 */
/**
 * apiPipeClearStoreStart reqPayload
 * @typedef {object} apiPipeClearStoreStartReqPayload
 * @property {boolean} dry_run - [Go: bool] Only log the partitions that would be deleted.
 * @property {boolean} force - [Go: bool] Required when the store id does not start with test.
 * @property {string} store_id - [Go: string] Store whose data is deleted.
 */
/**
 * apiPipeClearStoreStart Response
 * @typedef {object} apiPipeClearStoreStartResp
 * @property {apiPipeClearStoreStartRespPayload} payload
 */
/**
 * apiPipeClearStoreStart respPayload
 * @typedef {object} apiPipeClearStoreStartRespPayload
 * @property {string} id - [Go: string] Pipeline run identifier.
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
 * @property {apiPipeGetRespPayloadPipeline} pipeline - Pipeline and its states.
 */
/**
 * Pipeline and its states.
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
 * Pipeline and its states.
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
 * apiRelevanceFashionPipeBatchIngestStart params
 * @typedef {object} apiRelevanceFashionPipeBatchIngestStartParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiRelevanceFashionPipeBatchIngestStart Request
 * @typedef {object} apiRelevanceFashionPipeBatchIngestStartReq
 * @property {apiRelevanceFashionPipeBatchIngestStartParams} params
 * @property {apiRelevanceFashionPipeBatchIngestStartReqPayload} payload
 */
/**
 * apiRelevanceFashionPipeBatchIngestStart reqPayload
 * @typedef {object} apiRelevanceFashionPipeBatchIngestStartReqPayload
 * @property {string} ingest_id - [Go: string] Batch ingestion id.
 * @property {string} table - [Go: laketbnamez.TableName] Table that received the batch.
 */
/**
 * apiRelevanceFashionPipeBatchIngestStart Response
 * @typedef {object} apiRelevanceFashionPipeBatchIngestStartResp
 * @property {apiRelevanceFashionPipeBatchIngestStartRespPayload} payload
 */
/**
 * apiRelevanceFashionPipeBatchIngestStart respPayload
 * @typedef {object} apiRelevanceFashionPipeBatchIngestStartRespPayload
 * @property {string} id - [Go: string] Pipeline run identifier.
 */
/**
 * apiRelevanceFashionPipeMainStart params
 * @typedef {object} apiRelevanceFashionPipeMainStartParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiRelevanceFashionPipeMainStart Request
 * @typedef {object} apiRelevanceFashionPipeMainStartReq
 * @property {apiRelevanceFashionPipeMainStartParams} params
 */
/**
 * apiRelevanceFashionPipeMainStart Response
 * @typedef {object} apiRelevanceFashionPipeMainStartResp
 * @property {apiRelevanceFashionPipeMainStartRespPayload} payload
 */
/**
 * apiRelevanceFashionPipeMainStart respPayload
 * @typedef {object} apiRelevanceFashionPipeMainStartRespPayload
 * @property {string} id - [Go: string] Pipeline run identifier.
 */
/**
 * apiRelevanceFashionSchedulerMainActivate params
 * @typedef {object} apiRelevanceFashionSchedulerMainActivateParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiRelevanceFashionSchedulerMainActivate Request
 * @typedef {object} apiRelevanceFashionSchedulerMainActivateReq
 * @property {apiRelevanceFashionSchedulerMainActivateParams} params
 */
/**
 * apiRelevanceFashionSchedulerMainActivate Response
 * @typedef {object} apiRelevanceFashionSchedulerMainActivateResp
 */
/**
 * apiRelevanceFashionSchedulerMainDeactivate params
 * @typedef {object} apiRelevanceFashionSchedulerMainDeactivateParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiRelevanceFashionSchedulerMainDeactivate Request
 * @typedef {object} apiRelevanceFashionSchedulerMainDeactivateReq
 * @property {apiRelevanceFashionSchedulerMainDeactivateParams} params
 */
/**
 * apiRelevanceFashionSchedulerMainDeactivate Response
 * @typedef {object} apiRelevanceFashionSchedulerMainDeactivateResp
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
 * apiStatecacheDeleteCache params
 * @typedef {object} apiStatecacheDeleteCacheParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} name - [Go: statecachename.Name] Objective/custom cache name.
 */
/**
 * apiStatecacheDeleteCache query
 * @typedef {object} apiStatecacheDeleteCacheQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID.
 */
/**
 * apiStatecacheDeleteCache Request
 * @typedef {object} apiStatecacheDeleteCacheReq
 * @property {apiStatecacheDeleteCacheParams} params
 * @property {apiStatecacheDeleteCacheQuery} query
 */
/**
 * apiStatecacheDeleteCache Response
 * @typedef {object} apiStatecacheDeleteCacheResp
 * @property {apiStatecacheDeleteCacheRespPayload} payload
 */
/**
 * apiStatecacheDeleteCache respPayload
 * @typedef {object} apiStatecacheDeleteCacheRespPayload
 * @property {boolean} success - [Go: bool] Whether the deletion succeeded.
 */
/**
 * apiStatecacheGet params
 * @typedef {object} apiStatecacheGetParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} name - [Go: statecachename.Name] Objective/custom cache name.
 */
/**
 * apiStatecacheGet query
 * @typedef {object} apiStatecacheGetQuery
 * @property {string} etag - [Go: string] Client ETag for change validation.
 * @property {string} if_none_match - [Go: string] Client ETag (If-None-Match alias).
 * @property {string} store_id - [Go: storeid.StoreId] Store ID.
 */
/**
 * apiStatecacheGet Request
 * @typedef {object} apiStatecacheGetReq
 * @property {apiStatecacheGetParams} params
 * @property {apiStatecacheGetQuery} query
 * @property {apiStatecacheGetReqHeaders} headers
 */
/**
 * apiStatecacheGet reqHeaders
 * @typedef {object} apiStatecacheGetReqHeaders
 * @property {string} if_none_match - [Go: string] Client ETag for conditional retrieval.
 */
/**
 * apiStatecacheGet Response
 * @typedef {object} apiStatecacheGetResp
 * @property {apiStatecacheGetRespHeaders} headers
 * @property {apiStatecacheGetRespPayload} payload
 */
/**
 * apiStatecacheGet respHeaders
 * @typedef {object} apiStatecacheGetRespHeaders
 * @property {string} etag - [Go: string] Response ETag hash representing current cache state.
 */
/**
 * apiStatecacheGet respPayload
 * @typedef {object} apiStatecacheGetRespPayload
 * @property {string} etag - [Go: string] Response ETag hash representing current cache state.
 * @property {boolean} no_change - [Go: bool] True if cache has not changed relative to client ETag.
 * @property {Array<apiStatecacheGetRespPayloadRowsElement>} rows - Active rows in the state cache.
 */
/**
 * Row represents an entry in a cache line.
 * @typedef {object} apiStatecacheGetRespPayloadRowsElement
 * @property {string} data - [Go: string] String payload.
 * @property {number} expires - [Go: int64] Unix epoch in milliseconds when row expires (nil = never expires).
 * @property {string} id - [Go: string] Unique row ID.
 * @property {number} updated_at - [Go: int64] Unix epoch in milliseconds when row was updated.
 */
/**
 * apiStatecacheGetSqlite params
 * @typedef {object} apiStatecacheGetSqliteParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} name - [Go: statecachename.Name] Objective/custom cache name.
 */
/**
 * apiStatecacheGetSqlite query
 * @typedef {object} apiStatecacheGetSqliteQuery
 * @property {string} etag - [Go: string] Client ETag for change validation.
 * @property {string} if_none_match - [Go: string] Client ETag (If-None-Match alias).
 * @property {string} store_id - [Go: storeid.StoreId] Store ID.
 */
/**
 * apiStatecacheGetSqlite Request
 * @typedef {object} apiStatecacheGetSqliteReq
 * @property {apiStatecacheGetSqliteParams} params
 * @property {apiStatecacheGetSqliteQuery} query
 * @property {apiStatecacheGetSqliteReqHeaders} headers
 */
/**
 * apiStatecacheGetSqlite reqHeaders
 * @typedef {object} apiStatecacheGetSqliteReqHeaders
 * @property {string} if_none_match - [Go: string] Client ETag for conditional retrieval.
 */
/**
 * apiStatecacheGetSqlite Response
 * @typedef {object} apiStatecacheGetSqliteResp
 * @property {apiStatecacheGetSqliteRespHeaders} headers
 */
/**
 * apiStatecacheGetSqlite respHeaders
 * @typedef {object} apiStatecacheGetSqliteRespHeaders
 * @property {string} etag - [Go: string] Response ETag hash representing current cache state.
 */
/**
 * apiStatecacheInit params
 * @typedef {object} apiStatecacheInitParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} name - [Go: statecachename.Name] Objective/custom cache name.
 */
/**
 * apiStatecacheInit query
 * @typedef {object} apiStatecacheInitQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID.
 */
/**
 * apiStatecacheInit Request
 * @typedef {object} apiStatecacheInitReq
 * @property {apiStatecacheInitParams} params
 * @property {apiStatecacheInitQuery} query
 * @property {apiStatecacheInitReqPayload} payload
 */
/**
 * apiStatecacheInit reqPayload
 * @typedef {object} apiStatecacheInitReqPayload
 * @property {number} max_row_size - [Go: int] Maximum row size in bytes (calculated from JSON of the row object).
 * @property {number} max_rows - [Go: int] Maximum rows capacity.
 */
/**
 * apiStatecacheInit Response
 * @typedef {object} apiStatecacheInitResp
 * @property {apiStatecacheInitRespPayload} payload
 */
/**
 * apiStatecacheInit respPayload
 * @typedef {object} apiStatecacheInitRespPayload
 * @property {boolean} success - [Go: bool] Whether the initialization succeeded.
 */
/**
 * apiStatecacheList params
 * @typedef {object} apiStatecacheListParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiStatecacheList query
 * @typedef {object} apiStatecacheListQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID.
 */
/**
 * apiStatecacheList Request
 * @typedef {object} apiStatecacheListReq
 * @property {apiStatecacheListParams} params
 * @property {apiStatecacheListQuery} query
 */
/**
 * apiStatecacheList Response
 * @typedef {object} apiStatecacheListResp
 * @property {apiStatecacheListRespPayload} payload
 */
/**
 * apiStatecacheList respPayload
 * @typedef {object} apiStatecacheListRespPayload
 * @property {Array<apiStatecacheListRespPayloadCachesElement>} caches - Metadata list of matching state caches.
 */
/**
 * StateCacheInfo contains metadata for a state cache without its data payload.
 * @typedef {object} apiStatecacheListRespPayloadCachesElement
 * @property {string} id - [Go: string] The stateCacheId.
 * @property {number} max_row_size - [Go: int] The persisted max row size in bytes.
 * @property {number} max_rows - [Go: int] The persisted max capacity.
 * @property {number} updated_at - [Go: int64] Unix epoch in milliseconds when the state cache was last updated.
 */
/**
 * apiStatecacheUpdate params
 * @typedef {object} apiStatecacheUpdateParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} name - [Go: statecachename.Name] Objective/custom cache name.
 */
/**
 * apiStatecacheUpdate query
 * @typedef {object} apiStatecacheUpdateQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID.
 */
/**
 * apiStatecacheUpdate Request
 * @typedef {object} apiStatecacheUpdateReq
 * @property {apiStatecacheUpdateParams} params
 * @property {apiStatecacheUpdateQuery} query
 * @property {apiStatecacheUpdateReqPayload} payload
 */
/**
 * apiStatecacheUpdate reqPayload
 * @typedef {object} apiStatecacheUpdateReqPayload
 * @property {Array<apiStatecacheUpdateReqPayloadDeletesElement>} deletes - Row IDs to delete from the state cache.
 * @property {Array<apiStatecacheUpdateReqPayloadPutsElement>} puts - Rows to insert or update.
 */
/**
 * [Go: string]
 * @typedef {string} apiStatecacheUpdateReqPayloadDeletesElement
 */
/**
 * Row represents an entry in a cache line.
 * @typedef {object} apiStatecacheUpdateReqPayloadPutsElement
 * @property {string} data - [Go: string] String payload.
 * @property {number} expires - [Go: int64] Unix epoch in milliseconds when row expires (nil = never expires).
 * @property {string} id - [Go: string] Unique row ID.
 */
/**
 * apiStatecacheUpdate Response
 * @typedef {object} apiStatecacheUpdateResp
 * @property {apiStatecacheUpdateRespHeaders} headers
 * @property {apiStatecacheUpdateRespPayload} payload
 */
/**
 * apiStatecacheUpdate respHeaders
 * @typedef {object} apiStatecacheUpdateRespHeaders
 * @property {string} etag - [Go: string] Response ETag hash representing current cache state.
 */
/**
 * apiStatecacheUpdate respPayload
 * @typedef {object} apiStatecacheUpdateRespPayload
 * @property {string} etag - [Go: string] Response ETag hash representing current cache state.
 */
/**
 * apiTfModelMetadataGet params
 * @typedef {object} apiTfModelMetadataGetParams
 * @property {string} model_name - [Go: string] Model name.
 * @property {string} version - [Go: string] Model version.
 */
/**
 * apiTfModelMetadataGet Request
 * @typedef {object} apiTfModelMetadataGetReq
 * @property {apiTfModelMetadataGetParams} params
 */
/**
 * apiTfModelMetadataGet Response
 * @typedef {object} apiTfModelMetadataGetResp
 * @property {apiTfModelMetadataGetRespPayload} payload
 */
/**
 * apiTfModelMetadataGet respPayload
 * @typedef {object} apiTfModelMetadataGetRespPayload
 * @property {Array<apiTfModelMetadataGetRespPayloadInputsElement>} inputs - Model input tensors.
 * @property {Array<apiTfModelMetadataGetRespPayloadOutputsElement>} outputs - Model output tensors.
 */
/**
 * TensorDetail describes an input or output tensor of a model.
 * @typedef {object} apiTfModelMetadataGetRespPayloadInputsElement
 * @property {string} dtype - [Go: string] Tensor data type.
 * @property {number} index - [Go: int] Tensor index.
 * @property {string} name - [Go: string] Tensor name.
 * @property {Array<apiTfModelMetadataGetRespPayloadInputsElementShapeElement>} shape - Tensor dimensions.
 */
/**
 * [Go: int]
 * @typedef {number} apiTfModelMetadataGetRespPayloadInputsElementShapeElement
 */
/**
 * TensorDetail describes an input or output tensor of a model.
 * @typedef {object} apiTfModelMetadataGetRespPayloadOutputsElement
 * @property {string} dtype - [Go: string] Tensor data type.
 * @property {number} index - [Go: int] Tensor index.
 * @property {string} name - [Go: string] Tensor name.
 * @property {Array<apiTfModelMetadataGetRespPayloadOutputsElementShapeElement>} shape - Tensor dimensions.
 */
/**
 * [Go: int]
 * @typedef {number} apiTfModelMetadataGetRespPayloadOutputsElementShapeElement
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
 * apiUserAuthDeviceCodeCreate Request
 * @typedef {object} apiUserAuthDeviceCodeCreateReq
 * @property {apiUserAuthDeviceCodeCreateReqPayload} payload
 */
/**
 * apiUserAuthDeviceCodeCreate reqPayload
 * @typedef {object} apiUserAuthDeviceCodeCreateReqPayload
 * @property {string} app - [Go: string] CLI client identifier requesting device authorization.
 */
/**
 * apiUserAuthDeviceCodeCreate Response
 * @typedef {object} apiUserAuthDeviceCodeCreateResp
 * @property {apiUserAuthDeviceCodeCreateRespPayload} payload
 */
/**
 * apiUserAuthDeviceCodeCreate respPayload
 * @typedef {object} apiUserAuthDeviceCodeCreateRespPayload
 * @property {string} device_code - [Go: string] High-entropy internal device verification code for polling.
 * @property {number} expires_in_sec - [Go: int64] Lifetime of device and user codes in seconds.
 * @property {number} interval_sec - [Go: int] Minimum polling interval in seconds.
 * @property {string} user_code - [Go: string] Human-friendly verification code displayed to the user.
 * @property {string} verification_uri - [Go: string] Base browser verification URL.
 * @property {string} verification_uri_complete - [Go: string] Pre-filled browser verification URL including the user_code.
 */
/**
 * apiUserAuthDeviceTokenCreate Request
 * @typedef {object} apiUserAuthDeviceTokenCreateReq
 * @property {apiUserAuthDeviceTokenCreateReqPayload} payload
 */
/**
 * apiUserAuthDeviceTokenCreate reqPayload
 * @typedef {object} apiUserAuthDeviceTokenCreateReqPayload
 * @property {string} device_code - [Go: string] Secret device code returned by /auth/device/code.
 */
/**
 * apiUserAuthDeviceTokenCreate Response
 * @typedef {object} apiUserAuthDeviceTokenCreateResp
 * @property {apiUserAuthDeviceTokenCreateRespPayload} payload
 */
/**
 * apiUserAuthDeviceTokenCreate respPayload
 * @typedef {object} apiUserAuthDeviceTokenCreateRespPayload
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
 * apiUserAuthGoogleSignin Request
 * @typedef {object} apiUserAuthGoogleSigninReq
 * @property {apiUserAuthGoogleSigninReqPayload} payload
 */
/**
 * apiUserAuthGoogleSignin reqPayload
 * @typedef {object} apiUserAuthGoogleSigninReqPayload
 * @property {string} app - [Go: string] Optional client application identifier.
 * @property {string} code_challenge - [Go: string] PKCE code_challenge for authorization flow.
 * @property {string} id_token - [Go: string] Google OpenID Connect ID token credential string.
 */
/**
 * apiUserAuthGoogleSignin Response
 * @typedef {object} apiUserAuthGoogleSigninResp
 * @property {apiUserAuthGoogleSigninRespPayload} payload
 */
/**
 * apiUserAuthGoogleSignin respPayload
 * @typedef {object} apiUserAuthGoogleSigninRespPayload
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
 * apiUserAuthMeGet Request
 * @typedef {object} apiUserAuthMeGetReq
 * @property {apiUserAuthMeGetReqHeaders} headers
 */
/**
 * apiUserAuthMeGet reqHeaders
 * @typedef {object} apiUserAuthMeGetReqHeaders
 * @property {string} authorization - [Go: string] User Bearer JWT access token.
 */
/**
 * apiUserAuthMeGet Response
 * @typedef {object} apiUserAuthMeGetResp
 * @property {apiUserAuthMeGetRespPayload} payload
 */
/**
 * apiUserAuthMeGet respPayload
 * @typedef {object} apiUserAuthMeGetRespPayload
 * @property {number} created_at - [Go: int64] Account creation timestamp in epoch milliseconds.
 * @property {string} email_redacted - [Go: string] Redacted email address for display.
 * @property {Array<apiUserAuthMeGetRespPayloadProvidersElement>} providers - List of linked identity providers.
 * @property {string} user_id - [Go: string] User unique identifier.
 */
/**
 * [Go: string]
 * @typedef {string} apiUserAuthMeGetRespPayloadProvidersElement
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
 * apiUserConfSettingsGet Response
 * @typedef {object} apiUserConfSettingsGetResp
 * @property {apiUserConfSettingsGetRespPayload} payload
 */
/**
 * apiUserConfSettingsGet respPayload
 * @typedef {object} apiUserConfSettingsGetRespPayload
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
 * @property {number} from_rec - [Go: int8] Whether event originated from recommendation.
 * @property {number} qt_events - [Go: int64] Event count.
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
 */
/**
 * sdkFuncRelevanceFashionFbt output
 * @typedef {object} sdkFuncRelevanceFashionFbtOutput
 * @property {sdkFuncRelevanceFashionFbtPre_select} pre_select - Raw model recommendation predictions.
 * @property {sdkFuncRelevanceFashionFbtPost_select} post_select - Post-select showcase presentation data.
 * @property {string} rec_id - Recommendation generation identifier.
 */
/**
 * One recommended sku to show, as picked by selectResults
 * @typedef {object} sdkFuncRelevanceFashionFbtOutputResultsElementSkusElementEnriched
 * @property {string} sku_id - Id of the sku. Required; the only field sent to i6 (in the recshow event)
 * @property {number} rating - Model rating, higher is more relevant. The default selectResults sets the rating of the result the sku was picked from
 * @property {*} enriched - Optional: any data your selectResults attaches to the sku (e.g. name, price, image). Returned to you as is, never sent to i6. The default selectResults does not set it
 */
/**
 * sdkFuncRelevanceFashionFbt params
 * @typedef {object} sdkFuncRelevanceFashionFbtParams
 * @property {string} display_id - [Go: string] Showcase or display identifier.
 * @property {number} max_results - [Go: int] Optional maximum number of candidates.
 * @property {string} session_id - [Go: string] Session identifier.
 * @property {Array<sdkFuncRelevanceFashionFbtParamsSkusElement>} skus - Target SKUs to find matches for.
 * @property {string} user_id - [Go: string] User identifier.
 */
/**
 * @typedef {object} sdkFuncRelevanceFashionFbtParamsSkusElement
 * @property {string} sku_id - [Go: string] SKU identifier.
 */
/**
 * sdkFuncRelevanceFashionFbt partitions
 * @typedef {object} sdkFuncRelevanceFashionFbtPartitions
 * @property {string} store_id - [Go: string] Store identifier.
 * @property {string} version - [Go: string] Model version partition.
 */
/**
 * sdkFuncRelevanceFashionFbt post_select
 * @typedef {object} sdkFuncRelevanceFashionFbtPost_select
 * @property {any} enrich - [Go: any] Showcase-level display enrich metadata.
 * @property {Array<sdkFuncRelevanceFashionFbtPost_selectSelectedSkuIdsElement>} selected_sku_ids - Selected SKU IDs displayed to the user.
 * @property {Array<sdkFuncRelevanceFashionFbtPost_selectUnavailableSkuIdsElement>} unavailable_sku_ids - Recommendation SKU IDs filtered out due to inventory or business rules.
 */
/**
 * [Go: string]
 * @typedef {string} sdkFuncRelevanceFashionFbtPost_selectSelectedSkuIdsElement
 */
/**
 * [Go: string]
 * @typedef {string} sdkFuncRelevanceFashionFbtPost_selectUnavailableSkuIdsElement
 */
/**
 * sdkFuncRelevanceFashionFbt pre_select
 * @typedef {object} sdkFuncRelevanceFashionFbtPre_select
 * @property {string} rec_id - [Go: string] Recommendation generation identifier.
 * @property {Array<sdkFuncRelevanceFashionFbtPre_selectResultsElement>} results - Raw model recommendation results.
 */
/**
 * @typedef {object} sdkFuncRelevanceFashionFbtPre_selectResultsElement
 * @property {number} rating - [Go: float64] Result rating.
 * @property {Array<sdkFuncRelevanceFashionFbtPre_selectResultsElementSkusElement>} skus - Matching SKUs.
 */
/**
 * @typedef {object} sdkFuncRelevanceFashionFbtPre_selectResultsElementSkusElement
 * @property {string} sku_id - [Go: string] SKU identifier.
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
 * @property {string} rec_id - Recommendation generation identifier.
 */
