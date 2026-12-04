export declare class DatasetApiSamples {
    createCustomerPortal(): Object;
    createStore(): Object;
    datasetSolutions(): Object;
    domainGet(): Object;
    getSubscription(): Object;
    listDatasets(): Object;
    listPayments(): Object;
    listPlans(): Object;
    listStores(): Object;
    modelGet(): Object;
    resultLastBatchSummary(): Object;
    resultRelevanceFashionCatalog(): Object;
    sampleFraction(): Object;
    signedUrl(): Object;
    storeDisplayCreate(): Object;
    storeDisplayList(): Object;
    stripeCheckout(): Object;
    tableGet(): Object;
    tableList(): Object;
    updatePaymentAutoRenew(): Object;
    updateSubscriptionPlan(): Object;
}
export declare class DatasetApis {
    _services: any;
    samples: DatasetApiSamples;
    constructor(services: any);
    createCustomerPortal(req: any, opts: any): Promise<any>;
    createStore(req: any, opts: any): Promise<any>;
    datasetSolutions(req: any, opts: any): Promise<any>;
    domainGet(req: any, opts: any): Promise<any>;
    getSubscription(req: any, opts: any): Promise<any>;
    listDatasets(req: any, opts: any): Promise<any>;
    listPayments(req: any, opts: any): Promise<any>;
    listPlans(req: any, opts: any): Promise<any>;
    listStores(req: any, opts: any): Promise<any>;
    modelGet(req: any, opts: any): Promise<any>;
    resultLastBatchSummary(req: any, opts: any): Promise<any>;
    resultRelevanceFashionCatalog(req: any, opts: any): Promise<any>;
    sampleFraction(req: any, opts: any): Promise<any>;
    signedUrl(req: any, opts: any): Promise<any>;
    storeDisplayCreate(req: any, opts: any): Promise<any>;
    storeDisplayList(req: any, opts: any): Promise<any>;
    stripeCheckout(req: any, opts: any): Promise<any>;
    tableGet(req: any, opts: any): Promise<any>;
    tableList(req: any, opts: any): Promise<any>;
    updatePaymentAutoRenew(req: any, opts: any): Promise<any>;
    updateSubscriptionPlan(req: any, opts: any): Promise<any>;
}
