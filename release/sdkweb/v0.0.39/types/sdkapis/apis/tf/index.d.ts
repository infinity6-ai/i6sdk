export declare class TfApiSamples {
    zModelMetadata(): Object;
    zModelPredict(): Object;
}
export declare class TfApis {
    _services: any;
    samples: TfApiSamples;
    constructor(services: any);
    zModelMetadata(req: any, opts: any): Promise<any>;
    zModelPredict(req: any, opts: any): Promise<any>;
}
