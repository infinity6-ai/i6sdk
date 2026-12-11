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
     * - SessionId is the active user session identifier.
     */
    session_id?: string;
    /**
     * - UserId is the active end-user identifier.
     */
    user_id?: string;
    /**
     * - EventApi specifies an optional telemetry event API endpoint.
     */
    event_api?: string;
    /**
     * - Limit specifies the maximum number of recommendation candidates.
     */
    limit?: number;
    /**
     * - SqliteUrl provides an optional direct download/local URL for the model database.
     */
    sqlite_url?: string;
};
export type DashQueryOptions = {
    /**
     * - Dataset is the target dataset name.
     */
    dataset: string;
    /**
     * - DashName identifies the named SQL query within the dashboard table.
     */
    dash_name: string;
    /**
     * - Table is the analytical dashboard table name or path.
     */
    table?: string;
    /**
     * - Partitions filters the query to specific key-value partition values.
     */
    partitions?: Record<string, string>;
    /**
     * - Params provides optional query parameter values.
     */
    params?: any;
    /**
     * - SqliteUrl provides an optional direct download/local URL for the SQLite database.
     */
    sqlite_url?: string;
};
export type DashQueryOptions = {
    /**
     * - Dataset is the target dataset name.
     */
    dataset: string;
    /**
     * - DashName identifies the named SQL query within the dashboard table.
     */
    dash_name: string;
    /**
     * - Table is the analytical dashboard table name or path.
     */
    table?: string;
    /**
     * - Partitions filters the query to specific key-value partition values.
     */
    partitions?: Record<string, string>;
    /**
     * - Params provides optional query parameter values.
     */
    params?: any;
    /**
     * - SqliteUrl provides an optional direct download/local URL for the SQLite database.
     */
    sqlite_url?: string;
};
export type IngestUploadOptions = {
    dataset: string;
    table: string;
    partitions: Record<string, string>;
    streams: Array<any>;
    onprogress: Function;
    timeout: any;
    workers: number;
};
/**
 * QueryOptions configures model inference queries.
 * @typedef {Object} InferRunOptions
 * @property {string} dataset - Dataset is the target dataset name.
 * @property {string} model_name - ModelName is the registered ML model identifier.
 * @property {Record<string, string>} [partitions] - Partitions filters the query to specific key-value partition values.
 * @property {*} [params] - Params provides dynamic model feature input parameters.
 * @property {string} [session_id] - SessionId is the active user session identifier.
 * @property {string} [user_id] - UserId is the active end-user identifier.
 * @property {string} [event_api] - EventApi specifies an optional telemetry event API endpoint.
 * @property {number} [limit] - Limit specifies the maximum number of recommendation candidates.
 * @property {string} [sqlite_url] - SqliteUrl provides an optional direct download/local URL for the model database.
 */
/**
 * QueryOptions holds execution options for analytical SQLite dash queries.
 * @typedef {Object} DashQueryOptions
 * @property {string} dataset - Dataset is the target dataset name.
 * @property {string} dash_name - DashName identifies the named SQL query within the dashboard table.
 * @property {string} [table] - Table is the analytical dashboard table name or path.
 * @property {Record<string, string>} [partitions] - Partitions filters the query to specific key-value partition values.
 * @property {*} [params] - Params provides optional query parameter values.
 * @property {string} [sqlite_url] - SqliteUrl provides an optional direct download/local URL for the SQLite database.
 */
/**
 * QueryOptions holds execution options for analytical SQLite dash queries.
 * @typedef {Object} DashQueryOptions
 * @property {string} dataset - Dataset is the target dataset name.
 * @property {string} dash_name - DashName identifies the named SQL query within the dashboard table.
 * @property {string} [table] - Table is the analytical dashboard table name or path.
 * @property {Record<string, string>} [partitions] - Partitions filters the query to specific key-value partition values.
 * @property {*} [params] - Params provides optional query parameter values.
 * @property {string} [sqlite_url] - SqliteUrl provides an optional direct download/local URL for the SQLite database.
 */
/**
 * UploadOptions configures a multi-stream ingestion upload.
 * @typedef {Object} IngestUploadOptions
 * @property {string} dataset
 * @property {string} table
 * @property {Record<string, string>} partitions
 * @property {Array<*>} streams
 * @property {Function} onprogress
 * @property {*} timeout
 * @property {number} workers
 */
export * from "./types/index.js";
export * from "./apis/index.js";
export * from "./sdkfuncs/index.js";
