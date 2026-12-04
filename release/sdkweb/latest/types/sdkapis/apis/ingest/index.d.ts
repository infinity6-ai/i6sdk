export declare class IngestApiSamples {
    lastBatchSummaryGet(): Object;
    streamRelevanceFashionCatalog(): Object;
    streamRelevanceFashionEvent(): Object;
    urlGet(): Object;
}
export declare class IngestApis {
    _services: any;
    samples: IngestApiSamples;
    constructor(services: any);
    lastBatchSummaryGet(req: any, opts: any): Promise<any>;
    streamRelevanceFashionCatalog(req: any, opts: any): Promise<any>;
    streamRelevanceFashionEvent(req: any, opts: any): Promise<any>;
    urlGet(req: any, opts: any): Promise<any>;
}
