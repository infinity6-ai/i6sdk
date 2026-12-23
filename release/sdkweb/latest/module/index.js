import { Services, Apis, Product, Cache, Lowlevel } from "./services/services.js";
import { Resp } from "./invoker/invoker.js";
import { bitmapz } from "./internal/bitmapz/bitmapz.js";
import { Format } from "./ingest/ingest.js";
import { defaultConfig, sandboxConfig, stagingConfig } from "./sdkapis/config.js";
const DEFAULT_CONFIG = {
  app: "default",
  servUrls: {
    "decsuite": "https://decsuite.app.rs.infinity6.ai",
    "tfinfer": "https://tfinfer.app.lb.infinity6.ai",
    "userz": "https://userz.app.rs.infinity6.ai"
  }
  // servUrls: {
  //   "decsuite": "http://localhost:9021",
  //   "tfinfer": "http://localhost:9022",
  //   "userz": "http://localhost:9023"
  // },
};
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
          ...cfg.servUrls || {}
        },
        userzUrl: cfg.urls.userz || cfg.userzUrl
      };
    }
    this._service = new Services({
      ...DEFAULT_CONFIG,
      ...cfg
    });
    const apisFn = () => this._service.apis();
    Object.defineProperty(apisFn, "samples", {
      get: () => this._service.apis().samples
    });
    Object.defineProperty(apisFn, "dataset", {
      get: () => this._service.apis().dataset
    });
    Object.defineProperty(apisFn, "ingest", {
      get: () => this._service.apis().ingest
    });
    Object.defineProperty(apisFn, "pipe", {
      get: () => this._service.apis().pipe
    });
    Object.defineProperty(apisFn, "relevance", {
      get: () => this._service.apis().relevance
    });
    Object.defineProperty(apisFn, "statecache", {
      get: () => this._service.apis().statecache
    });
    Object.defineProperty(apisFn, "tf", {
      get: () => this._service.apis().tf
    });
    Object.defineProperty(apisFn, "user", {
      get: () => this._service.apis().user
    });
    Object.defineProperty(apisFn, "dummy", {
      get: () => this._service.apis().dummy
    });
    apisFn.api = (id) => this._service.apis().api(id);
    this.apis = apisFn;
    Object.defineProperty(this, "product", {
      get: () => this._service.product
    });
    Object.defineProperty(this, "statecache", {
      get: () => this._service.statecache()
    });
    Object.defineProperty(this, "lowlevel", {
      get: () => this._service.lowlevel()
    });
  }
  /**
   * Returns the Lowlevel service container.
   * @returns {import("./lowlevel/lowlevel.js").Lowlevel}
   */
  lowlevel() {
    return this._service.lowlevel();
  }
  /**
   * Returns a copy of the configuration the SDK is running with.
   * @returns {I6SdkConfig} The current configuration.
   */
  config() {
    return { ...this._service.config() };
  }
  /**
   * Overwrites the given keys of the configuration; the other keys are kept.
   * Can be called at any time, the next call of the SDK uses the new values.
   * @param {Partial<I6SdkConfig>} config - The keys to overwrite.
   * @returns {void}
   */
  setConfig(config) {
    this._service.setConfig(config);
  }
  /**
   * Returns an Ingest service instance.
   * @returns {import("./ingest/ingest.js").Ingest} An instance of the Ingest client.
   */
  ingest() {
    return this._service.ingest();
  }
  /**
   * Returns a Statecache service instance.
   * @returns {import("./statecache/statecache.js").Statecache} An instance of the Statecache client.
   */
  statecache() {
    return this._service.statecache();
  }
  /**
   * Returns an Infer service instance (internal engine).
   * @returns {import("./infer/infer.js").Infer} An instance of the Infer client.
   */
  _infer() {
    return this._service._infer();
  }
  /**
   * Returns a Dash service instance (internal engine).
   * @returns {import("./dash/dash.js").Dash} An instance of the Dash client.
   */
  _dash() {
    return this._service._dash();
  }
  /**
   * Returns an Invoker service instance (internal engine).
   * @returns {import("./invoker/invoker.js").Invoker} An instance of the Invoker client.
   */
  _invoker() {
    return this._service._invoker();
  }
  /**
   * Returns an Auth service instance.
   * @returns {import("./auth/auth.js").Auth} An instance of the Auth client.
   */
  auth() {
    return this._service.auth();
  }
  /**
   * Returns a Tokens service instance.
   * @returns {import("./tokens/tokens.js").Tokens} An instance of the Tokens client.
   */
  tokens() {
    return this._service.tokens();
  }
  /**
   * Returns the Apis service instance, one typed method per i6 server API.
   * Each call resolves with `{status, ok, payload?, error?}` and does not throw on an HTTP error.
   * @returns {Apis} An instance of the generated Apis client.
   */
  apis() {
    return this._service.apis();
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
    if (!opts || !opts.dataset) throw new TypeError("i6sdk: opts.dataset is required");
    if (!Array.isArray(opts.models)) throw new TypeError("i6sdk: opts.models must be an array");
    const serviceOptions = opts.serviceOptions;
    const infer = this.lowlevel().infer();
    return Promise.all(
      opts.models.map(
        (m) => infer.update({
          dataset: opts.dataset,
          modelName: m.modelName,
          partitions: m.partitions,
          sqliteUrl: m.sqliteUrl,
          serviceOptions: m.serviceOptions ?? serviceOptions
        })
      )
    );
  }
  /**
   * Registers an event listener on the SDK's internal event dispatcher (an EventTarget).
   * @param {string} evt - The event type or name to listen for.
   * @param {EventListenerOrEventListenerObject|Function} fn - The callback function or event listener object invoked when the event occurs.
   * @returns {void}
   */
  bind(evt, fn) {
    this._service.bind(evt, fn);
  }
}
const Grants = Object.freeze({
  System: 1,
  Admin: 2,
  Write: 4,
  Read: 8,
  All: 15
});
Sdk.Resp = Resp;
Sdk.bitmapz = bitmapz;
Sdk.Grants = Grants;
Sdk.Format = Format;
Sdk.Lowlevel = Lowlevel;
if (typeof window !== "undefined") {
  window.I6Sdk = Sdk;
}
export { Sdk, Sdk as I6Sdk, Cache, Lowlevel, Resp, bitmapz, Grants, Format, defaultConfig, sandboxConfig, stagingConfig };
