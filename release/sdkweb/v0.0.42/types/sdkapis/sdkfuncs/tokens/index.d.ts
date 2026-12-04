export declare class TokensFuncSamples {
    tokensAccessV1(): Object;
    tokensIngestV1(): Object;
}
export declare class TokensFuncs {
    _services: any;
    samples: TokensFuncSamples;
    constructor(services: any);
    tokensAccessV1(req: any, opts: any): Promise<any>;
    tokensIngestV1(req: any, opts: any): Promise<any>;
}
