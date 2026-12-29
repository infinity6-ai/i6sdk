import { RelevanceFuncs, RelevanceFuncSamples } from "./relevance/index.js";
export declare class ProductSamples {
    relevance: RelevanceFuncSamples;
    constructor();
}
export declare class Product {
    _services: any;
    relevance: RelevanceFuncs;
    samples: ProductSamples;
    /**
     * Constructs a Product domain workflows container.
     * @param {any} services - The services manager instance.
     */
    constructor(services: any);
}
export { RelevanceFuncs, RelevanceFuncSamples, };
export default Product;
