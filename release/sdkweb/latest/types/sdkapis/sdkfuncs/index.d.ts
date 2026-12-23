import { RelevanceFuncs, RelevanceFuncSamples } from "./relevance/index.js";
export declare class ProductSamples {
    relevance: () => any;
    constructor();
}
export declare class Product {
    _services: any;
    relevance: () => any;
    samples: () => any;
    /**
     * Constructs a Product domain workflows container.
     * @param {any} services - The services manager instance.
     */
    constructor(services: any);
}
export { RelevanceFuncs, RelevanceFuncSamples, };
export default Product;
