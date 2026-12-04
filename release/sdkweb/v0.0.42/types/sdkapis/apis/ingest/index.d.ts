export declare class IngestApiSamples {
    eventRelevanceFashionCatalog(): Object;
    eventRelevanceFashionEvent(): Object;
    getUrl(): Object;
    lastBatchSummary(): Object;
    streamRelevanceFashionCatalog(): Object;
    streamRelevanceFashionEvent(): Object;
}
export declare class IngestApis {
    _services: any;
    samples: IngestApiSamples;
    constructor(services: any);
    eventRelevanceFashionCatalog(req: any, opts: any): Promise<any>;
    eventRelevanceFashionEvent(req: any, opts: any): Promise<any>;
    getUrl(req: any, opts: any): Promise<any>;
    lastBatchSummary(req: any, opts: any): Promise<any>;
    streamRelevanceFashionCatalog(req: any, opts: any): Promise<any>;
    streamRelevanceFashionEvent(req: any, opts: any): Promise<any>;
}
