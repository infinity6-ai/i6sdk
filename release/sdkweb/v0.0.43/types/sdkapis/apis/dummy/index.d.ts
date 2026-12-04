export declare class DummyApiSamples {
    sampleFraction(): Object;
}
export declare class DummyApis {
    _services: any;
    samples: DummyApiSamples;
    constructor(services: any);
    sampleFraction(req: any, opts: any): Promise<any>;
}
