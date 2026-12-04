export declare class PipeApiSamples {
    get(): Object;
    list(): Object;
    relevanceFashionBatchIngestStart(): Object;
    relevanceFashionMainStart(): Object;
    schedulerList(): Object;
    schedulerRelevanceFashionMainActivate(): Object;
    schedulerRelevanceFashionMainDeactivate(): Object;
}
export declare class PipeApis {
    _services: any;
    samples: PipeApiSamples;
    constructor(services: any);
    get(req: any, opts: any): Promise<any>;
    list(req: any, opts: any): Promise<any>;
    relevanceFashionBatchIngestStart(req: any, opts: any): Promise<any>;
    relevanceFashionMainStart(req: any, opts: any): Promise<any>;
    schedulerList(req: any, opts: any): Promise<any>;
    schedulerRelevanceFashionMainActivate(req: any, opts: any): Promise<any>;
    schedulerRelevanceFashionMainDeactivate(req: any, opts: any): Promise<any>;
}
