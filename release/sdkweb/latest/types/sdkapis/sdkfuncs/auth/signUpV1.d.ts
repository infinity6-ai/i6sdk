/**
 * Auth Sign Up
 *
 * Registers a new user account with email and password credentials.
 *
 * @param {Services|*} services - The services container.
 * @param {sdkFuncAuthSignUpReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<sdkFuncAuthSignUpOutput>}
 */
export declare function call(services: Services | any, req?: sdkFuncAuthSignUpReq, opts?: ServiceOptions): Promise<sdkFuncAuthSignUpOutput>;
/**
 * Sample request for signUpV1.
 * @returns {sdkFuncAuthSignUpReq}
 */
export declare function sample(): sdkFuncAuthSignUpReq;
