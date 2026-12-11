import { AuthFuncs, AuthFuncSamples } from "./auth/index.js";
import { DashFuncs, DashFuncSamples } from "./dash/index.js";
import { InferFuncs, InferFuncSamples } from "./infer/index.js";
import { IngestFuncs, IngestFuncSamples } from "./ingest/index.js";
import { RelevanceFuncs, RelevanceFuncSamples } from "./relevance/index.js";
import { TokensFuncs, TokensFuncSamples } from "./tokens/index.js";
function _wrapCallable(instance) {
  const fn = () => instance;
  Object.setPrototypeOf(fn, instance);
  return fn;
}
export class FuncSamples {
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
    return this.auth.meV1();
  }
  /**
   * Sample request for authSignInV1
   * @returns {sdkFuncAuthSignInReq}
   */
  authSignInV1() {
    return this.auth.signInV1();
  }
  /**
   * Sample request for authSignOutV1
   * @returns {sdkFuncAuthSignOutReq}
   */
  authSignOutV1() {
    return this.auth.signOutV1();
  }
  /**
   * Sample request for authSignUpV1
   * @returns {sdkFuncAuthSignUpReq}
   */
  authSignUpV1() {
    return this.auth.signUpV1();
  }
  /**
   * Sample request for dashQueryV1
   * @returns {sdkFuncDashQueryReq}
   */
  dashQueryV1() {
    return this.dash.queryV1();
  }
  /**
   * Sample request for inferMetadataV1
   * @returns {sdkFuncInferMetadataReq}
   */
  inferMetadataV1() {
    return this.infer.metadataV1();
  }
  /**
   * Sample request for inferRunV1
   * @returns {sdkFuncInferRunReq}
   */
  inferRunV1() {
    return this.infer.runV1();
  }
  /**
   * Sample request for ingestUploadV1
   * @returns {sdkFuncIngestUploadReq}
   */
  ingestUploadV1() {
    return this.ingest.uploadV1();
  }
  /**
   * Sample request for relevanceFashionDashAttachedRevenueV1
   * @returns {sdkFuncRelevanceFashionDashAttachedRevenueReq}
   */
  relevanceFashionDashAttachedRevenueV1() {
    return this.relevance.fashionDashAttachedRevenueV1();
  }
  /**
   * Sample request for relevanceFashionDashCoverageV1
   * @returns {sdkFuncRelevanceFashionDashCoverageReq}
   */
  relevanceFashionDashCoverageV1() {
    return this.relevance.fashionDashCoverageV1();
  }
  /**
   * Sample request for relevanceFashionDashDisplayMetricsStatusV1
   * @returns {sdkFuncRelevanceFashionDashDisplayMetricsStatusReq}
   */
  relevanceFashionDashDisplayMetricsStatusV1() {
    return this.relevance.fashionDashDisplayMetricsStatusV1();
  }
  /**
   * Sample request for relevanceFashionDashFunnelV1
   * @returns {sdkFuncRelevanceFashionDashFunnelReq}
   */
  relevanceFashionDashFunnelV1() {
    return this.relevance.fashionDashFunnelV1();
  }
  /**
   * Sample request for relevanceFashionDashImpactedMetricsByShowcaseCategoryV1
   * @returns {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq}
   */
  relevanceFashionDashImpactedMetricsByShowcaseCategoryV1() {
    return this.relevance.fashionDashImpactedMetricsByShowcaseCategoryV1();
  }
  /**
   * Sample request for relevanceFashionDashImpactedMetricsBySkuV1
   * @returns {sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq}
   */
  relevanceFashionDashImpactedMetricsBySkuV1() {
    return this.relevance.fashionDashImpactedMetricsBySkuV1();
  }
  /**
   * Sample request for relevanceFashionDashListShowcaseCategoriesV1
   * @returns {sdkFuncRelevanceFashionDashListShowcaseCategoriesReq}
   */
  relevanceFashionDashListShowcaseCategoriesV1() {
    return this.relevance.fashionDashListShowcaseCategoriesV1();
  }
  /**
   * Sample request for relevanceFashionFbtV1
   * @returns {sdkFuncRelevanceFashionFbtReq}
   */
  relevanceFashionFbtV1() {
    return this.relevance.fashionFbtV1();
  }
  /**
   * Sample request for tokensAccessV1
   * @returns {sdkFuncTokensAccessReq}
   */
  tokensAccessV1() {
    return this.tokens.accessV1();
  }
  /**
   * Sample request for tokensIngestV1
   * @returns {sdkFuncTokensIngestReq}
   */
  tokensIngestV1() {
    return this.tokens.ingestV1();
  }
  /**
   * Sample request for tokensRegisterV1
   * @returns {sdkFuncTokensRegisterReq}
   */
  tokensRegisterV1() {
    return this.tokens.registerV1();
  }
}
export class SdkFuncs {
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
   * @param {sdkFuncAuthMeReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncAuthMeOutput>}
   */
  async authMeV1(req, opts) {
    return this.auth.meV1(req, opts);
  }
  /**
   * Auth Sign In
   * 
   * Authenticates a user with email and password via PKCE and caches credentials.
   * 
   * @param {sdkFuncAuthSignInReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncAuthSignInOutput>}
   */
  async authSignInV1(req, opts) {
    return this.auth.signInV1(req, opts);
  }
  /**
   * Auth Sign Out
   * 
   * Revokes active user session on the server and removes stored credentials.
   * 
   * @param {sdkFuncAuthSignOutReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncAuthSignOutOutput>}
   */
  async authSignOutV1(req, opts) {
    return this.auth.signOutV1(req, opts);
  }
  /**
   * Auth Sign Up
   * 
   * Registers a new user account with email and password credentials.
   * 
   * @param {sdkFuncAuthSignUpReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncAuthSignUpOutput>}
   */
  async authSignUpV1(req, opts) {
    return this.auth.signUpV1(req, opts);
  }
  /**
   * Dash Query
   * 
   * Executes pre-aggregated analytical SQL queries against local SQLite dashboard bundles.
   * 
   * @param {sdkFuncDashQueryReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncDashQueryOutput>}
   */
  async dashQueryV1(req, opts) {
    return this.dash.queryV1(req, opts);
  }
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
  async inferMetadataV1(req, selectResults, opts) {
    return this.infer.metadataV1(req, selectResults, opts);
  }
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
  async inferRunV1(req, selectResults, opts) {
    return this.infer.runV1(req, selectResults, opts);
  }
  /**
   * Ingest Upload
   * 
   * Streams records or NDJSON files into the platform data lake.
   * 
   * @param {sdkFuncIngestUploadReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncIngestUploadOutput>}
   */
  async ingestUploadV1(req, opts) {
    return this.ingest.uploadV1(req, opts);
  }
  /**
   * Get Attached Revenue
   * 
   * Gets the revenue attached to recommendations for a store and period.
   * 
   * @param {sdkFuncRelevanceFashionDashAttachedRevenueReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashAttachedRevenueOutput>}
   */
  async relevanceFashionDashAttachedRevenueV1(req, opts) {
    return this.relevance.fashionDashAttachedRevenueV1(req, opts);
  }
  /**
   * Get Coverage
   * 
   * Gets the recommendation coverage of the catalog for a store and period.
   * 
   * @param {sdkFuncRelevanceFashionDashCoverageReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashCoverageOutput>}
   */
  async relevanceFashionDashCoverageV1(req, opts) {
    return this.relevance.fashionDashCoverageV1(req, opts);
  }
  /**
   * Get Display Metrics Status
   * 
   * Gets recommendation metrics, revenue, session counts, and uplift status by display for a store and period.
   * 
   * @param {sdkFuncRelevanceFashionDashDisplayMetricsStatusReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput>}
   */
  async relevanceFashionDashDisplayMetricsStatusV1(req, opts) {
    return this.relevance.fashionDashDisplayMetricsStatusV1(req, opts);
  }
  /**
   * Get Funnel
   * 
   * Gets the event counts of the recommendation funnel for a store and period.
   * 
   * @param {sdkFuncRelevanceFashionDashFunnelReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashFunnelOutput>}
   */
  async relevanceFashionDashFunnelV1(req, opts) {
    return this.relevance.fashionDashFunnelV1(req, opts);
  }
  /**
   * Get Metrics by Category
   * 
   * Gets the metrics impacted by recommendations by showcase category for a store and period.
   * 
   * @param {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput>}
   */
  async relevanceFashionDashImpactedMetricsByShowcaseCategoryV1(req, opts) {
    return this.relevance.fashionDashImpactedMetricsByShowcaseCategoryV1(req, opts);
  }
  /**
   * Get Metrics by SKU
   * 
   * Gets the metrics impacted by recommendations by SKU for a store and period.
   * 
   * @param {sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput>}
   */
  async relevanceFashionDashImpactedMetricsBySkuV1(req, opts) {
    return this.relevance.fashionDashImpactedMetricsBySkuV1(req, opts);
  }
  /**
   * List Showcase Categories
   * 
   * Lists the showcase categories of a store.
   * 
   * @param {sdkFuncRelevanceFashionDashListShowcaseCategoriesReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput>}
   */
  async relevanceFashionDashListShowcaseCategoriesV1(req, opts) {
    return this.relevance.fashionDashListShowcaseCategoriesV1(req, opts);
  }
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
  async relevanceFashionFbtV1(req, selectResults, opts) {
    return this.relevance.fashionFbtV1(req, selectResults, opts);
  }
  /**
   * Tokens Access
   * 
   * Retrieves a guaranteed-valid user access token string, silently refreshing if expired.
   * 
   * @param {sdkFuncTokensAccessReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncTokensAccessOutput>}
   */
  async tokensAccessV1(req, opts) {
    return this.tokens.accessV1(req, opts);
  }
  /**
   * Tokens Ingest
   * 
   * Retrieves and caches a signed ingest token for a target dataset.
   * 
   * @param {sdkFuncTokensIngestReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncTokensIngestOutput>}
   */
  async tokensIngestV1(req, opts) {
    return this.tokens.ingestV1(req, opts);
  }
  /**
   * Tokens Register
   * 
   * Registers and activates an authentication token or machine key into the client token store.
   * 
   * @param {sdkFuncTokensRegisterReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncTokensRegisterOutput>}
   */
  async tokensRegisterV1(req, opts) {
    return this.tokens.registerV1(req, opts);
  }
}
export {
  AuthFuncs,
  AuthFuncSamples,
  DashFuncs,
  DashFuncSamples,
  InferFuncs,
  InferFuncSamples,
  IngestFuncs,
  IngestFuncSamples,
  RelevanceFuncs,
  RelevanceFuncSamples,
  TokensFuncs,
  TokensFuncSamples,
  _wrapCallable
};
export default SdkFuncs;
