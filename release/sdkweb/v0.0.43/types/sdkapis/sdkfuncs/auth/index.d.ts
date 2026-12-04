export declare class AuthFuncSamples {
    authMeV1(): Object;
    authSignInV1(): Object;
    authSignOutV1(): Object;
    authSignUpV1(): Object;
}
export declare class AuthFuncs {
    _services: any;
    samples: AuthFuncSamples;
    constructor(services: any);
    authMeV1(req: any, opts: any): Promise<any>;
    authSignInV1(req: any, opts: any): Promise<any>;
    authSignOutV1(req: any, opts: any): Promise<any>;
    authSignUpV1(req: any, opts: any): Promise<any>;
}
