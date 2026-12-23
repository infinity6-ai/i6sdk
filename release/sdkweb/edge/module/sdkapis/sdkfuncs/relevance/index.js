import * as fashionDashAttachedRevenueV1Module from "./fashionDashAttachedRevenueV1.js";
import * as fashionDashCoverageV1Module from "./fashionDashCoverageV1.js";
import * as fashionDashDisplayMetricsStatusV1Module from "./fashionDashDisplayMetricsStatusV1.js";
import * as fashionDashFunnelV1Module from "./fashionDashFunnelV1.js";
import * as fashionDashImpactedMetricsByShowcaseCategoryV1Module from "./fashionDashImpactedMetricsByShowcaseCategoryV1.js";
import * as fashionDashImpactedMetricsBySkuV1Module from "./fashionDashImpactedMetricsBySkuV1.js";
import * as fashionDashListShowcaseCategoriesV1Module from "./fashionDashListShowcaseCategoriesV1.js";
import * as fashionFbtV1Module from "./fashionFbtV1.js";
function _wrapCallable(instance) {
  const fn = () => instance;
  Object.setPrototypeOf(fn, instance);
  return fn;
}
export class RelevanceFuncSamples {
  /**
   * Sample request for fashionDashAttachedRevenueV1
   * @returns {sdkFuncRelevanceFashionDashAttachedRevenueReq}
   */
  fashionDashAttachedRevenueV1() {
    return fashionDashAttachedRevenueV1Module.sample();
  }
  /**
   * Sample request for fashionDashCoverageV1
   * @returns {sdkFuncRelevanceFashionDashCoverageReq}
   */
  fashionDashCoverageV1() {
    return fashionDashCoverageV1Module.sample();
  }
  /**
   * Sample request for fashionDashDisplayMetricsStatusV1
   * @returns {sdkFuncRelevanceFashionDashDisplayMetricsStatusReq}
   */
  fashionDashDisplayMetricsStatusV1() {
    return fashionDashDisplayMetricsStatusV1Module.sample();
  }
  /**
   * Sample request for fashionDashFunnelV1
   * @returns {sdkFuncRelevanceFashionDashFunnelReq}
   */
  fashionDashFunnelV1() {
    return fashionDashFunnelV1Module.sample();
  }
  /**
   * Sample request for fashionDashImpactedMetricsByShowcaseCategoryV1
   * @returns {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq}
   */
  fashionDashImpactedMetricsByShowcaseCategoryV1() {
    return fashionDashImpactedMetricsByShowcaseCategoryV1Module.sample();
  }
  /**
   * Sample request for fashionDashImpactedMetricsBySkuV1
   * @returns {sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq}
   */
  fashionDashImpactedMetricsBySkuV1() {
    return fashionDashImpactedMetricsBySkuV1Module.sample();
  }
  /**
   * Sample request for fashionDashListShowcaseCategoriesV1
   * @returns {sdkFuncRelevanceFashionDashListShowcaseCategoriesReq}
   */
  fashionDashListShowcaseCategoriesV1() {
    return fashionDashListShowcaseCategoriesV1Module.sample();
  }
  /**
   * Sample request for fashionFbtV1
   * @returns {sdkFuncRelevanceFashionFbtReq}
   */
  fashionFbtV1() {
    return fashionFbtV1Module.sample();
  }
}
export class RelevanceFuncs {
  /**
   * Constructs a relevance client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.samples = _wrapCallable(new RelevanceFuncSamples());
  }
  /**
   * @param {sdkFuncRelevanceFashionDashAttachedRevenueReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashAttachedRevenueOutput>}
   */
  async fashionDashAttachedRevenueV1(req, opts) {
    return fashionDashAttachedRevenueV1Module.call(this._services, req, opts);
  }
  /**
   * @param {sdkFuncRelevanceFashionDashCoverageReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashCoverageOutput>}
   */
  async fashionDashCoverageV1(req, opts) {
    return fashionDashCoverageV1Module.call(this._services, req, opts);
  }
  /**
   * @param {sdkFuncRelevanceFashionDashDisplayMetricsStatusReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput>}
   */
  async fashionDashDisplayMetricsStatusV1(req, opts) {
    return fashionDashDisplayMetricsStatusV1Module.call(this._services, req, opts);
  }
  /**
   * @param {sdkFuncRelevanceFashionDashFunnelReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashFunnelOutput>}
   */
  async fashionDashFunnelV1(req, opts) {
    return fashionDashFunnelV1Module.call(this._services, req, opts);
  }
  /**
   * @param {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput>}
   */
  async fashionDashImpactedMetricsByShowcaseCategoryV1(req, opts) {
    return fashionDashImpactedMetricsByShowcaseCategoryV1Module.call(this._services, req, opts);
  }
  /**
   * @param {sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput>}
   */
  async fashionDashImpactedMetricsBySkuV1(req, opts) {
    return fashionDashImpactedMetricsBySkuV1Module.call(this._services, req, opts);
  }
  /**
   * @param {sdkFuncRelevanceFashionDashListShowcaseCategoriesReq} [req]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput>}
   */
  async fashionDashListShowcaseCategoriesV1(req, opts) {
    return fashionDashListShowcaseCategoriesV1Module.call(this._services, req, opts);
  }
  /**
   * @param {sdkFuncRelevanceFashionFbtReq} [req]
   * @param {(req: sdkFuncRelevanceFashionFbtReq, results: sdkFuncRelevanceFashionFbtOutput) => Promise<sdkFuncRelevanceFashionFbtSelected>} [selectResults]
   * @param {ServiceOptions} [opts]
   * @returns {Promise<sdkFuncRelevanceFashionFbtSelected>}
   */
  async fashionFbtV1(req, selectResults, opts) {
    return fashionFbtV1Module.call(this._services, req, selectResults, opts);
  }
}
export { _wrapCallable };
export default RelevanceFuncs;
