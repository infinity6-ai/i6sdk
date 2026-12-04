import * as relevanceFashionDashAttachedRevenueV1Module from "./relevanceFashionDashAttachedRevenueV1.js";
import * as relevanceFashionDashCoverageV1Module from "./relevanceFashionDashCoverageV1.js";
import * as relevanceFashionDashDisplayMetricsStatusV1Module from "./relevanceFashionDashDisplayMetricsStatusV1.js";
import * as relevanceFashionDashFunnelV1Module from "./relevanceFashionDashFunnelV1.js";
import * as relevanceFashionDashImpactedMetricsByShowcaseCategoryV1Module from "./relevanceFashionDashImpactedMetricsByShowcaseCategoryV1.js";
import * as relevanceFashionDashImpactedMetricsBySkuV1Module from "./relevanceFashionDashImpactedMetricsBySkuV1.js";
import * as relevanceFashionDashListShowcaseCategoriesV1Module from "./relevanceFashionDashListShowcaseCategoriesV1.js";
import * as relevanceFashionFbtV1Module from "./relevanceFashionFbtV1.js";
export class RelevanceFuncSamples {
  relevanceFashionDashAttachedRevenueV1() {
    return relevanceFashionDashAttachedRevenueV1Module.sample();
  }
  relevanceFashionDashCoverageV1() {
    return relevanceFashionDashCoverageV1Module.sample();
  }
  relevanceFashionDashDisplayMetricsStatusV1() {
    return relevanceFashionDashDisplayMetricsStatusV1Module.sample();
  }
  relevanceFashionDashFunnelV1() {
    return relevanceFashionDashFunnelV1Module.sample();
  }
  relevanceFashionDashImpactedMetricsByShowcaseCategoryV1() {
    return relevanceFashionDashImpactedMetricsByShowcaseCategoryV1Module.sample();
  }
  relevanceFashionDashImpactedMetricsBySkuV1() {
    return relevanceFashionDashImpactedMetricsBySkuV1Module.sample();
  }
  relevanceFashionDashListShowcaseCategoriesV1() {
    return relevanceFashionDashListShowcaseCategoriesV1Module.sample();
  }
  relevanceFashionFbtV1() {
    return relevanceFashionFbtV1Module.sample();
  }
}
export class RelevanceFuncs {
  constructor(services) {
    this._services = services;
    this.samples = new RelevanceFuncSamples();
  }
  async relevanceFashionDashAttachedRevenueV1(req, opts) {
    return relevanceFashionDashAttachedRevenueV1Module.call(this._services, req, opts);
  }
  async relevanceFashionDashCoverageV1(req, opts) {
    return relevanceFashionDashCoverageV1Module.call(this._services, req, opts);
  }
  async relevanceFashionDashDisplayMetricsStatusV1(req, opts) {
    return relevanceFashionDashDisplayMetricsStatusV1Module.call(this._services, req, opts);
  }
  async relevanceFashionDashFunnelV1(req, opts) {
    return relevanceFashionDashFunnelV1Module.call(this._services, req, opts);
  }
  async relevanceFashionDashImpactedMetricsByShowcaseCategoryV1(req, opts) {
    return relevanceFashionDashImpactedMetricsByShowcaseCategoryV1Module.call(this._services, req, opts);
  }
  async relevanceFashionDashImpactedMetricsBySkuV1(req, opts) {
    return relevanceFashionDashImpactedMetricsBySkuV1Module.call(this._services, req, opts);
  }
  async relevanceFashionDashListShowcaseCategoriesV1(req, opts) {
    return relevanceFashionDashListShowcaseCategoriesV1Module.call(this._services, req, opts);
  }
  async relevanceFashionFbtV1(req, opts) {
    return relevanceFashionFbtV1Module.call(this._services, req, opts);
  }
}
