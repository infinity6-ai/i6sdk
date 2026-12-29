/**
 * @fileoverview Service container managing SDK service instances and configuration.
 */
import { Invoker } from "../invoker/invoker.js";
import { Auth } from "../auth/auth.js";
import { Tokens } from "../tokens/tokens.js";
import { Ingest } from "../ingest/ingest.js";
import { Apis } from "../sdkapis/apis/index.js";
import { Product } from "../sdkapis/sdkfuncs/index.js";
import { Infer } from "../infer/infer.js";
import { Dash } from "../dash/dash.js";
import { Cache } from "../cache/cache.js";
import { Statecache } from "../statecache/statecache.js";
import { Lowlevel } from "../lowlevel/lowlevel.js";
export type SdkConfig = import("../index.js").SdkConfig;
/**
 * @typedef {import("../index.js").SdkConfig} SdkConfig
 */
/**
 * Service container that instantiates and provides access to SDK service clients.
 * `auth` and `tokens` return cached singleton instances; other accessors instantiate a new client
 * sharing this container's config and dispatcher.
 */
declare class Services {
    _dispatcher: EventTarget;
    /**
     * @private
     * @type {SdkConfig}
     */
    _config;
    _apis: Apis;
    _product: Product;
    _lowlevel: Lowlevel;
    _auth: Auth | undefined;
    _tokens: Tokens | undefined;
    _cache_inst: Cache | undefined;
    /**
     * Constructs a Services instance.
     * @param {SdkConfig} config - Configuration object for the SDK services.
     */
    constructor(config: SdkConfig);
    /**
     * Returns the SDK configuration.
     * @returns {SdkConfig} The configuration object.
     */
    config(): SdkConfig;
    /**
     * Overwrites the given keys of the SDK configuration; the other keys are kept.
     * Clients read the config on every call, so the change is seen by every client of this container at once.
     * @param {Partial<SdkConfig>} config - The keys to overwrite.
     * @returns {void}
     */
    setConfig(config: Partial<SdkConfig>): void;
    /**
     * Registers an event listener on the internal event dispatcher.
     * @param {string} evt - The event type or name to listen for.
     * @param {EventListenerOrEventListenerObject|Function} fn - The callback function or event listener object invoked when the event occurs.
     * @returns {void}
     */
    bind(evt: string, fn: EventListenerOrEventListenerObject | Function): void;
    /**
     * Creates and returns an Invoker service instance (internal engine).
     * @returns {Invoker} An instance of the Invoker client.
     */
    _invoker(): Invoker;
    /**
     * Creates and returns an Auth service instance.
     * @returns {Auth} An instance of the Auth client.
     */
    get auth(): Auth;
    /**
     * Creates and returns a Tokens service instance.
     * @returns {Tokens} An instance of the Tokens client.
     */
    get tokens(): Tokens;
    /**
     * Creates and returns an Ingest service instance.
     * @returns {Ingest} An instance of the Ingest client.
     */
    get ingest(): Ingest;
    /**
     * Creates and returns an Infer service instance (internal engine).
     * @returns {Infer} An instance of the Infer client.
     */
    _infer(): Infer;
    /**
     * Creates and returns a Dash service instance (internal engine).
     * @returns {Dash} An instance of the Dash client.
     */
    _dash(): Dash;
    /**
     * Creates and returns a Statecache service instance.
     * @returns {Statecache} An instance of the Statecache client.
     */
    get statecache(): Statecache;
    _statecache(): Statecache;
    /**
     * Returns the Apis service instance.
     * @returns {Apis} An instance of the generated Apis client.
     */
    get apis(): Apis;
    /**
     * Returns the Product domain workflows container.
     * @returns {Product} An instance of the generated Product client.
     */
    get product(): Product;
    /**
     * Creates and returns a Cache management service instance (internal engine).
     * @returns {Cache}
     */
    _cache(): Cache;
    /**
     * Returns the internal Downloader singleton (internal engine).
     * @returns {import("../internal/downloader/downloader.js").downloader}
     */
    _downloader(): import("../internal/downloader/downloader.js").downloader;
    /**
     * Returns the internal Fs singleton (internal engine).
     * @returns {import("../internal/fs/fs.js").fs}
     */
    _fs(): import("../internal/fs/fs.js").fs;
    /**
     * Returns the Lowlevel service container.
     * @returns {Lowlevel}
     */
    get lowlevel(): Lowlevel;
}
export { Services, Apis, Product, Cache, Lowlevel };
