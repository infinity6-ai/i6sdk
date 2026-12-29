import { RelevanceFuncs, RelevanceFuncSamples } from "./relevance/index.js";
export class ProductSamples {
  constructor() {
    this.relevance = new RelevanceFuncSamples();
  }
}
export class Product {
  /**
   * Constructs a Product domain workflows container.
   * @param {any} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.relevance = new RelevanceFuncs(services);
    this.samples = new ProductSamples();
  }
}
export {
  RelevanceFuncs,
  RelevanceFuncSamples
};
export default Product;
