export declare class DatasetApiSamples {
    customerPortalCreate(): Object;
    datasetsList(): Object;
    domainGet(): Object;
    modelGet(): Object;
    paymentAutoRenewUpdate(): Object;
    paymentsList(): Object;
    plansList(): Object;
    resultLastBatchSummaryGet(): Object;
    resultRelevanceFashionCatalogGet(): Object;
    signedUrlCreate(): Object;
    solutionsList(): Object;
    storeCreate(): Object;
    storeDisplayCreate(): Object;
    storeDisplayList(): Object;
    storeList(): Object;
    stripeCheckoutCreate(): Object;
    subscriptionGet(): Object;
    subscriptionPlanUpdate(): Object;
    tableGet(): Object;
    tableList(): Object;
}
export declare class DatasetApis {
    _services: any;
    samples: DatasetApiSamples;
    constructor(services: any);
    customerPortalCreate(req: any, opts: any): Promise<any>;
    datasetsList(req: any, opts: any): Promise<any>;
    domainGet(req: any, opts: any): Promise<any>;
    modelGet(req: any, opts: any): Promise<any>;
    paymentAutoRenewUpdate(req: any, opts: any): Promise<any>;
    paymentsList(req: any, opts: any): Promise<any>;
    plansList(req: any, opts: any): Promise<any>;
    resultLastBatchSummaryGet(req: any, opts: any): Promise<any>;
    resultRelevanceFashionCatalogGet(req: any, opts: any): Promise<any>;
    signedUrlCreate(req: any, opts: any): Promise<any>;
    solutionsList(req: any, opts: any): Promise<any>;
    storeCreate(req: any, opts: any): Promise<any>;
    storeDisplayCreate(req: any, opts: any): Promise<any>;
    storeDisplayList(req: any, opts: any): Promise<any>;
    storeList(req: any, opts: any): Promise<any>;
    stripeCheckoutCreate(req: any, opts: any): Promise<any>;
    subscriptionGet(req: any, opts: any): Promise<any>;
    subscriptionPlanUpdate(req: any, opts: any): Promise<any>;
    tableGet(req: any, opts: any): Promise<any>;
    tableList(req: any, opts: any): Promise<any>;
}
