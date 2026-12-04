export declare class DashFuncSamples {
    dashQueryV1(): Object;
}
export declare class DashFuncs {
    _services: any;
    samples: DashFuncSamples;
    constructor(services: any);
    dashQueryV1(req: any, opts: any): Promise<any>;
}
