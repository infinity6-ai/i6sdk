/**
 * @fileoverview Main entry point for the Infinity6 Web SDK.
 */

import { Services, Apis, Product, Cache, Lowlevel } from "./services/services.js";
import { Resp } from "./invoker/invoker.js";
import { bitmapz } from "./internal/bitmapz/bitmapz.js";
import { Format } from "./ingest/ingest.js";
import { defaultConfig, sandboxConfig, stagingConfig } from "./sdkapis/config.js";

/**
 * Pluggable Web Storage interface for token persistence and session data.
 * Matches standard Web Storage API (localStorage, sessionStorage) or custom in-memory adapters.
 * @typedef {Object} I6Storage
 * @property {(key: string) => string | null} getItem - Retrieves an item by key.
 * @property {(key: string, value: string) => void} setItem - Stores an item by key and string value.
 * @property {(key: string) => void} removeItem - Removes an item by key.
 */

/**
 * Configuration options for the i6 SDK.
 * @typedef {Object} SdkConfig
 * @property {Record<string, string>} [servUrls] - Base URL of the services, by the `servname` label of the api (e.g. `decsuite`, `tfinfer`). An api whose service is not listed uses `decsuite`.
 * @property {string} [userzUrl] - Direct base URL override for the i6userz authentication service.
 * @property {string} [userExchangeCallbackUrl] - Absolute URL of the application's exchange callback page handling PKCE token exchange.
 * @property {string} [callbackUrl] - Default application redirect URL after logout.
 * @property {string} [app] - Client application identifier registered in i6userz (e.g. 'default').
 * @property {I6Storage | (() => I6Storage)} [storage] - Optional storage adapter for persistent token storage. Defaults to global `localStorage` when omitted.
 * @property {I6Storage | (() => I6Storage)} [sessionStorage] - Optional storage adapter for session-scoped data such as PKCE code verifier. Defaults to global `sessionStorage` when omitted.
 * @property {import("./invoker/invoker.js").Fetcher} [fetcher] - Custom fetch implementation for intercepting or proxying all SDK requests.
 */

/**
 * Default configuration for the SDK.
 * @type {SdkConfig}
 */
const DEFAULT_CONFIG = {
  app: "default",
  servUrls: {
    "decsuite": "https://decsuite.app.rs.infinity6.ai",
    "tfinfer": "https://tfinfer.app.lb.infinity6.ai",
    "userz": "https://userz.app.rs.infinity6.ai"
  },
}

/**
 * Model descriptor for warmupDataset.
 * @typedef {Object} WarmupModelOptions
 * @property {string} modelName - Model name (e.g. "relevance-fashion-fbt").
 * @property {Object<string, string>} [partitions] - Model partitions (e.g. `{ version: "v1", store_id: "s1" }`).
 * @property {string} [sqliteUrl] - Tests only: URL of the sqlite.
 * @property {import("./invoker/invoker.js").ServiceOptions} [serviceOptions] - Service options for this model.
 */

/**
 * Options for warmupDataset.
 * @typedef {Object} WarmupDatasetOptions
 * @property {string} dataset - Dataset name.
 * @property {Array<WarmupModelOptions>} models - Models to warm up.
 * @property {import("./invoker/invoker.js").ServiceOptions} [serviceOptions] - Default service options for all models.
 */

/**
 * Main SDK class providing access to i6 services.
 */
class Sdk {

  /**
   * Constructs an instance of the i6 SDK.
   * @param {SdkConfig} [config] - Configuration options for the SDK.
   */
  constructor(config) {
    let cfg = config || {};
    if (cfg.urls) {
      cfg = {
        ...cfg,
        servUrls: {
          decsuite: cfg.urls.decsuite || DEFAULT_CONFIG.servUrls.decsuite,
          tfinfer: cfg.urls.tfinfer || DEFAULT_CONFIG.servUrls.tfinfer,
          userz: cfg.urls.userz || DEFAULT_CONFIG.servUrls.userz,
          ...(cfg.servUrls || {}),
        },
        userzUrl: cfg.urls.userz || cfg.userzUrl,
      };
    }

    /**
     * @private
     * @type {Services}
     */
    this._service = new Services({
      ...DEFAULT_CONFIG,
      ...cfg,
    })
  }

  /**
   * Returns the Apis service instance.
   * @returns {Apis} An instance of the generated Apis client.
   */
  get apis() {
    return this._service.apis
  }

  /**
   * Returns the Product domain workflows container.
   * @returns {Product} An instance of the generated Product client.
   */
  get product() {
    return this._service.product
  }

  /**
   * Returns the Lowlevel service container.
   * @returns {import("./lowlevel/lowlevel.js").Lowlevel}
   */
  get lowlevel() {
    return this._service.lowlevel
  }

  /**
   * Returns the Auth service instance.
   * @returns {import("./auth/auth.js").Auth} An instance of the Auth client.
   */
  get auth() {
    return this._service.auth
  }

