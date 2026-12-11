import { AuthFuncs, AuthFuncSamples } from "./auth/index.js";
import { DashFuncs, DashFuncSamples } from "./dash/index.js";
import { InferFuncs, InferFuncSamples } from "./infer/index.js";
import { IngestFuncs, IngestFuncSamples } from "./ingest/index.js";
import { RelevanceFuncs, RelevanceFuncSamples } from "./relevance/index.js";
import { TokensFuncs, TokensFuncSamples } from "./tokens/index.js";
declare function _wrapCallable(instance: any): () => any;
export declare class FuncSamples {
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
    /**
     * Sample request for tokensRegisterV1
     * @returns {sdkFuncTokensRegisterReq}
     */
    tokensRegisterV1(): sdkFuncTokensRegisterReq;
}
export declare class SdkFuncs {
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
     * @param {sdkFuncAuthMeReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthMeOutput>}
     */
    authMeV1(req?: sdkFuncAuthMeReq, opts?: ServiceOptions): Promise<sdkFuncAuthMeOutput>;
    /**
     * Auth Sign In
     *
     * Authenticates a user with email and password via PKCE and caches credentials.
     *
     * @param {sdkFuncAuthSignInReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthSignInOutput>}
     */
    authSignInV1(req?: sdkFuncAuthSignInReq, opts?: ServiceOptions): Promise<sdkFuncAuthSignInOutput>;
    /**
     * Auth Sign Out
     *
     * Revokes active user session on the server and removes stored credentials.
     *
     * @param {sdkFuncAuthSignOutReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthSignOutOutput>}
     */
    authSignOutV1(req?: sdkFuncAuthSignOutReq, opts?: ServiceOptions): Promise<sdkFuncAuthSignOutOutput>;
    /**
     * Auth Sign Up
     *
     * Registers a new user account with email and password credentials.
     *
     * @param {sdkFuncAuthSignUpReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthSignUpOutput>}
     */
    authSignUpV1(req?: sdkFuncAuthSignUpReq, opts?: ServiceOptions): Promise<sdkFuncAuthSignUpOutput>;
    /**
     * Dash Query
     *
     * Executes pre-aggregated analytical SQL queries against local SQLite dashboard bundles.
     *
     * @param {sdkFuncDashQueryReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncDashQueryOutput>}
     */
    dashQueryV1(req?: sdkFuncDashQueryReq, opts?: ServiceOptions): Promise<sdkFuncDashQueryOutput>;
    /**
     * Infer Metadata
     *
     * Inspects tensor signatures and input/output shapes of registered ML models.
     *
     * @param {sdkFuncInferMetadataReq} [req]
     * @param {(req: sdkFuncInferMetadataReq, results: sdkFuncInferMetadataOutput) => Promise<sdkFuncInferMetadataSelected>} [selectResults]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncInferMetadataSelected>}
     */
    inferMetadataV1(req?: sdkFuncInferMetadataReq, selectResults?: (req: sdkFuncInferMetadataReq, results: sdkFuncInferMetadataOutput) => Promise<sdkFuncInferMetadataSelected>, opts?: ServiceOptions): Promise<sdkFuncInferMetadataSelected>;
    /**
     * Infer Run
     *
     * Executes model scoring pipeline against local SQLite models.
     *
     * @param {sdkFuncInferRunReq} [req]
     * @param {(req: sdkFuncInferRunReq, results: sdkFuncInferRunOutput) => Promise<sdkFuncInferRunSelected>} [selectResults]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncInferRunSelected>}
     */
    inferRunV1(req?: sdkFuncInferRunReq, selectResults?: (req: sdkFuncInferRunReq, results: sdkFuncInferRunOutput) => Promise<sdkFuncInferRunSelected>, opts?: ServiceOptions): Promise<sdkFuncInferRunSelected>;
    /**
     * Ingest Upload
     *
     * Streams records or NDJSON files into the platform data lake.
     *
     * @param {sdkFuncIngestUploadReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncIngestUploadOutput>}
     */
    ingestUploadV1(req?: sdkFuncIngestUploadReq, opts?: ServiceOptions): Promise<sdkFuncIngestUploadOutput>;
    /**
     * Get Attached Revenue
     *
     * Gets the revenue attached to recommendations for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashAttachedRevenueReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashAttachedRevenueOutput>}
     */
    relevanceFashionDashAttachedRevenueV1(req?: sdkFuncRelevanceFashionDashAttachedRevenueReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashAttachedRevenueOutput>;
    /**
     * Get Coverage
     *
     * Gets the recommendation coverage of the catalog for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashCoverageReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashCoverageOutput>}
     */
    relevanceFashionDashCoverageV1(req?: sdkFuncRelevanceFashionDashCoverageReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashCoverageOutput>;
    /**
     * Get Display Metrics Status
     *
     * Gets recommendation metrics, revenue, session counts, and uplift status by display for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashDisplayMetricsStatusReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput>}
     */
    relevanceFashionDashDisplayMetricsStatusV1(req?: sdkFuncRelevanceFashionDashDisplayMetricsStatusReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput>;
    /**
     * Get Funnel
     *
     * Gets the event counts of the recommendation funnel for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashFunnelReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashFunnelOutput>}
     */
    relevanceFashionDashFunnelV1(req?: sdkFuncRelevanceFashionDashFunnelReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashFunnelOutput>;
    /**
     * Get Metrics by Category
     *
     * Gets the metrics impacted by recommendations by showcase category for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput>}
     */
    relevanceFashionDashImpactedMetricsByShowcaseCategoryV1(req?: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput>;
    /**
     * Get Metrics by SKU
     *
     * Gets the metrics impacted by recommendations by SKU for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput>}
     */
    relevanceFashionDashImpactedMetricsBySkuV1(req?: sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput>;
    /**
     * List Showcase Categories
     *
     * Lists the showcase categories of a store.
     *
     * @param {sdkFuncRelevanceFashionDashListShowcaseCategoriesReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput>}
     */
    relevanceFashionDashListShowcaseCategoriesV1(req?: sdkFuncRelevanceFashionDashListShowcaseCategoriesReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput>;
    /**
     * Get Bought Together
     *
     * Infers the SKUs frequently bought together with the given SKUs for a store.
     *
     * @param {sdkFuncRelevanceFashionFbtReq} [req]
     * @param {(req: sdkFuncRelevanceFashionFbtReq, results: sdkFuncRelevanceFashionFbtOutput) => Promise<sdkFuncRelevanceFashionFbtSelected>} [selectResults]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionFbtSelected>}
     */
    relevanceFashionFbtV1(req?: sdkFuncRelevanceFashionFbtReq, selectResults?: (req: sdkFuncRelevanceFashionFbtReq, results: sdkFuncRelevanceFashionFbtOutput) => Promise<sdkFuncRelevanceFashionFbtSelected>, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionFbtSelected>;
    /**
     * Tokens Access
     *
     * Retrieves a guaranteed-valid user access token string, silently refreshing if expired.
     *
     * @param {sdkFuncTokensAccessReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncTokensAccessOutput>}
     */
    tokensAccessV1(req?: sdkFuncTokensAccessReq, opts?: ServiceOptions): Promise<sdkFuncTokensAccessOutput>;
    /**
     * Tokens Ingest
     *
     * Retrieves and caches a signed ingest token for a target dataset.
     *
     * @param {sdkFuncTokensIngestReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncTokensIngestOutput>}
     */
    tokensIngestV1(req?: sdkFuncTokensIngestReq, opts?: ServiceOptions): Promise<sdkFuncTokensIngestOutput>;
    /**
     * Tokens Register
     *
     * Registers and activates an authentication token or machine key into the client token store.
     *
     * @param {sdkFuncTokensRegisterReq} [req]
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncTokensRegisterOutput>}
     */
    tokensRegisterV1(req?: sdkFuncTokensRegisterReq, opts?: ServiceOptions): Promise<sdkFuncTokensRegisterOutput>;
}
export { AuthFuncs, AuthFuncSamples, DashFuncs, DashFuncSamples, InferFuncs, InferFuncSamples, IngestFuncs, IngestFuncSamples, RelevanceFuncs, RelevanceFuncSamples, TokensFuncs, TokensFuncSamples, _wrapCallable, };
export default SdkFuncs;
