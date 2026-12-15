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
import { sqlitez } from "../internal/sqlitez/sqlitez.js";
import { debugLogger } from "../internal/debug/debug.js";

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
 * @property {*} params - Model input, any JSON (e.g. `{ skus: [...] }`). Bound as `?1` of the input query.
 * @property {string} sessionId - Id of the user session; sent in the recommendation events.
 * @property {string} userId - Id of the user; sent in the recommendation events.
 * @property {string} eventApi - API name to send events to (e.g. "ingestStreamRelevanceFashionEvent" or "none").
 * @property {number} [limit] - Max number of results asked from the output query (its `?2`). Default 20.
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
 * @property {string} eventApi - API name to send events to (e.g. "ingestStreamRelevanceFashionEvent" or "none").
 * @property {Object<string, string>} [partitions] - Partitions of the model (e.g. `{ version: "v1", store_id: "s1" }`).
 * @property {string} [modelVersion] - Model version (optional if in partitions).
 * @property {string} [storeId] - Store partition (optional if in partitions).
 * @property {ServiceOptions} [serviceOptions] - Given to the `recshow` event call.
 * @property {(req: *, results: *) => Promise<*>} [selectResults] - Custom selection function.
 */

/** The two files every model needs, by their role. */
const FILES = { sqlite: "sqlite.bin" }

