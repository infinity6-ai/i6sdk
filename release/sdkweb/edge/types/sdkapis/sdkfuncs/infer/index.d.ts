export declare class InferFuncSamples {
    inferMetadataV1(): Object;
    inferRunV1(): Object;
}
export declare class InferFuncs {
    _services: any;
    samples: InferFuncSamples;
    constructor(services: any);
    inferMetadataV1(req: any, opts: any): Promise<any>;
    inferRunV1(req: any, opts: any): Promise<any>;
}
