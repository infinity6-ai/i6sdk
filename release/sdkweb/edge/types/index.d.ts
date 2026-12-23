/**
 * @fileoverview Main entry point for the Infinity6 Web SDK.
 */
import { Apis, Cache, Lowlevel } from "./services/services.js";
import { Resp } from "./invoker/invoker.js";
import { bitmapz } from "./internal/bitmapz/bitmapz.js";
import { Format } from "./ingest/ingest.js";
import { defaultConfig, sandboxConfig, stagingConfig } from "./sdkapis/config.js";
export type I6Storage = {
    /**
     * - Retrieves an item by key.
     */
    getItem: (key: string) => string | null;
    /**
     * - Stores an item by key and string value.
     */
    setItem: (key: string, value: string) => void;
    /**
     * - Removes an item by key.
     */
    removeItem: (key: string) => void;
};
export type SdkConfig = {
    /**
     * - Base URL of the services, by the `servname` label of the api (e.g. `decsuite`, `tfinfer`). An api whose service is not listed uses `decsuite`.
     */
    servUrls?: Record<string, string>;
    /**
     * - Direct base URL override for the i6userz authentication service.
     */
    userzUrl?: string;
    /**
     * - Absolute URL of the application's exchange callback page handling PKCE token exchange.
     */
    userExchangeCallbackUrl?: string;
    /**
     * - Default application redirect URL after logout.
     */
    callbackUrl?: string;
    /**
     * - Client application identifier registered in i6userz (e.g. 'default').
     */
    app?: string;
    /**
     * - Optional storage adapter for persistent token storage. Defaults to global `localStorage` when omitted.
     */
    storage?: I6Storage | (() => I6Storage);
    /**
     * - Optional storage adapter for session-scoped data such as PKCE code verifier. Defaults to global `sessionStorage` when omitted.
     */
    sessionStorage?: I6Storage | (() => I6Storage);
    /**
     * - Custom fetch implementation for intercepting or proxying all SDK requests.
     */
    fetcher?: import("./invoker/invoker.js").Fetcher;
};
export type WarmupModelOptions = {
    /**
     * - Model name (e.g. "relevance-fashion-fbt").
     */
    modelName: string;
    /**
     * - Model partitions (e.g. `{ version: "v1", store_id: "s1" }`).
     */
    partitions?: Record<string, string>;
    /**
     * - Tests only: URL of the sqlite.
     */
    sqliteUrl?: string;
    /**
     * - Service options for this model.
     */
    serviceOptions?: import("./invoker/invoker.js").ServiceOptions;
};
export type WarmupDatasetOptions = {
    /**
     * - Dataset name.
     */
    dataset: string;
    /**
     * - Models to warm up.
     */
    models: Array<WarmupModelOptions>;
    /**
     * - Default service options for all models.
     */
    serviceOptions?: import("./invoker/invoker.js").ServiceOptions;
};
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
declare class Sdk {
    /**
     * @private
     * @type {Services}
     */
    _service;
    /**
     * Constructs an instance of the i6 SDK.
     * @param {SdkConfig} [config] - Configuration options for the SDK.
     */
    constructor(config?: SdkConfig);
    /**
     * Returns the Lowlevel service container.
     * @returns {import("./lowlevel/lowlevel.js").Lowlevel}
     */
    lowlevel(): import("./lowlevel/lowlevel.js").Lowlevel;
    /**
     * Returns a copy of the configuration the SDK is running with.
     * @returns {I6SdkConfig} The current configuration.
     */
    config(): I6SdkConfig;
    /**
     * Overwrites the given keys of the configuration; the other keys are kept.
     * Can be called at any time, the next call of the SDK uses the new values.
     * @param {Partial<I6SdkConfig>} config - The keys to overwrite.
     * @returns {void}
     */
    setConfig(config: Partial<I6SdkConfig>): void;
    /**
     * Returns an Ingest service instance.
     * @returns {import("./ingest/ingest.js").Ingest} An instance of the Ingest client.
     */
    ingest(): import("./ingest/ingest.js").Ingest;
    /**
     * Returns a Statecache service instance.
     * @returns {import("./statecache/statecache.js").Statecache} An instance of the Statecache client.
     */
    statecache(): import("./statecache/statecache.js").Statecache;
    /**
     * Returns an Infer service instance (internal engine).
     * @returns {import("./infer/infer.js").Infer} An instance of the Infer client.
     */
    _infer(): import("./infer/infer.js").Infer;
    /**
     * Returns a Dash service instance (internal engine).
     * @returns {import("./dash/dash.js").Dash} An instance of the Dash client.
     */
    _dash(): import("./dash/dash.js").Dash;
    /**
     * Returns an Invoker service instance (internal engine).
     * @returns {import("./invoker/invoker.js").Invoker} An instance of the Invoker client.
     */
    _invoker(): import("./invoker/invoker.js").Invoker;
    /**
     * Returns an Auth service instance.
     * @returns {import("./auth/auth.js").Auth} An instance of the Auth client.
     */
    auth(): import("./auth/auth.js").Auth;
    /**
     * Returns a Tokens service instance.
     * @returns {import("./tokens/tokens.js").Tokens} An instance of the Tokens client.
     */
    tokens(): import("./tokens/tokens.js").Tokens;
    /**
     * Returns the Apis service instance, one typed method per i6 server API.
     * Each call resolves with `{status, ok, payload?, error?}` and does not throw on an HTTP error.
     * @returns {Apis} An instance of the generated Apis client.
     */
    apis(): Apis;
    /**
     * Retrieves an API endpoint callable by its string identifier matching sdkgo.
     * @param {string} id - API identifier.
     * @returns {Function}
     */
    api(id: string): Function;
    /**
     * Warms up/preloads model assets for a dataset in the background.
     * Safe to call on page load or during SDK initialization.
     * @param {WarmupDatasetOptions} opts - Warmup options.
     * @returns {Promise<Array<import("./internal/fs/fs.js").FileRef>>} References to the preloaded model files.
     */
    warmupDataset(opts: WarmupDatasetOptions): Promise<Array<import("./internal/fs/fs.js").FileRef>>;
    /**
     * Registers an event listener on the SDK's internal event dispatcher (an EventTarget).
     * @param {string} evt - The event type or name to listen for.
     * @param {EventListenerOrEventListenerObject|Function} fn - The callback function or event listener object invoked when the event occurs.
     * @returns {void}
     */
    bind(evt: string, fn: EventListenerOrEventListenerObject | Function): void;
}
declare namespace Sdk {
    export { Resp };
    export { bitmapz };
    export { Grants };
    export { Format };
    export { Lowlevel };
}
/**
 * Permissions catalog and bitmask constants matching Go's grants package.
 */
declare const Grants: Readonly<{
    System: 1;
    Admin: 2;
    Write: 4;
    Read: 8;
    All: 15;
}>;
export { Sdk, Sdk as I6Sdk, Cache, Lowlevel, Resp, bitmapz, Grants, Format, defaultConfig, sandboxConfig, stagingConfig };
