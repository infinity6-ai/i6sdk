export declare class UserApiSamples {
    authDeviceCode(): Object;
    authDeviceToken(): Object;
    authExchange(): Object;
    authGoogle(): Object;
    authLogout(): Object;
    authMe(): Object;
    authPasswordReset(): Object;
    authPasswordSignin(): Object;
    authPasswordSignup(): Object;
    authRefresh(): Object;
    confSettings(): Object;
    datasetTokenAccessAttenuate(): Object;
    datasetTokenAccessCreate(): Object;
    datasetTokenRefresh(): Object;
    datasetTokenRefreshCreate(): Object;
    datasetTokenRefreshDelete(): Object;
    datasetTokenRefreshList(): Object;
    tokenCheck(): Object;
}
export declare class UserApis {
    _services: any;
    samples: UserApiSamples;
    constructor(services: any);
    authDeviceCode(req: any, opts: any): Promise<any>;
    authDeviceToken(req: any, opts: any): Promise<any>;
    authExchange(req: any, opts: any): Promise<any>;
    authGoogle(req: any, opts: any): Promise<any>;
    authLogout(req: any, opts: any): Promise<any>;
    authMe(req: any, opts: any): Promise<any>;
    authPasswordReset(req: any, opts: any): Promise<any>;
    authPasswordSignin(req: any, opts: any): Promise<any>;
    authPasswordSignup(req: any, opts: any): Promise<any>;
    authRefresh(req: any, opts: any): Promise<any>;
    confSettings(req: any, opts: any): Promise<any>;
    datasetTokenAccessAttenuate(req: any, opts: any): Promise<any>;
    datasetTokenAccessCreate(req: any, opts: any): Promise<any>;
    datasetTokenRefresh(req: any, opts: any): Promise<any>;
    datasetTokenRefreshCreate(req: any, opts: any): Promise<any>;
    datasetTokenRefreshDelete(req: any, opts: any): Promise<any>;
    datasetTokenRefreshList(req: any, opts: any): Promise<any>;
    tokenCheck(req: any, opts: any): Promise<any>;
}
