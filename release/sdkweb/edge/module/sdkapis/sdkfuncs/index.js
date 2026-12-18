import { RelevanceFuncs, RelevanceFuncSamples } from "./relevance/index.js";
function _wrapCallable(instance) {
  const fn = () => instance;
  Object.setPrototypeOf(fn, instance);
  return fn;
}
export class ProductSamples {
  constructor() {
    this.relevance = _wrapCallable(new RelevanceFuncSamples());
  }
}
export class Product {
  /**
   * Constructs a Product domain workflows container.
   * @param {any} services - The services manager instance.
   */
  constructor(services) {
    this._services = services;
    this.relevance = _wrapCallable(new RelevanceFuncs(services));
    this.samples = _wrapCallable(new ProductSamples());
  }
}
export {
  RelevanceFuncs,
  RelevanceFuncSamples
};
export default Product;
