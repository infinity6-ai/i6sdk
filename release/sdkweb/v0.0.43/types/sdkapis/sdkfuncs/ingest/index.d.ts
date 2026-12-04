export declare class IngestFuncSamples {
    ingestUploadV1(): Object;
}
export declare class IngestFuncs {
    _services: any;
    samples: IngestFuncSamples;
    constructor(services: any);
    ingestUploadV1(req: any, opts: any): Promise<any>;
}
