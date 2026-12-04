/**
 * Authenticates a user with email and password via PKCE and caches credentials..
 * @param {*} services - The services container.
 * @param {*} [req] - Function request payload.
 * @param {*} [opts] - Execution options.
 * @returns {Promise<*>}
 */
export declare function call(services: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for authSignInV1.
 * @returns {Object}
 */
export declare function sample(): Object;
