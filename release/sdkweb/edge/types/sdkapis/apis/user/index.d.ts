export declare class UserApiSamples {
    authDeviceCodeCreate(): Object;
    authDeviceTokenCreate(): Object;
    authExchange(): Object;
    authGoogleSignin(): Object;
    authLogout(): Object;
    authMeGet(): Object;
    authPasswordReset(): Object;
    authPasswordSignin(): Object;
    authPasswordSignup(): Object;
    authRefresh(): Object;
    confSettingsGet(): Object;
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
    authDeviceCodeCreate(req: any, opts: any): Promise<any>;
    authDeviceTokenCreate(req: any, opts: any): Promise<any>;
    authExchange(req: any, opts: any): Promise<any>;
    authGoogleSignin(req: any, opts: any): Promise<any>;
    authLogout(req: any, opts: any): Promise<any>;
    authMeGet(req: any, opts: any): Promise<any>;
    authPasswordReset(req: any, opts: any): Promise<any>;
    authPasswordSignin(req: any, opts: any): Promise<any>;
    authPasswordSignup(req: any, opts: any): Promise<any>;
    authRefresh(req: any, opts: any): Promise<any>;
    confSettingsGet(req: any, opts: any): Promise<any>;
    datasetTokenAccessAttenuate(req: any, opts: any): Promise<any>;
    datasetTokenAccessCreate(req: any, opts: any): Promise<any>;
    datasetTokenRefresh(req: any, opts: any): Promise<any>;
    datasetTokenRefreshCreate(req: any, opts: any): Promise<any>;
    datasetTokenRefreshDelete(req: any, opts: any): Promise<any>;
    datasetTokenRefreshList(req: any, opts: any): Promise<any>;
    tokenCheck(req: any, opts: any): Promise<any>;
}
