/**
 * Attenuate Dataset Access Token
 *
 * Derives an in-flight attenuated child access token with dropped privileges from an active access token.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiUserDatasetTokenAccessAttenuateReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiUserDatasetTokenAccessAttenuateResp>>}
 */
export declare function call(services: Services | any, req?: apiUserDatasetTokenAccessAttenuateReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiUserDatasetTokenAccessAttenuateResp>>;
/**
 * Sample request for datasetTokenAccessAttenuate.
 * @returns {apiUserDatasetTokenAccessAttenuateReq}
 */
export declare function sample(): apiUserDatasetTokenAccessAttenuateReq;
