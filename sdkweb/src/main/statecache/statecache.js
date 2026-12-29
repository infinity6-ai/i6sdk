/**
 * @fileoverview Manages retrieving and opening state cache SQLite databases in the browser.
 */

import { fs } from "../internal/fs/fs.js";
import { sqlitez, bootstrapSqlite } from "../internal/sqlitez/sqlitez.js";
import { downloadFile } from "../internal/assets/assets.js";
import { debugLogger } from "../internal/debug/debug.js";

/** Prints only when `window.I6_SDK_DEBUG` is true. */
const debug = debugLogger("statecache");

/**
 * @typedef {import("../services/services.js").Services} Services
 */

/**
 * Options for retrieving state cache SQLite databases.
 * @typedef {Object} StatecacheGetSqliteOptions
 * @property {string} dataset - Dataset identifier.
 * @property {string} name - State cache line name.
 * @property {string|number} storeId - Store ID.
 * @property {number} [minPreloadTime] - Cache revalidation interval in seconds (default 300).
 * @property {string} [sqliteUrl] - Direct URL override (for testing or signed URLs).
 * @property {import("../invoker/invoker.js").ServiceOptions} [serviceOptions] - Service options including custom fetcher.
 * @property {Function} [fetcher] - Custom fetcher function override.
 */

function validate(opts) {
  if (!opts) throw new Error("statecache: options are required");
  if (!opts.dataset) throw new Error("statecache: dataset is required");
  if (!opts.name) throw new Error("statecache: name is required");
  if (opts.storeId === undefined || opts.storeId === null || opts.storeId === "") {
    throw new Error("statecache: storeId is required");
  }
}

/**
 * Statecache client for managing and opening state cache SQLite databases.
 */
class Statecache {
  /**
   * Constructs a Statecache client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    /**
     * @private
     * @type {Services}
     */
    this._services = services;
  }

  /**
   * Resolves and downloads/updates the state cache SQLite file, returning the FileRef.
   * @param {StatecacheGetSqliteOptions} opts - Options specifying dataset, name, and storeId.
   * @returns {Promise<import("../internal/fs/fs.js").FileRef>}
   */
  async download(opts) {
    validate(opts);

    const cacheName = `${opts.dataset}-${opts.storeId}-${opts.name}-sqlite`;
    const minPreload = opts.minPreloadTime ?? 300;

    let url = opts.sqliteUrl;
    let headers = undefined;

    if (!url) {
      const decsuiteUrl = this._services.config().servUrls?.decsuite || "";
      url = `${decsuiteUrl}/api/statecache/dataset/${encodeURIComponent(opts.dataset)}/statecache/${encodeURIComponent(opts.name)}/sqlite?store_id=${encodeURIComponent(opts.storeId)}`;

      const token = await this._services.tokens.getValidDatasetAccessToken(opts.dataset);
      if (token) {
        headers = { Authorization: `Bearer ${token}` };
      }
    }

    const fetcher = opts?.serviceOptions?.fetcher ?? opts?.fetcher ?? this._services.config()?.fetcher;

    debug(`fetching state cache ${cacheName} from ${url}`);
    return downloadFile(cacheName, url, minPreload, bootstrapSqlite, headers, fetcher);
  }

  /**
   * Resolves and downloads the state cache SQLite file, returning its OPFS filesystem path.
   * @param {StatecacheGetSqliteOptions} opts - Options specifying dataset, name, and storeId.
   * @returns {Promise<string>} OPFS path to blob.bin.
   */
  async path(opts) {
    const ref = await this.download(opts);
    return fs.resolve(ref);
  }

  /**
   * Downloads and opens an active SQLite connection to the state cache database.
   * @param {StatecacheGetSqliteOptions} opts - Options specifying dataset, name, and storeId.
   * @returns {Promise<import("../internal/sqlitez/sqlitez.js").Sqlite>}
   */
  async open(opts) {
    const path = await this.path(opts);
    return sqlitez.open({ path });
  }

  /**
   * Alias for open().
   * @param {StatecacheGetSqliteOptions} opts
   * @returns {Promise<import("../internal/sqlitez/sqlitez.js").Sqlite>}
   */
  async getSqlite(opts) {
    return this.open(opts);
  }
}

export { Statecache };
