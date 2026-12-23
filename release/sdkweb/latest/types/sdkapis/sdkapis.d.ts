export type UrlConfig = {
    /**
     * - Decsuite is the base endpoint URL for the Decision Suite backend.
     */
    decsuite?: string;
    /**
     * - Tfinfer is the base endpoint URL for TensorFlow ML inference.
     */
    tfinfer?: string;
    /**
     * - Userz is the base endpoint URL for user authentication and tokens.
     */
    userz?: string;
};
export type SdkConfig = {
    /**
     * - Token is an optional static initial bearer token.
     */
    token?: string;
    /**
     * - App is an optional client application identifier.
     */
    app?: string;
    /**
     * - Urls specifies the backend service endpoint URLs.
     */
    urls?: UrlConfig;
    /**
     * - CacheUrl is the base storage URL for SQLite models and dashboards cache.
     */
    cache_url?: string;
    /**
     * - MemoryCache enables purely ephemeral in-memory SQLite and token storage.
     */
    memory_cache?: boolean;
};
/**
 * Base service URLs for decsuite, tfinfer, and userz.
 * @typedef {Object} UrlConfig
 * @property {string} [decsuite] - Decsuite is the base endpoint URL for the Decision Suite backend.
 * @property {string} [tfinfer] - Tfinfer is the base endpoint URL for TensorFlow ML inference.
 * @property {string} [userz] - Userz is the base endpoint URL for user authentication and tokens.
 */
/**
 * Configuration options for Infinity6 SDK client.
 * @typedef {Object} SdkConfig
 * @property {string} [token] - Token is an optional static initial bearer token.
 * @property {string} [app] - App is an optional client application identifier.
 * @property {UrlConfig} [urls] - Urls specifies the backend service endpoint URLs.
 * @property {string} [cache_url] - CacheUrl is the base storage URL for SQLite models and dashboards cache.
 * @property {boolean} [memory_cache] - MemoryCache enables purely ephemeral in-memory SQLite and token storage.
 */
/**
 * Returns the default configuration preset.
 * @returns {SdkConfig}
 */
export declare function defaultConfig(): SdkConfig;
/**
 * Returns the sandbox configuration preset.
 * @returns {SdkConfig}
 */
export declare function sandboxConfig(): SdkConfig;
/**
 * Returns the staging configuration preset.
 * @returns {SdkConfig}
 */
export declare function stagingConfig(): SdkConfig;
export type InferRunOptions = {
    /**
     * - Dataset is the target dataset name.
     */
    dataset: string;
    /**
     * - ModelName is the registered ML model identifier.
     */
    model_name: string;
    /**
     * - Partitions filters the query to specific key-value partition values.
     */
    partitions?: Record<string, string>;
    /**
     * - Params provides dynamic model feature input parameters.
     */
    params?: any;
    /**
     * - EventTable specifies an optional dedicated lake table for telemetry ingestion.
     */
    event_table?: any;
};
export type DashQueryOptions = {
    /**
     * - Dataset specifies the data lake dataset identifier (e.g. "orders", "demo_fashion").
     */
    dataset: string;
    /**
     * - Table specifies the analytical dashboard table or bundle name (defaults to "dash").
     */
    table: string;
    /**
     * - DashName specifies the named query identifier in SQLite namedqueries table.
     */
    dashname: string;
    /**
     * - Partitions provides key-value partition filters to resolve the SQLite bundle.
     */
    partitions: Record<string, string>;
    /**
     * - Params provides dynamic parameter values bound to the SQL query.
     */
    params: any;
};
export type DashQueryOptions = {
    /**
     * - Dataset specifies the data lake dataset identifier (e.g. "orders", "demo_fashion").
     */
    dataset: string;
    /**
     * - Table specifies the analytical dashboard table or bundle name (defaults to "dash").
     */
    table: string;
    /**
     * - DashName specifies the named query identifier in SQLite namedqueries table.
     */
    dashname: string;
    /**
     * - Partitions provides key-value partition filters to resolve the SQLite bundle.
     */
    partitions: Record<string, string>;
    /**
     * - Params provides dynamic parameter values bound to the SQL query.
     */
    params: any;
};
export type IngestUploadOptions = {
    dataset: string;
    table: string;
    partitions: Record<string, string>;
    format: any;
    streams: Array<any>;
    onprogress: Function;
    timeout: any;
    workers: number;
};
/**
 * QueryOptions configures dynamic model inference queries.
 * @typedef {Object} InferRunOptions
 * @property {string} dataset - Dataset is the target dataset name.
 * @property {string} model_name - ModelName is the registered ML model identifier.
 * @property {Record<string, string>} [partitions] - Partitions filters the query to specific key-value partition values.
 * @property {*} [params] - Params provides dynamic model feature input parameters.
 * @property {*} [event_table] - EventTable specifies an optional dedicated lake table for telemetry ingestion.
 */
/**
 * RunOptions configures the execution of a named SQLite analytical query.
 * @typedef {Object} DashQueryOptions
 * @property {string} dataset - Dataset specifies the data lake dataset identifier (e.g. "orders", "demo_fashion").
 * @property {string} table - Table specifies the analytical dashboard table or bundle name (defaults to "dash").
 * @property {string} dashname - DashName specifies the named query identifier in SQLite namedqueries table.
 * @property {Record<string, string>} partitions - Partitions provides key-value partition filters to resolve the SQLite bundle.
 * @property {*} params - Params provides dynamic parameter values bound to the SQL query.
 */
/**
 * RunOptions configures the execution of a named SQLite analytical query.
 * @typedef {Object} DashQueryOptions
 * @property {string} dataset - Dataset specifies the data lake dataset identifier (e.g. "orders", "demo_fashion").
 * @property {string} table - Table specifies the analytical dashboard table or bundle name (defaults to "dash").
 * @property {string} dashname - DashName specifies the named query identifier in SQLite namedqueries table.
 * @property {Record<string, string>} partitions - Partitions provides key-value partition filters to resolve the SQLite bundle.
 * @property {*} params - Params provides dynamic parameter values bound to the SQL query.
 */
/**
 * UploadOptions configures a multi-stream ingestion upload.
 * @typedef {Object} IngestUploadOptions
 * @property {string} dataset
 * @property {string} table
 * @property {Record<string, string>} partitions
 * @property {*} format
 * @property {Array<*>} streams
 * @property {Function} onprogress
 * @property {*} timeout
 * @property {number} workers
 */
export * from "./types/index.js";
export * from "./apis/index.js";
export * from "./sdkfuncs/index.js";
