/**
 * Auth Sign Out
 *
 * Revokes active user session on the server and removes stored credentials.
 *
 * @param {Services|*} services - The services container.
 * @param {sdkFuncAuthSignOutReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<sdkFuncAuthSignOutOutput>}
 */
export declare function call(services: Services | any, req?: sdkFuncAuthSignOutReq, opts?: ServiceOptions): Promise<sdkFuncAuthSignOutOutput>;
/**
 * Sample request for signOutV1.
 * @returns {sdkFuncAuthSignOutReq}
 */
export declare function sample(): sdkFuncAuthSignOutReq;
