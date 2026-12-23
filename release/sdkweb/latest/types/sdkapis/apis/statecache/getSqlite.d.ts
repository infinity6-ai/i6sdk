/**
 * Get State Cache as SQLite
 *
 * Retrieves active rows from the state cache as a SQLite database file download with ETag validation support.
 *
 * @param {Services|*} services - The services container or invoker.
 * @param {apiStatecacheGetSqliteReq} [req]
 * @param {ServiceOptions} [opts]
 * @returns {Promise<import("../../../invoker/invoker.js").Resp<apiStatecacheGetSqliteResp>>}
 */
export declare function call(services: Services | any, req?: apiStatecacheGetSqliteReq, opts?: ServiceOptions): Promise<import("../../../invoker/invoker.js").Resp<apiStatecacheGetSqliteResp>>;
/**
 * Sample request for getSqlite.
 * @returns {apiStatecacheGetSqliteReq}
 */
export declare function sample(): apiStatecacheGetSqliteReq;
