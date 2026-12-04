export declare class IngestApiSamples {
    zEventRelevanceFashionCatalog(): Object;
    zEventRelevanceFashionEvent(): Object;
    zGetUrl(): Object;
    zLastBatchSummary(): Object;
    zStreamRelevanceFashionCatalog(): Object;
    zStreamRelevanceFashionEvent(): Object;
}
export declare class IngestApis {
    _services: any;
    samples: IngestApiSamples;
    constructor(services: any);
    zEventRelevanceFashionCatalog(req: any, opts: any): Promise<any>;
    zEventRelevanceFashionEvent(req: any, opts: any): Promise<any>;
    zGetUrl(req: any, opts: any): Promise<any>;
    zLastBatchSummary(req: any, opts: any): Promise<any>;
    zStreamRelevanceFashionCatalog(req: any, opts: any): Promise<any>;
    zStreamRelevanceFashionEvent(req: any, opts: any): Promise<any>;
}
