import * as productRelevanceFashionDashAttachedRevenueV1Module from "./productRelevanceFashionDashAttachedRevenueV1.js";
import * as productRelevanceFashionDashCoverageV1Module from "./productRelevanceFashionDashCoverageV1.js";
import * as productRelevanceFashionDashDisplayMetricsStatusV1Module from "./productRelevanceFashionDashDisplayMetricsStatusV1.js";
import * as productRelevanceFashionDashFunnelV1Module from "./productRelevanceFashionDashFunnelV1.js";
import * as productRelevanceFashionDashImpactedMetricsByShowcaseCategoryV1Module from "./productRelevanceFashionDashImpactedMetricsByShowcaseCategoryV1.js";
import * as productRelevanceFashionDashImpactedMetricsBySkuV1Module from "./productRelevanceFashionDashImpactedMetricsBySkuV1.js";
import * as productRelevanceFashionDashListShowcaseCategoriesV1Module from "./productRelevanceFashionDashListShowcaseCategoriesV1.js";
import * as productRelevanceFashionFbtV1Module from "./productRelevanceFashionFbtV1.js";
export class RelevanceFuncSamples {
  productRelevanceFashionDashAttachedRevenueV1() {
    return productRelevanceFashionDashAttachedRevenueV1Module.sample();
  }
  productRelevanceFashionDashCoverageV1() {
    return productRelevanceFashionDashCoverageV1Module.sample();
  }
  productRelevanceFashionDashDisplayMetricsStatusV1() {
    return productRelevanceFashionDashDisplayMetricsStatusV1Module.sample();
  }
  productRelevanceFashionDashFunnelV1() {
    return productRelevanceFashionDashFunnelV1Module.sample();
  }
  productRelevanceFashionDashImpactedMetricsByShowcaseCategoryV1() {
    return productRelevanceFashionDashImpactedMetricsByShowcaseCategoryV1Module.sample();
  }
  productRelevanceFashionDashImpactedMetricsBySkuV1() {
    return productRelevanceFashionDashImpactedMetricsBySkuV1Module.sample();
  }
  productRelevanceFashionDashListShowcaseCategoriesV1() {
    return productRelevanceFashionDashListShowcaseCategoriesV1Module.sample();
  }
  productRelevanceFashionFbtV1() {
    return productRelevanceFashionFbtV1Module.sample();
  }
}
export class RelevanceFuncs {
  constructor(services) {
    this._services = services;
    this.samples = new RelevanceFuncSamples();
  }
  async productRelevanceFashionDashAttachedRevenueV1(req, opts) {
    return productRelevanceFashionDashAttachedRevenueV1Module.call(this._services, req, opts);
  }
  async productRelevanceFashionDashCoverageV1(req, opts) {
    return productRelevanceFashionDashCoverageV1Module.call(this._services, req, opts);
  }
  async productRelevanceFashionDashDisplayMetricsStatusV1(req, opts) {
    return productRelevanceFashionDashDisplayMetricsStatusV1Module.call(this._services, req, opts);
  }
  async productRelevanceFashionDashFunnelV1(req, opts) {
    return productRelevanceFashionDashFunnelV1Module.call(this._services, req, opts);
  }
  async productRelevanceFashionDashImpactedMetricsByShowcaseCategoryV1(req, opts) {
    return productRelevanceFashionDashImpactedMetricsByShowcaseCategoryV1Module.call(this._services, req, opts);
  }
  async productRelevanceFashionDashImpactedMetricsBySkuV1(req, opts) {
    return productRelevanceFashionDashImpactedMetricsBySkuV1Module.call(this._services, req, opts);
  }
  async productRelevanceFashionDashListShowcaseCategoriesV1(req, opts) {
    return productRelevanceFashionDashListShowcaseCategoriesV1Module.call(this._services, req, opts);
  }
  async productRelevanceFashionFbtV1(req, opts) {
    return productRelevanceFashionFbtV1Module.call(this._services, req, opts);
  }
}
