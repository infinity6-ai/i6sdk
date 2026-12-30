/**
 * @fileoverview Runs an i6 model (e.g. "relevance-fashion-fbt") and returns the result.
 *
 * Flow: get the model's sqlite (URLs from the model signed-get API, or from the caller in tests),
 * run the named query `${modelName}-input` (its result is the model inputs, `{name: {data, shape}}`),
 * call the model on the server, and run the named query `${modelName}-output` with the model outputs.
 * Its result is returned as is. Nothing here is model specific.
 *
 * Set `window.I6_SDK_DEBUG = true` to see what happens in the console.
 */

import { downloadFile, isPartitions, partitionsKey } from "../internal/assets/assets.js";
import { fs } from "../internal/fs/fs.js";
import { sqlitez, bootstrapSqlite } from "../internal/sqlitez/sqlitez.js";
import { debugLogger } from "../internal/debug/debug.js";
import { Emitter } from "../internal/eventz/eventz.js";

/**
 * @typedef {import("../services/services.js").Services} Services
 * @typedef {import("../internal/fs/fs.js").FileRef} FileRef
 * @typedef {import("../invoker/invoker.js").ServiceOptions} ServiceOptions
 */

/**
 * Options of an inference update/preload.
 * @typedef {Object} InferUpdateOptions
 * @property {string} modelName - Model name (e.g. "relevance-fashion-fbt").
 * @property {Object<string, string>} partitions - Partitions of the model, name -> value (e.g. `{ version: "v1", store_id: "s1" }`).
 * @property {string} dataset - Dataset that holds the model files.
 * @property {string} [sqliteUrl] - Tests only: URL of the sqlite (must answer HEAD with an etag). Default: the model API.
 * @property {ServiceOptions} [serviceOptions] - Given to the API call that locates the model files.
 */

/**
 * Options of an inference run.
 * @typedef {Object} InferOptions
 * @property {string} modelName - Model name (e.g. "relevance-fashion-fbt"); names the cached assets and the named queries.
 * @property {Object<string, string>} partitions - Partitions of the model, name -> value (e.g. `{ version: "v1", store_id: "s1" }`). Any partitions.
 * @property {string} dataset - Dataset that holds the model files.
 * @property {*} params - Model input, any JSON (e.g. `{ skus: [...] }`). Bound as `?1` of both input and output queries.
 * @property {string} sessionId - Id of the user session; sent in the recommendation events.
 * @property {string} userId - Id of the user; sent in the recommendation events.
 * @property {string} [eventTable] - Table to send telemetry events to (or "none" to opt-out).
 * @property {string} [sqliteUrl] - Tests only: URL of the sqlite (must answer HEAD with an etag). Default: the model API.
 * @property {ServiceOptions} [serviceOptions] - Given to the API calls (the model API and the `recraw` event).
 */

/**
 * Options of `selectResults`.
 * @typedef {Object} SelectResultsOptions
 * @property {*} req - What the caller asked for (the cart).
 * @property {*} results - What `run` returned.
 * @property {string} recId - Id of the recommendation run, returned by `run`.
 * @property {string} sessionId - Id of the user session.
 * @property {string} userId - Id of the user.
 * @property {string} dataset - Dataset of the model.
 * @property {string} modelName - Model name.
 * @property {string} [eventTable] - Table to send telemetry events to (if omitted or "none", no telemetry is emitted).
 * @property {Object<string, string>} [partitions] - Partitions of the model (e.g. `{ version: "v1", store_id: "s1" }`).
 * @property {string} [modelVersion] - Model version (optional if in partitions).
 * @property {string} [storeId] - Store partition (optional if in partitions).
 * @property {ServiceOptions} [serviceOptions] - Given to the `recshow` event call.
 * @property {(req: *, results: *) => Promise<*>} [selectResults] - Custom selection function.
 */

/** The two files every model needs, by their role. */
const FILES = { sqlite: "sqlite.bin" }

