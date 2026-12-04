export declare class PipeApiSamples {
    zGet(): Object;
    zList(): Object;
    zSchedulerActivateRelevanceFashionRelevanceFashionMain(): Object;
    zSchedulerDeactivateRelevanceFashionRelevanceFashionMain(): Object;
    zSchedulerList(): Object;
    zStartRelevanceFashionRelevanceFashionBatchIngest(): Object;
    zStartRelevanceFashionRelevanceFashionMain(): Object;
}
export declare class PipeApis {
    _services: any;
    samples: PipeApiSamples;
    constructor(services: any);
    zGet(req: any, opts: any): Promise<any>;
    zList(req: any, opts: any): Promise<any>;
    zSchedulerActivateRelevanceFashionRelevanceFashionMain(req: any, opts: any): Promise<any>;
    zSchedulerDeactivateRelevanceFashionRelevanceFashionMain(req: any, opts: any): Promise<any>;
    zSchedulerList(req: any, opts: any): Promise<any>;
    zStartRelevanceFashionRelevanceFashionBatchIngest(req: any, opts: any): Promise<any>;
    zStartRelevanceFashionRelevanceFashionMain(req: any, opts: any): Promise<any>;
}
