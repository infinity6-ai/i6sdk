export declare class TfApiSamples {
    modelMetadata(): Object;
    modelPredict(): Object;
}
export declare class TfApis {
    _services: any;
    samples: TfApiSamples;
    constructor(services: any);
    modelMetadata(req: any, opts: any): Promise<any>;
    modelPredict(req: any, opts: any): Promise<any>;
}