/** Default limit when opts has none. */
const DEFAULT_LIMIT = 20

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
  constructor(services) {
    /**
     * @private
     * @type {Services}
     */
    this._services = services;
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
      return downloadFile(cacheName, urls.sqlite, UPDATE_INTERVAL)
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

    if (opts.eventApi !== "none" && typeof this._services.apis()[opts.eventApi] !== "function") {
      throw new TypeError(`infer: unknown eventApi "${opts.eventApi}"`)
    }

    const startedAt = performance.now()
    const elapsed = () => `[${((performance.now() - startedAt) / 1000).toFixed(2)}s]`
    const { modelName, params, sessionId, userId } = opts
    const ids = { sessionId, userId }
    const queryName = (kind) => `${modelName}-${kind}`

    // 1. Locate and download the model file (cached by etag)
    const cacheName = `infer-${modelName}-${partitionsKey(opts.partitions)}-sqlite`
    const cached = await fs.get({ name: cacheName })

    let sqliteRef
    if (cached) {
      debug(elapsed(), "1/4 using cached model file, revalidating in background", { version: cached.version })
      this.update(opts)
      sqliteRef = cached
    } else {
      debug(elapsed(), "1/4 no cached model file, waiting for download")
      sqliteRef = await this.update(opts)
    }

    const conn = await sqlitez.open({ path: await fs.resolve(sqliteRef) })
    try {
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

      let modelOutputsAndLimit = [JSON.parse(data.outputs), opts.limit ?? DEFAULT_LIMIT]
      debug(elapsed(), "4/4 output query", queryName("output"), "| bound as ?1 (model outputs) and ?2 (limit):", preview(modelOutputsAndLimit))
      // 4. The sqlite turns the outputs into the result
      const result = await conn.namedJsonQuery({ name: queryName("output"), params: modelOutputsAndLimit })
      debug(elapsed(), "output query returned (after namedJsonQuery)", result)
      // The rec_id ties this run to the recommendation events
      const recId = crypto.randomUUID()
      const results = { ...result, rec_id: recId }
      this.#sendRecEvent(opts, ids, recId, "infer_pre_select", results)
        .then(
          () => debug(elapsed(), "infer_pre_select event sent", { rec_id: recId, results: results.results?.length }),
          (err) => debug(elapsed(), "infer_pre_select event failed", err)
        )
      const totalSec = +((performance.now() - startedAt) / 1000).toFixed(2)
      debug(elapsed(), "run completed", { rec_id: recId, totalSec })
      return results
    } finally {
      await conn.close()
    }
  }

  async callModel(inputs, opts) {
    const { dataset, modelName, partitions } = opts
    const apis = this._services.apis()
    const predictFn = typeof apis.tf === 'function'
      ? (req, o) => apis.tf().modelPredict(req, o)
      : (req, o) => apis.tfzModelPredict(req, o)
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

    const { req, results, recId, sessionId, userId, eventApi } = opts ?? {}

    if (!recId) throw new TypeError("infer: opts.recId is required")
    if (!sessionId || !userId) {
      throw new TypeError("infer: opts needs sessionId and userId")
    }
    if (!eventApi) {
      throw new TypeError("infer: opts.eventApi is required")
    }
    if (eventApi !== "none" && typeof this._services.apis()[eventApi] !== "function") {
      throw new TypeError(`infer: unknown eventApi "${eventApi}"`)
    }
    const ids = { sessionId, userId }

    const selected = await selectResults(req, results)
    if (selected === undefined || selected === null) {
      throw new TypeError("infer: selectResults must return a value")
    }

    debug("selectResults picked", { rec_id: recId, selected })
    this.#sendRecEvent(opts, ids, recId, "infer_post_select", selected)
      .then(
        () => debug("infer_post_select event sent", { rec_id: recId }),
        (err) => debug("infer_post_select event failed", err)
      )

    return selected
  }

  /**
   * Sends one recommendation event.
   * @private
   * @param {SelectResultsOptions|InferOptions} opts - Event options.
   * @param {{sessionId: string, userId: string}} ids - Session and user of the sdk.
   * @param {string} recId - Id of the recommendation, the same in the pre and post select events.
   * @param {"infer_pre_select"|"infer_post_select"} kind - Which event.
   * @param {*} payload - What the event carries, any JSON.
   * @returns {Promise<void>}
   */
  async #sendRecEvent(opts, ids, recId, kind, payload) {
    if (opts.eventApi === "none") return

    const apiFn = this._services.apis()[opts.eventApi]
    if (typeof apiFn !== "function") {
      throw new TypeError(`infer: unknown eventApi "${opts.eventApi}"`)
    }

    const storeId = opts.partitions?.store_id ?? opts.storeId ?? "1"
    const modelVersion = opts.partitions?.version ?? opts.modelVersion ?? ""

    const partitions = { ...(opts.partitions || {}) }
    if (storeId && !partitions.store_id) partitions.store_id = storeId
    if (modelVersion && !partitions.version) partitions.version = modelVersion

    const params = {
      session_id: ids.sessionId,
    }
    if (ids.userId) params.user_id = ids.userId

    const eventPayload = {
      id: crypto.randomUUID(),
      store_id: storeId,
      session_id: ids.sessionId,
      created_at: new Date().toISOString().split('.')[0] + 'Z',
      partitions,
      params,
      [kind]: {
        model: {
          id: opts.modelName,
          version: modelVersion,
        },
        payload,
      },
    }
    if (ids.userId) {
      eventPayload.user_id = ids.userId
    }

    await apiFn({
      params: { dataset: opts.dataset },
      payload: {
        data: [eventPayload],
      },
    }, opts.serviceOptions)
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
    const apis = this._services.apis()
    const modelGetFn = typeof apis.dataset === 'function'
      ? (req, o) => apis.dataset().modelGet(req, o)
      : (req, o) => apis.dszModelGet(req, o)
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
  for (const key of ["modelName", "dataset", "sessionId", "userId", "eventApi"]) {
    if (!opts || !opts[key]) throw new TypeError(`infer: opts.${key} is required`)
  }

  if (!isPartitions(opts.partitions)) {
    throw new TypeError("infer: opts.partitions must be an object of string values")
  }
  if (opts.params === undefined) throw new TypeError("infer: opts.params is required")
  if (opts.limit !== undefined && !(Number.isInteger(opts.limit) && opts.limit > 0)) {
    throw new TypeError("infer: opts.limit must be a positive integer")
  }
}

/**
 * Default of `SelectResultsOptions.selectResults`:
 * If recommendations with SKUs and cart SKUs are present, filters cart items; otherwise returns results as is.
 *
 * @param {*} req - What the caller asked for.
 * @param {*} results - What `run` returned.
 * @returns {Promise<*>}
 */
async function defaultSelectResults(req, results) {
  if (!results) return {}
  if (Array.isArray(req?.input?.skus) && Array.isArray(results?.results)) {
    const taken = new Set(req.input.skus.map((sku) => (typeof sku === "string" ? sku : sku?.sku_id)).filter(Boolean))
    const shown = []

    for (const result of results.results) {
      const skus = Array.isArray(result?.skus) ? result.skus : []
      for (const item of skus) {
        const skuId = typeof item === "string" ? item : item?.sku_id
        if (skuId && !taken.has(skuId)) {
          taken.add(skuId)
          shown.push({ sku_id: skuId, rating: result.rating })
          break
        }
      }
    }

    if (shown.length > 0) {
      return { results: shown }
    }
  }

  return results
}

export { Infer };
