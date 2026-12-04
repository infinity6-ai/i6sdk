export declare class TfApiSamples {
    modelMetadataGet(): Object;
    modelPredict(): Object;
}
export declare class TfApis {
    _services: any;
    samples: TfApiSamples;
    constructor(services: any);
    modelMetadataGet(req: any, opts: any): Promise<any>;
    modelPredict(req: any, opts: any): Promise<any>;
}
