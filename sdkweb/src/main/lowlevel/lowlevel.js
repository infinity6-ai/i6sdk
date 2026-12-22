/**
 * @fileoverview Lowlevel service container for internal engines and low-level tools.
 */

export class Lowlevel {
    /**
     * @param {import("../services/services.js").Services} services
     */
    constructor(services) {
        this._services = services;
    }

    /**
     * Returns the Infer ML prediction engine (LOWLEVEL: No backwards compatibility guarantee).
     * @returns {import("../infer/infer.js").Infer}
     */
    infer() {
        return this._services._infer();
    }

    /**
     * Returns the Dash analytical SQLite query engine (LOWLEVEL: No backwards compatibility guarantee).
     * @returns {import("../dash/dash.js").Dash}
     */
    dash() {
        return this._services._dash();
    }

    /**
     * Returns the internal SQLite bundle downloader (LOWLEVEL).
     * @returns {import("../internal/downloader/downloader.js").downloader}
     */
    downloader() {
        return this._services._downloader();
    }

    /**
     * Returns the internal filesystem store manager (LOWLEVEL).
     * @returns {import("../internal/fs/fs.js").fs}
     */
    fs() {
        return this._services._fs();
    }

    /**
     * Returns the cache management client (LOWLEVEL).
     * @returns {import("../cache/cache.js").Cache}
     */
    cache() {
        return this._services._cache();
    }

    /**
     * Returns the state cache SQLite management client (LOWLEVEL).
     * @returns {import("../statecache/statecache.js").Statecache}
     */
    statecache() {
        return this._services._statecache();
    }
}
