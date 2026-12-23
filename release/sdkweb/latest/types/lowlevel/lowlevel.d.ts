/**
 * @fileoverview Lowlevel service container for internal engines and low-level tools.
 */
export declare class Lowlevel {
    _services: import("../services/services.js").Services;
    /**
     * @param {import("../services/services.js").Services} services
     */
    constructor(services: import("../services/services.js").Services);
    /**
     * Returns the Infer ML prediction engine (LOWLEVEL: No backwards compatibility guarantee).
     * @returns {import("../infer/infer.js").Infer}
     */
    infer(): import("../infer/infer.js").Infer;
    /**
     * Returns the Dash analytical SQLite query engine (LOWLEVEL: No backwards compatibility guarantee).
     * @returns {import("../dash/dash.js").Dash}
     */
    dash(): import("../dash/dash.js").Dash;
    /**
     * Returns the internal SQLite bundle downloader (LOWLEVEL).
     * @returns {import("../internal/downloader/downloader.js").downloader}
     */
    downloader(): import("../internal/downloader/downloader.js").downloader;
    /**
     * Returns the internal filesystem store manager (LOWLEVEL).
     * @returns {import("../internal/fs/fs.js").fs}
     */
    fs(): import("../internal/fs/fs.js").fs;
    /**
     * Returns the cache management client (LOWLEVEL).
     * @returns {import("../cache/cache.js").Cache}
     */
    cache(): import("../cache/cache.js").Cache;
    /**
     * Returns the state cache SQLite management client (LOWLEVEL).
     * @returns {import("../statecache/statecache.js").Statecache}
     */
    statecache(): import("../statecache/statecache.js").Statecache;
}
