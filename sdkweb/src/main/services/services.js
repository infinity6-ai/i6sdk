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
import { downloader } from "../internal/downloader/downloader.js";
import { fs } from "../internal/fs/fs.js";

/**
 * @typedef {import("../index.js").SdkConfig} SdkConfig
 */

function _wrapCallable(instance) {
    const fn = () => instance;
    Object.setPrototypeOf(fn, instance);
    return fn;
}

/**
 * Service container that instantiates and provides access to SDK service clients.
 * `auth` and `tokens` return cached singleton instances; other accessors instantiate a new client
 * sharing this container's config and dispatcher.
 */
class Services {
    /**
     * Constructs a Services instance.
     * @param {SdkConfig} config - Configuration object for the SDK services.
     */
    constructor(config) {
        this._dispatcher = new EventTarget()

        /**
         * @private
         * @type {SdkConfig}
         */
        this._config = config;

        const origApis = this.apis.bind(this);
        const apisFn = () => origApis();
        Object.defineProperty(apisFn, 'samples', {
            get: () => origApis().samples,
        });
        Object.defineProperty(apisFn, 'dataset', {
            get: () => origApis().dataset,
        });
        Object.defineProperty(apisFn, 'ingest', {
            get: () => origApis().ingest,
        });
        Object.defineProperty(apisFn, 'pipe', {
            get: () => origApis().pipe,
        });
        Object.defineProperty(apisFn, 'relevance', {
            get: () => origApis().relevance,
        });
        Object.defineProperty(apisFn, 'statecache', {
            get: () => origApis().statecache,
        });
        Object.defineProperty(apisFn, 'tf', {
            get: () => origApis().tf,
        });
        Object.defineProperty(apisFn, 'user', {
            get: () => origApis().user,
        });
        Object.defineProperty(apisFn, 'dummy', {
            get: () => origApis().dummy,
        });
        this.apis = apisFn;

        const origProduct = this.product.bind(this);
        this.product = origProduct();
    }

    /**
     * Returns the SDK configuration.
     * @returns {SdkConfig} The configuration object.
     */
    config() {
        return this._config
    }

    /**
     * Overwrites the given keys of the SDK configuration; the other keys are kept.
     * Clients read the config on every call, so the change is seen by every client of this container at once.
     * @param {Partial<SdkConfig>} config - The keys to overwrite.
     * @returns {void}
     */
    setConfig(config) {
        this._config = { ...this._config, ...config }
    }

    /**
     * Registers an event listener on the internal event dispatcher.
     * @param {string} evt - The event type or name to listen for.
     * @param {EventListenerOrEventListenerObject|Function} fn - The callback function or event listener object invoked when the event occurs.
     * @returns {void}
     */
    bind(evt, fn) {
        this._dispatcher.addEventListener(evt, fn);
    }

    /**
     * Creates and returns an Invoker service instance.
     * @returns {Invoker} An instance of the Invoker client.
     */
    invoker() {
        const ret = new Invoker(this)
        if (ret.prepare) {
            ret.prepare()
        }
        return ret
    }

    /**
     * Creates and returns an Auth service instance.
     * @returns {Auth} An instance of the Auth client.
     */
    auth() {
        if (!this._auth) {
            this._auth = new Auth(this);
            if (this._auth.prepare) {
                this._auth.prepare();
            }
        }
        return this._auth;
    }

    /**
     * Creates and returns a Tokens service instance.
     * @returns {Tokens} An instance of the Tokens client.
     */
    tokens() {
        if (!this._tokens) {
            this._tokens = new Tokens(this);
            if (this._tokens.prepare) {
                this._tokens.prepare();
            }
        }
        return this._tokens;
    }

    /**
     * Creates and returns an Ingest service instance.
     * @returns {Ingest} An instance of the Ingest client.
     */
    ingest() {
        const ret = new Ingest(this)
        if (ret.prepare) {
            ret.prepare()
        }
        return ret
    }

    /**
     * Creates and returns an Invoker service instance (internal engine).
     * @returns {Invoker} An instance of the Invoker client.
     */
    _invoker() {
        const ret = new Invoker(this)
        if (ret.prepare) {
            ret.prepare()
        }
        return ret
    }

    invoker() {
        return this._invoker()
    }

    /**
     * Creates and returns an Infer service instance (internal engine).
     * @returns {Infer} An instance of the Infer client.
     */
    _infer() {
        const ret = new Infer(this)
        if (ret.prepare) {
            ret.prepare()
        }
        return ret
    }

    /**
     * Creates and returns a Dash service instance (internal engine).
     * @returns {Dash} An instance of the Dash client.
     */
    _dash() {
        const ret = new Dash(this)
        if (ret.prepare) {
            ret.prepare()
        }
        return ret
    }

    /**
     * Creates and returns a Statecache service instance.
     * @returns {Statecache} An instance of the Statecache client.
     */
    statecache() {
        const ret = new Statecache(this)
        if (ret.prepare) {
            ret.prepare()
        }
        return ret
    }

    _statecache() {
        return this.statecache()
    }

    /**
     * Creates and returns an Apis service instance.
     * @returns {Apis} An instance of the generated Apis client.
     */
    apis() {
        const ret = new Apis(this)
        if (ret.prepare) {
            ret.prepare()
        }
        return ret
    }

    /**
     * Creates and returns a Product domain workflows container.
     * @returns {Product} An instance of the generated Product client.
     */
    product() {
        if (!this._product_inst) {
            const ret = new Product(this)
            this._product_inst = _wrapCallable(ret)
        }
        return this._product_inst
    }

    /**
     * Creates and returns a Cache management service instance (internal engine).
     * @returns {Cache}
     */
    _cache() {
        if (!this._cache_inst) {
            const ret = new Cache()
            this._cache_inst = _wrapCallable(ret)
        }
        return this._cache_inst
    }

    /**
     * Returns the internal Downloader singleton (internal engine).
     * @returns {import("../internal/downloader/downloader.js").downloader}
     */
    _downloader() {
        return downloader;
    }

    /**
     * Returns the internal Fs singleton (internal engine).
     * @returns {import("../internal/fs/fs.js").fs}
     */
    _fs() {
        return fs;
    }

    /**
     * Returns the Lowlevel service container.
     * @returns {Lowlevel}
     */
    lowlevel() {
        if (!this._lowlevel) {
            this._lowlevel = new Lowlevel(this);
        }
        return this._lowlevel;
    }
}

export { Services, Apis, Product, Cache, Lowlevel };