  /**
   * Returns the Tokens service instance.
   * @returns {import("./tokens/tokens.js").Tokens} An instance of the Tokens client.
   */
  get tokens() {
    return this._service.tokens
  }

  /**
   * Returns the Ingest service instance.
   * @returns {import("./ingest/ingest.js").Ingest} An instance of the Ingest client.
   */
  get ingest() {
    return this._service.ingest
  }

  /**
   * Returns the Statecache service instance.
   * @returns {import("./statecache/statecache.js").Statecache} An instance of the Statecache client.
   */
  get statecache() {
    return this._service.statecache
  }

  /**
   * Generates a pre-signed URL with ?i6sig=... using active dataset credentials.
   * @param {string} method - HTTP method ("GET", "HEAD")
   * @param {string} pathOrUrl - Path or URL
   * @param {*} [query=null] - Optional query parameters
   * @param {*} [options={}] - Optional signing options
   * @returns {Promise<string>}
   */
  async signUrl(method, pathOrUrl, query = null, options = {}) {
    return this.tokens.signUrl(method, pathOrUrl, query, options)
  }

  /**
   * Signs an HTTP request and returns headers map containing {'X-I6-Signature': '<signature>'}.
   * @param {string} method - HTTP method ("POST", "PUT", etc.)
   * @param {string} pathOrUrl - Path or URL
   * @param {*} [bodyBytes=null] - Body bytes
   * @param {*} [query=null] - Query parameters
   * @param {*} [options={}] - Optional signing options
   * @returns {Promise<Record<string, string>>}
   */
  async signRequest(method, pathOrUrl, bodyBytes = null, query = null, options = {}) {
    return this.tokens.signRequest(method, pathOrUrl, bodyBytes, query, options)
  }

  /**
   * Returns a copy of the configuration the SDK is running with.
   * @returns {SdkConfig} The current configuration.
   */
  config() {
    return { ...this._service.config() }
  }

  /**
   * Overwrites the given keys of the configuration; the other keys are kept.
   * Can be called at any time, the next call of the SDK uses the new values.
   * @param {Partial<SdkConfig>} config - The keys to overwrite.
   * @returns {void}
   */
  setConfig(config) {
    this._service.setConfig(config)
  }

  /**
   * Retrieves an API endpoint callable by its string identifier matching sdkgo.
   * @param {string} id - API identifier.
   * @returns {Function}
   */
  api(id) {
    return this._service.apis.api(id);
  }

  /**
   * Warms up/preloads model assets for a dataset in the background.
   * Safe to call on page load or during SDK initialization.
   * @param {WarmupDatasetOptions} opts - Warmup options.
   * @returns {Promise<Array<import("./internal/fs/fs.js").FileRef>>} References to the preloaded model files.
   */
  async warmupDataset(opts) {
    if (!opts || !opts.dataset) throw new TypeError("i6sdk: opts.dataset is required")
    if (!Array.isArray(opts.models)) throw new TypeError("i6sdk: opts.models must be an array")

    const serviceOptions = opts.serviceOptions
    const infer = this.lowlevel.infer()

    return Promise.all(
      opts.models.map((m) =>
        infer.update({
          dataset: opts.dataset,
          modelName: m.modelName,
          partitions: m.partitions,
          sqliteUrl: m.sqliteUrl,
          serviceOptions: m.serviceOptions ?? serviceOptions,
        })
      )
    )
  }

  /**
   * Registers an event listener on the SDK's internal event dispatcher (an EventTarget).
   * @param {string} evt - The event type or name to listen for.
   * @param {EventListenerOrEventListenerObject|Function} fn - The callback function or event listener object invoked when the event occurs.
   * @returns {void}
   */
  bind(evt, fn) {
    this._service.bind(evt, fn)
  }
}

/**
 * Permissions catalog and bitmask constants matching Go's grants package.
 */
const Grants = Object.freeze({
  System: 1,
  Admin: 2,
  Write: 4,
  Read: 8,
  All: 15,
});

/**
 * Returns True if the URL contains presigned cloud storage signature parameters (GCS / S3).
 * @param {string} url - Target URL.
 * @returns {boolean}
 */
function isCloudStoragePresignedUrl(url) {
  if (!url || typeof url !== "string") return false;
  return (
    url.includes("X-Goog-Signature") ||
    url.includes("X-Amz-Signature") ||
    url.includes("Signature=") ||
    url.includes("storage.googleapis.com") ||
    url.includes("s3.amazonaws.com")
  );
}

Sdk.Resp = Resp;
Sdk.bitmapz = bitmapz;
Sdk.Grants = Grants;
Sdk.Format = Format;
Sdk.Lowlevel = Lowlevel;
Sdk.isCloudStoragePresignedUrl = isCloudStoragePresignedUrl;

if (typeof window !== "undefined") {
  window.I6Sdk = Sdk;
}

export { Sdk, Sdk as I6Sdk, Cache, Lowlevel, Resp, bitmapz, Grants, Format, defaultConfig, sandboxConfig, stagingConfig, isCloudStoragePresignedUrl };