/** Seconds before checking for model file updates in the background (5 minutes). */
const UPDATE_INTERVAL = 5 * 60

/** Prints only when `window.I6_SDK_DEBUG` is true. */
const debug = debugLogger("infer")

/**
 * Infer client.
 */
class Infer {
  /**
   * Constructs an Infer client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services, emitter) {
    /**
     * @private
     * @type {Services}
     */
    this._services = services;
    /**
     * @private
     * @type {Emitter}
     */
    this._emitter = emitter || new Emitter(services);
    /**
     * In-flight preload/update promises by cache name.
     * @private
     * @type {Map<string, Promise<FileRef>>}
     */
    this._preloads = new Map();
  }

  /**
   * Preloads or revalidates the model assets in the background.
   * Safe to call repeatedly as warmup; deduplicates in-flight calls and skips (noop) if checked within 5 minutes.
   * @param {InferUpdateOptions} opts - Preload options.
   * @returns {Promise<FileRef>} The cached sqlite file reference.
   */
  async update(opts) {
    validateUpdate(opts)

    const cacheName = `infer-${opts.modelName}-${partitionsKey(opts.partitions)}-sqlite`
    if (this._preloads.has(cacheName)) {
      debug("reusing in-flight preload", { cacheName })
      return this._preloads.get(cacheName)
    }

    const cached = await fs.get({ name: cacheName })
    if (cached) {
      const lastChecked = new Date(cached.checkedAt || cached.version).getTime()
      const age = (Date.now() - lastChecked) / 1000
      if (age < UPDATE_INTERVAL) {
        debug(`skipping update for ${cacheName} (checked ${Math.round(age)}s ago < ${UPDATE_INTERVAL}s)`)
        return cached
      }
    }

    const promise = (async () => {
      const urls = await this._assetUrls(opts)
      debug("model files located for preload", { sqlite: withoutQuery(urls.sqlite) })
      const fetcher = opts?.serviceOptions?.fetcher ?? opts?.fetcher ?? this._services?.config?.()?.fetcher
      return downloadFile(cacheName, urls.sqlite, UPDATE_INTERVAL, bootstrapSqlite, undefined, fetcher)
    })().finally(() => {
      this._preloads.delete(cacheName)
    })

    // Background detach safety
    promise.catch(() => {})

    this._preloads.set(cacheName, promise)
    return promise
  }

  /**
   * Runs the model in the browser and returns its recommendation result.
   * @param {InferOptions} opts - Inference options.
   * @returns {Promise<*>} The results of the model.
   */
  async run(opts) {
    validate(opts)

    const startedAt = performance.now()
    const elapsed = () => `[${((performance.now() - startedAt) / 1000).toFixed(2)}s]`
    const { modelName, params, sessionId, userId } = opts
    const ids = { sessionId, userId }
    const queryName = (kind) => `${modelName}-${kind}`

    // 1. Locate and download the model file (cached by etag)
    const cacheName = `infer-${modelName}-${partitionsKey(opts.partitions)}-sqlite`
    const cached = await fs.get({ name: cacheName })

    const conn = await this.open(opts)
    try {
      // 1b. Interrogate model bundle for cache dependencies and hydrate temp session tables
      await this._hydrateCaches(conn, opts)

      // 2. The input query gives the model inputs: {name: {data, shape}}
      const inputs = await conn.namedStringQuery({ name: queryName("input"), params: [params] })
      if (!inputs) throw new Error(`infer: ${queryName("input")} returned no model inputs`)
      debug(elapsed(), "2/4 input query", queryName("input"), "| bound as ?1:", params, "| returned (model inputs):", preview(inputs))

      // 3. Run the model
      debug(elapsed(), "3/4 calling the model on the server", { model_name: modelName, version: opts.partitions.version, model_partitions: opts.partitions })
      const modelStartedAt = performance.now()
      const outputs = await this.callModel(inputs, opts)
      const data = outputs.parse()
      debug(elapsed(), "3/4 model answered", { sec: +((performance.now() - modelStartedAt) / 1000).toFixed(2), ok: outputs?.ok, status: outputs?.status, error: outputs?.error, outputs: preview(data?.outputs) })

      debug(elapsed(), "4/4 output query", queryName("output"), "| bound as ?1 (params) and ?2 (model outputs):", preview([params, JSON.parse(data.outputs)]))
      // 4. The sqlite turns the outputs into the result
      const result = await conn.namedJsonQuery({ name: queryName("output"), params: [params, JSON.parse(data.outputs)] })
      debug(elapsed(), "output query returned (after namedJsonQuery)", result)
      // The rec_id ties this run to the recommendation events
      const recId = crypto.randomUUID()
      const results = { ...result, rec_id: recId }
      const totalSec = +((performance.now() - startedAt) / 1000).toFixed(2)
      debug(elapsed(), "run completed", { rec_id: recId, totalSec })
      return results
    } finally {
      await conn.close().catch((err) => debug("failed to close conn", err))
    }
  }

  /**
   * Executes the full inference workflow (model prediction + selectResults callback + telemetry + cache reconciliation)
   * on a single connection closed deterministically in a finally block.
   * @param {InferOptions} opts - Execution options.
   * @returns {Promise<*>} The dual envelope { pre_select, post_select, rec_id }.
   */
  async execute(opts) {
    validate(opts)

    const startedAt = performance.now()
    const elapsed = () => `[${((performance.now() - startedAt) / 1000).toFixed(2)}s]`
    const { modelName, params, req, eventTable } = opts
    const selectResults = opts?.selectResults ?? defaultSelectResults
    if (typeof selectResults !== "function") {
      throw new TypeError("infer: opts.selectResults must be a function")
    }

    const queryName = (kind) => `${modelName}-${kind}`

    const conn = await this.open(opts)
    try {
      await this._hydrateCaches(conn, opts)

      const inputs = await conn.namedStringQuery({ name: queryName("input"), params: [params] })
      if (!inputs) throw new Error(`infer: ${queryName("input")} returned no model inputs`)
      debug(elapsed(), "2/4 input query", queryName("input"), "| bound as ?1:", params, "| returned (model inputs):", preview(inputs))

      debug(elapsed(), "3/4 calling the model on the server", { model_name: modelName, version: opts.partitions.version, model_partitions: opts.partitions })
      const modelStartedAt = performance.now()
      const outputs = await this.callModel(inputs, opts)
      const data = outputs.parse()
      debug(elapsed(), "3/4 model answered", { sec: +((performance.now() - modelStartedAt) / 1000).toFixed(2), ok: outputs?.ok, status: outputs?.status, error: outputs?.error, outputs: preview(data?.outputs) })

      debug(elapsed(), "4/4 output query", queryName("output"), "| bound as ?1 (params) and ?2 (model outputs):", preview([params, JSON.parse(data.outputs)]))
      const result = await conn.namedJsonQuery({ name: queryName("output"), params: [params, JSON.parse(data.outputs)] })
      debug(elapsed(), "output query returned (after namedJsonQuery)", result)

      const recId = crypto.randomUUID()
      const preSelect = { ...result, rec_id: recId }

      const selected = await selectResults(req, preSelect)
      if (selected === undefined || selected === null) {
        throw new TypeError("infer: selectResults must return a value")
      }

      debug("selectResults picked", { rec_id: recId, selected })

      if (eventTable && eventTable !== "none") {
        const partitions = opts.partitions || {}
        const resolvedParams = opts.params ?? req?.params ?? req?.input?.params ?? req?.input
        const telemetryRecord = {
          id: crypto.randomUUID(),
          rec_id: recId,
          dataset: opts.dataset || req?.input?.dataset || "",
          store_id: partitions.store_id || "",
          model_id: opts.modelName || "",
          model_version: String(partitions.version || opts.modelVersion || ""),
          partitions: partitions,
          params: resolvedParams,
          pre_select: preSelect,
          post_select: selected,
          created_at: new Date().toISOString(),
        }
        this._emitter.emitTableEvent(eventTable, telemetryRecord, opts.serviceOptions)
          .then(
            () => debug("unified table telemetry event sent", { rec_id: recId, table: eventTable }),
            (err) => debug("unified table telemetry event failed", err)
          )

        await this._reconcileCaches(opts, telemetryRecord, conn).catch((err) =>
          debug("cache reconciliation failed", err)
        )
      }

      const totalSec = +((performance.now() - startedAt) / 1000).toFixed(2)
      debug(elapsed(), "execute completed", { rec_id: recId, totalSec })

      return {
        pre_select: preSelect,
        post_select: selected,
        rec_id: String(recId),
      }
    } finally {
      await conn.close().catch((err) => debug("failed to close conn", err))
    }
  }

  async callModel(inputs, opts) {
    const { dataset, modelName, partitions } = opts
    const apisObj = typeof this._services.apis === 'function' ? this._services.apis() : this._services.apis
    const tfObj = typeof apisObj.tf === 'function' ? apisObj.tf() : apisObj.tf
    const predictFn = tfObj?.modelPredict
      ? (req, o) => tfObj.modelPredict(req, o)
      : (req, o) => apisObj.tfzModelPredict(req, o)
    return await predictFn({
      params: {
        dataset: dataset,
        model_name: modelName,
        version: partitions.version
      },
      payload: {
        model_partitions: partitions,
        inputs: inputs
      }
    }, opts.serviceOptions)
  }

  /**
   * Asks `selectResults` which of the results are shown and sends the selected payload as the `infer_post_select` event.
   * @param {SelectResultsOptions} opts - Select options.
   * @returns {Promise<*>} What `selectResults` returned, as is.
   */
  async selectResults(opts) {
    const selectResults = opts?.selectResults ?? defaultSelectResults
    if (typeof selectResults !== "function") {
      throw new TypeError("infer: opts.selectResults must be a function")
    }

    const { req, results, recId, eventTable } = opts ?? {}

    if (!recId) throw new TypeError("infer: opts.recId is required")

    const selected = await selectResults(req, results)
    if (selected === undefined || selected === null) {
      throw new TypeError("infer: selectResults must return a value")
    }

    debug("selectResults picked", { rec_id: recId, selected })

    if (eventTable && eventTable !== "none") {
      const partitions = opts.partitions || {}
      const params = opts.params ?? req?.params ?? req?.input?.params ?? req?.input
      const telemetryRecord = {
        id: crypto.randomUUID(),
        rec_id: recId,
        dataset: opts.dataset || req?.input?.dataset || "",
        store_id: partitions.store_id || "",
        model_id: opts.modelName || "",
        model_version: String(partitions.version || opts.modelVersion || ""),
        partitions: partitions,
        params: params,
        pre_select: results,
        post_select: selected,
        created_at: new Date().toISOString(),
      }
      this._emitter.emitTableEvent(eventTable, telemetryRecord, opts.serviceOptions)
        .then(
          () => debug("unified table telemetry event sent", { rec_id: recId, table: eventTable }),
          (err) => debug("unified table telemetry event failed", err)
        )
    }

    return {
      pre_select: results,
      post_select: selected,
      rec_id: String(recId),
    }
  }

  /**
   * Opens an active sqlite connection to the model database bundle.
   * @param {InferOptions} opts - Inference options.
   * @returns {Promise<import("../internal/sqlitez/sqlitez.js").Sqlite>}
   */
  async open(opts) {
    validateUpdate(opts)
    const cacheName = `infer-${opts.modelName}-${partitionsKey(opts.partitions)}-sqlite`
    const cached = await fs.get({ name: cacheName })
    let sqliteRef
    if (cached) {
      this.update(opts)
      sqliteRef = cached
    } else {
      sqliteRef = await this.update(opts)
    }
    return sqlitez.open({ path: await fs.resolve(sqliteRef) })
  }

  /**
   * Interrogates the model bundle for cache dependencies and hydrates temp tables.
   * @private
   */
  async _hydrateCaches(conn, opts) {
    const { modelName, params, dataset, partitions } = opts
    let deps
    try {
      deps = await conn.namedJsonQuery({
        name: `${modelName}-cache-read`,
        params: [params],
        ignoreIfNotExist: true,
      })
    } catch (e) {
      debug("cache-read check failed (ignored)", e)
      return
    }

    if (!deps || !Array.isArray(deps) || deps.length === 0) return

    const storeId = String(partitions?.store_id ?? partitions?.storeId ?? "")
    for (const dep of deps) {
      const cacheName = typeof dep === "string" ? dep : dep?.name
      if (!cacheName) continue

      const safeTableName = `statecache_${cacheName.replace(/[^a-zA-Z0-9_]/g, "_")}`
      try {
        await conn.query({
          query: `CREATE TEMP TABLE IF NOT EXISTS ${safeTableName} (id TEXT PRIMARY KEY, expires INTEGER, updated INTEGER, data TEXT)`,
        })
      } catch (err) {
        debug(`failed to ensure temp table ${safeTableName} (ignored)`, err)
      }

      try {
        const statecacheObj = typeof this._services.statecache === 'function' ? this._services.statecache() : this._services.statecache
        const sqliteUrl = opts.statecacheUrls?.[cacheName] ?? (deps.length === 1 ? opts.statecacheSqliteUrl : undefined)
        const cacheConn = await statecacheObj.open({
          dataset,
          name: cacheName,
          storeId,
          sqliteUrl,
          serviceOptions: opts.serviceOptions,
        })
        let rows = []
        try {
          rows = await cacheConn.query({ query: "SELECT * FROM statecache" })
        } finally {
          await cacheConn.close()
        }

        for (const r of rows) {
          await conn.query({
            query: `INSERT OR REPLACE INTO ${safeTableName} (id, expires, updated, data) VALUES (?, ?, ?, ?)`,
            params: [r.id, r.expires, r.updated, r.data],
          })
        }
        debug(`hydrated temp table ${safeTableName} with ${rows.length} row(s) for cache ${cacheName}`)
      } catch (err) {
        debug(`failed to hydrate cache ${cacheName} (ignored)`, err)
      }
    }
  }

  /**
   * Executes {modelName}-cache-write and dispatches any computed puts/deletes.
   * @private
   */
  async _reconcileCaches(opts, telemetryRecord, conn) {
    // conn is the inference's connection, kept by run: cache-write reads the TEMP tables
    // _hydrateCaches made there. Without it (results not from run) there is nothing to read.
    if (!conn) return
    try {
      if (!opts?.modelName) return
      const writeResult = await conn.namedJsonQuery({
        name: `${opts.modelName}-cache-write`,
        params: [telemetryRecord],
        ignoreIfNotExist: true,
      })
      if (!writeResult || !Array.isArray(writeResult.updates)) return

      const apisObj = typeof this._services.apis === 'function' ? this._services.apis() : this._services.apis
      const statecacheObj = typeof apisObj.statecache === 'function' ? apisObj.statecache() : apisObj.statecache
      const dataset = opts.dataset || telemetryRecord.dataset || ""
      const storeId = String(opts.partitions?.store_id ?? opts.partitions?.storeId ?? telemetryRecord.store_id ?? "")

      for (const update of writeResult.updates) {
        if (!update || !update.name) continue
        const puts = Array.isArray(update.puts) ? update.puts : []
        const deletes = Array.isArray(update.deletes) ? update.deletes : []
        if (puts.length === 0 && deletes.length === 0) continue

        statecacheObj.update({
          params: { dataset, name: update.name },
          query: { store_id: storeId },
          payload: { puts, deletes },
        }, opts.serviceOptions).catch((err) =>
          debug(`statecache update API call failed for ${update.name}`, err)
        )
      }
    } catch (err) {
      debug("error running cache-write query (ignored)", err)
    }
  }

  /**
   * Finds where the model file is: the signed URLs of the model API, unless opts has them (tests).
   * @private
   * @param {InferOptions} opts - Inference options.
   * @returns {Promise<{sqlite: string}>} Download URLs of the files.
   */
  async _assetUrls(opts) {
    if (opts.sqliteUrl) return { sqlite: opts.sqliteUrl }

    const { modelName, partitions, dataset } = opts
    const apisObj = typeof this._services.apis === 'function' ? this._services.apis() : this._services.apis
    const datasetObj = typeof apisObj.dataset === 'function' ? apisObj.dataset() : apisObj.dataset
    const modelGetFn = datasetObj?.modelGet
      ? (req, o) => datasetObj.modelGet(req, o)
      : (req, o) => (apisObj.dszModelGet || apisObj.datasetModelGet)(req, o)
    const resp = await modelGetFn({
      params: { dataset, model_name: modelName },
      payload: { model_version: opts.partitions.version, model_partitions: partitions },
    }, opts.serviceOptions)

    const data = resp.parse()
    const byName = Object.fromEntries((data?.urls ?? []).map((file) => [file.name, file.url]))
    const missing = Object.values(FILES).find((name) => !byName[name])
    if (missing) {
      throw new Error(`infer: the model api gave no "${missing}" file: ${resp.error?.message ?? JSON.stringify(Object.keys(byName))}`)
    }
    return { sqlite: byName[FILES.sqlite] }
  }
}

