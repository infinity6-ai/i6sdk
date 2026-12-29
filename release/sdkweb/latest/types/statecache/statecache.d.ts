/**
 * @fileoverview Manages retrieving and opening state cache SQLite databases in the browser.
 */
export type Services = import("../services/services.js").Services;
export type StatecacheGetSqliteOptions = {
    /**
     * - Dataset identifier.
     */
    dataset: string;
    /**
     * - State cache line name.
     */
    name: string;
    /**
     * - Store ID.
     */
    storeId: string | number;
    /**
     * - Cache revalidation interval in seconds (default 300).
     */
    minPreloadTime?: number;
    /**
     * - Direct URL override (for testing or signed URLs).
     */
    sqliteUrl?: string;
    /**
     * - Service options including custom fetcher.
     */
    serviceOptions?: import("../invoker/invoker.js").ServiceOptions;
    /**
     * - Custom fetcher function override.
     */
    fetcher?: Function;
};
/**
 * Statecache client for managing and opening state cache SQLite databases.
 */
declare class Statecache {
    /**
     * @private
     * @type {Services}
     */
    _services;
    /**
     * Constructs a Statecache client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Resolves and downloads/updates the state cache SQLite file, returning the FileRef.
     * @param {StatecacheGetSqliteOptions} opts - Options specifying dataset, name, and storeId.
     * @returns {Promise<import("../internal/fs/fs.js").FileRef>}
     */
    download(opts: StatecacheGetSqliteOptions): Promise<import("../internal/fs/fs.js").FileRef>;
    /**
     * Resolves and downloads the state cache SQLite file, returning its OPFS filesystem path.
     * @param {StatecacheGetSqliteOptions} opts - Options specifying dataset, name, and storeId.
     * @returns {Promise<string>} OPFS path to blob.bin.
     */
    path(opts: StatecacheGetSqliteOptions): Promise<string>;
    /**
     * Downloads and opens an active SQLite connection to the state cache database.
     * @param {StatecacheGetSqliteOptions} opts - Options specifying dataset, name, and storeId.
     * @returns {Promise<import("../internal/sqlitez/sqlitez.js").Sqlite>}
     */
    open(opts: StatecacheGetSqliteOptions): Promise<import("../internal/sqlitez/sqlitez.js").Sqlite>;
    /**
     * Alias for open().
     * @param {StatecacheGetSqliteOptions} opts
     * @returns {Promise<import("../internal/sqlitez/sqlitez.js").Sqlite>}
     */
    getSqlite(opts: StatecacheGetSqliteOptions): Promise<import("../internal/sqlitez/sqlitez.js").Sqlite>;
}
export { Statecache };
