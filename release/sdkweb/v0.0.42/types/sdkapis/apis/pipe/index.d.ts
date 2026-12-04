export declare class PipeApiSamples {
    get(): Object;
    list(): Object;
    schedulerActivateRelevanceFashionRelevanceFashionMain(): Object;
    schedulerDeactivateRelevanceFashionRelevanceFashionMain(): Object;
    schedulerList(): Object;
    startRelevanceFashionRelevanceFashionBatchIngest(): Object;
    startRelevanceFashionRelevanceFashionMain(): Object;
}
export declare class PipeApis {
    _services: any;
    samples: PipeApiSamples;
    constructor(services: any);
    get(req: any, opts: any): Promise<any>;
    list(req: any, opts: any): Promise<any>;
    schedulerActivateRelevanceFashionRelevanceFashionMain(req: any, opts: any): Promise<any>;
    schedulerDeactivateRelevanceFashionRelevanceFashionMain(req: any, opts: any): Promise<any>;
    schedulerList(req: any, opts: any): Promise<any>;
    startRelevanceFashionRelevanceFashionBatchIngest(req: any, opts: any): Promise<any>;
    startRelevanceFashionRelevanceFashionMain(req: any, opts: any): Promise<any>;
}