/**
 * @param {string|undefined} url - A (signed) URL.
 * @returns {string|undefined} The URL without its query string, so signatures never reach the logs.
 */
function withoutQuery(url) {
  return typeof url === "string" ? url.split("?")[0] : url
}

/**
 * @param {*} value - Anything to log.
 * @param {number} [max] - Max characters kept.
 * @returns {string} The JSON of the value, cut with its full length when longer than `max` (model tensors are huge).
 */
function preview(value, max = 600) {
  const text = typeof value === "string" ? value : JSON.stringify(value)
  if (typeof text !== "string" || text.length <= max) return text
  return `${text.slice(0, max)}... (${text.length} chars in total)`
}

/**
 * @param {InferUpdateOptions} opts - Options given to `Infer.update`.
 */
function validateUpdate(opts) {
  for (const key of ["modelName", "dataset"]) {
    if (!opts || !opts[key]) throw new TypeError(`infer: opts.${key} is required`)
  }

  if (!isPartitions(opts.partitions)) {
    throw new TypeError("infer: opts.partitions must be an object of string values")
  }
}

/**
 * @param {InferOptions} opts - Options given to `Infer.run`.
 */
function validate(opts) {
  for (const key of ["modelName", "dataset"]) {
    if (!opts || !opts[key]) throw new TypeError(`infer: opts.${key} is required`)
  }

  if (opts.eventTable !== undefined && !opts.eventTable) {
    throw new TypeError("infer: opts.eventTable cannot be empty")
  }

  if (!isPartitions(opts.partitions)) {
    throw new TypeError("infer: opts.partitions must be an object of string values")
  }
  if (opts.params === undefined) throw new TypeError("infer: opts.params is required")
}

/**
 * Deep copy helper matching sdkgo jsonz.Copy.
 * @param {*} data
 * @returns {*}
 */
function jsonCopy(data) {
  if (data === undefined || data === null) return data;
  return JSON.parse(JSON.stringify(data));
}

/**
 * Default of `SelectResultsOptions.selectResults`:
 * Passthrough JSON copy matching sdkgo DefaultCallback.
 *
 * @param {*} req - What the caller asked for.
 * @param {*} results - What `run` returned.
 * @returns {Promise<*>}
 */
async function defaultSelectResults(req, results) {
  return jsonCopy(results);
}

export { Infer };
