export declare class DatasetApiSamples {
    dszCreateCustomerPortal(): Object;
    dszCreateStore(): Object;
    dszDatasetSolutions(): Object;
    dszDomainGet(): Object;
    dszGetSubscription(): Object;
    dszListDatasets(): Object;
    dszListPayments(): Object;
    dszListPlans(): Object;
    dszListStores(): Object;
    dszModelGet(): Object;
    dszResultLastBatchSummary(): Object;
    dszResultRelevanceFashionCatalog(): Object;
    dszSignedUrl(): Object;
    dszStoreDisplayCreate(): Object;
    dszStoreDisplayList(): Object;
    dszStripeCheckout(): Object;
    dszTableGet(): Object;
    dszTableList(): Object;
    dszUpdatePaymentAutoRenew(): Object;
    dszUpdateSubscriptionPlan(): Object;
    sampleFraction(): Object;
}
export declare class DatasetApis {
    _services: any;
    samples: DatasetApiSamples;
    constructor(services: any);
    dszCreateCustomerPortal(req: any, opts: any): Promise<any>;
    dszCreateStore(req: any, opts: any): Promise<any>;
    dszDatasetSolutions(req: any, opts: any): Promise<any>;
    dszDomainGet(req: any, opts: any): Promise<any>;
    dszGetSubscription(req: any, opts: any): Promise<any>;
    dszListDatasets(req: any, opts: any): Promise<any>;
    dszListPayments(req: any, opts: any): Promise<any>;
    dszListPlans(req: any, opts: any): Promise<any>;
    dszListStores(req: any, opts: any): Promise<any>;
    dszModelGet(req: any, opts: any): Promise<any>;
    dszResultLastBatchSummary(req: any, opts: any): Promise<any>;
    dszResultRelevanceFashionCatalog(req: any, opts: any): Promise<any>;
    dszSignedUrl(req: any, opts: any): Promise<any>;
    dszStoreDisplayCreate(req: any, opts: any): Promise<any>;
    dszStoreDisplayList(req: any, opts: any): Promise<any>;
    dszStripeCheckout(req: any, opts: any): Promise<any>;
    dszTableGet(req: any, opts: any): Promise<any>;
    dszTableList(req: any, opts: any): Promise<any>;
    dszUpdatePaymentAutoRenew(req: any, opts: any): Promise<any>;
    dszUpdateSubscriptionPlan(req: any, opts: any): Promise<any>;
    sampleFraction(req: any, opts: any): Promise<any>;
}
