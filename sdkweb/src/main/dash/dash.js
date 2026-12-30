/**
 * @fileoverview Queries an i6 dash in the browser: downloads the dash's sqlite, runs the named query
 * `dash-${dashName}` on it and returns its result as is. Nothing here is dash specific.
 *
 * Set `window.I6_SDK_DEBUG = true` to see what happens in the console.
 */

import { fs } from "../internal/fs/fs.js";
import { sqlitez, bootstrapSqlite } from "../internal/sqlitez/sqlitez.js";
import { downloadFile, isPartitions, partitionsKey } from "../internal/assets/assets.js";
import { debugLogger } from "../internal/debug/debug.js";

/**
 * @typedef {import("../services/services.js").Services} Services
 * @typedef {import("../invoker/invoker.js").ServiceOptions} ServiceOptions
 */

/**
 * Options of a dash query.
 * @typedef {Object} DashOptions
 * @property {string} dashName - Dash name (e.g. "product-relevance-fashion-dash-funnel"); names the cached sqlite and the named query.
 * @property {string} [table] - Target database table (e.g. "results.relevance-fashion-store-dash").
 * @property {Object<string, string>} partitions - Partitions of the dash, name -> value (e.g. `{ store_id: "s1", version: "v1" }`).
 * @property {string} dataset - Dataset that holds the dash file.
 * @property {*} [params] - Query input, any JSON. Bound as `?1` of the named query. Omit it for a query that takes none.
 * @property {string} [sqliteUrl] - Tests only: URL of the sqlite (must answer HEAD with an etag). Default: the model API.
 * @property {ServiceOptions} [serviceOptions] - Given to the API call that signs the sqlite URL.
 */

/** Name of the sqlite in the model API response. */
const SQLITE_FILE = "sqlite.bin"

/** Prints only when `window.I6_SDK_DEBUG` is true. */
const debug = debugLogger("dash")

function partitionPath(partitions) {
  if (!partitions || typeof partitions !== "object") return "";
  const keys = Object.keys(partitions).sort();
  return keys.map((k) => `${k}=${partitions[k]}`).join("/");
}

/**
 * Dash client.
 */
class Dash {
  /**
   * Constructs a Dash client instance.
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
   * Downloads the dash sqlite (cached by etag), runs the named query `dash-${dashName}` with `params` and returns its result.
   * @param {DashOptions} opts - Dash options.
   * @returns {Promise<*>} The `ret` of the named query.
   */
  async query(opts) {
    validate(opts)

    const url = await this._sqliteUrl(opts)
    const table = opts.table
    const pkey = partitionsKey(opts.partitions)
    const cacheName = `${opts.dataset}-${table}-${pkey}-sqlite`
    const fetcher = opts?.serviceOptions?.fetcher ?? opts?.fetcher ?? this._services?.config?.()?.fetcher
    const ref = await downloadFile(cacheName, url, undefined, bootstrapSqlite, undefined, fetcher)

    const conn = await sqlitez.open({ path: await fs.resolve(ref) })
    try {
      const name = `${opts.dashName}`
      const result = await conn.namedJsonQuery({ name, params: opts.params === undefined ? [] : [opts.params] })
      debug(`${name} returned`, result)
      return result
    } finally {
      await conn.close()
    }
  }

  /**
   * Executes analytical query matching sdkgo Client.Run.
   * @param {DashOptions} opts - Dash options.
   * @returns {Promise<*>} The `ret` of the named query.
   */
  async run(opts) {
    return this.query(opts)
  }

  /**
   * Finds where the dash sqlite is: the signed URL of the model API (like Infer), unless opts has `sqliteUrl` (tests).
   * @private
   * @param {DashOptions} opts - Dash options.
   * @returns {Promise<string>} Download URL of the sqlite.
   */
  async _sqliteUrl(opts) {
    if (opts.sqliteUrl) return opts.sqliteUrl

    const { dashName, partitions, dataset, table } = opts
    const apisObj = typeof this._services.apis === 'function' ? this._services.apis() : this._services.apis

    const partStr = partitionPath(partitions)
    const path = partStr
      ? `i6tb://${table}/${partStr}/sqlite.bin`
      : `i6tb://${table}/sqlite.bin`

    const signedUrlFn = apisObj.dataset?.signedUrlCreate
      ? (req, opts) => apisObj.dataset.signedUrlCreate(req, opts)
      : (req, opts) => (apisObj.datasetSignedUrlCreate || apisObj.dszSignedUrl)(req, opts)

    const resp = await signedUrlFn({
      params: { dataset: dataset },
      payload: {
        paths: [
          { method: "GET", path },
        ]
      }
    }, opts.serviceOptions)

    if (!resp.ok) throw new Error(`dash: the api gave no "${SQLITE_FILE}" file: ${resp.error?.message ?? "empty answer"}`)
    const payload = resp.parse()
    const url = payload?.urls?.[0]?.url
    if (!url) throw new Error(`dash: the api gave no "${SQLITE_FILE}" file: empty answer`)

    return url
  }
}

/**
 * @param {DashOptions} opts - Options given to `Dash.query`.
 */
function validate(opts) {
  for (const key of ["dashName", "dataset", "table"]) {
    if (!opts || !opts[key]) throw new TypeError(`dash: opts.${key} is required`)
  }

  if (!isPartitions(opts.partitions)) {
    throw new TypeError("dash: opts.partitions must be an object of string values")
  }
}

export { Dash };
