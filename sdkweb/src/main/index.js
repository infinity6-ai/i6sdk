/**
 * @fileoverview Main entry point for the Infinity6 Web SDK.
 */

import { Services, Apis, SdkFuncs } from "./services/services.js";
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
  // servUrls: {
  //   "decsuite": "http://localhost:9021",
  //   "tfinfer": "http://localhost:9022",
  //   "userz": "http://localhost:9023"
  // },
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

    const apisFn = () => this._service.apis()
    Object.defineProperty(apisFn, 'samples', {
      get: () => this._service.apis().samples,
    })
    Object.defineProperty(apisFn, 'dataset', {
      get: () => this._service.apis().dataset,
    })
    Object.defineProperty(apisFn, 'ingest', {
      get: () => this._service.apis().ingest,
    })
    Object.defineProperty(apisFn, 'pipe', {
      get: () => this._service.apis().pipe,
    })
    Object.defineProperty(apisFn, 'tf', {
      get: () => this._service.apis().tf,
    })
    Object.defineProperty(apisFn, 'user', {
      get: () => this._service.apis().user,
    })
    Object.defineProperty(apisFn, 'dummy', {
      get: () => this._service.apis().dummy,
    })
    apisFn.api = (id) => this._service.apis().api(id)
    apisFn.get = (id) => this._service.apis().get(id)
    this.apis = apisFn

    const funcsFn = () => this._service.funcs()
    Object.defineProperty(funcsFn, 'samples', {
      get: () => this._service.funcs().samples,
    })
    Object.defineProperty(funcsFn, 'relevance', {
      get: () => this._service.funcs().relevance,
    })
    Object.defineProperty(funcsFn, 'infer', {
      get: () => this._service.funcs().infer,
    })
    Object.defineProperty(funcsFn, 'dash', {
      get: () => this._service.funcs().dash,
    })
    Object.defineProperty(funcsFn, 'ingest', {
      get: () => this._service.funcs().ingest,
    })
    Object.defineProperty(funcsFn, 'tokens', {
      get: () => this._service.funcs().tokens,
    })
    Object.defineProperty(funcsFn, 'auth', {
      get: () => this._service.funcs().auth,
    })
    this.funcs = funcsFn

    Object.defineProperty(this, 'relevance', {
      get: () => this._service.funcs().relevance,
    })
  }

  /**
   * Returns a copy of the configuration the SDK is running with.
   * @returns {I6SdkConfig} The current configuration.
   */
  config() {
    return { ...this._service.config() }
  }

  /**
   * Overwrites the given keys of the configuration; the other keys are kept.
   * Can be called at any time, the next call of the SDK uses the new values.
   * @param {Partial<I6SdkConfig>} config - The keys to overwrite.
   * @returns {void}
   */
  setConfig(config) {
    this._service.setConfig(config)
  }

  /**
   * Returns an Ingest service instance.
   * @returns {import("./ingest/ingest.js").Ingest} An instance of the Ingest client.
   */
  ingest() {
    return this._service.ingest()
  }

  /**
   * Returns an Infer service instance, which runs an i6 model in the browser and returns the result.
   * @returns {import("./infer/infer.js").Infer} An instance of the Infer client.
   */
  infer() {
    return this._service.infer()
  }

  /**
   * Returns a Dash service instance, which queries an i6 dash in the browser and returns the result.
   * @returns {import("./dash/dash.js").Dash} An instance of the Dash client.
   */
  dash() {
    return this._service.dash()
  }

  /**
   * Returns an Auth service instance.
   * @returns {import("./auth/auth.js").Auth} An instance of the Auth client.
   */
  auth() {
    return this._service.auth()
  }

  /**
   * Returns a Tokens service instance.
   * @returns {import("./tokens/tokens.js").Tokens} An instance of the Tokens client.
   */
  tokens() {
    return this._service.tokens()
  }

  /**
   * Returns the Apis service instance, one typed method per i6 server API.
   * Each call resolves with `{status, ok, payload?, error?}` and does not throw on an HTTP error.
   * @returns {Apis} An instance of the generated Apis client.
   */
  apis() {
    return this._service.apis()
  }

  /**
   * Returns the Funcs service instance.
   * @returns {SdkFuncs} An instance of the SdkFuncs client.
   */
  funcs() {
    return this._service.funcs()
  }

  /**
   * Retrieves an API endpoint callable by its string identifier matching sdkgo.
   * @param {string} id - API identifier.
   * @returns {Function}
   */
  api(id) {
    return this._service.apis().api(id);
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
    const infer = this.infer()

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

Sdk.Resp = Resp;
Sdk.bitmapz = bitmapz;
Sdk.Grants = Grants;
Sdk.Format = Format;

if (typeof window !== "undefined") {
  window.I6Sdk = Sdk;
}

export { Sdk, Sdk as I6Sdk, Resp, bitmapz, Grants, Format, defaultConfig, sandboxConfig, stagingConfig };

