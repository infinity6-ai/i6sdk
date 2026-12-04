/**
 * @fileoverview Authentication client using i6userz PKCE redirect flow.
 *
 * Flow Architecture:
 * 1. Login Initiation: {@link Auth#login} generates an RFC 7636 PKCE code verifier and S256 code
 *    challenge, persists `code_verifier` in sessionStorage, appends the target application URL (`callback`)
 *    as a query parameter to `config.userExchangeCallbackUrl`, and redirects the browser to `GET /api/userz/auth`.
 * 2. Identity Provider Authentication: The user signs in via Google or Email/Password on the i6userz UI.
 * 3. Authorization Code Redirect: i6userz redirects the browser to the intermediate exchange URL
 *    (`config.userExchangeCallbackUrl`) with a short-lived authorization `code` appended.
 * 4. Token Exchange: The exchange callback page invokes {@link Auth#handleCallback}, which retrieves
 *    the `code_verifier` from sessionStorage, calls the Tokens service to exchange them via `POST /api/userz/auth/exchange`
 *    for active tokens (access token JWT, refresh token, user ID, expiration), persists them, and redirects the browser
 *    to the original application URL.
 * 5. Profile Retrieval: {@link Auth#user} fetches user identity metadata via `GET /api/userz/auth/me`
 *    using Bearer token authentication.
 */
export type Services = import("../services/services.js").Services;
export type UserToken = import("../tokens/tokens.js").UserToken;
export type AuthPayload = {
    /**
     * - Authenticated user unique identifier UUID.
     */
    user_id: string;
    /**
     * - Redacted email address for display (e.g. "u***@infinity6.ai").
     */
    email_redacted?: string;
    /**
     * - List of linked identity providers (e.g. ["google", "password"]).
     */
    providers?: string[];
    /**
     * - Account creation timestamp in epoch milliseconds.
     */
    created_at?: number;
};
/**
 * Authentication client for handling browser redirects, PKCE, and user profile retrieval with i6userz.
 * Configuration (callbackUrl, userExchangeCallbackUrl, app) is read directly from `i6sdk.config()`.
 */
declare class Auth {
    /**
     * @private
     * @type {Services}
     */
    _services;
    /**
     * Constructs an Auth client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Retrieves the base URL for the i6userz authentication service from SDK configuration.
     * Resolution precedence:
     * 1. `config.servUrls["userz"]`
     * 2. `config.userzUrl`
     * 3. `config.servUrls?.["decsuite"]`
     * 4. Empty string fallback
     * @private
     * @returns {string} The base URL for userz.
     */
    private _getUserzUrl;
    /**
     * Resolves the session storage adapter for transient auth data (e.g. PKCE code verifier).
     * Checks SDK configuration for a custom session storage adapter or factory function,
     * falling back to the browser's global `sessionStorage`.
     * @private
     * @returns {import("../index.js").I6Storage|null} The active session storage adapter or null if unavailable.
     */
    private _getSessionStorage;
    /**
     * Navigates the browser window to a target URL.
     * @private
     * @param {string} url - Target URL.
     * @returns {void}
     */
    private _navigate;
    /**
     * Redirects the browser location to a callback URL.
     * @private
     * @param {string} url - Target redirect URL.
     * @returns {void}
     */
    private _redirect;
    /**
     * Validates whether a redirect URL is safe to prevent open redirect vulnerabilities.
     * A URL is considered safe if:
     * 1. It is a relative path starting with '/' (but not '//' or '/\\').
     * 2. It is an absolute URL whose origin matches window.location.origin or configured callback URLs.
     * @private
     * @param {string} url - The URL to validate.
     * @returns {boolean} True if the redirect target is safe, false otherwise.
     */
    private _isSafeRedirect;
    /**
     * Generates a cryptographically random standard PKCE code verifier (RFC 7636 §4.1).
     * Uses unreserved URL characters (`[A-Z]`, `[a-z]`, `[0-9]`, `-`, `.`, `_`, `~`).
     * @private
     * @param {number} [length=64] - The length of the code verifier (between 43 and 128 characters).
     * @returns {string} The generated code verifier string.
     */
    private _generateCodeVerifier;
    /**
     * Generates an RFC 7636 S256 PKCE code challenge from a code verifier.
     * Computes SHA-256 over the ASCII code verifier and base64url-encodes the digest without padding.
     * @private
     * @param {string} verifier - The plaintext code verifier.
     * @returns {Promise<string>} The base64url-encoded code challenge.
     * @throws {Error} If Web Crypto API (`crypto.subtle.digest`) is unavailable.
     */
    private _generateCodeChallenge;
    /**
     * Encodes a byte array as an unpadded base64url string (RFC 4648 §5).
     * Replaces '+' with '-', '/' with '_', and strips trailing '=' padding.
     * @private
     * @param {Uint8Array|ArrayBuffer} bytes - The bytes to encode.
     * @returns {string} The base64url-encoded string.
     * @throws {Error} If no base64 encoder (`btoa` or Node.js `Buffer`) is available.
     */
    private _base64UrlEncode;
    /**
     * Redirects the browser to the i6userz login page (`GET /api/userz/auth`) to initiate the PKCE login flow.
     *
     * Validates that `config.userExchangeCallbackUrl` is configured, clears any existing token,
     * generates a random PKCE `code_verifier` and S256 `code_challenge`, persists the `code_verifier`
     * in session storage only, and redirects the browser with `app`, `redirect`, and `code_challenge`
     * query parameters.
     *
     * @param {string} [callbackUrl] - The final destination URL to return to after login and token exchange complete.
     *   Defaults to `window.location.href`.
     * @returns {Promise<string>} The generated login URL.
     * @throws {string} If `config.userExchangeCallbackUrl` is not defined in the SDK configuration.
     */
    login(callbackUrl?: string): Promise<string>;
    /**
     * Processes the authorization code or checkout artifact ticket present in the URL query string,
     * exchanging it for tokens via the Tokens service, and redirecting to the post-exchange `callback` URL.
     *
     * Validates the CSRF `state` parameter against session storage, and retrieves the PKCE `code_verifier`
     * from session storage. Deletes both from session storage upon processing.
     *
     * Note: This method must be called explicitly by the exchange callback page
     * (configured via `config.userExchangeCallbackUrl`). It is not called automatically by `user()`.
     *
     * @returns {Promise<string|null>} The dataset string if an exchange occurred, or null if it was a noop (no auth/checkout code in URL).
     * @throws {Error} If state mismatch occurs, token exchange fails, or server returns an error.
     */
    handleCallback(): Promise<string | null>;
    /**
     * Retrieves the stored user token credentials from the Tokens service.
     *
     * @param {boolean} [refreshed] - Optional flag indicating whether to return
     *   a freshly refreshed token.
     * @returns {UserToken|null} The stored user token object, or null if no valid session exists.
     */
    getUserToken(refreshed?: boolean): UserToken | null;
    /**
     * Retrieves the active user access token JWT string for authorizing API requests.
     *
     * @returns {string|undefined} The signed EdDSA user access token JWT,
     *   or undefined if no user is authenticated.
     */
    getAccessToken(): string | undefined;
    /**
     * Retrieves a guaranteed-valid user access token JWT string, silently refreshing if expired.
     *
     * @param {number} [skewSeconds=30] - Safety margin in seconds before expiration.
     * @returns {Promise<string|null>} The valid user access token JWT, or null if unauthenticated.
     */
    getValidAccessToken(skewSeconds?: number): Promise<string | null>;
    /**
     * Refreshes the active user access token using the stored refresh token.
     *
     * @returns {Promise<UserToken|null>} The refreshed user token credentials, or null if failed.
     */
    refresh(): Promise<UserToken | null>;
    /**
     * Clears all stored authentication tokens and credentials via the Tokens service,
     * and clears any pending PKCE code verifier and CSRF state in session storage.
     * @returns {void}
     */
    clearTokens(): void;
    /**
     * Fetches the current authenticated user profile metadata (`GET /api/userz/auth/me`).
     * Sends a valid user access token in the `Authorization: Bearer <user_access_token>` header,
     * automatically performing a silent renewal if the access token has expired.
     * Does not redirect; use {@link Auth#requireUser} to automatically force a login redirect.
     *
     * Note: Expects tokens to already be present in storage. Call {@link Auth#handleCallback}
     * on the exchange page before attempting to fetch the user profile.
     *
     * @returns {Promise<AuthPayload|null>} The user profile data, or null if unauthenticated.
     * @throws {Error} If the network request fails or the userz service returns an error status.
     */
    user(): Promise<AuthPayload | null>;
    /**
     * Fetches the current user profile, automatically redirecting the browser to the login page
     * via {@link Auth#login} when the user is unauthenticated.
     *
     * @returns {Promise<AuthPayload|null>} The user profile data, or null when redirecting to login.
     */
    requireUser(): Promise<AuthPayload | null>;
    /**
     * Logs out the current user by revoking the session family server-side via `POST /api/userz/auth/logout`,
     * clearing stored credentials and session storage, and navigating to `backurl`.
     *
     * @param {string} [backurl] - The URL to return to after logging out.
     *   Defaults to `config.callbackUrl` or the current window URL (`window.location.href`).
     * @returns {Promise<void>}
     */
    logout(backurl?: string): Promise<void>;
}
export { Auth };
/**
 * @fileoverview Main entry point for the i6 Web Legacy SDK.
 */
import { Apis, SdkFuncs } from "./services/services.js";
import { Resp } from "./invoker/invoker.js";
import { bitmapz } from "./internal/bitmapz/bitmapz.js";
import { defaultConfig, sandboxConfig, stagingConfig } from "./sdkapis/sdkapis.js";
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
     * Returns an Infer service instance, which runs an i6 model in the browser and returns the result.
     * @returns {import("./infer/infer.js").Infer} An instance of the Infer client.
     */
    infer(): import("./infer/infer.js").Infer;
    /**
     * Returns a Dash service instance, which queries an i6 dash in the browser and returns the result.
     * @returns {import("./dash/dash.js").Dash} An instance of the Dash client.
     */
    dash(): import("./dash/dash.js").Dash;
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
     * Returns the Funcs service instance.
     * @returns {SdkFuncs} An instance of the SdkFuncs client.
     */
    funcs(): SdkFuncs;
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
export { Sdk, Resp, bitmapz, Grants, defaultConfig, sandboxConfig, stagingConfig };
/**
 * @fileoverview Queries an i6 dash in the browser: downloads the dash's sqlite, runs the named query
 * `dash-${dashName}` on it and returns its result as is. Nothing here is dash specific.
 *
 * Set `window.I6_SDK_DEBUG = true` to see what happens in the console.
 */
export type Services = import("../services/services.js").Services;
export type ServiceOptions = import("../invoker/invoker.js").ServiceOptions;
export type DashOptions = {
    /**
     * - Dash name (e.g. "product-relevance-fashion-dash-funnel"); names the cached sqlite and the named query.
     */
    dashName: string;
    /**
     * - Target database table (e.g. "results.relevance-fashion-store-dash").
     */
    table?: string;
    /**
     * - Partitions of the dash, name -> value (e.g. `{ store_id: "s1", version: "v1" }`).
     */
    partitions: Record<string, string>;
    /**
     * - Dataset that holds the dash file.
     */
    dataset: string;
    /**
     * - Query input, any JSON. Bound as `?1` of the named query. Omit it for a query that takes none.
     */
    params?: any;
    /**
     * - Tests only: URL of the sqlite (must answer HEAD with an etag). Default: the model API.
     */
    sqliteUrl?: string;
    /**
     * - Given to the API call that signs the sqlite URL.
     */
    serviceOptions?: ServiceOptions;
};
/**
 * Dash client.
 */
declare class Dash {
    /**
     * @private
     * @type {Services}
     */
    _services;
    /**
     * Constructs a Dash client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Downloads the dash sqlite (cached by etag), runs the named query `dash-${dashName}` with `params` and returns its result.
     * @param {DashOptions} opts - Dash options.
     * @returns {Promise<*>} The `ret` of the named query.
     */
    query(opts: DashOptions): Promise<any>;
    /**
     * Finds where the dash sqlite is: the signed URL of the model API (like Infer), unless opts has `sqliteUrl` (tests).
     * @private
     * @param {DashOptions} opts - Dash options.
     * @returns {Promise<string>} Download URL of the sqlite.
     */
    private _sqliteUrl;
}
export { Dash };
/**
 * @fileoverview Runs an i6 model (e.g. "relevance-fashion-fbt") and returns the result.
 *
 * Flow: get the model's sqlite (URLs from the model signed-get API, or from the caller in tests),
 * run the named query `model-${modelName}-input` (its result is the model inputs, `{name: {data, shape}}`),
 * call the model on the server, and run the named query `model-${modelName}-output` with the model outputs.
 * Its result is returned as is. Nothing here is model specific.
 *
 * Set `window.I6_SDK_DEBUG = true` to see what happens in the console.
 */
export type Services = import("../services/services.js").Services;
export type FileRef = import("../internal/fs/fs.js").FileRef;
export type ServiceOptions = import("../invoker/invoker.js").ServiceOptions;
export type InferUpdateOptions = {
    /**
     * - Model name (e.g. "relevance-fashion-fbt").
     */
    modelName: string;
    /**
     * - Partitions of the model, name -> value (e.g. `{ version: "v1", store_id: "s1" }`).
     */
    partitions: Record<string, string>;
    /**
     * - Dataset that holds the model files.
     */
    dataset: string;
    /**
     * - Tests only: URL of the sqlite (must answer HEAD with an etag). Default: the model API.
     */
    sqliteUrl?: string;
    /**
     * - Given to the API call that locates the model files.
     */
    serviceOptions?: ServiceOptions;
};
export type InferOptions = {
    /**
     * - Model name (e.g. "relevance-fashion-fbt"); names the cached assets and the named queries.
     */
    modelName: string;
    /**
     * - Partitions of the model, name -> value (e.g. `{ version: "v1", store_id: "s1" }`). Any partitions.
     */
    partitions: Record<string, string>;
    /**
     * - Dataset that holds the model files.
     */
    dataset: string;
    /**
     * - Model input, any JSON (e.g. `{ skus: [...] }`). Bound as `?1` of the input query.
     */
    params: any;
    /**
     * - Id of the user session; sent in the recommendation events.
     */
    sessionId: string;
    /**
     * - Id of the user; sent in the recommendation events.
     */
    userId: string;
    /**
     * - API name to send events to (e.g. "ingestzEventRelevanceFashionEvent" or "none").
     */
    eventApi: string;
    /**
     * - Max number of results asked from the output query (its `?2`). Default 20.
     */
    limit?: number;
    /**
     * - Tests only: URL of the sqlite (must answer HEAD with an etag). Default: the model API.
     */
    sqliteUrl?: string;
    /**
     * - Given to the API calls (the model API and the `recraw` event).
     */
    serviceOptions?: ServiceOptions;
};
export type SelectResultsOptions = {
    /**
     * - What the caller asked for (the cart).
     */
    req: any;
    /**
     * - What `run` returned.
     */
    results: any;
    /**
     * - Id of the recommendation run, returned by `run`.
     */
    recId: string;
    /**
     * - Id of the user session.
     */
    sessionId: string;
    /**
     * - Id of the user.
     */
    userId: string;
    /**
     * - Dataset of the model.
     */
    dataset: string;
    /**
     * - Model name.
     */
    modelName: string;
    /**
     * - API name to send events to (e.g. "ingestzEventRelevanceFashionEvent" or "none").
     */
    eventApi: string;
    /**
     * - Partitions of the model (e.g. `{ version: "v1", store_id: "s1" }`).
     */
    partitions?: Record<string, string>;
    /**
     * - Model version (optional if in partitions).
     */
    modelVersion?: string;
    /**
     * - Store partition (optional if in partitions).
     */
    storeId?: string;
    /**
     * - Given to the `recshow` event call.
     */
    serviceOptions?: ServiceOptions;
    /**
     * - Custom selection function.
     */
    selectResults?: (req: any, results: any) => Promise<any>;
};
/**
 * Infer client.
 */
declare class Infer {
    #private;
    /**
     * @private
     * @type {Services}
     */
    _services;
    /**
     * In-flight preload/update promises by cache name.
     * @private
     * @type {Map<string, Promise<FileRef>>}
     */
    _preloads;
    /**
     * Constructs an Infer client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Preloads or revalidates the model assets in the background.
     * Safe to call repeatedly as warmup; deduplicates in-flight calls and skips (noop) if checked within 5 minutes.
     * @param {InferUpdateOptions} opts - Preload options.
     * @returns {Promise<FileRef>} The cached sqlite file reference.
     */
    update(opts: InferUpdateOptions): Promise<FileRef>;
    /**
     * Runs the model in the browser and returns its recommendation result.
     * @param {InferOptions} opts - Inference options.
     * @returns {Promise<*>} The results of the model.
     */
    run(opts: InferOptions): Promise<any>;
    callModel(inputs: any, opts: any): Promise<any>;
    /**
     * Asks `selectResults` which of the results are shown and sends the selected payload as the `recshow` event.
     * @param {SelectResultsOptions} opts - Select options.
     * @returns {Promise<*>} What `selectResults` returned, as is.
     */
    selectResults(opts: SelectResultsOptions): Promise<any>;
    /**
     * Sends one recommendation event.
     * @private
     * @param {SelectResultsOptions|InferOptions} opts - Event options.
     * @param {{sessionId: string, userId: string}} ids - Session and user of the sdk.
     * @param {string} recId - Id of the recommendation, the same in the recraw and recshow events.
     * @param {"recraw"|"recshow"} kind - Which event.
     * @param {*} payload - What the event carries, any JSON.
     * @returns {Promise<void>}
     */
    private #sendRecEvent;
    /**
     * Finds where the model file is: the signed URLs of the model API, unless opts has them (tests).
     * @private
     * @param {InferOptions} opts - Inference options.
     * @returns {Promise<{sqlite: string}>} Download URLs of the files.
     */
    private _assetUrls;
}
export { Infer };
/**
 * @fileoverview HTTP client for sending API requests to i6 services.
 */
export type Services = import("../services/services.js").Services;
export type Fetcher = (url: string, opts: InvokeOptions) => Promise<Response>;
export type PrepareRequest = (opts: InvokeOptions) => Promise<void> | void;
export type ServiceOptions = {
    /**
     * - Custom fetcher function override.
     */
    fetcher?: Fetcher;
    /**
     * - Pre-request hook (e.g. for URL signing).
     */
    prepareRequest?: PrepareRequest;
    /**
     * - Explicit user bearer token for this request.
     */
    bearerToken?: string;
    /**
     * - Contextual metadata labels.
     */
    labels?: Record<string, string>;
};
export type InvokeOptions = {
    /**
     * - Full target URL. Overrides baseUrl + path if set.
     */
    url?: string;
    /**
     * - Path appended to baseUrl (e.g. "api/item/create").
     */
    path?: string;
    /**
     * - HTTP method ("GET", "POST", "PUT", etc.).
     */
    method?: string;
    /**
     * - Query parameters serialized into the URL.
     */
    query?: Record<string, any>;
    /**
     * - Body data serialized as JSON. Sets "Content-Type: application/json".
     */
    json?: any;
    /**
     * - Additional HTTP headers.
     */
    headers?: HeadersInit;
    /**
     * - Advanced service request hooks (fetcher, prepareRequest, etc.).
     */
    opts?: ServiceOptions;
    /**
     * - Fetch credentials mode.
     */
    credentials?: RequestCredentials;
};
/**
 * Response wrapper holding HTTP transport status and lazy parser.
 * @template T
 */
declare class Resp<T> {
    #private;
    status: number;
    headers: Headers;
    ok: boolean;
    /**
     * @param {number} status - HTTP status code.
     * @param {Headers} headers - HTTP response headers.
     * @param {() => *} parser - Lazy parser function.
     * @param {string} [text] - Raw response body text.
     */
    constructor(status: number, headers: Headers, parser: () => any, text?: string);
    /**
     * Raw body text of the response.
     * @returns {string}
     */
    get text(): string;
    /**
     * Structured error information when response is not ok.
     * @returns {{status: number, code: string, message: string, cause: *}|null}
     */
    get error(): {
        status: number;
        code: string;
        message: string;
        cause: any;
    } | null;
    /**
     * Parses and returns the deserialized response value.
     * Throws an error if deserialization fails or if the response status is not ok.
     * @returns {T}
     */
    parse(): T;
}
/**
 * Invoker client for executing HTTP requests against the i6 API.
 */
declare class Invoker {
    /**
     * @private
     * @type {Services}
     */
    _services;
    /**
     * Constructs an Invoker instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * @param {{tokenTypes: string, url: string}} opts
     * @return {{token:string, required: boolean}}
     */
    resolveToken(opts: {
        tokenTypes: string;
        url: string;
    }): {
        token: string;
        required: boolean;
    };
    /**
     * Sends an HTTP request using the Fetch API.
     *
     * @param {InvokeOptions} opts - Request options including path/URL, query params, and fetch options.
     * @returns {Promise<Response>} A promise that resolves to the fetch Response.
     */
    invoke(opts: InvokeOptions): Promise<Response>;
    /**
     * Resolves with a `Resp` instance holding the HTTP status, headers, and lazy `parse()`.
     * Network errors bubble up directly as native exceptions.
     * @template T
     * @param {InvokeOptions} opts - Same as `invoke`.
     * @returns {Promise<Resp<T>>}
     */
    invokeResult<T>(opts: InvokeOptions): Promise<Resp<T>>;
}
export { Invoker, Resp };
export * from "./relevance/index.js";
/**
 * Lists the showcase categories of a store..
 * @param {*} services - The services container.
 * @param {*} [req] - Function request payload.
 * @param {*} [opts] - Execution options.
 * @returns {Promise<*>}
 */
export declare function call(services: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for productRelevanceFashionDashListShowcaseCategoriesV1.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Gets the metrics impacted by recommendations by showcase category for a store and period..
 * @param {*} services - The services container.
 * @param {*} [req] - Function request payload.
 * @param {*} [opts] - Execution options.
 * @returns {Promise<*>}
 */
export declare function call(services: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for productRelevanceFashionDashImpactedMetricsByShowcaseCategoryV1.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Gets the metrics impacted by recommendations by SKU for a store and period..
 * @param {*} services - The services container.
 * @param {*} [req] - Function request payload.
 * @param {*} [opts] - Execution options.
 * @returns {Promise<*>}
 */
export declare function call(services: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for productRelevanceFashionDashImpactedMetricsBySkuV1.
 * @returns {Object}
 */
export declare function sample(): Object;
export declare class RelevanceFuncSamples {
    productRelevanceFashionDashAttachedRevenueV1(): Object;
    productRelevanceFashionDashCoverageV1(): Object;
    productRelevanceFashionDashDisplayMetricsStatusV1(): Object;
    productRelevanceFashionDashFunnelV1(): Object;
    productRelevanceFashionDashImpactedMetricsByShowcaseCategoryV1(): Object;
    productRelevanceFashionDashImpactedMetricsBySkuV1(): Object;
    productRelevanceFashionDashListShowcaseCategoriesV1(): Object;
    productRelevanceFashionFbtV1(): Object;
}
export declare class RelevanceFuncs {
    _services: any;
    samples: RelevanceFuncSamples;
    constructor(services: any);
    productRelevanceFashionDashAttachedRevenueV1(req: any, opts: any): Promise<any>;
    productRelevanceFashionDashCoverageV1(req: any, opts: any): Promise<any>;
    productRelevanceFashionDashDisplayMetricsStatusV1(req: any, opts: any): Promise<any>;
    productRelevanceFashionDashFunnelV1(req: any, opts: any): Promise<any>;
    productRelevanceFashionDashImpactedMetricsByShowcaseCategoryV1(req: any, opts: any): Promise<any>;
    productRelevanceFashionDashImpactedMetricsBySkuV1(req: any, opts: any): Promise<any>;
    productRelevanceFashionDashListShowcaseCategoriesV1(req: any, opts: any): Promise<any>;
    productRelevanceFashionFbtV1(req: any, opts: any): Promise<any>;
}
/**
 * Gets the recommendation coverage of the catalog for a store and period..
 * @param {*} services - The services container.
 * @param {*} [req] - Function request payload.
 * @param {*} [opts] - Execution options.
 * @returns {Promise<*>}
 */
export declare function call(services: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for productRelevanceFashionDashCoverageV1.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Gets the revenue attached to recommendations for a store and period..
 * @param {*} services - The services container.
 * @param {*} [req] - Function request payload.
 * @param {*} [opts] - Execution options.
 * @returns {Promise<*>}
 */
export declare function call(services: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for productRelevanceFashionDashAttachedRevenueV1.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Infers the SKUs frequently bought together with the given SKUs for a store..
 * @param {*} services - The services container.
 * @param {*} [req] - Function request payload.
 * @param {*} [opts] - Execution options.
 * @returns {Promise<*>}
 */
export declare function call(services: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for productRelevanceFashionFbtV1.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Gets recommendation metrics, revenue, session counts, and uplift status by display for a store and period..
 * @param {*} services - The services container.
 * @param {*} [req] - Function request payload.
 * @param {*} [opts] - Execution options.
 * @returns {Promise<*>}
 */
export declare function call(services: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for productRelevanceFashionDashDisplayMetricsStatusV1.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Gets the event counts of the recommendation funnel for a store and period..
 * @param {*} services - The services container.
 * @param {*} [req] - Function request payload.
 * @param {*} [opts] - Execution options.
 * @returns {Promise<*>}
 */
export declare function call(services: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for productRelevanceFashionDashFunnelV1.
 * @returns {Object}
 */
export declare function sample(): Object;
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
export type Services = import("../services/services.js").Services;
export type ServiceOptions = import("../invoker/invoker.js").ServiceOptions;
export type i6JsonEmbedded<T> = T;
export type Grant = 1 | 2 | 4 | 8 | number;
export type apiDszCreateCustomerPortalParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDszCreateCustomerPortalReq = {
    params: apiDszCreateCustomerPortalParams;
    payload: apiDszCreateCustomerPortalReqPayload;
};
export type apiDszCreateCustomerPortalReqPayload = {
    /**
     * - [Go: string] Preferred locale for customer portal.
     */
    locale: string;
    /**
     * - [Go: string] Return URL after customer portal session.
     */
    return_url: string;
};
export type apiDszCreateCustomerPortalResp = {
    payload: apiDszCreateCustomerPortalRespPayload;
};
export type apiDszCreateCustomerPortalRespPayload = {
    /**
     * - [Go: string] Stripe customer portal URL.
     */
    url: string;
};
export type apiDszCreateStoreParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDszCreateStoreReq = {
    params: apiDszCreateStoreParams;
    payload: apiDszCreateStoreReqPayload;
};
export type apiDszCreateStoreReqPayload = {
    /**
     * - Store details.
     */
    store: apiDszCreateStoreReqPayloadStore;
};
export type apiDszCreateStoreReqPayloadStore = {
    /**
     * - [Go: storeid.StoreId] Unique identifier of the store.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store.
     */
    name: string;
    /**
     * - Solution domains associated with this store.
     */
    solution_domains: Array<apiDszCreateStoreReqPayloadStoreSolutionDomainsElement>;
};
export type apiDszCreateStoreReqPayloadStoreSolutionDomainsElement = string;
export type apiDszCreateStoreResp = object;
export type apiDszDatasetSolutionsParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDszDatasetSolutionsReq = {
    params: apiDszDatasetSolutionsParams;
};
export type apiDszDatasetSolutionsResp = {
    payload: apiDszDatasetSolutionsRespPayload;
};
export type apiDszDatasetSolutionsRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Active solutions enabled on the dataset.
     */
    solutions: Array<apiDszDatasetSolutionsRespPayloadSolutionsElement>;
};
export type apiDszDatasetSolutionsRespPayloadSolutionsElement = string;
export type apiDszDomainGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDszDomainGetQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
};
export type apiDszDomainGetReq = {
    params: apiDszDomainGetParams;
    query: apiDszDomainGetQuery;
};
export type apiDszDomainGetResp = {
    payload: apiDszDomainGetRespPayload;
};
export type apiDszDomainGetRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Solution domain mappings.
     */
    solutions: Array<apiDszDomainGetRespPayloadSolutionsElement>;
    /**
     * - [Go: storeid.StoreId] Store ID queried.
     */
    store_id: string;
};
export type apiDszDomainGetRespPayloadSolutionsElement = {
    /**
     * - [Go: domain.Domain]
     */
    domain: string;
    /**
     * - [Go: solution.Solution]
     */
    solution: string;
};
export type apiDszGetSubscriptionParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution product.
     */
    solution: string;
};
export type apiDszGetSubscriptionReq = {
    params: apiDszGetSubscriptionParams;
};
export type apiDszGetSubscriptionResp = {
    payload: apiDszGetSubscriptionRespPayload;
};
export type apiDszGetSubscriptionRespPayload = {
    /**
     * - [Go: time.Time] Cancellation timestamp in UTC.
     */
    cancel_at: dszTime;
    /**
     * - [Go: bool] Whether subscription will be canceled at period end.
     */
    cancel_at_period_end: boolean;
    /**
     * - [Go: time.Time] Subscription creation timestamp in UTC.
     */
    created_at: dszTime;
    /**
     * - [Go: time.Time] Current billing period end timestamp in UTC.
     */
    current_period_end_at: dszTime;
    /**
     * - [Go: time.Time] Current billing period start timestamp in UTC.
     */
    current_period_start_at: dszTime;
    /**
     * - [Go: time.Time] Next invoice timestamp in UTC.
     */
    next_invoice_at: dszTime;
    /**
     * - [Go: string] Lookup key of base price in Stripe.
     */
    plan_key: string;
    /**
     * - [Go: string] Subscription status in Stripe.
     */
    status: string;
    /**
     * - [Go: time.Time] Trial end timestamp in UTC.
     */
    trial_end_at: dszTime;
    /**
     * - [Go: time.Time] Trial start timestamp in UTC.
     */
    trial_start_at: dszTime;
};
export type apiDszListDatasetsParams = {
    /**
     * - [Go: string] User identifier (id).
     */
    userId: string;
};
export type apiDszListDatasetsReq = {
    params: apiDszListDatasetsParams;
};
export type apiDszListDatasetsResp = {
    payload: apiDszListDatasetsRespPayload;
};
export type apiDszListDatasetsRespPayload = {
    /**
     * - List of datasets available to the user.
     */
    datasets: Array<apiDszListDatasetsRespPayloadDatasetsElement>;
};
export type apiDszListDatasetsRespPayloadDatasetsElement = {
    /**
     * - [Go: grants.Grant] Compact grant bitmask held by the user on this dataset.
     */
    grants: Grant;
    /**
     * - [Go: string] Unique identifier of the dataset.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the dataset.
     */
    name: string;
};
export type apiDszListPaymentsParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDszListPaymentsReq = {
    params: apiDszListPaymentsParams;
};
export type apiDszListPaymentsResp = {
    payload: apiDszListPaymentsRespPayload;
};
export type apiDszListPaymentsRespPayload = {
    /**
     * - Payment invoice records.
     */
    payments: Array<apiDszListPaymentsRespPayloadPaymentsElement>;
};
export type apiDszListPaymentsRespPayloadPaymentsElement = {
    /**
     * - [Go: int64]
     */
    amount_due: number;
    /**
     * - [Go: int64]
     */
    amount_paid: number;
    /**
     * - [Go: time.Time]
     */
    created: dszTime;
    /**
     * - [Go: string]
     */
    currency: string;
    /**
     * - [Go: string]
     */
    id: string;
    /**
     * - [Go: string]
     */
    invoice_pdf_url: string;
    lines: Array<apiDszListPaymentsRespPayloadPaymentsElementLinesElement>;
    /**
     * - [Go: string]
     */
    number: string;
    /**
     * - [Go: time.Time]
     */
    period_end: dszTime;
    /**
     * - [Go: time.Time]
     */
    period_start: dszTime;
    /**
     * - [Go: string]
     */
    receipt_pdf_url: string;
    /**
     * - [Go: string]
     */
    status: string;
};
export type apiDszListPaymentsRespPayloadPaymentsElementLinesElement = {
    /**
     * - [Go: int64]
     */
    amount: number;
    /**
     * - [Go: string]
     */
    description: string;
    /**
     * - [Go: string]
     */
    id: string;
    /**
     * - [Go: solution.Solution]
     */
    solution: string;
};
export type apiDszListPlansParams = {
    /**
     * - [Go: solution.Solution] Solution product identifier.
     */
    solution: string;
};
export type apiDszListPlansReq = {
    params: apiDszListPlansParams;
};
export type apiDszListPlansResp = {
    payload: apiDszListPlansRespPayload;
};
export type apiDszListPlansRespPayload = {
    /**
     * - Available subscription plans.
     */
    plans: Array<apiDszListPlansRespPayloadPlansElement>;
};
export type apiDszListPlansRespPayloadPlansElement = {
    /**
     * - [Go: int64]
     */
    amount: number;
    /**
     * - [Go: string]
     */
    currency: string;
    /**
     * - [Go: string]
     */
    description: string;
    /**
     * - [Go: string]
     */
    frequency: string;
    /**
     * - [Go: int64]
     */
    included_requests: number;
    /**
     * - [Go: bool]
     */
    included_requests_unlimited: boolean;
    /**
     * - [Go: string]
     */
    key: string;
    /**
     * - [Go: int64]
     */
    lic_amount: number;
    /**
     * - [Go: string]
     */
    name: string;
    /**
     * - [Go: int64]
     */
    req_amount: number;
    /**
     * - [Go: string]
     */
    req_amount_decimal: string;
    /**
     * - [Go: string]
     */
    tier: string;
};
export type apiDszListStoresParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDszListStoresReq = {
    params: apiDszListStoresParams;
};
export type apiDszListStoresResp = {
    payload: apiDszListStoresRespPayload;
};
export type apiDszListStoresRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Stores configured for the dataset.
     */
    stores: Array<apiDszListStoresRespPayloadStoresElement>;
};
export type apiDszListStoresRespPayloadStoresElement = {
    /**
     * - [Go: storeid.StoreId] Unique identifier of the store.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store.
     */
    name: string;
    /**
     * - Solution domains associated with this store.
     */
    solution_domains: Array<apiDszListStoresRespPayloadStoresElementSolutionDomainsElement>;
};
export type apiDszListStoresRespPayloadStoresElementSolutionDomainsElement = string;
export type apiDszModelGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Model name.
     */
    model_name: string;
};
export type apiDszModelGetReq = {
    params: apiDszModelGetParams;
    payload: apiDszModelGetReqPayload;
};
export type apiDszModelGetReqPayload = {
    /**
     * - Partition key-value pairs.
     */
    model_partitions: Record<apiDszModelGetReqPayloadModelPartitionsKey, apiDszModelGetReqPayloadModelPartitionsValue>;
    /**
     * - [Go: string] Model version.
     */
    model_version: string;
};
export type apiDszModelGetReqPayloadModelPartitionsKey = string;
export type apiDszModelGetReqPayloadModelPartitionsValue = string;
export type apiDszModelGetResp = {
    payload: apiDszModelGetRespPayload;
};
export type apiDszModelGetRespPayload = {
    /**
     * - List of model files with signed access URLs.
     */
    urls: Array<apiDszModelGetRespPayloadUrlsElement>;
};
export type apiDszModelGetRespPayloadUrlsElement = {
    /**
     * - [Go: string] File name.
     */
    name: string;
    /**
     * - [Go: string] Signed URL.
     */
    url: string;
};
export type apiDszResultLastBatchSummaryParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset.
     */
    dataset: string;
};
export type apiDszResultLastBatchSummaryQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
    /**
     * - [Go: laketbnamez.TableName] Table of the batch in question.
     */
    table: string;
};
export type apiDszResultLastBatchSummaryReq = {
    params: apiDszResultLastBatchSummaryParams;
    query: apiDszResultLastBatchSummaryQuery;
};
export type apiDszResultLastBatchSummaryResp = {
    payload: apiDszResultLastBatchSummaryRespPayload;
};
export type apiDszResultLastBatchSummaryRespPayload = {
    /**
     * - Summary of the batch data loaded into the store datalake.
     */
    data: apiDszResultLastBatchSummaryRespPayloadData;
};
export type apiDszResultLastBatchSummaryRespPayloadData = {
    /**
     * - Summaries of distinct and null counts per column.
     */
    column_summaries: Array<apiDszResultLastBatchSummaryRespPayloadDataColumnSummariesElement>;
    /**
     * - [Go: string] Batch ingestion date.
     */
    ingested_at: string;
    /**
     * - [Go: int] Number of rows in the batch.
     */
    row_count: number;
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type apiDszResultLastBatchSummaryRespPayloadDataColumnSummariesElement = {
    /**
     * - [Go: string] Name of the column.
     */
    column_name: string;
    /**
     * - [Go: int] Number of distinct values in the column.
     */
    distinct_count: number;
    /**
     * - [Go: int] Number of null values in the column.
     */
    null_count: number;
};
export type apiDszResultRelevanceFashionCatalogParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset.
     */
    dataset: string;
};
export type apiDszResultRelevanceFashionCatalogQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
};
export type apiDszResultRelevanceFashionCatalogReq = {
    params: apiDszResultRelevanceFashionCatalogParams;
    query: apiDszResultRelevanceFashionCatalogQuery;
};
export type apiDszResultRelevanceFashionCatalogResp = {
    payload: apiDszResultRelevanceFashionCatalogRespPayload;
};
export type apiDszResultRelevanceFashionCatalogRespPayload = {
    /**
     * - Store simple catalog loaded from the datalake file.
     */
    data: Array<apiDszResultRelevanceFashionCatalogRespPayloadDataElement>;
};
export type apiDszResultRelevanceFashionCatalogRespPayloadDataElement = {
    /**
     * - [Go: string] SKU description.
     */
    sku_ds: string;
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
    /**
     * - [Go: storeid.StoreId] Store identifier.
     */
    store_id: string;
};
export type apiDszSignedUrlParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDszSignedUrlReq = {
    params: apiDszSignedUrlParams;
    payload: apiDszSignedUrlReqPayload;
};
export type apiDszSignedUrlReqPayload = {
    /**
     * - Paths to sign.
     */
    paths: Array<apiDszSignedUrlReqPayloadPathsElement>;
};
export type apiDszSignedUrlReqPayloadPathsElement = {
    /**
     * - [Go: fszsignmethod.SignMethod]
     */
    method: string;
    /**
     * - [Go: laketbpathz.Path]
     */
    path: string;
};
export type apiDszSignedUrlResp = {
    payload: apiDszSignedUrlRespPayload;
};
export type apiDszSignedUrlRespPayload = {
    /**
     * - Signed URLs.
     */
    urls: Array<apiDszSignedUrlRespPayloadUrlsElement>;
};
export type apiDszSignedUrlRespPayloadUrlsElement = {
    /**
     * - [Go: string]
     */
    url: string;
};
export type apiDszStoreDisplayCreateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDszStoreDisplayCreateReq = {
    params: apiDszStoreDisplayCreateParams;
    payload: apiDszStoreDisplayCreateReqPayload;
};
export type apiDszStoreDisplayCreateReqPayload = {
    /**
     * - Store display details.
     */
    display: apiDszStoreDisplayCreateReqPayloadDisplay;
    /**
     * - [Go: storeid.StoreId] Store ID.
     */
    store_id: string;
};
export type apiDszStoreDisplayCreateReqPayloadDisplay = {
    /**
     * - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store display.
     */
    name: string;
};
export type apiDszStoreDisplayCreateResp = {
    payload: apiDszStoreDisplayCreateRespPayload;
};
export type apiDszStoreDisplayCreateRespPayload = {
    /**
     * - Created store display details.
     */
    display: apiDszStoreDisplayCreateRespPayloadDisplay;
};
export type apiDszStoreDisplayCreateRespPayloadDisplay = {
    /**
     * - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store display.
     */
    name: string;
};
export type apiDszStoreDisplayListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDszStoreDisplayListQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to filter displays.
     */
    store_id: string;
};
export type apiDszStoreDisplayListReq = {
    params: apiDszStoreDisplayListParams;
    query: apiDszStoreDisplayListQuery;
};
export type apiDszStoreDisplayListResp = {
    payload: apiDszStoreDisplayListRespPayload;
};
export type apiDszStoreDisplayListRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Displays configured for the store.
     */
    displays: Array<apiDszStoreDisplayListRespPayloadDisplaysElement>;
    /**
     * - [Go: storeid.StoreId] Store ID queried.
     */
    store_id: string;
};
export type apiDszStoreDisplayListRespPayloadDisplaysElement = {
    /**
     * - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store display.
     */
    name: string;
};
export type apiDszStripeCheckoutReq = {
    payload: apiDszStripeCheckoutReqPayload;
};
export type apiDszStripeCheckoutReqPayload = {
    /**
     * - [Go: string] Base64 state token with checkout metadata.
     */
    campaign_state: string;
    /**
     * - [Go: string] URL to redirect after canceled checkout.
     */
    cancel_url: string;
    /**
     * - [Go: string] Dataset name.
     */
    dataset_name: string;
    /**
     * - [Go: string] Document/tax ID of buyer.
     */
    document: string;
    /**
     * - [Go: string] Email of buyer in Stripe.
     */
    payment_email: string;
    /**
     * - [Go: string] Phone of buyer.
     */
    payment_phone: string;
    /**
     * - [Go: string] Plan key to buy.
     */
    plan: string;
    /**
     * - [Go: string] URL to redirect after successful checkout.
     */
    success_url: string;
    /**
     * - [Go: string] Optional callback URL for redeeming checkout artifact ticket.
     */
    user_exchange_callback_url: string;
};
export type apiDszStripeCheckoutResp = {
    payload: apiDszStripeCheckoutRespPayload;
};
export type apiDszStripeCheckoutRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier created after payment.
     */
    dataset: string;
    /**
     * - [Go: string] Checkout session ID.
     */
    id: string;
    /**
     * - [Go: string] Checkout session URL.
     */
    url: string;
};
export type apiDszTableGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Table file path without scheme.
     */
    path: string;
};
export type apiDszTableGetReq = {
    params: apiDszTableGetParams;
};
export type apiDszTableGetResp = {
    headers: apiDszTableGetRespHeaders;
};
export type apiDszTableGetRespHeaders = {
    /**
     * - [Go: string] Redirect location URL.
     */
    location: string;
};
export type apiDszTableListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDszTableListQuery = {
    /**
     * - [Go: string] Pagination cursor.
     */
    from_cursor: string;
    /**
     * - [Go: int] Limit results count.
     */
    limit: number;
    /**
     * - [Go: laketbpathz.Path] Path to list.
     */
    path: string;
    /**
     * - [Go: bool] Whether to list recursively.
     */
    recursive: boolean;
    /**
     * - [Go: fszsignmethod.SignMethod] Sign method for presigned URLs.
     */
    sign_method: string;
    /**
     * - [Go: bool] Whether to include file stats.
     */
    stat: boolean;
};
export type apiDszTableListReq = {
    params: apiDszTableListParams;
    query: apiDszTableListQuery;
};
export type apiDszTableListResp = {
    payload: apiDszTableListRespPayload;
};
export type apiDszTableListRespPayload = {
    /**
     * - Files and tables found.
     */
    files: Array<apiDszTableListRespPayloadFilesElement>;
    /**
     * - [Go: string] Next page pagination cursor.
     */
    next_cursor: string;
};
export type apiDszTableListRespPayloadFilesElement = {
    /**
     * - [Go: laketbpathz.Path] Path of file or table.
     */
    path: string;
    /**
     * - [Go: string] Presigned access URL.
     */
    signed_url: string;
    /**
     * - [Go: fsz.FileStat] File metadata and stats.
     */
    stat: dszFileStat;
};
export type apiDszUpdatePaymentAutoRenewParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution domain.
     */
    solution: string;
};
export type apiDszUpdatePaymentAutoRenewReq = {
    params: apiDszUpdatePaymentAutoRenewParams;
    payload: apiDszUpdatePaymentAutoRenewReqPayload;
};
export type apiDszUpdatePaymentAutoRenewReqPayload = {
    /**
     * - [Go: bool] Auto-renew preference flag.
     */
    auto_renew: boolean;
};
export type apiDszUpdatePaymentAutoRenewResp = object;
export type apiDszUpdateSubscriptionPlanParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution product.
     */
    solution: string;
};
export type apiDszUpdateSubscriptionPlanReq = {
    params: apiDszUpdateSubscriptionPlanParams;
    payload: apiDszUpdateSubscriptionPlanReqPayload;
};
export type apiDszUpdateSubscriptionPlanReqPayload = {
    /**
     * - [Go: string] Lookup key of new Stripe price.
     */
    plan: string;
};
export type apiDszUpdateSubscriptionPlanResp = object;
export type apiIngestzEventRelevanceFashionCatalogParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the catalog data.
     */
    dataset: string;
};
export type apiIngestzEventRelevanceFashionCatalogReq = {
    params: apiIngestzEventRelevanceFashionCatalogParams;
    payload: apiIngestzEventRelevanceFashionCatalogReqPayload;
};
export type apiIngestzEventRelevanceFashionCatalogReqPayload = {
    /**
     * - [Go: string] Catalog entry id.
     */
    id: string;
    /**
     * - [Go: bool] Whether the SKU is inactive.
     */
    inactive: boolean;
    /**
     * - [Go: string] Product identifier.
     */
    product_id: string;
    /**
     * - [Go: string] SKU description.
     */
    sku_ds: string;
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type apiIngestzEventRelevanceFashionCatalogResp = object;
export type apiIngestzEventRelevanceFashionEventParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the event data.
     */
    dataset: string;
};
export type apiIngestzEventRelevanceFashionEventReq = {
    params: apiIngestzEventRelevanceFashionEventParams;
    payload: apiIngestzEventRelevanceFashionEventReqPayload;
};
export type apiIngestzEventRelevanceFashionEventReqPayload = {
    /**
     * - AddToCart event payload. SkuId is required; price must be non-negative.
     */
    add_to_cart: apiIngestzEventRelevanceFashionEventReqPayloadAddToCart;
    /**
     * - Click event payload. SkuId is required; price must be non-negative.
     */
    click: apiIngestzEventRelevanceFashionEventReqPayloadClick;
    /**
     * - [Go: time.Time] Timestamp of event creation (required).
     */
    created_at: dszTime;
    /**
     * - [Go: string] Optional display identifier.
     */
    display_id: string;
    /**
     * - [Go: string] Unique identifier for the event (required).
     */
    id: string;
    /**
     * - Purchase event payload. OrderId is required and skus must not be empty.
     */
    purchase: apiIngestzEventRelevanceFashionEventReqPayloadPurchase;
    /**
     * - Recraw event payload representing raw recommendations. RecId, ModelId, and Payload are required.
     */
    recraw: apiIngestzEventRelevanceFashionEventReqPayloadRecraw;
    /**
     * - Recshow event payload representing displayed recommendations. RecId and Payload are required.
     */
    recshow: apiIngestzEventRelevanceFashionEventReqPayloadRecshow;
    /**
     * - RemoveFromCart event payload. SkuId is required; price must be non-negative.
     */
    remove_from_cart: apiIngestzEventRelevanceFashionEventReqPayloadRemoveFromCart;
    /**
     * - Search event payload. Text is required.
     */
    search: apiIngestzEventRelevanceFashionEventReqPayloadSearch;
    /**
     * - [Go: string] Identifier of the user session (required).
     */
    session_id: string;
    /**
     * - [Go: string] Identifier of the store (required).
     */
    store_id: string;
    /**
     * - [Go: string] Optional user identifier.
     */
    user_id: string;
};
export type apiIngestzEventRelevanceFashionEventReqPayloadAddToCart = {
    /**
     * - [Go: float64] Price of the added SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
export type apiIngestzEventRelevanceFashionEventReqPayloadClick = {
    /**
     * - [Go: float64] Price of the clicked SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
export type apiIngestzEventRelevanceFashionEventReqPayloadPurchase = {
    /**
     * - [Go: string] Order identifier (required).
     */
    order_id: string;
    /**
     * - List of purchased SKUs (must not be empty).
     */
    skus: Array<apiIngestzEventRelevanceFashionEventReqPayloadPurchaseSkusElement>;
};
export type apiIngestzEventRelevanceFashionEventReqPayloadPurchaseSkusElement = {
    /**
     * - [Go: int64] Quantity of the purchased item (must be greater than 0).
     */
    qtty: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
    /**
     * - [Go: float64] Unit price of the item (non-negative).
     */
    unit_price: number;
};
export type apiIngestzEventRelevanceFashionEventReqPayloadRecraw = {
    /**
     * - [Go: string] Model identifier (required).
     */
    model_id: string;
    /**
     * - [Go: string] Model version string.
     */
    model_version: string;
    /**
     * - [Go: string] Raw recommendation payload (required).
     */
    payload: string;
    /**
     * - [Go: string] Recommendation identifier (required).
     */
    rec_id: string;
};
export type apiIngestzEventRelevanceFashionEventReqPayloadRecshow = {
    /**
     * - [Go: string] Model identifier.
     */
    model_id: string;
    /**
     * - [Go: string] Model version string.
     */
    model_version: string;
    /**
     * - [Go: string] Displayed recommendation payload (required).
     */
    payload: string;
    /**
     * - [Go: string] Recommendation identifier (required).
     */
    rec_id: string;
};
export type apiIngestzEventRelevanceFashionEventReqPayloadRemoveFromCart = {
    /**
     * - [Go: float64] Price of the removed SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
export type apiIngestzEventRelevanceFashionEventReqPayloadSearch = {
    /**
     * - [Go: string] Search query text (required).
     */
    text: string;
};
export type apiIngestzEventRelevanceFashionEventResp = object;
export type apiIngestzGetUrlParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
     */
    dataset: string;
};
export type apiIngestzGetUrlReq = {
    params: apiIngestzGetUrlParams;
    payload: apiIngestzGetUrlReqPayload;
};
export type apiIngestzGetUrlReqPayload = {
    /**
     * - [Go: int] Number of presigned upload URLs to generate.
     */
    amount: number;
    /**
     * - Partition key/value pairs that select the table partition the files are ingested into.
     */
    partitions: Record<apiIngestzGetUrlReqPayloadPartitionsKey, apiIngestzGetUrlReqPayloadPartitionsValue>;
    /**
     * - [Go: laketbnamez.TableName] Name of the table, inside the dataset, that receives the uploaded files.
     */
    table: string;
};
export type apiIngestzGetUrlReqPayloadPartitionsKey = string;
export type apiIngestzGetUrlReqPayloadPartitionsValue = string;
export type apiIngestzGetUrlResp = {
    payload: apiIngestzGetUrlRespPayload;
};
export type apiIngestzGetUrlRespPayload = {
    /**
     * - [Go: string] Ingestion token that identifies this ingestion and ties the uploaded files together.
     */
    ingest_id: string;
    /**
     * - Presigned PUT URLs, one per requested file; upload each file to its URL.
     */
    uploads: Array<apiIngestzGetUrlRespPayloadUploadsElement>;
};
export type apiIngestzGetUrlRespPayloadUploadsElement = string;
export type apiIngestzLastBatchSummaryParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
     */
    dataset: string;
};
export type apiIngestzLastBatchSummaryQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID associated with the ingestion.
     */
    store_id: string;
    /**
     * - [Go: laketbnamez.TableName] Name of the table inside the dataset.
     */
    table: string;
};
export type apiIngestzLastBatchSummaryReq = {
    params: apiIngestzLastBatchSummaryParams;
    query: apiIngestzLastBatchSummaryQuery;
};
export type apiIngestzLastBatchSummaryResp = {
    payload: apiIngestzLastBatchSummaryRespPayload;
};
export type apiIngestzLastBatchSummaryRespPayload = {
    /**
     * - Summaries of distinct and null counts per column.
     */
    column_summaries: Array<apiIngestzLastBatchSummaryRespPayloadColumnSummariesElement>;
    /**
     * - [Go: string] Timestamp when the batch was successfully ingested.
     */
    ingested_at: string;
    /**
     * - [Go: int] Total number of successfully ingested rows.
     */
    row_count: number;
    /**
     * - [Go: storeid.StoreId] Store ID associated with the ingestion.
     */
    store_id: string;
};
export type apiIngestzLastBatchSummaryRespPayloadColumnSummariesElement = {
    /**
     * - [Go: string] Name of the column.
     */
    column_name: string;
    /**
     * - [Go: int] Number of distinct values in the column.
     */
    distinct_count: number;
    /**
     * - [Go: int] Number of null values in the column.
     */
    null_count: number;
};
export type apiIngestzStreamRelevanceFashionCatalogParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the stream data.
     */
    dataset: string;
};
export type apiIngestzStreamRelevanceFashionCatalogReq = {
    params: apiIngestzStreamRelevanceFashionCatalogParams;
    payload: apiIngestzStreamRelevanceFashionCatalogReqPayload;
};
export type apiIngestzStreamRelevanceFashionCatalogReqPayload = {
    /**
     * - Catalog items to ingest.
     */
    data: Array<apiIngestzStreamRelevanceFashionCatalogReqPayloadDataElement>;
};
export type apiIngestzStreamRelevanceFashionCatalogReqPayloadDataElement = {
    /**
     * - [Go: string] Catalog entry id.
     */
    id: string;
    /**
     * - [Go: bool] Whether the SKU is inactive.
     */
    inactive: boolean;
    /**
     * - [Go: string] Product identifier.
     */
    product_id: string;
    /**
     * - [Go: string] SKU description.
     */
    sku_ds: string;
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type apiIngestzStreamRelevanceFashionCatalogResp = {
    payload: apiIngestzStreamRelevanceFashionCatalogRespPayload;
};
export type apiIngestzStreamRelevanceFashionCatalogRespPayload = {
    /**
     * - [Go: int] Number of ingested catalog items.
     */
    count: number;
};
export type apiIngestzStreamRelevanceFashionEventParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the stream data.
     */
    dataset: string;
};
export type apiIngestzStreamRelevanceFashionEventReq = {
    params: apiIngestzStreamRelevanceFashionEventParams;
    payload: apiIngestzStreamRelevanceFashionEventReqPayload;
};
export type apiIngestzStreamRelevanceFashionEventReqPayload = {
    /**
     * - Telemetry events to ingest.
     */
    data: Array<apiIngestzStreamRelevanceFashionEventReqPayloadDataElement>;
};
export type apiIngestzStreamRelevanceFashionEventReqPayloadDataElement = {
    /**
     * - AddToCart event payload. Mutually exclusive with other payloads.
     */
    add_to_cart: apiIngestzStreamRelevanceFashionEventReqPayloadDataElementAddToCart;
    /**
     * - Click event payload. Mutually exclusive with other payloads.
     */
    click: apiIngestzStreamRelevanceFashionEventReqPayloadDataElementClick;
    /**
     * - [Go: time.Time] Timestamp of event creation (required).
     */
    created_at: dszTime;
    /**
     * - [Go: string] Optional display identifier.
     */
    display_id: string;
    /**
     * - [Go: string] Unique identifier for the event (required).
     */
    id: string;
    /**
     * - Purchase event payload. Mutually exclusive with other payloads.
     */
    purchase: apiIngestzStreamRelevanceFashionEventReqPayloadDataElementPurchase;
    /**
     * - Recraw event payload. Mutually exclusive with other payloads.
     */
    recraw: apiIngestzStreamRelevanceFashionEventReqPayloadDataElementRecraw;
    /**
     * - Recshow event payload. Mutually exclusive with other payloads.
     */
    recshow: apiIngestzStreamRelevanceFashionEventReqPayloadDataElementRecshow;
    /**
     * - RemoveFromCart event payload. Mutually exclusive with other payloads.
     */
    remove_from_cart: apiIngestzStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart;
    /**
     * - Search event payload. Mutually exclusive with other payloads.
     */
    search: apiIngestzStreamRelevanceFashionEventReqPayloadDataElementSearch;
    /**
     * - [Go: string] Identifier of the user session (required).
     */
    session_id: string;
    /**
     * - [Go: string] Identifier of the store (required).
     */
    store_id: string;
    /**
     * - [Go: string] Optional user identifier.
     */
    user_id: string;
};
export type apiIngestzStreamRelevanceFashionEventReqPayloadDataElementAddToCart = {
    /**
     * - [Go: float64] Price of the added SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
export type apiIngestzStreamRelevanceFashionEventReqPayloadDataElementClick = {
    /**
     * - [Go: float64] Price of the clicked SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
export type apiIngestzStreamRelevanceFashionEventReqPayloadDataElementPurchase = {
    /**
     * - [Go: string] Order identifier (required).
     */
    order_id: string;
    /**
     * - List of purchased SKUs (must not be empty).
     */
    skus: Array<apiIngestzStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement>;
};
export type apiIngestzStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement = {
    /**
     * - [Go: int64] Quantity of the purchased item (must be greater than 0).
     */
    qtty: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
    /**
     * - [Go: float64] Unit price of the item (non-negative).
     */
    unit_price: number;
};
export type apiIngestzStreamRelevanceFashionEventReqPayloadDataElementRecraw = {
    /**
     * - [Go: string] Model identifier (required).
     */
    model_id: string;
    /**
     * - [Go: string] Model version string.
     */
    model_version: string;
    /**
     * - [Go: string] Raw recommendation payload (required).
     */
    payload: string;
    /**
     * - [Go: string] Recommendation identifier (required).
     */
    rec_id: string;
};
export type apiIngestzStreamRelevanceFashionEventReqPayloadDataElementRecshow = {
    /**
     * - [Go: string] Model identifier.
     */
    model_id: string;
    /**
     * - [Go: string] Model version string.
     */
    model_version: string;
    /**
     * - [Go: string] Displayed recommendation payload (required).
     */
    payload: string;
    /**
     * - [Go: string] Recommendation identifier (required).
     */
    rec_id: string;
};
export type apiIngestzStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart = {
    /**
     * - [Go: float64] Price of the removed SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
export type apiIngestzStreamRelevanceFashionEventReqPayloadDataElementSearch = {
    /**
     * - [Go: string] Search query text (required).
     */
    text: string;
};
export type apiIngestzStreamRelevanceFashionEventResp = {
    payload: apiIngestzStreamRelevanceFashionEventRespPayload;
};
export type apiIngestzStreamRelevanceFashionEventRespPayload = {
    /**
     * - [Go: int] Number of ingested telemetry events.
     */
    count: number;
};
export type apiPipezGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Pipeline id.
     */
    id: string;
};
export type apiPipezGetReq = {
    params: apiPipezGetParams;
};
export type apiPipezGetResp = {
    payload: apiPipezGetRespPayload;
};
export type apiPipezGetRespPayload = {
    pipeline: apiPipezGetRespPayloadPipeline;
};
export type apiPipezGetRespPayloadPipeline = {
    /**
     * - [Go: string] Key identifying runs that cannot overlap.
     */
    concurrent_id: string;
    /**
     * - [Go: string] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Pipeline id.
     */
    id: string;
    /**
     * - [Go: string] Pipeline name.
     */
    name: string;
    /**
     * - [Go: solutiondomain.SolutionDomain] Solution domain of the pipeline.
     */
    solution_domain: string;
    /**
     * - Pipeline states, one per status change.
     */
    states: Array<apiPipezGetRespPayloadPipelineStatesElement>;
};
export type apiPipezGetRespPayloadPipelineStatesElement = {
    /**
     * - [Go: string] State creation time.
     */
    created_at: string;
    /**
     * - Params of the run at this state.
     */
    params: Record<apiPipezGetRespPayloadPipelineStatesElementParamsKey, apiPipezGetRespPayloadPipelineStatesElementParamsValue>;
    /**
     * - [Go: string] State status.
     */
    status: string;
};
export type apiPipezGetRespPayloadPipelineStatesElementParamsKey = string;
export type apiPipezGetRespPayloadPipelineStatesElementParamsValue = any;
export type apiPipezListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipezListQuery = {
    /**
     * - [Go: string] Cursor to fetch the next page.
     */
    cursor: string;
    /**
     * - [Go: int] Maximum number of results.
     */
    limit: number;
    /**
     * - [Go: string] Filter by pipeline name.
     */
    name: string;
    /**
     * - [Go: solutiondomain.SolutionDomain] Filter by solution domain.
     */
    solution_domain: string;
    /**
     * - [Go: string] Filter by pipeline status.
     */
    status: string;
};
export type apiPipezListReq = {
    params: apiPipezListParams;
    query: apiPipezListQuery;
};
export type apiPipezListResp = {
    payload: apiPipezListRespPayload;
};
export type apiPipezListRespPayload = {
    /**
     * - [Go: string] Cursor for the next page.
     */
    cursor: string;
    /**
     * - List of pipelines.
     */
    pipelines: Array<apiPipezListRespPayloadPipelinesElement>;
};
export type apiPipezListRespPayloadPipelinesElement = {
    /**
     * - [Go: string] Key identifying runs that cannot overlap.
     */
    concurrent_id: string;
    /**
     * - [Go: string] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Pipeline id.
     */
    id: string;
    /**
     * - [Go: string] Pipeline name.
     */
    name: string;
    /**
     * - [Go: solutiondomain.SolutionDomain] Solution domain of the pipeline.
     */
    solution_domain: string;
    /**
     * - Pipeline states, one per status change.
     */
    states: Array<apiPipezListRespPayloadPipelinesElementStatesElement>;
};
export type apiPipezListRespPayloadPipelinesElementStatesElement = {
    /**
     * - [Go: string] State creation time.
     */
    created_at: string;
    /**
     * - Params of the run at this state.
     */
    params: Record<apiPipezListRespPayloadPipelinesElementStatesElementParamsKey, apiPipezListRespPayloadPipelinesElementStatesElementParamsValue>;
    /**
     * - [Go: string] State status.
     */
    status: string;
};
export type apiPipezListRespPayloadPipelinesElementStatesElementParamsKey = string;
export type apiPipezListRespPayloadPipelinesElementStatesElementParamsValue = any;
export type apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainReq = {
    params: apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainParams;
};
export type apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainResp = object;
export type apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq = {
    params: apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainParams;
};
export type apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp = object;
export type apiPipezSchedulerListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipezSchedulerListReq = {
    params: apiPipezSchedulerListParams;
};
export type apiPipezSchedulerListResp = {
    payload: apiPipezSchedulerListRespPayload;
};
export type apiPipezSchedulerListRespPayload = {
    /**
     * - Schedulers configured for the dataset.
     */
    schedulers: Array<apiPipezSchedulerListRespPayloadSchedulersElement>;
};
export type apiPipezSchedulerListRespPayloadSchedulersElement = {
    /**
     * - [Go: bool] Whether the scheduler is active.
     */
    active: boolean;
    /**
     * - [Go: string] Dataset identifier.
     */
    dataset: string;
    /**
     * - Parameters configured for the scheduler.
     */
    params: Record<apiPipezSchedulerListRespPayloadSchedulersElementParamsKey, apiPipezSchedulerListRespPayloadSchedulersElementParamsValue>;
    /**
     * - [Go: string] Pipeline name.
     */
    pipename: string;
    /**
     * - [Go: solutiondomain.SolutionDomain] Solution domain of the pipeline.
     */
    solution_domain: string;
};
export type apiPipezSchedulerListRespPayloadSchedulersElementParamsKey = string;
export type apiPipezSchedulerListRespPayloadSchedulersElementParamsValue = string;
export type apiPipezStartRelevanceFashionRelevanceFashionBatchIngestParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReq = {
    params: apiPipezStartRelevanceFashionRelevanceFashionBatchIngestParams;
    payload: apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReqPayload;
};
export type apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReqPayload = {
    /**
     * - [Go: string] Batch ingestion id.
     */
    ingest_id: string;
    /**
     * - [Go: laketbnamez.TableName] Table that received the batch.
     */
    table: string;
};
export type apiPipezStartRelevanceFashionRelevanceFashionBatchIngestResp = {
    payload: apiPipezStartRelevanceFashionRelevanceFashionBatchIngestRespPayload;
};
export type apiPipezStartRelevanceFashionRelevanceFashionBatchIngestRespPayload = {
    /**
     * - [Go: string] Pipeline run identifier.
     */
    id: string;
};
export type apiPipezStartRelevanceFashionRelevanceFashionMainParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipezStartRelevanceFashionRelevanceFashionMainReq = {
    params: apiPipezStartRelevanceFashionRelevanceFashionMainParams;
};
export type apiPipezStartRelevanceFashionRelevanceFashionMainResp = {
    payload: apiPipezStartRelevanceFashionRelevanceFashionMainRespPayload;
};
export type apiPipezStartRelevanceFashionRelevanceFashionMainRespPayload = {
    /**
     * - [Go: string] Pipeline run identifier.
     */
    id: string;
};
export type apiSampleFractionParams = {
    /**
     * - [Go: float64] Fraction Denominator
     */
    denominator: number;
    /**
     * - [Go: float64] Fraction Numerator
     */
    numerator: number;
};
export type apiSampleFractionQuery = {
    /**
     * - [Go: int] Fraction max precision
     */
    precision: number;
    smsg: apiSampleFractionQuerySmsg;
};
export type apiSampleFractionQuerySmsg = {
    /**
     * - [Go: string] message string
     */
    message: string;
};
export type apiSampleFractionReq = {
    params: apiSampleFractionParams;
    query: apiSampleFractionQuery;
    headers: apiSampleFractionReqHeaders;
    payload: apiSampleFractionReqPayload;
};
export type apiSampleFractionReqHeaders = {
    /**
     * - [Go: string] Sample of Trace Id
     */
    x_i6_trace_id: string;
};
export type apiSampleFractionReqPayload = {
    messages: Array<apiSampleFractionReqPayloadMessagesElement>;
    /**
     * - [Go: string] Sample reason of this fraction
     */
    reason: string;
};
export type apiSampleFractionReqPayloadMessagesElement = {
    /**
     * - [Go: string] message string
     */
    message: string;
};
export type apiSampleFractionResp = {
    headers: apiSampleFractionRespHeaders;
    payload: apiSampleFractionRespPayload;
};
export type apiSampleFractionRespHeaders = {
    x_i6_smsg: apiSampleFractionRespHeadersXI6Smsg;
    /**
     * - [Go: string] Sample of any trace message
     */
    x_i6_trace_message: string;
};
export type apiSampleFractionRespHeadersXI6Smsg = {
    /**
     * - [Go: string] message string
     */
    message: string;
};
export type apiSampleFractionRespPayload = {
    /**
     * - [Go: string] Human Fraction Representation
     */
    display: string;
    /**
     * - Output Messages
     */
    messages: Array<apiSampleFractionRespPayloadMessagesElement>;
    /**
     * - [Go: string] Fraction Result
     */
    result: string;
};
export type apiSampleFractionRespPayloadMessagesElement = string;
export type apiTfzModelMetadataParams = {
    /**
     * - [Go: string] Model name.
     */
    model_name: string;
    /**
     * - [Go: string] Model version.
     */
    version: string;
};
export type apiTfzModelMetadataReq = {
    params: apiTfzModelMetadataParams;
};
export type apiTfzModelMetadataResp = {
    payload: apiTfzModelMetadataRespPayload;
};
export type apiTfzModelMetadataRespPayload = {
    /**
     * - Model input tensors.
     */
    inputs: Array<apiTfzModelMetadataRespPayloadInputsElement>;
    /**
     * - Model output tensors.
     */
    outputs: Array<apiTfzModelMetadataRespPayloadOutputsElement>;
};
export type apiTfzModelMetadataRespPayloadInputsElement = {
    /**
     * - [Go: string] Tensor data type.
     */
    dtype: string;
    /**
     * - [Go: int] Tensor index.
     */
    index: number;
    /**
     * - [Go: string] Tensor name.
     */
    name: string;
    /**
     * - Tensor dimensions.
     */
    shape: Array<apiTfzModelMetadataRespPayloadInputsElementShapeElement>;
};
export type apiTfzModelMetadataRespPayloadInputsElementShapeElement = number;
export type apiTfzModelMetadataRespPayloadOutputsElement = {
    /**
     * - [Go: string] Tensor data type.
     */
    dtype: string;
    /**
     * - [Go: int] Tensor index.
     */
    index: number;
    /**
     * - [Go: string] Tensor name.
     */
    name: string;
    /**
     * - Tensor dimensions.
     */
    shape: Array<apiTfzModelMetadataRespPayloadOutputsElementShapeElement>;
};
export type apiTfzModelMetadataRespPayloadOutputsElementShapeElement = number;
export type apiTfzModelPredictParams = {
    /**
     * - [Go: string] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Model name.
     */
    model_name: string;
    /**
     * - [Go: string] Model version.
     */
    version: string;
};
export type apiTfzModelPredictReq = {
    params: apiTfzModelPredictParams;
    payload: apiTfzModelPredictReqPayload;
};
export type apiTfzModelPredictReqPayload = {
    /**
     * - [Go: string] Model inputs.
     */
    inputs: string;
    /**
     * - Model partition key/value pairs.
     */
    model_partitions: Record<apiTfzModelPredictReqPayloadModelPartitionsKey, apiTfzModelPredictReqPayloadModelPartitionsValue>;
};
export type apiTfzModelPredictReqPayloadModelPartitionsKey = string;
export type apiTfzModelPredictReqPayloadModelPartitionsValue = string;
export type apiTfzModelPredictResp = {
    payload: apiTfzModelPredictRespPayload;
};
export type apiTfzModelPredictRespPayload = {
    /**
     * - [Go: string] Model outputs.
     */
    outputs: string;
};
export type apiUserAuthDeviceCodeReq = {
    payload: apiUserAuthDeviceCodeReqPayload;
};
export type apiUserAuthDeviceCodeReqPayload = {
    /**
     * - [Go: string] CLI client identifier requesting device authorization.
     */
    app: string;
};
export type apiUserAuthDeviceCodeResp = {
    payload: apiUserAuthDeviceCodeRespPayload;
};
export type apiUserAuthDeviceCodeRespPayload = {
    /**
     * - [Go: string] High-entropy internal device verification code for polling.
     */
    device_code: string;
    /**
     * - [Go: int64] Lifetime of device and user codes in seconds.
     */
    expires_in_sec: number;
    /**
     * - [Go: int] Minimum polling interval in seconds.
     */
    interval_sec: number;
    /**
     * - [Go: string] Human-friendly verification code displayed to the user.
     */
    user_code: string;
    /**
     * - [Go: string] Base browser verification URL.
     */
    verification_uri: string;
    /**
     * - [Go: string] Pre-filled browser verification URL including the user_code.
     */
    verification_uri_complete: string;
};
export type apiUserAuthDeviceTokenReq = {
    payload: apiUserAuthDeviceTokenReqPayload;
};
export type apiUserAuthDeviceTokenReqPayload = {
    /**
     * - [Go: string] Secret device code returned by /auth/device/code.
     */
    device_code: string;
};
export type apiUserAuthDeviceTokenResp = {
    payload: apiUserAuthDeviceTokenRespPayload;
};
export type apiUserAuthDeviceTokenRespPayload = {
    /**
     * - [Go: int64] Access token expiration epoch millis.
     */
    expires_at: number;
    /**
     * - [Go: int64] User refresh token expiration epoch millis (30 days).
     */
    refresh_token_expires_at: number;
    /**
     * - [Go: string] Status of the device code: pending | authorized | denied | expired.
     */
    status: string;
    /**
     * - [Go: string] Signed user access token JWT (when authorized).
     */
    user_access_token: string;
    /**
     * - [Go: string] Authenticated user UUID.
     */
    user_id: string;
    /**
     * - [Go: string] Opaque user refresh token session (when authorized).
     */
    user_refresh_token: string;
};
export type apiUserAuthExchangeReq = {
    payload: apiUserAuthExchangeReqPayload;
};
export type apiUserAuthExchangeReqPayload = {
    /**
     * - [Go: string] Authorization code issued by OAuth identity provider callback.
     */
    code: string;
    /**
     * - [Go: string] PKCE code_verifier corresponding to the original code_challenge.
     */
    code_verifier: string;
    /**
     * - [Go: string] Optional extension parameter.
     */
    ext: string;
};
export type apiUserAuthExchangeResp = {
    payload: apiUserAuthExchangeRespPayload;
};
export type apiUserAuthExchangeRespPayload = {
    /**
     * - [Go: int64] Access token expiration epoch millis.
     */
    expires_at: number;
    /**
     * - [Go: int64] User refresh token expiration epoch millis.
     */
    refresh_token_expires_at: number;
    /**
     * - [Go: string] Signed user access token JWT.
     */
    user_access_token: string;
    /**
     * - [Go: string] Authenticated user UUID.
     */
    user_id: string;
    /**
     * - [Go: string] Opaque user refresh token with new secret.
     */
    user_refresh_token: string;
};
export type apiUserAuthGoogleReq = {
    payload: apiUserAuthGoogleReqPayload;
};
export type apiUserAuthGoogleReqPayload = {
    /**
     * - [Go: string] Optional client application identifier.
     */
    app: string;
    /**
     * - [Go: string] PKCE code_challenge for authorization flow.
     */
    code_challenge: string;
    /**
     * - [Go: string] Google OpenID Connect ID token credential string.
     */
    id_token: string;
};
export type apiUserAuthGoogleResp = {
    payload: apiUserAuthGoogleRespPayload;
};
export type apiUserAuthGoogleRespPayload = {
    /**
     * - [Go: string] Authorization code to be exchanged for tokens.
     */
    code: string;
};
export type apiUserAuthLogoutReq = {
    payload: apiUserAuthLogoutReqPayload;
};
export type apiUserAuthLogoutReqPayload = {
    /**
     * - [Go: string] Human user refresh token to revoke.
     */
    refresh_token: string;
};
export type apiUserAuthLogoutResp = {
    payload: apiUserAuthLogoutRespPayload;
};
export type apiUserAuthLogoutRespPayload = {
    /**
     * - [Go: bool] Confirmation flag that refresh token was successfully revoked.
     */
    success: boolean;
};
export type apiUserAuthMeReq = {
    headers: apiUserAuthMeReqHeaders;
};
export type apiUserAuthMeReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token.
     */
    authorization: string;
};
export type apiUserAuthMeResp = {
    payload: apiUserAuthMeRespPayload;
};
export type apiUserAuthMeRespPayload = {
    /**
     * - [Go: int64] Account creation timestamp in epoch milliseconds.
     */
    created_at: number;
    /**
     * - [Go: string] Redacted email address for display.
     */
    email_redacted: string;
    /**
     * - List of linked identity providers.
     */
    providers: Array<apiUserAuthMeRespPayloadProvidersElement>;
    /**
     * - [Go: string] User unique identifier.
     */
    user_id: string;
};
export type apiUserAuthMeRespPayloadProvidersElement = string;
export type apiUserAuthPasswordResetReq = {
    payload: apiUserAuthPasswordResetReqPayload;
};
export type apiUserAuthPasswordResetReqPayload = {
    /**
     * - [Go: string] Account email address requesting password reset.
     */
    email: string;
};
export type apiUserAuthPasswordResetResp = {
    payload: apiUserAuthPasswordResetRespPayload;
};
export type apiUserAuthPasswordResetRespPayload = {
    /**
     * - [Go: string] Target account email address.
     */
    email: string;
    /**
     * - [Go: string] Status of password reset request: password_reset_email_sent.
     */
    status: string;
};
export type apiUserAuthPasswordSigninReq = {
    payload: apiUserAuthPasswordSigninReqPayload;
};
export type apiUserAuthPasswordSigninReqPayload = {
    /**
     * - [Go: string] Optional client application identifier.
     */
    app: string;
    /**
     * - [Go: string] PKCE code_challenge for authorization flow.
     */
    code_challenge: string;
    /**
     * - [Go: string] Account email address.
     */
    email: string;
    /**
     * - [Go: string] Account plaintext password.
     */
    password: string;
};
export type apiUserAuthPasswordSigninResp = {
    payload: apiUserAuthPasswordSigninRespPayload;
};
export type apiUserAuthPasswordSigninRespPayload = {
    /**
     * - [Go: string] Authorization code to be exchanged for tokens.
     */
    code: string;
};
export type apiUserAuthPasswordSignupReq = {
    payload: apiUserAuthPasswordSignupReqPayload;
};
export type apiUserAuthPasswordSignupReqPayload = {
    /**
     * - [Go: string] Optional client application identifier.
     */
    app: string;
    /**
     * - [Go: string] Optional PKCE code_challenge.
     */
    code_challenge: string;
    /**
     * - [Go: string] Desired account email address.
     */
    email: string;
    /**
     * - [Go: string] Desired account plaintext password.
     */
    password: string;
};
export type apiUserAuthPasswordSignupResp = {
    payload: apiUserAuthPasswordSignupRespPayload;
};
export type apiUserAuthPasswordSignupRespPayload = {
    /**
     * - [Go: string] Target account email address.
     */
    email: string;
    /**
     * - [Go: string] Status of user registration: verification_email_sent.
     */
    status: string;
};
export type apiUserAuthRefreshReq = {
    payload: apiUserAuthRefreshReqPayload;
};
export type apiUserAuthRefreshReqPayload = {
    /**
     * - [Go: string] Opaque user refresh token in format <jti>.<secret>.
     */
    refresh_token: string;
};
export type apiUserAuthRefreshResp = {
    payload: apiUserAuthRefreshRespPayload;
};
export type apiUserAuthRefreshRespPayload = {
    /**
     * - [Go: int64] Access token expiration epoch millis (1 hour).
     */
    expires_at: number;
    /**
     * - [Go: int64] User refresh token expiration epoch millis (30 days).
     */
    refresh_token_expires_at: number;
    /**
     * - [Go: string] Fresh signed user access token JWT.
     */
    user_access_token: string;
    /**
     * - [Go: string] Authenticated user UUID.
     */
    user_id: string;
    /**
     * - [Go: string] Rotated opaque user refresh token with new secret.
     */
    user_refresh_token: string;
};
export type apiUserConfSettingsResp = {
    payload: apiUserConfSettingsRespPayload;
};
export type apiUserConfSettingsRespPayload = {
    /**
     * - [Go: int64] Time-to-live for dataset access tokens in seconds.
     */
    dataset_access_token_ttl_seconds: number;
    /**
     * - [Go: int64] Time-to-live for RFC 8628 device codes in seconds.
     */
    device_code_ttl_seconds: number;
    /**
     * - [Go: int64] Maximum idle duration for refresh tokens in seconds before expiration.
     */
    refresh_token_max_idle_seconds: number;
    /**
     * - [Go: int64] Maximum allowed future expiration for Ed25519 request signatures in seconds.
     */
    signed_request_max_ttl_seconds: number;
    /**
     * - [Go: int64] Time-to-live for human user access tokens in seconds.
     */
    user_access_token_ttl_seconds: number;
};
export type apiUserDatasetTokenAccessAttenuateReq = {
    headers: apiUserDatasetTokenAccessAttenuateReqHeaders;
    payload: apiUserDatasetTokenAccessAttenuateReqPayload;
};
export type apiUserDatasetTokenAccessAttenuateReqHeaders = {
    /**
     * - [Go: string] Parent Bearer dataset access token.
     */
    authorization: string;
};
export type apiUserDatasetTokenAccessAttenuateReqPayload = {
    /**
     * - [Go: int64] Requested lifetime in seconds (capped at parent exp).
     */
    exp_seconds: number;
    /**
     * - Additional restrictive label constraints.
     */
    newlabels: Record<apiUserDatasetTokenAccessAttenuateReqPayloadNewlabelsKey, apiUserDatasetTokenAccessAttenuateReqPayloadNewlabelsValue>;
    /**
     * - [Go: grants.Grant] Reduced uint8 grant bitmask.
     */
    subgrants: Grant;
    /**
     * - [Go: solution.Solution] Narrowed solution domain.
     */
    subsolution: string;
};
export type apiUserDatasetTokenAccessAttenuateReqPayloadNewlabelsKey = string;
export type apiUserDatasetTokenAccessAttenuateReqPayloadNewlabelsValue = string;
export type apiUserDatasetTokenAccessAttenuateResp = {
    payload: apiUserDatasetTokenAccessAttenuateRespPayload;
};
export type apiUserDatasetTokenAccessAttenuateRespPayload = {
    /**
     * - [Go: string] Attenuated Base64URL dataset access token.
     */
    access_token: string;
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: int64] Expiration epoch milliseconds.
     */
    expires_at: number;
    /**
     * - [Go: grants.Grant] Effective uint8 grant bitmask.
     */
    grants: Grant;
    /**
     * - Effective metadata labels.
     */
    labels: Record<apiUserDatasetTokenAccessAttenuateRespPayloadLabelsKey, apiUserDatasetTokenAccessAttenuateRespPayloadLabelsValue>;
    /**
     * - [Go: solution.Solution] Effective solution domain.
     */
    solution: string;
};
export type apiUserDatasetTokenAccessAttenuateRespPayloadLabelsKey = string;
export type apiUserDatasetTokenAccessAttenuateRespPayloadLabelsValue = string;
export type apiUserDatasetTokenAccessCreateParams = {
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
};
export type apiUserDatasetTokenAccessCreateReq = {
    params: apiUserDatasetTokenAccessCreateParams;
    headers: apiUserDatasetTokenAccessCreateReqHeaders;
    payload: apiUserDatasetTokenAccessCreateReqPayload;
};
export type apiUserDatasetTokenAccessCreateReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token.
     */
    authorization: string;
};
export type apiUserDatasetTokenAccessCreateReqPayload = {
    /**
     * - [Go: string] Base64URL client public key for PoP binding (empty for unbound bearer).
     */
    client_pub_key: string;
    /**
     * - [Go: int64] Requested lifetime in seconds.
     */
    exp_seconds: number;
    /**
     * - [Go: grants.Grant] Compact uint8 grant bitmask.
     */
    grants: Grant;
    /**
     * - Contextual metadata labels.
     */
    labels: Record<apiUserDatasetTokenAccessCreateReqPayloadLabelsKey, apiUserDatasetTokenAccessCreateReqPayloadLabelsValue>;
    /**
     * - [Go: solution.Solution] Target solution domain restriction (empty for all).
     */
    solution: string;
};
export type apiUserDatasetTokenAccessCreateReqPayloadLabelsKey = string;
export type apiUserDatasetTokenAccessCreateReqPayloadLabelsValue = string;
export type apiUserDatasetTokenAccessCreateResp = {
    payload: apiUserDatasetTokenAccessCreateRespPayload;
};
export type apiUserDatasetTokenAccessCreateRespPayload = {
    /**
     * - [Go: string] Binary-packed Base64URL dataset access token.
     */
    access_token: string;
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: int64] Expiration epoch milliseconds.
     */
    expires_at: number;
    /**
     * - [Go: grants.Grant] Effective uint8 grant bitmask.
     */
    grants: Grant;
    /**
     * - Contextual metadata labels.
     */
    labels: Record<apiUserDatasetTokenAccessCreateRespPayloadLabelsKey, apiUserDatasetTokenAccessCreateRespPayloadLabelsValue>;
    /**
     * - [Go: solution.Solution] Solution domain restriction.
     */
    solution: string;
};
export type apiUserDatasetTokenAccessCreateRespPayloadLabelsKey = string;
export type apiUserDatasetTokenAccessCreateRespPayloadLabelsValue = string;
export type apiUserDatasetTokenRefreshCreateParams = {
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
};
export type apiUserDatasetTokenRefreshCreateReq = {
    params: apiUserDatasetTokenRefreshCreateParams;
    headers: apiUserDatasetTokenRefreshCreateReqHeaders;
    payload: apiUserDatasetTokenRefreshCreateReqPayload;
};
export type apiUserDatasetTokenRefreshCreateReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token.
     */
    authorization: string;
};
export type apiUserDatasetTokenRefreshCreateReqPayload = {
    /**
     * - [Go: string] Optional description for token management.
     */
    annotation: string;
    /**
     * - [Go: int64] Requested expiration duration in seconds.
     */
    exp_seconds: number;
    /**
     * - [Go: grants.Grant] Grants bitmask.
     */
    grants: Grant;
    /**
     * - Metadata labels.
     */
    labels: Record<apiUserDatasetTokenRefreshCreateReqPayloadLabelsKey, apiUserDatasetTokenRefreshCreateReqPayloadLabelsValue>;
    /**
     * - [Go: solution.Solution] Solution domain restriction.
     */
    solution: string;
};
export type apiUserDatasetTokenRefreshCreateReqPayloadLabelsKey = string;
export type apiUserDatasetTokenRefreshCreateReqPayloadLabelsValue = string;
export type apiUserDatasetTokenRefreshCreateResp = {
    payload: apiUserDatasetTokenRefreshCreateRespPayload;
};
export type apiUserDatasetTokenRefreshCreateRespPayload = {
    /**
     * - [Go: string] Description note.
     */
    annotation: string;
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: int64] Expiration epoch milliseconds.
     */
    expires_at: number;
    /**
     * - [Go: grants.Grant] Granted permissions.
     */
    grants: Grant;
    /**
     * - [Go: string] Token JTI public identifier.
     */
    jti: string;
    /**
     * - Metadata labels.
     */
    labels: Record<apiUserDatasetTokenRefreshCreateRespPayloadLabelsKey, apiUserDatasetTokenRefreshCreateRespPayloadLabelsValue>;
    /**
     * - [Go: string] Base64URL-encoded Ed25519 private key (returned once only).
     */
    priv_key: string;
    /**
     * - [Go: solution.Solution] Solution domain restriction.
     */
    solution: string;
};
export type apiUserDatasetTokenRefreshCreateRespPayloadLabelsKey = string;
export type apiUserDatasetTokenRefreshCreateRespPayloadLabelsValue = string;
export type apiUserDatasetTokenRefreshDeleteParams = {
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: string] Token JTI (public key identifier) to revoke.
     */
    jti: string;
};
export type apiUserDatasetTokenRefreshDeleteReq = {
    params: apiUserDatasetTokenRefreshDeleteParams;
    headers: apiUserDatasetTokenRefreshDeleteReqHeaders;
};
export type apiUserDatasetTokenRefreshDeleteReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token.
     */
    authorization: string;
};
export type apiUserDatasetTokenRefreshDeleteResp = object;
export type apiUserDatasetTokenRefreshListParams = {
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
};
export type apiUserDatasetTokenRefreshListReq = {
    params: apiUserDatasetTokenRefreshListParams;
    headers: apiUserDatasetTokenRefreshListReqHeaders;
};
export type apiUserDatasetTokenRefreshListReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token.
     */
    authorization: string;
};
export type apiUserDatasetTokenRefreshListResp = {
    payload: apiUserDatasetTokenRefreshListRespPayload;
};
export type apiUserDatasetTokenRefreshListRespPayload = {
    /**
     * - List of refresh token records.
     */
    tokens: Array<apiUserDatasetTokenRefreshListRespPayloadTokensElement>;
};
export type apiUserDatasetTokenRefreshListRespPayloadTokensElement = {
    /**
     * - [Go: string] Description note.
     */
    annotation: string;
    /**
     * - [Go: int64] Creation timestamp in millis.
     */
    created_at: number;
    /**
     * - [Go: string] User ID who created the token.
     */
    created_by: string;
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: int64] Expiration timestamp in millis.
     */
    expires_at: number;
    /**
     * - [Go: grants.Grant] Grants bitmask.
     */
    grants: Grant;
    /**
     * - [Go: string] Token JTI.
     */
    jti: string;
    /**
     * - Metadata labels.
     */
    labels: Record<apiUserDatasetTokenRefreshListRespPayloadTokensElementLabelsKey, apiUserDatasetTokenRefreshListRespPayloadTokensElementLabelsValue>;
    /**
     * - [Go: int64] Epoch milliseconds when token was last refreshed (0 = never used).
     */
    last_used_at: number;
    /**
     * - [Go: bool] Revocation status flag.
     */
    revoked: boolean;
    /**
     * - [Go: solution.Solution] Solution domain restriction.
     */
    solution: string;
};
export type apiUserDatasetTokenRefreshListRespPayloadTokensElementLabelsKey = string;
export type apiUserDatasetTokenRefreshListRespPayloadTokensElementLabelsValue = string;
export type apiUserDatasetTokenRefreshReq = {
    headers: apiUserDatasetTokenRefreshReqHeaders;
    payload: apiUserDatasetTokenRefreshReqPayload;
};
export type apiUserDatasetTokenRefreshReqHeaders = {
    /**
     * - [Go: string] Standalone 121-byte RefreshAssertion Ed25519 signature.
     */
    x_i6_signature: string;
};
export type apiUserDatasetTokenRefreshReqPayload = {
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: int64] Requested lifetime in seconds.
     */
    exp_seconds: number;
    /**
     * - Additional restrictive label constraints.
     */
    newlabels: Record<apiUserDatasetTokenRefreshReqPayloadNewlabelsKey, apiUserDatasetTokenRefreshReqPayloadNewlabelsValue>;
    /**
     * - [Go: grants.Grant] Optional reduced grant bitmask.
     */
    subgrants: Grant;
    /**
     * - [Go: solution.Solution] Optional sub-solution restriction.
     */
    subsolution: string;
    /**
     * - [Go: bool] If true, mints an unbound bearer token usable with Authorization: Bearer.
     */
    unbound: boolean;
};
export type apiUserDatasetTokenRefreshReqPayloadNewlabelsKey = string;
export type apiUserDatasetTokenRefreshReqPayloadNewlabelsValue = string;
export type apiUserDatasetTokenRefreshResp = {
    payload: apiUserDatasetTokenRefreshRespPayload;
};
export type apiUserDatasetTokenRefreshRespPayload = {
    /**
     * - [Go: string] Binary-packed Base64URL dataset access token.
     */
    access_token: string;
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: int64] Expiration epoch milliseconds.
     */
    expires_at: number;
    /**
     * - [Go: grants.Grant] Effective uint8 grant bitmask.
     */
    grants: Grant;
    /**
     * - Effective metadata labels.
     */
    labels: Record<apiUserDatasetTokenRefreshRespPayloadLabelsKey, apiUserDatasetTokenRefreshRespPayloadLabelsValue>;
    /**
     * - [Go: solution.Solution] Effective solution domain.
     */
    solution: string;
};
export type apiUserDatasetTokenRefreshRespPayloadLabelsKey = string;
export type apiUserDatasetTokenRefreshRespPayloadLabelsValue = string;
export type apiUserTokenCheckReq = {
    headers: apiUserTokenCheckReqHeaders;
    payload: apiUserTokenCheckReqPayload;
};
export type apiUserTokenCheckReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token or dataset token.
     */
    authorization: string;
    /**
     * - [Go: string] Standalone 121-byte RefreshAssertion Ed25519 signature.
     */
    x_i6_signature: string;
};
export type apiUserTokenCheckReqPayload = {
    /**
     * - [Go: string] Target request body.
     */
    body: string;
    /**
     * - [Go: string] Target HTTP method.
     */
    method: string;
    /**
     * - [Go: string] Target URL path.
     */
    path: string;
    /**
     * - [Go: string] Target URL query string.
     */
    query: string;
    /**
     * - [Go: string] Request signature (envelope + token) in payload mode.
     */
    signature: string;
    /**
     * - [Go: string] Bearer token in payload mode (User JWT or Dataset Access Token).
     */
    token: string;
};
export type apiUserTokenCheckResp = {
    payload: apiUserTokenCheckRespPayload;
};
export type apiUserTokenCheckRespPayload = {
    /**
     * - Detailed diagnostic breakdown and server-computed values.
     */
    diagnostics: apiUserTokenCheckRespPayloadDiagnostics;
    /**
     * - [Go: string] Standard error code if invalid.
     */
    error_code: string;
    /**
     * - [Go: string] High-level summary of verification status.
     */
    summary: string;
    /**
     * - [Go: string] Detected credential type: request_signature, user_jwt, or dataset_access_token.
     */
    token_kind: string;
    /**
     * - [Go: bool] Indicates whether credential was mathematically verified.
     */
    valid: boolean;
};
export type apiUserTokenCheckRespPayloadDiagnostics = {
    /**
     * - [Go: string] Audience client app extracted from User JWT.
     */
    audience: string;
    /**
     * - Component fields of canonical string.
     */
    breakdown: apiUserTokenCheckRespPayloadDiagnosticsBreakdown;
    /**
     * - [Go: string] Client Ed25519 public key in lowercase hex.
     */
    client_pub_key_hex: string;
    /**
     * - Cryptographic signature verification results.
     */
    crypto_check: apiUserTokenCheckRespPayloadDiagnosticsCryptoCheck;
    /**
     * - [Go: string] Dataset ID from dataset access token.
     */
    dataset: string;
    /**
     * - Embedded dataset access token details.
     */
    embedded_token: apiUserTokenCheckRespPayloadDiagnosticsEmbeddedToken;
    /**
     * - Envelope metadata.
     */
    envelope: apiUserTokenCheckRespPayloadDiagnosticsEnvelope;
    /**
     * - [Go: int64] Expiration timestamp.
     */
    expires_at: number;
    /**
     * - [Go: uint8] Permission bitmask.
     */
    grants: number;
    /**
     * - [Go: string] Actionable troubleshooting guidance.
     */
    hint: string;
    /**
     * - [Go: bool] Reports whether credential has expired.
     */
    is_expired: boolean;
    /**
     * - [Go: string] Dataset token mode: unbound_bearer or sender_constrained.
     */
    mode: string;
    /**
     * - [Go: string] Server-computed canonical string for signatures.
     */
    server_canonical_string: string;
    /**
     * - [Go: uint8] Solutions bitmask.
     */
    solutions: number;
    /**
     * - [Go: int64] Seconds remaining until expiration.
     */
    time_remaining_seconds: number;
    /**
     * - [Go: string] User ID extracted from User JWT.
     */
    user_id: string;
};
export type apiUserTokenCheckRespPayloadDiagnosticsBreakdown = {
    /**
     * - [Go: string] SHA-256 digest of request body.
     */
    body_sha256: string;
    /**
     * - [Go: string] Canonical sorted query string.
     */
    canonical_query: string;
    /**
     * - [Go: uint64] Expiration timestamp in epoch seconds.
     */
    exp: number;
    /**
     * - [Go: string] HTTP method.
     */
    method: string;
    /**
     * - [Go: string] Nonce in lowercase hex.
     */
    nonce: string;
    /**
     * - [Go: string] Normalized URL path.
     */
    path: string;
    /**
     * - [Go: string] SHA-256 digest of access token.
     */
    token_sha256: string;
    /**
     * - [Go: bool] Reports whether unsigned body flag was enabled.
     */
    unsigned_body: boolean;
};
export type apiUserTokenCheckRespPayloadDiagnosticsCryptoCheck = {
    /**
     * - [Go: bool] Reports whether Ed25519 verification succeeded.
     */
    match: boolean;
    /**
     * - [Go: string] Client public key used to verify signature.
     */
    verified_against_pubkey: string;
};
export type apiUserTokenCheckRespPayloadDiagnosticsEmbeddedToken = {
    /**
     * - [Go: string] Client Ed25519 public key in lowercase hex.
     */
    client_pub_key_hex: string;
    /**
     * - [Go: string] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: int64] Expiration in epoch milliseconds.
     */
    expires_at: number;
    /**
     * - [Go: uint8] Permission bitmask.
     */
    grants: number;
    /**
     * - [Go: uint8] Solutions bitmask.
     */
    solutions: number;
};
export type apiUserTokenCheckRespPayloadDiagnosticsEnvelope = {
    /**
     * - [Go: uint64] Expiration epoch seconds.
     */
    exp: number;
    /**
     * - [Go: bool] Reports whether envelope has expired.
     */
    is_expired: boolean;
    /**
     * - [Go: bool] Reports whether time-windowed replay mode is active.
     */
    is_time_windowed: boolean;
    /**
     * - [Go: string] Nonce in lowercase hex.
     */
    nonce_hex: string;
    /**
     * - [Go: int64] Seconds remaining until expiration.
     */
    time_remaining_seconds: number;
    /**
     * - [Go: uint8] Wire token type identifier.
     */
    token_type: number;
};
export type dszFileStat = {
    /**
     * - missing summary
     */
    url: string;
    /**
     * - missing summary
     */
    content_type: string;
    /**
     * - missing summary
     */
    md5: string;
    /**
     * - missing summary
     */
    size: string;
    /**
     * - missing summary
     */
    etag: string;
    /**
     * - missing summary
     */
    created_at: dszTime;
    /**
     * - missing summary
     */
    updated_at: dszTime;
};
export type dszTime = string;
export type sdkFuncProductRelevanceFashionDashAttachedRevenueInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncProductRelevanceFashionDashAttachedRevenueInputParams;
};
export type sdkFuncProductRelevanceFashionDashAttachedRevenueInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
export type sdkFuncProductRelevanceFashionDashAttachedRevenueOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncProductRelevanceFashionDashAttachedRevenueOutputResults;
};
export type sdkFuncProductRelevanceFashionDashAttachedRevenueOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncProductRelevanceFashionDashAttachedRevenueOutputResultsRowsElement>;
};
export type sdkFuncProductRelevanceFashionDashAttachedRevenueOutputResultsRowsElement = {
    /**
     * - [Go: float64] Number of purchases attached to recommendations.
     */
    attached_purchases: number;
    /**
     * - [Go: float64] Revenue attached to recommendations.
     */
    attached_revenue: number;
    /**
     * - [Go: float64] Number of distinct SKUs attached to recommendations.
     */
    attached_skus: number;
    /**
     * - [Go: float64] Average ticket value for attached purchases.
     */
    avg_ticket: number;
};
export type sdkFuncProductRelevanceFashionDashAttachedRevenuePartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncProductRelevanceFashionDashAttachedRevenueReq = {
    input: sdkFuncProductRelevanceFashionDashAttachedRevenueInput;
    partitions: sdkFuncProductRelevanceFashionDashAttachedRevenuePartitions;
};
export type sdkFuncProductRelevanceFashionDashAttachedRevenueResp = {
    output: sdkFuncProductRelevanceFashionDashAttachedRevenueOutput;
};
export type sdkFuncProductRelevanceFashionDashCoverageInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncProductRelevanceFashionDashCoverageInputParams;
};
export type sdkFuncProductRelevanceFashionDashCoverageInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
export type sdkFuncProductRelevanceFashionDashCoverageOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncProductRelevanceFashionDashCoverageOutputResults;
};
export type sdkFuncProductRelevanceFashionDashCoverageOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncProductRelevanceFashionDashCoverageOutputResultsRowsElement>;
};
export type sdkFuncProductRelevanceFashionDashCoverageOutputResultsRowsElement = {
    /**
     * - [Go: float64] Bottom 90 coverage percentage.
     */
    bottom_90_coverage: number;
    /**
     * - [Go: float64] Long-tail coverage percentage.
     */
    long_tail_coverage: number;
    /**
     * - [Go: float64] Catalog recommendation coverage percentage.
     */
    recomendation_coverage: number;
    /**
     * - [Go: float64] Recommendable items count.
     */
    recommendable_items: number;
    /**
     * - [Go: float64] Recommended items count.
     */
    recommended_items: number;
    /**
     * - [Go: float64] Top 1 coverage percentage.
     */
    top_1_coverage: number;
    /**
     * - [Go: float64] Top 1 to 5 coverage percentage.
     */
    top_1_to_5_coverage: number;
    /**
     * - [Go: float64] Top 5 to 10 coverage percentage.
     */
    top_5_to_10_coverage: number;
};
export type sdkFuncProductRelevanceFashionDashCoveragePartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncProductRelevanceFashionDashCoverageReq = {
    input: sdkFuncProductRelevanceFashionDashCoverageInput;
    partitions: sdkFuncProductRelevanceFashionDashCoveragePartitions;
};
export type sdkFuncProductRelevanceFashionDashCoverageResp = {
    output: sdkFuncProductRelevanceFashionDashCoverageOutput;
};
export type sdkFuncProductRelevanceFashionDashDisplayMetricsStatusInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncProductRelevanceFashionDashDisplayMetricsStatusInputParams;
};
export type sdkFuncProductRelevanceFashionDashDisplayMetricsStatusInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
export type sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutputResults;
};
export type sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutputResultsRowsElement>;
};
export type sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutputResultsRowsElement = {
    /**
     * - [Go: float64] Number of cart adds.
     */
    cart_adds: number;
    /**
     * - [Go: float64] Number of clicks.
     */
    clicks: number;
    /**
     * - [Go: float64] Conversion rate.
     */
    conversion_rate: number;
    /**
     * - [Go: float64] Click-through rate.
     */
    ctr: number;
    /**
     * - [Go: string] ISO-8601 timestamp of last display activity.
     */
    last_display_activity: string;
    /**
     * - [Go: float64] Number of purchases.
     */
    purchases: number;
    /**
     * - [Go: float64] Number of raw recommendations.
     */
    rec_raws: number;
    /**
     * - [Go: float64] Number of recommendations shown.
     */
    rec_shows: number;
    /**
     * - [Go: float64] Total revenue generated.
     */
    revenue: number;
    /**
     * - [Go: string] Source display identifier.
     */
    src_display_id: string;
    /**
     * - [Go: float64] Unique sessions count.
     */
    unique_sessions: number;
    /**
     * - [Go: float64] Performance uplift value.
     */
    uplift: number;
    /**
     * - [Go: string] Status indicator color for uplift.
     */
    uplift_color: string;
};
export type sdkFuncProductRelevanceFashionDashDisplayMetricsStatusPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncProductRelevanceFashionDashDisplayMetricsStatusReq = {
    input: sdkFuncProductRelevanceFashionDashDisplayMetricsStatusInput;
    partitions: sdkFuncProductRelevanceFashionDashDisplayMetricsStatusPartitions;
};
export type sdkFuncProductRelevanceFashionDashDisplayMetricsStatusResp = {
    output: sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutput;
};
export type sdkFuncProductRelevanceFashionDashFunnelInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncProductRelevanceFashionDashFunnelInputParams;
};
export type sdkFuncProductRelevanceFashionDashFunnelInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
export type sdkFuncProductRelevanceFashionDashFunnelOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncProductRelevanceFashionDashFunnelOutputResults;
};
export type sdkFuncProductRelevanceFashionDashFunnelOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncProductRelevanceFashionDashFunnelOutputResultsRowsElement>;
};
export type sdkFuncProductRelevanceFashionDashFunnelOutputResultsRowsElement = {
    /**
     * - [Go: string] Event type name.
     */
    event_type: string;
    /**
     * - [Go: string] Whether event originated from recommendation.
     */
    from_rec: string;
    /**
     * - [Go: string] Event count.
     */
    qt_events: string;
};
export type sdkFuncProductRelevanceFashionDashFunnelPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncProductRelevanceFashionDashFunnelReq = {
    input: sdkFuncProductRelevanceFashionDashFunnelInput;
    partitions: sdkFuncProductRelevanceFashionDashFunnelPartitions;
};
export type sdkFuncProductRelevanceFashionDashFunnelResp = {
    output: sdkFuncProductRelevanceFashionDashFunnelOutput;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryInputParams;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResults;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResultsRowsElement>;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResultsRowsElement = {
    /**
     * - [Go: float64] Number of cart adds.
     */
    cart_adds: number;
    /**
     * - [Go: float64] Number of clicks.
     */
    clicks: number;
    /**
     * - [Go: float64] Conversion rate.
     */
    conversion_rate: number;
    /**
     * - [Go: float64] Participation rate.
     */
    participation: number;
    /**
     * - [Go: float64] Number of purchases.
     */
    purchases: number;
    /**
     * - [Go: float64] Number of recommendations.
     */
    recomendations: number;
    /**
     * - [Go: float64] Total revenue generated.
     */
    revenue: number;
    /**
     * - [Go: string] Showcase category name.
     */
    showcase_category: string;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq = {
    input: sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryInput;
    partitions: sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryPartitions;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryResp = {
    output: sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuInputParams;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutputResults;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutputResultsRowsElement>;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutputResultsRowsElement = {
    /**
     * - [Go: float64] Number of cart adds.
     */
    cart_adds: number;
    /**
     * - [Go: float64] Number of clicks.
     */
    clicks: number;
    /**
     * - [Go: float64] Conversion rate.
     */
    conversion_rate: number;
    /**
     * - [Go: string] SKU description.
     */
    description: string;
    /**
     * - [Go: float64] Engagement rate.
     */
    engagement_rate: number;
    /**
     * - [Go: float64] Participation rate.
     */
    participation: number;
    /**
     * - [Go: float64] Number of purchases.
     */
    purchases: number;
    /**
     * - [Go: float64] Number of recommendations.
     */
    recomendations: number;
    /**
     * - [Go: float64] Total revenue generated.
     */
    revenue: number;
    /**
     * - [Go: string] Showcase category name.
     */
    showcase_category: string;
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuReq = {
    input: sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuInput;
    partitions: sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuPartitions;
};
export type sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuResp = {
    output: sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutput;
};
export type sdkFuncProductRelevanceFashionDashListShowcaseCategoriesInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutputResults;
};
export type sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutputResultsRowsElement>;
};
export type sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutputResultsRowsElement = {
    /**
     * - [Go: string] Showcase category name.
     */
    showcase_category: string;
};
export type sdkFuncProductRelevanceFashionDashListShowcaseCategoriesPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncProductRelevanceFashionDashListShowcaseCategoriesReq = {
    input: sdkFuncProductRelevanceFashionDashListShowcaseCategoriesInput;
    partitions: sdkFuncProductRelevanceFashionDashListShowcaseCategoriesPartitions;
};
export type sdkFuncProductRelevanceFashionDashListShowcaseCategoriesResp = {
    output: sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutput;
};
export type sdkFuncProductRelevanceFashionFbtInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Session identifier.
     */
    session_id: string;
    /**
     * - SKUs to find matches for.
     */
    skus: Array<sdkFuncProductRelevanceFashionFbtInputSkusElement>;
    /**
     * - [Go: string] User identifier.
     */
    user_id: string;
};
export type sdkFuncProductRelevanceFashionFbtInputSkusElement = {
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
};
export type sdkFuncProductRelevanceFashionFbtOutput = {
    /**
     * - Inference results.
     */
    results: Array<sdkFuncProductRelevanceFashionFbtOutputResultsElement>;
};
export type sdkFuncProductRelevanceFashionFbtOutputResultsElement = {
    /**
     * - [Go: float64] Result rating.
     */
    rating: number;
    /**
     * - Matching SKUs.
     */
    skus: Array<sdkFuncProductRelevanceFashionFbtOutputResultsElementSkusElement>;
};
export type sdkFuncProductRelevanceFashionFbtOutputResultsElementSkusElement = {
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
};
export type sdkFuncProductRelevanceFashionFbtOutputResultsElementSkusElementEnriched = {
    /**
     * - Id of the sku. Required; the only field sent to i6 (in the recshow event)
     */
    sku_id: string;
    /**
     * - Model rating, higher is more relevant. The default selectResults sets the rating of the result the sku was picked from
     */
    rating: number;
    /**
     * - Optional: any data your selectResults attaches to the sku (e.g. name, price, image). Returned to you as is, never sent to i6. The default selectResults does not set it
     */
    enriched: any;
};
export type sdkFuncProductRelevanceFashionFbtPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncProductRelevanceFashionFbtReq = {
    input: sdkFuncProductRelevanceFashionFbtInput;
    partitions: sdkFuncProductRelevanceFashionFbtPartitions;
};
export type sdkFuncProductRelevanceFashionFbtResp = {
    output: sdkFuncProductRelevanceFashionFbtOutput;
};
export type sdkFuncProductRelevanceFashionFbtSelected = {
    /**
     * - Skus to show, in the order selectResults returned them
     */
    results: Array<sdkFuncProductRelevanceFashionFbtOutputResultsElementSkusElementEnriched>;
};
declare class DatasetApiSamples {
    /**
     * Sample request for createCustomerPortal
     * @returns {apiDszCreateCustomerPortalReq}
     */
    createCustomerPortal(): apiDszCreateCustomerPortalReq;
    /**
     * Sample request for createStore
     * @returns {apiDszCreateStoreReq}
     */
    createStore(): apiDszCreateStoreReq;
    /**
     * Sample request for datasetSolutions
     * @returns {apiDszDatasetSolutionsReq}
     */
    datasetSolutions(): apiDszDatasetSolutionsReq;
    /**
     * Sample request for domainGet
     * @returns {apiDszDomainGetReq}
     */
    domainGet(): apiDszDomainGetReq;
    /**
     * Sample request for getSubscription
     * @returns {apiDszGetSubscriptionReq}
     */
    getSubscription(): apiDszGetSubscriptionReq;
    /**
     * Sample request for listDatasets
     * @returns {apiDszListDatasetsReq}
     */
    listDatasets(): apiDszListDatasetsReq;
    /**
     * Sample request for listPayments
     * @returns {apiDszListPaymentsReq}
     */
    listPayments(): apiDszListPaymentsReq;
    /**
     * Sample request for listPlans
     * @returns {apiDszListPlansReq}
     */
    listPlans(): apiDszListPlansReq;
    /**
     * Sample request for listStores
     * @returns {apiDszListStoresReq}
     */
    listStores(): apiDszListStoresReq;
    /**
     * Sample request for modelGet
     * @returns {apiDszModelGetReq}
     */
    modelGet(): apiDszModelGetReq;
    /**
     * Sample request for resultLastBatchSummary
     * @returns {apiDszResultLastBatchSummaryReq}
     */
    resultLastBatchSummary(): apiDszResultLastBatchSummaryReq;
    /**
     * Sample request for resultRelevanceFashionCatalog
     * @returns {apiDszResultRelevanceFashionCatalogReq}
     */
    resultRelevanceFashionCatalog(): apiDszResultRelevanceFashionCatalogReq;
    /**
     * Sample request for signedUrl
     * @returns {apiDszSignedUrlReq}
     */
    signedUrl(): apiDszSignedUrlReq;
    /**
     * Sample request for storeDisplayCreate
     * @returns {apiDszStoreDisplayCreateReq}
     */
    storeDisplayCreate(): apiDszStoreDisplayCreateReq;
    /**
     * Sample request for storeDisplayList
     * @returns {apiDszStoreDisplayListReq}
     */
    storeDisplayList(): apiDszStoreDisplayListReq;
    /**
     * Sample request for stripeCheckout
     * @returns {apiDszStripeCheckoutReq}
     */
    stripeCheckout(): apiDszStripeCheckoutReq;
    /**
     * Sample request for tableGet
     * @returns {apiDszTableGetReq}
     */
    tableGet(): apiDszTableGetReq;
    /**
     * Sample request for tableList
     * @returns {apiDszTableListReq}
     */
    tableList(): apiDszTableListReq;
    /**
     * Sample request for updatePaymentAutoRenew
     * @returns {apiDszUpdatePaymentAutoRenewReq}
     */
    updatePaymentAutoRenew(): apiDszUpdatePaymentAutoRenewReq;
    /**
     * Sample request for updateSubscriptionPlan
     * @returns {apiDszUpdateSubscriptionPlanReq}
     */
    updateSubscriptionPlan(): apiDszUpdateSubscriptionPlanReq;
    /**
     * Sample request for sampleFraction
     * @returns {apiSampleFractionReq}
     */
    sampleFraction(): apiSampleFractionReq;
}
declare class DatasetApis {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a dataset client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Create Customer Portal
     *
     * Creates a customer portal session for managing subscription and billing.
     *
     * @param {apiDszCreateCustomerPortalReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszCreateCustomerPortalResp>>}
     */
    createCustomerPortal(req: apiDszCreateCustomerPortalReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszCreateCustomerPortalResp>>;
    /**
     * Create Store
     *
     * Registers a new store in a dataset.
     *
     * @param {apiDszCreateStoreReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszCreateStoreResp>>}
     */
    createStore(req: apiDszCreateStoreReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszCreateStoreResp>>;
    /**
     * List Active Dataset Solutions
     *
     * Lists all active solution domains enabled for a dataset.
     *
     * @param {apiDszDatasetSolutionsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszDatasetSolutionsResp>>}
     */
    datasetSolutions(req: apiDszDatasetSolutionsReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszDatasetSolutionsResp>>;
    /**
     * Get Store Solution Domain
     *
     * Retrieves the solution domain for a store within a dataset.
     *
     * @param {apiDszDomainGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszDomainGetResp>>}
     */
    domainGet(req: apiDszDomainGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszDomainGetResp>>;
    /**
     * Get Subscription
     *
     * Gets the plan and status of the Stripe subscription for a dataset solution.
     *
     * @param {apiDszGetSubscriptionReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszGetSubscriptionResp>>}
     */
    getSubscription(req: apiDszGetSubscriptionReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszGetSubscriptionResp>>;
    /**
     * List Datasets
     *
     * Lists all datasets available to the user.
     *
     * @param {apiDszListDatasetsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszListDatasetsResp>>}
     */
    listDatasets(req: apiDszListDatasetsReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszListDatasetsResp>>;
    /**
     * List Payments
     *
     * Lists all Stripe payment records for a dataset.
     *
     * @param {apiDszListPaymentsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszListPaymentsResp>>}
     */
    listPayments(req: apiDszListPaymentsReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszListPaymentsResp>>;
    /**
     * List Subscription Plans
     *
     * Lists all available subscription pricing plans for a solution product.
     *
     * @param {apiDszListPlansReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszListPlansResp>>}
     */
    listPlans(req: apiDszListPlansReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszListPlansResp>>;
    /**
     * List Stores
     *
     * Lists all stores configured for a dataset.
     *
     * @param {apiDszListStoresReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszListStoresResp>>}
     */
    listStores(req: apiDszListStoresReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszListStoresResp>>;
    /**
     * Get Model Signed URLs
     *
     * Generates presigned URLs for accessing model files in the specified dataset.
     *
     * @param {apiDszModelGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszModelGetResp>>}
     */
    modelGet(req: apiDszModelGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszModelGetResp>>;
    /**
     * Load Last Batch Summary Result
     *
     * Load a table file from the datalake as JSON and return it.
     *
     * @param {apiDszResultLastBatchSummaryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszResultLastBatchSummaryResp>>}
     */
    resultLastBatchSummary(req: apiDszResultLastBatchSummaryReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszResultLastBatchSummaryResp>>;
    /**
     * Load Relevance Fashion Catalog Result
     *
     * Load a table file from the datalake as JSON and return it.
     *
     * @param {apiDszResultRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszResultRelevanceFashionCatalogResp>>}
     */
    resultRelevanceFashionCatalog(req: apiDszResultRelevanceFashionCatalogReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszResultRelevanceFashionCatalogResp>>;
    /**
     * Generate Signed URLs
     *
     * Generates pre-signed storage URLs for dataset lake table paths.
     *
     * @param {apiDszSignedUrlReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszSignedUrlResp>>}
     */
    signedUrl(req: apiDszSignedUrlReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszSignedUrlResp>>;
    /**
     * Create Store Display
     *
     * Creates or updates a store display configuration.
     *
     * @param {apiDszStoreDisplayCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszStoreDisplayCreateResp>>}
     */
    storeDisplayCreate(req: apiDszStoreDisplayCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszStoreDisplayCreateResp>>;
    /**
     * List Store Displays
     *
     * Lists displays configured for a store in a dataset.
     *
     * @param {apiDszStoreDisplayListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszStoreDisplayListResp>>}
     */
    storeDisplayList(req: apiDszStoreDisplayListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszStoreDisplayListResp>>;
    /**
     * Create Stripe Checkout
     *
     * Creates a Stripe checkout session for a subscription and returns its ID and URL.
     *
     * @param {apiDszStripeCheckoutReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszStripeCheckoutResp>>}
     */
    stripeCheckout(req: apiDszStripeCheckoutReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszStripeCheckoutResp>>;
    /**
     * Get Dataset Table File
     *
     * Get table file by redirecting to its signed URL.
     *
     * @param {apiDszTableGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszTableGetResp>>}
     */
    tableGet(req: apiDszTableGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszTableGetResp>>;
    /**
     * List Dataset Tables
     *
     * Lists files and tables in the specified dataset.
     *
     * @param {apiDszTableListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszTableListResp>>}
     */
    tableList(req: apiDszTableListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszTableListResp>>;
    /**
     * Update Payment Auto-Renew
     *
     * Updates the auto-renewal status for a dataset subscription solution.
     *
     * @param {apiDszUpdatePaymentAutoRenewReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszUpdatePaymentAutoRenewResp>>}
     */
    updatePaymentAutoRenew(req: apiDszUpdatePaymentAutoRenewReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszUpdatePaymentAutoRenewResp>>;
    /**
     * Update Subscription Plan
     *
     * Updates the plan (price) of the Stripe subscription for a dataset product/solution.
     *
     * @param {apiDszUpdateSubscriptionPlanReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszUpdateSubscriptionPlanResp>>}
     */
    updateSubscriptionPlan(req: apiDszUpdateSubscriptionPlanReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszUpdateSubscriptionPlanResp>>;
    /**
     * Sample Fraction
     *
     * Sample API that performs a fraction operation
     *
     * @param {apiSampleFractionReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiSampleFractionResp>>}
     */
    sampleFraction(req: apiSampleFractionReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiSampleFractionResp>>;
}
declare class IngestApiSamples {
    /**
     * Sample request for eventRelevanceFashionCatalog
     * @returns {apiIngestzEventRelevanceFashionCatalogReq}
     */
    eventRelevanceFashionCatalog(): apiIngestzEventRelevanceFashionCatalogReq;
    /**
     * Sample request for eventRelevanceFashionEvent
     * @returns {apiIngestzEventRelevanceFashionEventReq}
     */
    eventRelevanceFashionEvent(): apiIngestzEventRelevanceFashionEventReq;
    /**
     * Sample request for getUrl
     * @returns {apiIngestzGetUrlReq}
     */
    getUrl(): apiIngestzGetUrlReq;
    /**
     * Sample request for lastBatchSummary
     * @returns {apiIngestzLastBatchSummaryReq}
     */
    lastBatchSummary(): apiIngestzLastBatchSummaryReq;
    /**
     * Sample request for streamRelevanceFashionCatalog
     * @returns {apiIngestzStreamRelevanceFashionCatalogReq}
     */
    streamRelevanceFashionCatalog(): apiIngestzStreamRelevanceFashionCatalogReq;
    /**
     * Sample request for streamRelevanceFashionEvent
     * @returns {apiIngestzStreamRelevanceFashionEventReq}
     */
    streamRelevanceFashionEvent(): apiIngestzStreamRelevanceFashionEventReq;
}
declare class IngestApis {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a ingest client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Ingest Relevance Fashion Catalog Event
     *
     * Ingests catalog item data into the dataset catalog table.
     *
     * @param {apiIngestzEventRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestzEventRelevanceFashionCatalogResp>>}
     */
    eventRelevanceFashionCatalog(req: apiIngestzEventRelevanceFashionCatalogReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestzEventRelevanceFashionCatalogResp>>;
    /**
     * Ingest Relevance Fashion Event
     *
     * Ingests telemetry event data into the dataset event table.
     *
     * @param {apiIngestzEventRelevanceFashionEventReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestzEventRelevanceFashionEventResp>>}
     */
    eventRelevanceFashionEvent(req: apiIngestzEventRelevanceFashionEventReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestzEventRelevanceFashionEventResp>>;
    /**
     * Get Ingestion Upload URLs
     *
     * Generates presigned PUT URLs and an ingestion token for uploading files into a target dataset table and partitions.
     *
     * @param {apiIngestzGetUrlReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestzGetUrlResp>>}
     */
    getUrl(req: apiIngestzGetUrlReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestzGetUrlResp>>;
    /**
     * Get Last Successful Ingestion Data Summary
     *
     * Returns the date of ingestion, rows count and distinct and null columns count.
     *
     * @param {apiIngestzLastBatchSummaryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestzLastBatchSummaryResp>>}
     */
    lastBatchSummary(req: apiIngestzLastBatchSummaryReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestzLastBatchSummaryResp>>;
    /**
     * Ingest Relevance Fashion Catalog Stream
     *
     * Ingests a batch of catalog items into the dataset catalog table.
     *
     * @param {apiIngestzStreamRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestzStreamRelevanceFashionCatalogResp>>}
     */
    streamRelevanceFashionCatalog(req: apiIngestzStreamRelevanceFashionCatalogReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestzStreamRelevanceFashionCatalogResp>>;
    /**
     * Ingest Relevance Fashion Event Stream
     *
     * Ingests a batch of telemetry events into the dataset event table.
     *
     * @param {apiIngestzStreamRelevanceFashionEventReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestzStreamRelevanceFashionEventResp>>}
     */
    streamRelevanceFashionEvent(req: apiIngestzStreamRelevanceFashionEventReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestzStreamRelevanceFashionEventResp>>;
}
declare class PipeApiSamples {
    /**
     * Sample request for get
     * @returns {apiPipezGetReq}
     */
    get(): apiPipezGetReq;
    /**
     * Sample request for list
     * @returns {apiPipezListReq}
     */
    list(): apiPipezListReq;
    /**
     * Sample request for schedulerActivateRelevanceFashionRelevanceFashionMain
     * @returns {apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainReq}
     */
    schedulerActivateRelevanceFashionRelevanceFashionMain(): apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainReq;
    /**
     * Sample request for schedulerDeactivateRelevanceFashionRelevanceFashionMain
     * @returns {apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq}
     */
    schedulerDeactivateRelevanceFashionRelevanceFashionMain(): apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq;
    /**
     * Sample request for schedulerList
     * @returns {apiPipezSchedulerListReq}
     */
    schedulerList(): apiPipezSchedulerListReq;
    /**
     * Sample request for startRelevanceFashionRelevanceFashionBatchIngest
     * @returns {apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReq}
     */
    startRelevanceFashionRelevanceFashionBatchIngest(): apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReq;
    /**
     * Sample request for startRelevanceFashionRelevanceFashionMain
     * @returns {apiPipezStartRelevanceFashionRelevanceFashionMainReq}
     */
    startRelevanceFashionRelevanceFashionMain(): apiPipezStartRelevanceFashionRelevanceFashionMainReq;
}
declare class PipeApis {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a pipe client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Get Pipeline
     *
     * Gets a pipeline of a dataset by its id.
     *
     * @param {apiPipezGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezGetResp>>}
     */
    get(req: apiPipezGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezGetResp>>;
    /**
     * List Pipelines
     *
     * Lists the pipelines of a dataset, optionally filtered, with cursor pagination.
     *
     * @param {apiPipezListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezListResp>>}
     */
    list(req: apiPipezListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezListResp>>;
    /**
     * Activate Relevance Fashion Main Pipeline Scheduler
     *
     * Activates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainResp>>}
     */
    schedulerActivateRelevanceFashionRelevanceFashionMain(req: apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainResp>>;
    /**
     * Deactivate Relevance Fashion Main Pipeline Scheduler
     *
     * Deactivates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp>>}
     */
    schedulerDeactivateRelevanceFashionRelevanceFashionMain(req: apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp>>;
    /**
     * List Pipeline Schedulers
     *
     * Lists all pipeline schedulers configured for a dataset.
     *
     * @param {apiPipezSchedulerListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezSchedulerListResp>>}
     */
    schedulerList(req: apiPipezSchedulerListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezSchedulerListResp>>;
    /**
     * Start Batch Ingestion Pipeline
     *
     * Starts a batch ingestion pipeline on a dataset with the given params and returns its id.
     *
     * @param {apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezStartRelevanceFashionRelevanceFashionBatchIngestResp>>}
     */
    startRelevanceFashionRelevanceFashionBatchIngest(req: apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezStartRelevanceFashionRelevanceFashionBatchIngestResp>>;
    /**
     * Start Main Pipeline
     *
     * Starts the main relevance fashion pipeline on a dataset and returns its id.
     *
     * @param {apiPipezStartRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezStartRelevanceFashionRelevanceFashionMainResp>>}
     */
    startRelevanceFashionRelevanceFashionMain(req: apiPipezStartRelevanceFashionRelevanceFashionMainReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezStartRelevanceFashionRelevanceFashionMainResp>>;
}
declare class TfApiSamples {
    /**
     * Sample request for modelMetadata
     * @returns {apiTfzModelMetadataReq}
     */
    modelMetadata(): apiTfzModelMetadataReq;
    /**
     * Sample request for modelPredict
     * @returns {apiTfzModelPredictReq}
     */
    modelPredict(): apiTfzModelPredictReq;
}
declare class TfApis {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a tf client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Get Model Metadata
     *
     * Gets the input and output tensors of a model version.
     *
     * @param {apiTfzModelMetadataReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfzModelMetadataResp>>}
     */
    modelMetadata(req: apiTfzModelMetadataReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiTfzModelMetadataResp>>;
    /**
     * Model Predict
     *
     * Runs a prediction of a dataset model version on the inference service (tfinfer), sending the model inputs and the model partitions and returning the model outputs.
     *
     * @param {apiTfzModelPredictReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfzModelPredictResp>>}
     */
    modelPredict(req: apiTfzModelPredictReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiTfzModelPredictResp>>;
}
declare class UserApiSamples {
    /**
     * Sample request for authDeviceCode
     * @returns {apiUserAuthDeviceCodeReq}
     */
    authDeviceCode(): apiUserAuthDeviceCodeReq;
    /**
     * Sample request for authDeviceToken
     * @returns {apiUserAuthDeviceTokenReq}
     */
    authDeviceToken(): apiUserAuthDeviceTokenReq;
    /**
     * Sample request for authExchange
     * @returns {apiUserAuthExchangeReq}
     */
    authExchange(): apiUserAuthExchangeReq;
    /**
     * Sample request for authGoogle
     * @returns {apiUserAuthGoogleReq}
     */
    authGoogle(): apiUserAuthGoogleReq;
    /**
     * Sample request for authLogout
     * @returns {apiUserAuthLogoutReq}
     */
    authLogout(): apiUserAuthLogoutReq;
    /**
     * Sample request for authMe
     * @returns {apiUserAuthMeReq}
     */
    authMe(): apiUserAuthMeReq;
    /**
     * Sample request for authPasswordReset
     * @returns {apiUserAuthPasswordResetReq}
     */
    authPasswordReset(): apiUserAuthPasswordResetReq;
    /**
     * Sample request for authPasswordSignin
     * @returns {apiUserAuthPasswordSigninReq}
     */
    authPasswordSignin(): apiUserAuthPasswordSigninReq;
    /**
     * Sample request for authPasswordSignup
     * @returns {apiUserAuthPasswordSignupReq}
     */
    authPasswordSignup(): apiUserAuthPasswordSignupReq;
    /**
     * Sample request for authRefresh
     * @returns {apiUserAuthRefreshReq}
     */
    authRefresh(): apiUserAuthRefreshReq;
    /**
     * Sample request for confSettings
     * @returns {apiUserConfSettingsReq}
     */
    confSettings(): apiUserConfSettingsReq;
    /**
     * Sample request for datasetTokenAccessAttenuate
     * @returns {apiUserDatasetTokenAccessAttenuateReq}
     */
    datasetTokenAccessAttenuate(): apiUserDatasetTokenAccessAttenuateReq;
    /**
     * Sample request for datasetTokenAccessCreate
     * @returns {apiUserDatasetTokenAccessCreateReq}
     */
    datasetTokenAccessCreate(): apiUserDatasetTokenAccessCreateReq;
    /**
     * Sample request for datasetTokenRefresh
     * @returns {apiUserDatasetTokenRefreshReq}
     */
    datasetTokenRefresh(): apiUserDatasetTokenRefreshReq;
    /**
     * Sample request for datasetTokenRefreshCreate
     * @returns {apiUserDatasetTokenRefreshCreateReq}
     */
    datasetTokenRefreshCreate(): apiUserDatasetTokenRefreshCreateReq;
    /**
     * Sample request for datasetTokenRefreshDelete
     * @returns {apiUserDatasetTokenRefreshDeleteReq}
     */
    datasetTokenRefreshDelete(): apiUserDatasetTokenRefreshDeleteReq;
    /**
     * Sample request for datasetTokenRefreshList
     * @returns {apiUserDatasetTokenRefreshListReq}
     */
    datasetTokenRefreshList(): apiUserDatasetTokenRefreshListReq;
    /**
     * Sample request for tokenCheck
     * @returns {apiUserTokenCheckReq}
     */
    tokenCheck(): apiUserTokenCheckReq;
}
declare class UserApis {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a user client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Device Authorization Code Initiation
     *
     * Initiates an RFC 8628 device authorization flow for CLI and remote headless SSH sessions.
     *
     * @param {apiUserAuthDeviceCodeReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceCodeResp>>}
     */
    authDeviceCode(req: apiUserAuthDeviceCodeReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceCodeResp>>;
    /**
     * Device Token Polling & Exchange
     *
     * Polled by CLI clients to check status and exchange an authorized device code for active user tokens.
     *
     * @param {apiUserAuthDeviceTokenReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceTokenResp>>}
     */
    authDeviceToken(req: apiUserAuthDeviceTokenReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceTokenResp>>;
    /**
     * OAuth 2.0 PKCE Code Exchange
     *
     * Exchanges an authorization code and PKCE code_verifier for authenticated user tokens.
     *
     * @param {apiUserAuthExchangeReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthExchangeResp>>}
     */
    authExchange(req: apiUserAuthExchangeReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthExchangeResp>>;
    /**
     * Google One-Tap / ID Token Sign-In
     *
     * Authenticates a user via verified Google ID token / GIS One-Tap credentials.
     *
     * @param {apiUserAuthGoogleReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthGoogleResp>>}
     */
    authGoogle(req: apiUserAuthGoogleReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthGoogleResp>>;
    /**
     * User Logout
     *
     * Revokes an active human user refresh token and terminates session.
     *
     * @param {apiUserAuthLogoutReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthLogoutResp>>}
     */
    authLogout(req: apiUserAuthLogoutReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthLogoutResp>>;
    /**
     * Current User Profile
     *
     * Retrieves current authenticated user identity profile metadata.
     *
     * @param {apiUserAuthMeReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthMeResp>>}
     */
    authMe(req: apiUserAuthMeReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthMeResp>>;
    /**
     * Password Reset Initiation
     *
     * Initiates an out-of-band password reset email delivery.
     *
     * @param {apiUserAuthPasswordResetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordResetResp>>}
     */
    authPasswordReset(req: apiUserAuthPasswordResetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordResetResp>>;
    /**
     * Email/Password Sign-In
     *
     * Authenticates a user via email and password credentials.
     *
     * @param {apiUserAuthPasswordSigninReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSigninResp>>}
     */
    authPasswordSignin(req: apiUserAuthPasswordSigninReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSigninResp>>;
    /**
     * Email/Password Registration
     *
     * Registers a new user account with email and password credentials.
     *
     * @param {apiUserAuthPasswordSignupReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSignupResp>>}
     */
    authPasswordSignup(req: apiUserAuthPasswordSignupReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSignupResp>>;
    /**
     * Human User Session Refresh
     *
     * Exchanges a human user refresh token for fresh access and rotated refresh tokens.
     *
     * @param {apiUserAuthRefreshReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthRefreshResp>>}
     */
    authRefresh(req: apiUserAuthRefreshReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthRefreshResp>>;
    /**
     * Public Settings Discovery
     *
     * Retrieves public operational policies and token expiration parameters.
     *
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserConfSettingsResp>>}
     */
    confSettings(opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserConfSettingsResp>>;
    /**
     * Attenuate Dataset Access Token
     *
     * Derives an in-flight attenuated child access token with dropped privileges from an active access token.
     *
     * @param {apiUserDatasetTokenAccessAttenuateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessAttenuateResp>>}
     */
    datasetTokenAccessAttenuate(req: apiUserDatasetTokenAccessAttenuateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessAttenuateResp>>;
    /**
     * Create Dataset Access Token
     *
     * Mints a short-lived dataset access token for an authenticated user.
     *
     * @param {apiUserDatasetTokenAccessCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessCreateResp>>}
     */
    datasetTokenAccessCreate(req: apiUserDatasetTokenAccessCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessCreateResp>>;
    /**
     * Refresh Dataset Access Token
     *
     * Refreshes and attenuates a dataset access token using an Ed25519 signature assertion.
     *
     * @param {apiUserDatasetTokenRefreshReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshResp>>}
     */
    datasetTokenRefresh(req: apiUserDatasetTokenRefreshReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshResp>>;
    /**
     * Provision Dataset Refresh Token
     *
     * Provisions a long-lived machine dataset refresh token.
     *
     * @param {apiUserDatasetTokenRefreshCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshCreateResp>>}
     */
    datasetTokenRefreshCreate(req: apiUserDatasetTokenRefreshCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshCreateResp>>;
    /**
     * Revoke Dataset Refresh Token
     *
     * Instantly revokes a machine dataset refresh token by JTI.
     *
     * @param {apiUserDatasetTokenRefreshDeleteReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshDeleteResp>>}
     */
    datasetTokenRefreshDelete(req: apiUserDatasetTokenRefreshDeleteReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshDeleteResp>>;
    /**
     * List Dataset Refresh Tokens
     *
     * Lists all active machine refresh tokens provisioned for a dataset.
     *
     * @param {apiUserDatasetTokenRefreshListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshListResp>>}
     */
    datasetTokenRefreshList(req: apiUserDatasetTokenRefreshListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshListResp>>;
    /**
     * Universal Token & Signature Diagnostics
     *
     * Auto-detects, validates, and diagnoses any credential supported by authz.Filter without state side-effects.
     *
     * @param {apiUserTokenCheckReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserTokenCheckResp>>}
     */
    tokenCheck(req: apiUserTokenCheckReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserTokenCheckResp>>;
}
declare class ApiSamples {
    dataset: () => any;
    ingest: () => any;
    pipe: () => any;
    tf: () => any;
    user: () => any;
    constructor();
    /**
     * Sample request for dszCreateCustomerPortal
     * @returns {apiDszCreateCustomerPortalReq}
     */
    dszCreateCustomerPortal(): apiDszCreateCustomerPortalReq;
    /**
     * Sample request for dszCreateStore
     * @returns {apiDszCreateStoreReq}
     */
    dszCreateStore(): apiDszCreateStoreReq;
    /**
     * Sample request for dszDatasetSolutions
     * @returns {apiDszDatasetSolutionsReq}
     */
    dszDatasetSolutions(): apiDszDatasetSolutionsReq;
    /**
     * Sample request for dszDomainGet
     * @returns {apiDszDomainGetReq}
     */
    dszDomainGet(): apiDszDomainGetReq;
    /**
     * Sample request for dszGetSubscription
     * @returns {apiDszGetSubscriptionReq}
     */
    dszGetSubscription(): apiDszGetSubscriptionReq;
    /**
     * Sample request for dszListDatasets
     * @returns {apiDszListDatasetsReq}
     */
    dszListDatasets(): apiDszListDatasetsReq;
    /**
     * Sample request for dszListPayments
     * @returns {apiDszListPaymentsReq}
     */
    dszListPayments(): apiDszListPaymentsReq;
    /**
     * Sample request for dszListPlans
     * @returns {apiDszListPlansReq}
     */
    dszListPlans(): apiDszListPlansReq;
    /**
     * Sample request for dszListStores
     * @returns {apiDszListStoresReq}
     */
    dszListStores(): apiDszListStoresReq;
    /**
     * Sample request for dszModelGet
     * @returns {apiDszModelGetReq}
     */
    dszModelGet(): apiDszModelGetReq;
    /**
     * Sample request for dszResultLastBatchSummary
     * @returns {apiDszResultLastBatchSummaryReq}
     */
    dszResultLastBatchSummary(): apiDszResultLastBatchSummaryReq;
    /**
     * Sample request for dszResultRelevanceFashionCatalog
     * @returns {apiDszResultRelevanceFashionCatalogReq}
     */
    dszResultRelevanceFashionCatalog(): apiDszResultRelevanceFashionCatalogReq;
    /**
     * Sample request for dszSignedUrl
     * @returns {apiDszSignedUrlReq}
     */
    dszSignedUrl(): apiDszSignedUrlReq;
    /**
     * Sample request for dszStoreDisplayCreate
     * @returns {apiDszStoreDisplayCreateReq}
     */
    dszStoreDisplayCreate(): apiDszStoreDisplayCreateReq;
    /**
     * Sample request for dszStoreDisplayList
     * @returns {apiDszStoreDisplayListReq}
     */
    dszStoreDisplayList(): apiDszStoreDisplayListReq;
    /**
     * Sample request for dszStripeCheckout
     * @returns {apiDszStripeCheckoutReq}
     */
    dszStripeCheckout(): apiDszStripeCheckoutReq;
    /**
     * Sample request for dszTableGet
     * @returns {apiDszTableGetReq}
     */
    dszTableGet(): apiDszTableGetReq;
    /**
     * Sample request for dszTableList
     * @returns {apiDszTableListReq}
     */
    dszTableList(): apiDszTableListReq;
    /**
     * Sample request for dszUpdatePaymentAutoRenew
     * @returns {apiDszUpdatePaymentAutoRenewReq}
     */
    dszUpdatePaymentAutoRenew(): apiDszUpdatePaymentAutoRenewReq;
    /**
     * Sample request for dszUpdateSubscriptionPlan
     * @returns {apiDszUpdateSubscriptionPlanReq}
     */
    dszUpdateSubscriptionPlan(): apiDszUpdateSubscriptionPlanReq;
    /**
     * Sample request for ingestzEventRelevanceFashionCatalog
     * @returns {apiIngestzEventRelevanceFashionCatalogReq}
     */
    ingestzEventRelevanceFashionCatalog(): apiIngestzEventRelevanceFashionCatalogReq;
    /**
     * Sample request for ingestzEventRelevanceFashionEvent
     * @returns {apiIngestzEventRelevanceFashionEventReq}
     */
    ingestzEventRelevanceFashionEvent(): apiIngestzEventRelevanceFashionEventReq;
    /**
     * Sample request for ingestzGetUrl
     * @returns {apiIngestzGetUrlReq}
     */
    ingestzGetUrl(): apiIngestzGetUrlReq;
    /**
     * Sample request for ingestzLastBatchSummary
     * @returns {apiIngestzLastBatchSummaryReq}
     */
    ingestzLastBatchSummary(): apiIngestzLastBatchSummaryReq;
    /**
     * Sample request for ingestzStreamRelevanceFashionCatalog
     * @returns {apiIngestzStreamRelevanceFashionCatalogReq}
     */
    ingestzStreamRelevanceFashionCatalog(): apiIngestzStreamRelevanceFashionCatalogReq;
    /**
     * Sample request for ingestzStreamRelevanceFashionEvent
     * @returns {apiIngestzStreamRelevanceFashionEventReq}
     */
    ingestzStreamRelevanceFashionEvent(): apiIngestzStreamRelevanceFashionEventReq;
    /**
     * Sample request for pipezGet
     * @returns {apiPipezGetReq}
     */
    pipezGet(): apiPipezGetReq;
    /**
     * Sample request for pipezList
     * @returns {apiPipezListReq}
     */
    pipezList(): apiPipezListReq;
    /**
     * Sample request for pipezSchedulerActivateRelevanceFashionRelevanceFashionMain
     * @returns {apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainReq}
     */
    pipezSchedulerActivateRelevanceFashionRelevanceFashionMain(): apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainReq;
    /**
     * Sample request for pipezSchedulerDeactivateRelevanceFashionRelevanceFashionMain
     * @returns {apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq}
     */
    pipezSchedulerDeactivateRelevanceFashionRelevanceFashionMain(): apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq;
    /**
     * Sample request for pipezSchedulerList
     * @returns {apiPipezSchedulerListReq}
     */
    pipezSchedulerList(): apiPipezSchedulerListReq;
    /**
     * Sample request for pipezStartRelevanceFashionRelevanceFashionBatchIngest
     * @returns {apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReq}
     */
    pipezStartRelevanceFashionRelevanceFashionBatchIngest(): apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReq;
    /**
     * Sample request for pipezStartRelevanceFashionRelevanceFashionMain
     * @returns {apiPipezStartRelevanceFashionRelevanceFashionMainReq}
     */
    pipezStartRelevanceFashionRelevanceFashionMain(): apiPipezStartRelevanceFashionRelevanceFashionMainReq;
    /**
     * Sample request for tfzModelMetadata
     * @returns {apiTfzModelMetadataReq}
     */
    tfzModelMetadata(): apiTfzModelMetadataReq;
    /**
     * Sample request for tfzModelPredict
     * @returns {apiTfzModelPredictReq}
     */
    tfzModelPredict(): apiTfzModelPredictReq;
    /**
     * Sample request for userAuthDeviceCode
     * @returns {apiUserAuthDeviceCodeReq}
     */
    userAuthDeviceCode(): apiUserAuthDeviceCodeReq;
    /**
     * Sample request for userAuthDeviceToken
     * @returns {apiUserAuthDeviceTokenReq}
     */
    userAuthDeviceToken(): apiUserAuthDeviceTokenReq;
    /**
     * Sample request for userAuthExchange
     * @returns {apiUserAuthExchangeReq}
     */
    userAuthExchange(): apiUserAuthExchangeReq;
    /**
     * Sample request for userAuthGoogle
     * @returns {apiUserAuthGoogleReq}
     */
    userAuthGoogle(): apiUserAuthGoogleReq;
    /**
     * Sample request for userAuthLogout
     * @returns {apiUserAuthLogoutReq}
     */
    userAuthLogout(): apiUserAuthLogoutReq;
    /**
     * Sample request for userAuthMe
     * @returns {apiUserAuthMeReq}
     */
    userAuthMe(): apiUserAuthMeReq;
    /**
     * Sample request for userAuthPasswordReset
     * @returns {apiUserAuthPasswordResetReq}
     */
    userAuthPasswordReset(): apiUserAuthPasswordResetReq;
    /**
     * Sample request for userAuthPasswordSignin
     * @returns {apiUserAuthPasswordSigninReq}
     */
    userAuthPasswordSignin(): apiUserAuthPasswordSigninReq;
    /**
     * Sample request for userAuthPasswordSignup
     * @returns {apiUserAuthPasswordSignupReq}
     */
    userAuthPasswordSignup(): apiUserAuthPasswordSignupReq;
    /**
     * Sample request for userAuthRefresh
     * @returns {apiUserAuthRefreshReq}
     */
    userAuthRefresh(): apiUserAuthRefreshReq;
    /**
     * Sample request for userConfSettings
     * @returns {apiUserConfSettingsReq}
     */
    userConfSettings(): apiUserConfSettingsReq;
    /**
     * Sample request for userDatasetTokenAccessAttenuate
     * @returns {apiUserDatasetTokenAccessAttenuateReq}
     */
    userDatasetTokenAccessAttenuate(): apiUserDatasetTokenAccessAttenuateReq;
    /**
     * Sample request for userDatasetTokenAccessCreate
     * @returns {apiUserDatasetTokenAccessCreateReq}
     */
    userDatasetTokenAccessCreate(): apiUserDatasetTokenAccessCreateReq;
    /**
     * Sample request for userDatasetTokenRefresh
     * @returns {apiUserDatasetTokenRefreshReq}
     */
    userDatasetTokenRefresh(): apiUserDatasetTokenRefreshReq;
    /**
     * Sample request for userDatasetTokenRefreshCreate
     * @returns {apiUserDatasetTokenRefreshCreateReq}
     */
    userDatasetTokenRefreshCreate(): apiUserDatasetTokenRefreshCreateReq;
    /**
     * Sample request for userDatasetTokenRefreshDelete
     * @returns {apiUserDatasetTokenRefreshDeleteReq}
     */
    userDatasetTokenRefreshDelete(): apiUserDatasetTokenRefreshDeleteReq;
    /**
     * Sample request for userDatasetTokenRefreshList
     * @returns {apiUserDatasetTokenRefreshListReq}
     */
    userDatasetTokenRefreshList(): apiUserDatasetTokenRefreshListReq;
    /**
     * Sample request for userTokenCheck
     * @returns {apiUserTokenCheckReq}
     */
    userTokenCheck(): apiUserTokenCheckReq;
    /**
     * Sample request for sampleFraction
     * @returns {apiSampleFractionReq}
     */
    sampleFraction(): apiSampleFractionReq;
}
declare class Apis {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    dataset: () => any;
    ingest: () => any;
    pipe: () => any;
    tf: () => any;
    user: () => any;
    /**
     * Constructs an Apis client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Create Customer Portal
     *
     * Creates a customer portal session for managing subscription and billing.
     *
     * @param {apiDszCreateCustomerPortalReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszCreateCustomerPortalResp>>}
     */
    dszCreateCustomerPortal(req: apiDszCreateCustomerPortalReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszCreateCustomerPortalResp>>;
    /**
     * Create Store
     *
     * Registers a new store in a dataset.
     *
     * @param {apiDszCreateStoreReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszCreateStoreResp>>}
     */
    dszCreateStore(req: apiDszCreateStoreReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszCreateStoreResp>>;
    /**
     * List Active Dataset Solutions
     *
     * Lists all active solution domains enabled for a dataset.
     *
     * @param {apiDszDatasetSolutionsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszDatasetSolutionsResp>>}
     */
    dszDatasetSolutions(req: apiDszDatasetSolutionsReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszDatasetSolutionsResp>>;
    /**
     * Get Store Solution Domain
     *
     * Retrieves the solution domain for a store within a dataset.
     *
     * @param {apiDszDomainGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszDomainGetResp>>}
     */
    dszDomainGet(req: apiDszDomainGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszDomainGetResp>>;
    /**
     * Get Subscription
     *
     * Gets the plan and status of the Stripe subscription for a dataset solution.
     *
     * @param {apiDszGetSubscriptionReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszGetSubscriptionResp>>}
     */
    dszGetSubscription(req: apiDszGetSubscriptionReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszGetSubscriptionResp>>;
    /**
     * List Datasets
     *
     * Lists all datasets available to the user.
     *
     * @param {apiDszListDatasetsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszListDatasetsResp>>}
     */
    dszListDatasets(req: apiDszListDatasetsReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszListDatasetsResp>>;
    /**
     * List Payments
     *
     * Lists all Stripe payment records for a dataset.
     *
     * @param {apiDszListPaymentsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszListPaymentsResp>>}
     */
    dszListPayments(req: apiDszListPaymentsReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszListPaymentsResp>>;
    /**
     * List Subscription Plans
     *
     * Lists all available subscription pricing plans for a solution product.
     *
     * @param {apiDszListPlansReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszListPlansResp>>}
     */
    dszListPlans(req: apiDszListPlansReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszListPlansResp>>;
    /**
     * List Stores
     *
     * Lists all stores configured for a dataset.
     *
     * @param {apiDszListStoresReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszListStoresResp>>}
     */
    dszListStores(req: apiDszListStoresReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszListStoresResp>>;
    /**
     * Get Model Signed URLs
     *
     * Generates presigned URLs for accessing model files in the specified dataset.
     *
     * @param {apiDszModelGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszModelGetResp>>}
     */
    dszModelGet(req: apiDszModelGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszModelGetResp>>;
    /**
     * Load Last Batch Summary Result
     *
     * Load a table file from the datalake as JSON and return it.
     *
     * @param {apiDszResultLastBatchSummaryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszResultLastBatchSummaryResp>>}
     */
    dszResultLastBatchSummary(req: apiDszResultLastBatchSummaryReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszResultLastBatchSummaryResp>>;
    /**
     * Load Relevance Fashion Catalog Result
     *
     * Load a table file from the datalake as JSON and return it.
     *
     * @param {apiDszResultRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszResultRelevanceFashionCatalogResp>>}
     */
    dszResultRelevanceFashionCatalog(req: apiDszResultRelevanceFashionCatalogReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszResultRelevanceFashionCatalogResp>>;
    /**
     * Generate Signed URLs
     *
     * Generates pre-signed storage URLs for dataset lake table paths.
     *
     * @param {apiDszSignedUrlReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszSignedUrlResp>>}
     */
    dszSignedUrl(req: apiDszSignedUrlReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszSignedUrlResp>>;
    /**
     * Create Store Display
     *
     * Creates or updates a store display configuration.
     *
     * @param {apiDszStoreDisplayCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszStoreDisplayCreateResp>>}
     */
    dszStoreDisplayCreate(req: apiDszStoreDisplayCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszStoreDisplayCreateResp>>;
    /**
     * List Store Displays
     *
     * Lists displays configured for a store in a dataset.
     *
     * @param {apiDszStoreDisplayListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszStoreDisplayListResp>>}
     */
    dszStoreDisplayList(req: apiDszStoreDisplayListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszStoreDisplayListResp>>;
    /**
     * Create Stripe Checkout
     *
     * Creates a Stripe checkout session for a subscription and returns its ID and URL.
     *
     * @param {apiDszStripeCheckoutReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszStripeCheckoutResp>>}
     */
    dszStripeCheckout(req: apiDszStripeCheckoutReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszStripeCheckoutResp>>;
    /**
     * Get Dataset Table File
     *
     * Get table file by redirecting to its signed URL.
     *
     * @param {apiDszTableGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszTableGetResp>>}
     */
    dszTableGet(req: apiDszTableGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszTableGetResp>>;
    /**
     * List Dataset Tables
     *
     * Lists files and tables in the specified dataset.
     *
     * @param {apiDszTableListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszTableListResp>>}
     */
    dszTableList(req: apiDszTableListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszTableListResp>>;
    /**
     * Update Payment Auto-Renew
     *
     * Updates the auto-renewal status for a dataset subscription solution.
     *
     * @param {apiDszUpdatePaymentAutoRenewReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszUpdatePaymentAutoRenewResp>>}
     */
    dszUpdatePaymentAutoRenew(req: apiDszUpdatePaymentAutoRenewReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszUpdatePaymentAutoRenewResp>>;
    /**
     * Update Subscription Plan
     *
     * Updates the plan (price) of the Stripe subscription for a dataset product/solution.
     *
     * @param {apiDszUpdateSubscriptionPlanReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDszUpdateSubscriptionPlanResp>>}
     */
    dszUpdateSubscriptionPlan(req: apiDszUpdateSubscriptionPlanReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDszUpdateSubscriptionPlanResp>>;
    /**
     * Ingest Relevance Fashion Catalog Event
     *
     * Ingests catalog item data into the dataset catalog table.
     *
     * @param {apiIngestzEventRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestzEventRelevanceFashionCatalogResp>>}
     */
    ingestzEventRelevanceFashionCatalog(req: apiIngestzEventRelevanceFashionCatalogReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestzEventRelevanceFashionCatalogResp>>;
    /**
     * Ingest Relevance Fashion Event
     *
     * Ingests telemetry event data into the dataset event table.
     *
     * @param {apiIngestzEventRelevanceFashionEventReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestzEventRelevanceFashionEventResp>>}
     */
    ingestzEventRelevanceFashionEvent(req: apiIngestzEventRelevanceFashionEventReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestzEventRelevanceFashionEventResp>>;
    /**
     * Get Ingestion Upload URLs
     *
     * Generates presigned PUT URLs and an ingestion token for uploading files into a target dataset table and partitions.
     *
     * @param {apiIngestzGetUrlReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestzGetUrlResp>>}
     */
    ingestzGetUrl(req: apiIngestzGetUrlReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestzGetUrlResp>>;
    /**
     * Get Last Successful Ingestion Data Summary
     *
     * Returns the date of ingestion, rows count and distinct and null columns count.
     *
     * @param {apiIngestzLastBatchSummaryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestzLastBatchSummaryResp>>}
     */
    ingestzLastBatchSummary(req: apiIngestzLastBatchSummaryReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestzLastBatchSummaryResp>>;
    /**
     * Ingest Relevance Fashion Catalog Stream
     *
     * Ingests a batch of catalog items into the dataset catalog table.
     *
     * @param {apiIngestzStreamRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestzStreamRelevanceFashionCatalogResp>>}
     */
    ingestzStreamRelevanceFashionCatalog(req: apiIngestzStreamRelevanceFashionCatalogReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestzStreamRelevanceFashionCatalogResp>>;
    /**
     * Ingest Relevance Fashion Event Stream
     *
     * Ingests a batch of telemetry events into the dataset event table.
     *
     * @param {apiIngestzStreamRelevanceFashionEventReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestzStreamRelevanceFashionEventResp>>}
     */
    ingestzStreamRelevanceFashionEvent(req: apiIngestzStreamRelevanceFashionEventReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestzStreamRelevanceFashionEventResp>>;
    /**
     * Get Pipeline
     *
     * Gets a pipeline of a dataset by its id.
     *
     * @param {apiPipezGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezGetResp>>}
     */
    pipezGet(req: apiPipezGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezGetResp>>;
    /**
     * List Pipelines
     *
     * Lists the pipelines of a dataset, optionally filtered, with cursor pagination.
     *
     * @param {apiPipezListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezListResp>>}
     */
    pipezList(req: apiPipezListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezListResp>>;
    /**
     * Activate Relevance Fashion Main Pipeline Scheduler
     *
     * Activates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainResp>>}
     */
    pipezSchedulerActivateRelevanceFashionRelevanceFashionMain(req: apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainResp>>;
    /**
     * Deactivate Relevance Fashion Main Pipeline Scheduler
     *
     * Deactivates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp>>}
     */
    pipezSchedulerDeactivateRelevanceFashionRelevanceFashionMain(req: apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp>>;
    /**
     * List Pipeline Schedulers
     *
     * Lists all pipeline schedulers configured for a dataset.
     *
     * @param {apiPipezSchedulerListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezSchedulerListResp>>}
     */
    pipezSchedulerList(req: apiPipezSchedulerListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezSchedulerListResp>>;
    /**
     * Start Batch Ingestion Pipeline
     *
     * Starts a batch ingestion pipeline on a dataset with the given params and returns its id.
     *
     * @param {apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezStartRelevanceFashionRelevanceFashionBatchIngestResp>>}
     */
    pipezStartRelevanceFashionRelevanceFashionBatchIngest(req: apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezStartRelevanceFashionRelevanceFashionBatchIngestResp>>;
    /**
     * Start Main Pipeline
     *
     * Starts the main relevance fashion pipeline on a dataset and returns its id.
     *
     * @param {apiPipezStartRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipezStartRelevanceFashionRelevanceFashionMainResp>>}
     */
    pipezStartRelevanceFashionRelevanceFashionMain(req: apiPipezStartRelevanceFashionRelevanceFashionMainReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipezStartRelevanceFashionRelevanceFashionMainResp>>;
    /**
     * Get Model Metadata
     *
     * Gets the input and output tensors of a model version.
     *
     * @param {apiTfzModelMetadataReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfzModelMetadataResp>>}
     */
    tfzModelMetadata(req: apiTfzModelMetadataReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiTfzModelMetadataResp>>;
    /**
     * Model Predict
     *
     * Runs a prediction of a dataset model version on the inference service (tfinfer), sending the model inputs and the model partitions and returning the model outputs.
     *
     * @param {apiTfzModelPredictReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfzModelPredictResp>>}
     */
    tfzModelPredict(req: apiTfzModelPredictReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiTfzModelPredictResp>>;
    /**
     * Device Authorization Code Initiation
     *
     * Initiates an RFC 8628 device authorization flow for CLI and remote headless SSH sessions.
     *
     * @param {apiUserAuthDeviceCodeReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceCodeResp>>}
     */
    userAuthDeviceCode(req: apiUserAuthDeviceCodeReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceCodeResp>>;
    /**
     * Device Token Polling & Exchange
     *
     * Polled by CLI clients to check status and exchange an authorized device code for active user tokens.
     *
     * @param {apiUserAuthDeviceTokenReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceTokenResp>>}
     */
    userAuthDeviceToken(req: apiUserAuthDeviceTokenReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceTokenResp>>;
    /**
     * OAuth 2.0 PKCE Code Exchange
     *
     * Exchanges an authorization code and PKCE code_verifier for authenticated user tokens.
     *
     * @param {apiUserAuthExchangeReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthExchangeResp>>}
     */
    userAuthExchange(req: apiUserAuthExchangeReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthExchangeResp>>;
    /**
     * Google One-Tap / ID Token Sign-In
     *
     * Authenticates a user via verified Google ID token / GIS One-Tap credentials.
     *
     * @param {apiUserAuthGoogleReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthGoogleResp>>}
     */
    userAuthGoogle(req: apiUserAuthGoogleReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthGoogleResp>>;
    /**
     * User Logout
     *
     * Revokes an active human user refresh token and terminates session.
     *
     * @param {apiUserAuthLogoutReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthLogoutResp>>}
     */
    userAuthLogout(req: apiUserAuthLogoutReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthLogoutResp>>;
    /**
     * Current User Profile
     *
     * Retrieves current authenticated user identity profile metadata.
     *
     * @param {apiUserAuthMeReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthMeResp>>}
     */
    userAuthMe(req: apiUserAuthMeReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthMeResp>>;
    /**
     * Password Reset Initiation
     *
     * Initiates an out-of-band password reset email delivery.
     *
     * @param {apiUserAuthPasswordResetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordResetResp>>}
     */
    userAuthPasswordReset(req: apiUserAuthPasswordResetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordResetResp>>;
    /**
     * Email/Password Sign-In
     *
     * Authenticates a user via email and password credentials.
     *
     * @param {apiUserAuthPasswordSigninReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSigninResp>>}
     */
    userAuthPasswordSignin(req: apiUserAuthPasswordSigninReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSigninResp>>;
    /**
     * Email/Password Registration
     *
     * Registers a new user account with email and password credentials.
     *
     * @param {apiUserAuthPasswordSignupReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSignupResp>>}
     */
    userAuthPasswordSignup(req: apiUserAuthPasswordSignupReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSignupResp>>;
    /**
     * Human User Session Refresh
     *
     * Exchanges a human user refresh token for fresh access and rotated refresh tokens.
     *
     * @param {apiUserAuthRefreshReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthRefreshResp>>}
     */
    userAuthRefresh(req: apiUserAuthRefreshReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthRefreshResp>>;
    /**
     * Public Settings Discovery
     *
     * Retrieves public operational policies and token expiration parameters.
     *
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserConfSettingsResp>>}
     */
    userConfSettings(opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserConfSettingsResp>>;
    /**
     * Attenuate Dataset Access Token
     *
     * Derives an in-flight attenuated child access token with dropped privileges from an active access token.
     *
     * @param {apiUserDatasetTokenAccessAttenuateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessAttenuateResp>>}
     */
    userDatasetTokenAccessAttenuate(req: apiUserDatasetTokenAccessAttenuateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessAttenuateResp>>;
    /**
     * Create Dataset Access Token
     *
     * Mints a short-lived dataset access token for an authenticated user.
     *
     * @param {apiUserDatasetTokenAccessCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessCreateResp>>}
     */
    userDatasetTokenAccessCreate(req: apiUserDatasetTokenAccessCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessCreateResp>>;
    /**
     * Refresh Dataset Access Token
     *
     * Refreshes and attenuates a dataset access token using an Ed25519 signature assertion.
     *
     * @param {apiUserDatasetTokenRefreshReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshResp>>}
     */
    userDatasetTokenRefresh(req: apiUserDatasetTokenRefreshReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshResp>>;
    /**
     * Provision Dataset Refresh Token
     *
     * Provisions a long-lived machine dataset refresh token.
     *
     * @param {apiUserDatasetTokenRefreshCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshCreateResp>>}
     */
    userDatasetTokenRefreshCreate(req: apiUserDatasetTokenRefreshCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshCreateResp>>;
    /**
     * Revoke Dataset Refresh Token
     *
     * Instantly revokes a machine dataset refresh token by JTI.
     *
     * @param {apiUserDatasetTokenRefreshDeleteReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshDeleteResp>>}
     */
    userDatasetTokenRefreshDelete(req: apiUserDatasetTokenRefreshDeleteReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshDeleteResp>>;
    /**
     * List Dataset Refresh Tokens
     *
     * Lists all active machine refresh tokens provisioned for a dataset.
     *
     * @param {apiUserDatasetTokenRefreshListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshListResp>>}
     */
    userDatasetTokenRefreshList(req: apiUserDatasetTokenRefreshListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshListResp>>;
    /**
     * Universal Token & Signature Diagnostics
     *
     * Auto-detects, validates, and diagnoses any credential supported by authz.Filter without state side-effects.
     *
     * @param {apiUserTokenCheckReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserTokenCheckResp>>}
     */
    userTokenCheck(req: apiUserTokenCheckReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserTokenCheckResp>>;
    /**
     * Sample Fraction
     *
     * Sample API that performs a fraction operation
     *
     * @param {apiSampleFractionReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiSampleFractionResp>>}
     */
    sampleFraction(req: apiSampleFractionReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiSampleFractionResp>>;
}
export { Apis, ApiSamples, DatasetApis, DatasetApiSamples, IngestApis, IngestApiSamples, PipeApis, PipeApiSamples, TfApis, TfApiSamples, UserApis, UserApiSamples };
declare class RelevanceFuncSamples {
    /**
     * Sample request for fashionDashAttachedRevenueV1
     * @returns {sdkFuncProductRelevanceFashionDashAttachedRevenueReq}
     */
    fashionDashAttachedRevenueV1(): sdkFuncProductRelevanceFashionDashAttachedRevenueReq;
    /**
     * Sample request for fashionDashCoverageV1
     * @returns {sdkFuncProductRelevanceFashionDashCoverageReq}
     */
    fashionDashCoverageV1(): sdkFuncProductRelevanceFashionDashCoverageReq;
    /**
     * Sample request for fashionDashDisplayMetricsStatusV1
     * @returns {sdkFuncProductRelevanceFashionDashDisplayMetricsStatusReq}
     */
    fashionDashDisplayMetricsStatusV1(): sdkFuncProductRelevanceFashionDashDisplayMetricsStatusReq;
    /**
     * Sample request for fashionDashFunnelV1
     * @returns {sdkFuncProductRelevanceFashionDashFunnelReq}
     */
    fashionDashFunnelV1(): sdkFuncProductRelevanceFashionDashFunnelReq;
    /**
     * Sample request for fashionDashImpactedMetricsByShowcaseCategoryV1
     * @returns {sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq}
     */
    fashionDashImpactedMetricsByShowcaseCategoryV1(): sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq;
    /**
     * Sample request for fashionDashImpactedMetricsBySkuV1
     * @returns {sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuReq}
     */
    fashionDashImpactedMetricsBySkuV1(): sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuReq;
    /**
     * Sample request for fashionDashListShowcaseCategoriesV1
     * @returns {sdkFuncProductRelevanceFashionDashListShowcaseCategoriesReq}
     */
    fashionDashListShowcaseCategoriesV1(): sdkFuncProductRelevanceFashionDashListShowcaseCategoriesReq;
    /**
     * Sample request for fashionFbtV1
     * @returns {sdkFuncProductRelevanceFashionFbtReq}
     */
    fashionFbtV1(): sdkFuncProductRelevanceFashionFbtReq;
}
declare class RelevanceFuncs {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a RelevanceFuncs client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Get Attached Revenue
     *
     * Gets the revenue attached to recommendations for a store and period.
     *
     * @param {sdkFuncProductRelevanceFashionDashAttachedRevenueReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashAttachedRevenueOutput>}
     */
    fashionDashAttachedRevenueV1(req: sdkFuncProductRelevanceFashionDashAttachedRevenueReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashAttachedRevenueOutput>;
    /**
     * Get Coverage
     *
     * Gets the recommendation coverage of the catalog for a store and period.
     *
     * @param {sdkFuncProductRelevanceFashionDashCoverageReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashCoverageOutput>}
     */
    fashionDashCoverageV1(req: sdkFuncProductRelevanceFashionDashCoverageReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashCoverageOutput>;
    /**
     * Get Display Metrics Status
     *
     * Gets recommendation metrics, revenue, session counts, and uplift status by display for a store and period.
     *
     * @param {sdkFuncProductRelevanceFashionDashDisplayMetricsStatusReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutput>}
     */
    fashionDashDisplayMetricsStatusV1(req: sdkFuncProductRelevanceFashionDashDisplayMetricsStatusReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutput>;
    /**
     * Get Funnel
     *
     * Gets the event counts of the recommendation funnel for a store and period.
     *
     * @param {sdkFuncProductRelevanceFashionDashFunnelReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashFunnelOutput>}
     */
    fashionDashFunnelV1(req: sdkFuncProductRelevanceFashionDashFunnelReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashFunnelOutput>;
    /**
     * Get Metrics by Category
     *
     * Gets the metrics impacted by recommendations by showcase category for a store and period.
     *
     * @param {sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput>}
     */
    fashionDashImpactedMetricsByShowcaseCategoryV1(req: sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput>;
    /**
     * Get Metrics by SKU
     *
     * Gets the metrics impacted by recommendations by SKU for a store and period.
     *
     * @param {sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutput>}
     */
    fashionDashImpactedMetricsBySkuV1(req: sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutput>;
    /**
     * List Showcase Categories
     *
     * Lists the showcase categories of a store.
     *
     * @param {sdkFuncProductRelevanceFashionDashListShowcaseCategoriesReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutput>}
     */
    fashionDashListShowcaseCategoriesV1(req: sdkFuncProductRelevanceFashionDashListShowcaseCategoriesReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutput>;
    /**
     * Get Bought Together
     *
     * Infers the SKUs frequently bought together with the given SKUs for a store.
     *
     * @param {sdkFuncProductRelevanceFashionFbtReq} req
     * @param {(req: sdkFuncProductRelevanceFashionFbtReq, results: sdkFuncProductRelevanceFashionFbtOutput) => Promise<sdkFuncProductRelevanceFashionFbtSelected>} [selectResults] - picks which of the recommended skus are shown and may attach your own data to each in enriched; default: for each result, in order, the first sku not in req.input.skus (the cart) and not already picked, with the rating of that result; no duplicates, and results with no such sku are skipped
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionFbtSelected>}
     */
    fashionFbtV1(req: sdkFuncProductRelevanceFashionFbtReq, selectResults?: (req: sdkFuncProductRelevanceFashionFbtReq, results: sdkFuncProductRelevanceFashionFbtOutput) => Promise<sdkFuncProductRelevanceFashionFbtSelected>, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionFbtSelected>;
}
declare class FuncSamples {
    relevance: () => any;
    constructor();
    /**
     * Sample request for productRelevanceFashionDashAttachedRevenueV1
     * @returns {sdkFuncProductRelevanceFashionDashAttachedRevenueReq}
     */
    productRelevanceFashionDashAttachedRevenueV1(): sdkFuncProductRelevanceFashionDashAttachedRevenueReq;
    /**
     * Sample request for productRelevanceFashionDashCoverageV1
     * @returns {sdkFuncProductRelevanceFashionDashCoverageReq}
     */
    productRelevanceFashionDashCoverageV1(): sdkFuncProductRelevanceFashionDashCoverageReq;
    /**
     * Sample request for productRelevanceFashionDashDisplayMetricsStatusV1
     * @returns {sdkFuncProductRelevanceFashionDashDisplayMetricsStatusReq}
     */
    productRelevanceFashionDashDisplayMetricsStatusV1(): sdkFuncProductRelevanceFashionDashDisplayMetricsStatusReq;
    /**
     * Sample request for productRelevanceFashionDashFunnelV1
     * @returns {sdkFuncProductRelevanceFashionDashFunnelReq}
     */
    productRelevanceFashionDashFunnelV1(): sdkFuncProductRelevanceFashionDashFunnelReq;
    /**
     * Sample request for productRelevanceFashionDashImpactedMetricsByShowcaseCategoryV1
     * @returns {sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq}
     */
    productRelevanceFashionDashImpactedMetricsByShowcaseCategoryV1(): sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq;
    /**
     * Sample request for productRelevanceFashionDashImpactedMetricsBySkuV1
     * @returns {sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuReq}
     */
    productRelevanceFashionDashImpactedMetricsBySkuV1(): sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuReq;
    /**
     * Sample request for productRelevanceFashionDashListShowcaseCategoriesV1
     * @returns {sdkFuncProductRelevanceFashionDashListShowcaseCategoriesReq}
     */
    productRelevanceFashionDashListShowcaseCategoriesV1(): sdkFuncProductRelevanceFashionDashListShowcaseCategoriesReq;
    /**
     * Sample request for productRelevanceFashionFbtV1
     * @returns {sdkFuncProductRelevanceFashionFbtReq}
     */
    productRelevanceFashionFbtV1(): sdkFuncProductRelevanceFashionFbtReq;
}
declare class SdkFuncs {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    relevance: () => any;
    /**
     * Constructs an SdkFuncs instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Get Attached Revenue
     *
     * Gets the revenue attached to recommendations for a store and period.
     *
     * @param {sdkFuncProductRelevanceFashionDashAttachedRevenueReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashAttachedRevenueOutput>}
     */
    productRelevanceFashionDashAttachedRevenueV1(req: sdkFuncProductRelevanceFashionDashAttachedRevenueReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashAttachedRevenueOutput>;
    /**
     * Get Coverage
     *
     * Gets the recommendation coverage of the catalog for a store and period.
     *
     * @param {sdkFuncProductRelevanceFashionDashCoverageReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashCoverageOutput>}
     */
    productRelevanceFashionDashCoverageV1(req: sdkFuncProductRelevanceFashionDashCoverageReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashCoverageOutput>;
    /**
     * Get Display Metrics Status
     *
     * Gets recommendation metrics, revenue, session counts, and uplift status by display for a store and period.
     *
     * @param {sdkFuncProductRelevanceFashionDashDisplayMetricsStatusReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutput>}
     */
    productRelevanceFashionDashDisplayMetricsStatusV1(req: sdkFuncProductRelevanceFashionDashDisplayMetricsStatusReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutput>;
    /**
     * Get Funnel
     *
     * Gets the event counts of the recommendation funnel for a store and period.
     *
     * @param {sdkFuncProductRelevanceFashionDashFunnelReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashFunnelOutput>}
     */
    productRelevanceFashionDashFunnelV1(req: sdkFuncProductRelevanceFashionDashFunnelReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashFunnelOutput>;
    /**
     * Get Metrics by Category
     *
     * Gets the metrics impacted by recommendations by showcase category for a store and period.
     *
     * @param {sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput>}
     */
    productRelevanceFashionDashImpactedMetricsByShowcaseCategoryV1(req: sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput>;
    /**
     * Get Metrics by SKU
     *
     * Gets the metrics impacted by recommendations by SKU for a store and period.
     *
     * @param {sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutput>}
     */
    productRelevanceFashionDashImpactedMetricsBySkuV1(req: sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutput>;
    /**
     * List Showcase Categories
     *
     * Lists the showcase categories of a store.
     *
     * @param {sdkFuncProductRelevanceFashionDashListShowcaseCategoriesReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutput>}
     */
    productRelevanceFashionDashListShowcaseCategoriesV1(req: sdkFuncProductRelevanceFashionDashListShowcaseCategoriesReq, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutput>;
    /**
     * Get Bought Together
     *
     * Infers the SKUs frequently bought together with the given SKUs for a store.
     *
     * @param {sdkFuncProductRelevanceFashionFbtReq} req
     * @param {(req: sdkFuncProductRelevanceFashionFbtReq, results: sdkFuncProductRelevanceFashionFbtOutput) => Promise<sdkFuncProductRelevanceFashionFbtSelected>} [selectResults] - picks which of the recommended skus are shown and may attach your own data to each in enriched; default: for each result, in order, the first sku not in req.input.skus (the cart) and not already picked, with the rating of that result; no duplicates, and results with no such sku are skipped
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncProductRelevanceFashionFbtSelected>}
     */
    productRelevanceFashionFbtV1(req: sdkFuncProductRelevanceFashionFbtReq, selectResults?: (req: sdkFuncProductRelevanceFashionFbtReq, results: sdkFuncProductRelevanceFashionFbtOutput) => Promise<sdkFuncProductRelevanceFashionFbtSelected>, opts?: ServiceOptions): Promise<sdkFuncProductRelevanceFashionFbtSelected>;
}
export { SdkFuncs, FuncSamples, RelevanceFuncs, RelevanceFuncSamples };
/**
 * Lists all pipeline schedulers configured for a dataset..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for zSchedulerList.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Starts the main relevance fashion pipeline on a dataset and returns its id..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for zStartRelevanceFashionRelevanceFashionMain.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Lists the pipelines of a dataset, optionally filtered, with cursor pagination..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for zList.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Activates a scheduler for the relevance fashion main pipeline on a dataset..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for zSchedulerActivateRelevanceFashionRelevanceFashionMain.
 * @returns {Object}
 */
export declare function sample(): Object;
export declare class PipeApiSamples {
    zGet(): Object;
    zList(): Object;
    zSchedulerActivateRelevanceFashionRelevanceFashionMain(): Object;
    zSchedulerDeactivateRelevanceFashionRelevanceFashionMain(): Object;
    zSchedulerList(): Object;
    zStartRelevanceFashionRelevanceFashionBatchIngest(): Object;
    zStartRelevanceFashionRelevanceFashionMain(): Object;
}
export declare class PipeApis {
    _services: any;
    samples: PipeApiSamples;
    constructor(services: any);
    zGet(req: any, opts: any): Promise<any>;
    zList(req: any, opts: any): Promise<any>;
    zSchedulerActivateRelevanceFashionRelevanceFashionMain(req: any, opts: any): Promise<any>;
    zSchedulerDeactivateRelevanceFashionRelevanceFashionMain(req: any, opts: any): Promise<any>;
    zSchedulerList(req: any, opts: any): Promise<any>;
    zStartRelevanceFashionRelevanceFashionBatchIngest(req: any, opts: any): Promise<any>;
    zStartRelevanceFashionRelevanceFashionMain(req: any, opts: any): Promise<any>;
}
/**
 * Deactivates a scheduler for the relevance fashion main pipeline on a dataset..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for zSchedulerDeactivateRelevanceFashionRelevanceFashionMain.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Gets a pipeline of a dataset by its id..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for zGet.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Starts a batch ingestion pipeline on a dataset with the given params and returns its id..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for zStartRelevanceFashionRelevanceFashionBatchIngest.
 * @returns {Object}
 */
export declare function sample(): Object;
export * from "./dataset/index.js";
export * from "./ingest/index.js";
export * from "./pipe/index.js";
export * from "./tf/index.js";
export * from "./user/index.js";
/**
 * Initiates an RFC 8628 device authorization flow for CLI and remote headless SSH sessions..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for authDeviceCode.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Mints a short-lived dataset access token for an authenticated user..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for datasetTokenAccessCreate.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Polled by CLI clients to check status and exchange an authorized device code for active user tokens..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for authDeviceToken.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Revokes an active human user refresh token and terminates session..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for authLogout.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Provisions a long-lived machine dataset refresh token..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for datasetTokenRefreshCreate.
 * @returns {Object}
 */
export declare function sample(): Object;
export declare class UserApiSamples {
    authDeviceCode(): Object;
    authDeviceToken(): Object;
    authExchange(): Object;
    authGoogle(): Object;
    authLogout(): Object;
    authMe(): Object;
    authPasswordReset(): Object;
    authPasswordSignin(): Object;
    authPasswordSignup(): Object;
    authRefresh(): Object;
    confSettings(): Object;
    datasetTokenAccessAttenuate(): Object;
    datasetTokenAccessCreate(): Object;
    datasetTokenRefresh(): Object;
    datasetTokenRefreshCreate(): Object;
    datasetTokenRefreshDelete(): Object;
    datasetTokenRefreshList(): Object;
    tokenCheck(): Object;
}
export declare class UserApis {
    _services: any;
    samples: UserApiSamples;
    constructor(services: any);
    authDeviceCode(req: any, opts: any): Promise<any>;
    authDeviceToken(req: any, opts: any): Promise<any>;
    authExchange(req: any, opts: any): Promise<any>;
    authGoogle(req: any, opts: any): Promise<any>;
    authLogout(req: any, opts: any): Promise<any>;
    authMe(req: any, opts: any): Promise<any>;
    authPasswordReset(req: any, opts: any): Promise<any>;
    authPasswordSignin(req: any, opts: any): Promise<any>;
    authPasswordSignup(req: any, opts: any): Promise<any>;
    authRefresh(req: any, opts: any): Promise<any>;
    confSettings(req: any, opts: any): Promise<any>;
    datasetTokenAccessAttenuate(req: any, opts: any): Promise<any>;
    datasetTokenAccessCreate(req: any, opts: any): Promise<any>;
    datasetTokenRefresh(req: any, opts: any): Promise<any>;
    datasetTokenRefreshCreate(req: any, opts: any): Promise<any>;
    datasetTokenRefreshDelete(req: any, opts: any): Promise<any>;
    datasetTokenRefreshList(req: any, opts: any): Promise<any>;
    tokenCheck(req: any, opts: any): Promise<any>;
}
/**
 * Exchanges a human user refresh token for fresh access and rotated refresh tokens..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for authRefresh.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Lists all active machine refresh tokens provisioned for a dataset..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for datasetTokenRefreshList.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Derives an in-flight attenuated child access token with dropped privileges from an active access token..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for datasetTokenAccessAttenuate.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Retrieves current authenticated user identity profile metadata..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for authMe.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Authenticates a user via verified Google ID token / GIS One-Tap credentials..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for authGoogle.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Auto-detects, validates, and diagnoses any credential supported by authz.Filter without state side-effects..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for tokenCheck.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Retrieves public operational policies and token expiration parameters..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for confSettings.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Registers a new user account with email and password credentials..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for authPasswordSignup.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Refreshes and attenuates a dataset access token using an Ed25519 signature assertion..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for datasetTokenRefresh.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Initiates an out-of-band password reset email delivery..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for authPasswordReset.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Authenticates a user via email and password credentials..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for authPasswordSignin.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Instantly revokes a machine dataset refresh token by JTI..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for datasetTokenRefreshDelete.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Exchanges an authorization code and PKCE code_verifier for authenticated user tokens..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for authExchange.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Ingests telemetry event data into the dataset event table..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for zEventRelevanceFashionEvent.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Generates presigned PUT URLs and an ingestion token for uploading files into a target dataset table and partitions..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for zGetUrl.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Returns the date of ingestion, rows count and distinct and null columns count..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for zLastBatchSummary.
 * @returns {Object}
 */
export declare function sample(): Object;
export declare class IngestApiSamples {
    zEventRelevanceFashionCatalog(): Object;
    zEventRelevanceFashionEvent(): Object;
    zGetUrl(): Object;
    zLastBatchSummary(): Object;
    zStreamRelevanceFashionCatalog(): Object;
    zStreamRelevanceFashionEvent(): Object;
}
export declare class IngestApis {
    _services: any;
    samples: IngestApiSamples;
    constructor(services: any);
    zEventRelevanceFashionCatalog(req: any, opts: any): Promise<any>;
    zEventRelevanceFashionEvent(req: any, opts: any): Promise<any>;
    zGetUrl(req: any, opts: any): Promise<any>;
    zLastBatchSummary(req: any, opts: any): Promise<any>;
    zStreamRelevanceFashionCatalog(req: any, opts: any): Promise<any>;
    zStreamRelevanceFashionEvent(req: any, opts: any): Promise<any>;
}
/**
 * Ingests a batch of catalog items into the dataset catalog table..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for zStreamRelevanceFashionCatalog.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Ingests catalog item data into the dataset catalog table..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for zEventRelevanceFashionCatalog.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Ingests a batch of telemetry events into the dataset event table..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for zStreamRelevanceFashionEvent.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Creates or updates a store display configuration..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for dszStoreDisplayCreate.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Updates the auto-renewal status for a dataset subscription solution..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for dszUpdatePaymentAutoRenew.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Load a table file from the datalake as JSON and return it..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for dszResultRelevanceFashionCatalog.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Registers a new store in a dataset..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for dszCreateStore.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Lists files and tables in the specified dataset..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for dszTableList.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Creates a customer portal session for managing subscription and billing..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for dszCreateCustomerPortal.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Retrieves the solution domain for a store within a dataset..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for dszDomainGet.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Load a table file from the datalake as JSON and return it..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for dszResultLastBatchSummary.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Lists all active solution domains enabled for a dataset..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for dszDatasetSolutions.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Gets the plan and status of the Stripe subscription for a dataset solution..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for dszGetSubscription.
 * @returns {Object}
 */
export declare function sample(): Object;
export declare class DatasetApiSamples {
    dszCreateCustomerPortal(): Object;
    dszCreateStore(): Object;
    dszDatasetSolutions(): Object;
    dszDomainGet(): Object;
    dszGetSubscription(): Object;
    dszListDatasets(): Object;
    dszListPayments(): Object;
    dszListPlans(): Object;
    dszListStores(): Object;
    dszModelGet(): Object;
    dszResultLastBatchSummary(): Object;
    dszResultRelevanceFashionCatalog(): Object;
    dszSignedUrl(): Object;
    dszStoreDisplayCreate(): Object;
    dszStoreDisplayList(): Object;
    dszStripeCheckout(): Object;
    dszTableGet(): Object;
    dszTableList(): Object;
    dszUpdatePaymentAutoRenew(): Object;
    dszUpdateSubscriptionPlan(): Object;
    sampleFraction(): Object;
}
export declare class DatasetApis {
    _services: any;
    samples: DatasetApiSamples;
    constructor(services: any);
    dszCreateCustomerPortal(req: any, opts: any): Promise<any>;
    dszCreateStore(req: any, opts: any): Promise<any>;
    dszDatasetSolutions(req: any, opts: any): Promise<any>;
    dszDomainGet(req: any, opts: any): Promise<any>;
    dszGetSubscription(req: any, opts: any): Promise<any>;
    dszListDatasets(req: any, opts: any): Promise<any>;
    dszListPayments(req: any, opts: any): Promise<any>;
    dszListPlans(req: any, opts: any): Promise<any>;
    dszListStores(req: any, opts: any): Promise<any>;
    dszModelGet(req: any, opts: any): Promise<any>;
    dszResultLastBatchSummary(req: any, opts: any): Promise<any>;
    dszResultRelevanceFashionCatalog(req: any, opts: any): Promise<any>;
    dszSignedUrl(req: any, opts: any): Promise<any>;
    dszStoreDisplayCreate(req: any, opts: any): Promise<any>;
    dszStoreDisplayList(req: any, opts: any): Promise<any>;
    dszStripeCheckout(req: any, opts: any): Promise<any>;
    dszTableGet(req: any, opts: any): Promise<any>;
    dszTableList(req: any, opts: any): Promise<any>;
    dszUpdatePaymentAutoRenew(req: any, opts: any): Promise<any>;
    dszUpdateSubscriptionPlan(req: any, opts: any): Promise<any>;
    sampleFraction(req: any, opts: any): Promise<any>;
}
/**
 * Lists all available subscription pricing plans for a solution product..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for dszListPlans.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Generates pre-signed storage URLs for dataset lake table paths..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for dszSignedUrl.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Lists all Stripe payment records for a dataset..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for dszListPayments.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Get table file by redirecting to its signed URL..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for dszTableGet.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Lists all datasets available to the user..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for dszListDatasets.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Generates presigned URLs for accessing model files in the specified dataset..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for dszModelGet.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Creates a Stripe checkout session for a subscription and returns its ID and URL..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for dszStripeCheckout.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Lists all stores configured for a dataset..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for dszListStores.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Updates the plan (price) of the Stripe subscription for a dataset product/solution..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for dszUpdateSubscriptionPlan.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Lists displays configured for a store in a dataset..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for dszStoreDisplayList.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Sample API that performs a fraction operation.
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for sampleFraction.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Gets the input and output tensors of a model version..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for zModelMetadata.
 * @returns {Object}
 */
export declare function sample(): Object;
export declare class TfApiSamples {
    zModelMetadata(): Object;
    zModelPredict(): Object;
}
export declare class TfApis {
    _services: any;
    samples: TfApiSamples;
    constructor(services: any);
    zModelMetadata(req: any, opts: any): Promise<any>;
    zModelPredict(req: any, opts: any): Promise<any>;
}
/**
 * Runs a prediction of a dataset model version on the inference service (tfinfer), sending the model inputs and the model partitions and returning the model outputs..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for zModelPredict.
 * @returns {Object}
 */
export declare function sample(): Object;
type Services = import("../services/services.js").Services;
type ServiceOptions = import("../invoker/invoker.js").ServiceOptions;
type i6JsonEmbedded<T> = T;
type Grant = 1 | 2 | 4 | 8 | number;
type apiDszCreateCustomerPortalParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDszCreateCustomerPortalReq = {
    params: apiDszCreateCustomerPortalParams;
    payload: apiDszCreateCustomerPortalReqPayload;
};
type apiDszCreateCustomerPortalReqPayload = {
    /**
     * - [Go: string] Preferred locale for customer portal.
     */
    locale: string;
    /**
     * - [Go: string] Return URL after customer portal session.
     */
    return_url: string;
};
type apiDszCreateCustomerPortalResp = {
    payload: apiDszCreateCustomerPortalRespPayload;
};
type apiDszCreateCustomerPortalRespPayload = {
    /**
     * - [Go: string] Stripe customer portal URL.
     */
    url: string;
};
type apiDszCreateStoreParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDszCreateStoreReq = {
    params: apiDszCreateStoreParams;
    payload: apiDszCreateStoreReqPayload;
};
type apiDszCreateStoreReqPayload = {
    /**
     * - Store details.
     */
    store: apiDszCreateStoreReqPayloadStore;
};
type apiDszCreateStoreReqPayloadStore = {
    /**
     * - [Go: storeid.StoreId] Unique identifier of the store.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store.
     */
    name: string;
    /**
     * - Solution domains associated with this store.
     */
    solution_domains: Array<apiDszCreateStoreReqPayloadStoreSolutionDomainsElement>;
};
type apiDszCreateStoreReqPayloadStoreSolutionDomainsElement = string;
type apiDszCreateStoreResp = object;
type apiDszDatasetSolutionsParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDszDatasetSolutionsReq = {
    params: apiDszDatasetSolutionsParams;
};
type apiDszDatasetSolutionsResp = {
    payload: apiDszDatasetSolutionsRespPayload;
};
type apiDszDatasetSolutionsRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Active solutions enabled on the dataset.
     */
    solutions: Array<apiDszDatasetSolutionsRespPayloadSolutionsElement>;
};
type apiDszDatasetSolutionsRespPayloadSolutionsElement = string;
type apiDszDomainGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDszDomainGetQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
};
type apiDszDomainGetReq = {
    params: apiDszDomainGetParams;
    query: apiDszDomainGetQuery;
};
type apiDszDomainGetResp = {
    payload: apiDszDomainGetRespPayload;
};
type apiDszDomainGetRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Solution domain mappings.
     */
    solutions: Array<apiDszDomainGetRespPayloadSolutionsElement>;
    /**
     * - [Go: storeid.StoreId] Store ID queried.
     */
    store_id: string;
};
type apiDszDomainGetRespPayloadSolutionsElement = {
    /**
     * - [Go: domain.Domain]
     */
    domain: string;
    /**
     * - [Go: solution.Solution]
     */
    solution: string;
};
type apiDszGetSubscriptionParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution product.
     */
    solution: string;
};
type apiDszGetSubscriptionReq = {
    params: apiDszGetSubscriptionParams;
};
type apiDszGetSubscriptionResp = {
    payload: apiDszGetSubscriptionRespPayload;
};
type apiDszGetSubscriptionRespPayload = {
    /**
     * - [Go: time.Time] Cancellation timestamp in UTC.
     */
    cancel_at: dszTime;
    /**
     * - [Go: bool] Whether subscription will be canceled at period end.
     */
    cancel_at_period_end: boolean;
    /**
     * - [Go: time.Time] Subscription creation timestamp in UTC.
     */
    created_at: dszTime;
    /**
     * - [Go: time.Time] Current billing period end timestamp in UTC.
     */
    current_period_end_at: dszTime;
    /**
     * - [Go: time.Time] Current billing period start timestamp in UTC.
     */
    current_period_start_at: dszTime;
    /**
     * - [Go: time.Time] Next invoice timestamp in UTC.
     */
    next_invoice_at: dszTime;
    /**
     * - [Go: string] Lookup key of base price in Stripe.
     */
    plan_key: string;
    /**
     * - [Go: string] Subscription status in Stripe.
     */
    status: string;
    /**
     * - [Go: time.Time] Trial end timestamp in UTC.
     */
    trial_end_at: dszTime;
    /**
     * - [Go: time.Time] Trial start timestamp in UTC.
     */
    trial_start_at: dszTime;
};
type apiDszListDatasetsParams = {
    /**
     * - [Go: string] User identifier (id).
     */
    userId: string;
};
type apiDszListDatasetsReq = {
    params: apiDszListDatasetsParams;
};
type apiDszListDatasetsResp = {
    payload: apiDszListDatasetsRespPayload;
};
type apiDszListDatasetsRespPayload = {
    /**
     * - List of datasets available to the user.
     */
    datasets: Array<apiDszListDatasetsRespPayloadDatasetsElement>;
};
type apiDszListDatasetsRespPayloadDatasetsElement = {
    /**
     * - [Go: grants.Grant] Compact grant bitmask held by the user on this dataset.
     */
    grants: Grant;
    /**
     * - [Go: string] Unique identifier of the dataset.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the dataset.
     */
    name: string;
};
type apiDszListPaymentsParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDszListPaymentsReq = {
    params: apiDszListPaymentsParams;
};
type apiDszListPaymentsResp = {
    payload: apiDszListPaymentsRespPayload;
};
type apiDszListPaymentsRespPayload = {
    /**
     * - Payment invoice records.
     */
    payments: Array<apiDszListPaymentsRespPayloadPaymentsElement>;
};
type apiDszListPaymentsRespPayloadPaymentsElement = {
    /**
     * - [Go: int64]
     */
    amount_due: number;
    /**
     * - [Go: int64]
     */
    amount_paid: number;
    /**
     * - [Go: time.Time]
     */
    created: dszTime;
    /**
     * - [Go: string]
     */
    currency: string;
    /**
     * - [Go: string]
     */
    id: string;
    /**
     * - [Go: string]
     */
    invoice_pdf_url: string;
    lines: Array<apiDszListPaymentsRespPayloadPaymentsElementLinesElement>;
    /**
     * - [Go: string]
     */
    number: string;
    /**
     * - [Go: time.Time]
     */
    period_end: dszTime;
    /**
     * - [Go: time.Time]
     */
    period_start: dszTime;
    /**
     * - [Go: string]
     */
    receipt_pdf_url: string;
    /**
     * - [Go: string]
     */
    status: string;
};
type apiDszListPaymentsRespPayloadPaymentsElementLinesElement = {
    /**
     * - [Go: int64]
     */
    amount: number;
    /**
     * - [Go: string]
     */
    description: string;
    /**
     * - [Go: string]
     */
    id: string;
    /**
     * - [Go: solution.Solution]
     */
    solution: string;
};
type apiDszListPlansParams = {
    /**
     * - [Go: solution.Solution] Solution product identifier.
     */
    solution: string;
};
type apiDszListPlansReq = {
    params: apiDszListPlansParams;
};
type apiDszListPlansResp = {
    payload: apiDszListPlansRespPayload;
};
type apiDszListPlansRespPayload = {
    /**
     * - Available subscription plans.
     */
    plans: Array<apiDszListPlansRespPayloadPlansElement>;
};
type apiDszListPlansRespPayloadPlansElement = {
    /**
     * - [Go: int64]
     */
    amount: number;
    /**
     * - [Go: string]
     */
    currency: string;
    /**
     * - [Go: string]
     */
    description: string;
    /**
     * - [Go: string]
     */
    frequency: string;
    /**
     * - [Go: int64]
     */
    included_requests: number;
    /**
     * - [Go: bool]
     */
    included_requests_unlimited: boolean;
    /**
     * - [Go: string]
     */
    key: string;
    /**
     * - [Go: int64]
     */
    lic_amount: number;
    /**
     * - [Go: string]
     */
    name: string;
    /**
     * - [Go: int64]
     */
    req_amount: number;
    /**
     * - [Go: string]
     */
    req_amount_decimal: string;
    /**
     * - [Go: string]
     */
    tier: string;
};
type apiDszListStoresParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDszListStoresReq = {
    params: apiDszListStoresParams;
};
type apiDszListStoresResp = {
    payload: apiDszListStoresRespPayload;
};
type apiDszListStoresRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Stores configured for the dataset.
     */
    stores: Array<apiDszListStoresRespPayloadStoresElement>;
};
type apiDszListStoresRespPayloadStoresElement = {
    /**
     * - [Go: storeid.StoreId] Unique identifier of the store.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store.
     */
    name: string;
    /**
     * - Solution domains associated with this store.
     */
    solution_domains: Array<apiDszListStoresRespPayloadStoresElementSolutionDomainsElement>;
};
type apiDszListStoresRespPayloadStoresElementSolutionDomainsElement = string;
type apiDszModelGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Model name.
     */
    model_name: string;
};
type apiDszModelGetReq = {
    params: apiDszModelGetParams;
    payload: apiDszModelGetReqPayload;
};
type apiDszModelGetReqPayload = {
    /**
     * - Partition key-value pairs.
     */
    model_partitions: Record<apiDszModelGetReqPayloadModelPartitionsKey, apiDszModelGetReqPayloadModelPartitionsValue>;
    /**
     * - [Go: string] Model version.
     */
    model_version: string;
};
type apiDszModelGetReqPayloadModelPartitionsKey = string;
type apiDszModelGetReqPayloadModelPartitionsValue = string;
type apiDszModelGetResp = {
    payload: apiDszModelGetRespPayload;
};
type apiDszModelGetRespPayload = {
    /**
     * - List of model files with signed access URLs.
     */
    urls: Array<apiDszModelGetRespPayloadUrlsElement>;
};
type apiDszModelGetRespPayloadUrlsElement = {
    /**
     * - [Go: string] File name.
     */
    name: string;
    /**
     * - [Go: string] Signed URL.
     */
    url: string;
};
type apiDszResultLastBatchSummaryParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset.
     */
    dataset: string;
};
type apiDszResultLastBatchSummaryQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
    /**
     * - [Go: laketbnamez.TableName] Table of the batch in question.
     */
    table: string;
};
type apiDszResultLastBatchSummaryReq = {
    params: apiDszResultLastBatchSummaryParams;
    query: apiDszResultLastBatchSummaryQuery;
};
type apiDszResultLastBatchSummaryResp = {
    payload: apiDszResultLastBatchSummaryRespPayload;
};
type apiDszResultLastBatchSummaryRespPayload = {
    /**
     * - Summary of the batch data loaded into the store datalake.
     */
    data: apiDszResultLastBatchSummaryRespPayloadData;
};
type apiDszResultLastBatchSummaryRespPayloadData = {
    /**
     * - Summaries of distinct and null counts per column.
     */
    column_summaries: Array<apiDszResultLastBatchSummaryRespPayloadDataColumnSummariesElement>;
    /**
     * - [Go: string] Batch ingestion date.
     */
    ingested_at: string;
    /**
     * - [Go: int] Number of rows in the batch.
     */
    row_count: number;
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type apiDszResultLastBatchSummaryRespPayloadDataColumnSummariesElement = {
    /**
     * - [Go: string] Name of the column.
     */
    column_name: string;
    /**
     * - [Go: int] Number of distinct values in the column.
     */
    distinct_count: number;
    /**
     * - [Go: int] Number of null values in the column.
     */
    null_count: number;
};
type apiDszResultRelevanceFashionCatalogParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset.
     */
    dataset: string;
};
type apiDszResultRelevanceFashionCatalogQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
};
type apiDszResultRelevanceFashionCatalogReq = {
    params: apiDszResultRelevanceFashionCatalogParams;
    query: apiDszResultRelevanceFashionCatalogQuery;
};
type apiDszResultRelevanceFashionCatalogResp = {
    payload: apiDszResultRelevanceFashionCatalogRespPayload;
};
type apiDszResultRelevanceFashionCatalogRespPayload = {
    /**
     * - Store simple catalog loaded from the datalake file.
     */
    data: Array<apiDszResultRelevanceFashionCatalogRespPayloadDataElement>;
};
type apiDszResultRelevanceFashionCatalogRespPayloadDataElement = {
    /**
     * - [Go: string] SKU description.
     */
    sku_ds: string;
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
    /**
     * - [Go: storeid.StoreId] Store identifier.
     */
    store_id: string;
};
type apiDszSignedUrlParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDszSignedUrlReq = {
    params: apiDszSignedUrlParams;
    payload: apiDszSignedUrlReqPayload;
};
type apiDszSignedUrlReqPayload = {
    /**
     * - Paths to sign.
     */
    paths: Array<apiDszSignedUrlReqPayloadPathsElement>;
};
type apiDszSignedUrlReqPayloadPathsElement = {
    /**
     * - [Go: fszsignmethod.SignMethod]
     */
    method: string;
    /**
     * - [Go: laketbpathz.Path]
     */
    path: string;
};
type apiDszSignedUrlResp = {
    payload: apiDszSignedUrlRespPayload;
};
type apiDszSignedUrlRespPayload = {
    /**
     * - Signed URLs.
     */
    urls: Array<apiDszSignedUrlRespPayloadUrlsElement>;
};
type apiDszSignedUrlRespPayloadUrlsElement = {
    /**
     * - [Go: string]
     */
    url: string;
};
type apiDszStoreDisplayCreateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDszStoreDisplayCreateReq = {
    params: apiDszStoreDisplayCreateParams;
    payload: apiDszStoreDisplayCreateReqPayload;
};
type apiDszStoreDisplayCreateReqPayload = {
    /**
     * - Store display details.
     */
    display: apiDszStoreDisplayCreateReqPayloadDisplay;
    /**
     * - [Go: storeid.StoreId] Store ID.
     */
    store_id: string;
};
type apiDszStoreDisplayCreateReqPayloadDisplay = {
    /**
     * - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store display.
     */
    name: string;
};
type apiDszStoreDisplayCreateResp = {
    payload: apiDszStoreDisplayCreateRespPayload;
};
type apiDszStoreDisplayCreateRespPayload = {
    /**
     * - Created store display details.
     */
    display: apiDszStoreDisplayCreateRespPayloadDisplay;
};
type apiDszStoreDisplayCreateRespPayloadDisplay = {
    /**
     * - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store display.
     */
    name: string;
};
type apiDszStoreDisplayListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDszStoreDisplayListQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to filter displays.
     */
    store_id: string;
};
type apiDszStoreDisplayListReq = {
    params: apiDszStoreDisplayListParams;
    query: apiDszStoreDisplayListQuery;
};
type apiDszStoreDisplayListResp = {
    payload: apiDszStoreDisplayListRespPayload;
};
type apiDszStoreDisplayListRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Displays configured for the store.
     */
    displays: Array<apiDszStoreDisplayListRespPayloadDisplaysElement>;
    /**
     * - [Go: storeid.StoreId] Store ID queried.
     */
    store_id: string;
};
type apiDszStoreDisplayListRespPayloadDisplaysElement = {
    /**
     * - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store display.
     */
    name: string;
};
type apiDszStripeCheckoutReq = {
    payload: apiDszStripeCheckoutReqPayload;
};
type apiDszStripeCheckoutReqPayload = {
    /**
     * - [Go: string] Base64 state token with checkout metadata.
     */
    campaign_state: string;
    /**
     * - [Go: string] URL to redirect after canceled checkout.
     */
    cancel_url: string;
    /**
     * - [Go: string] Dataset name.
     */
    dataset_name: string;
    /**
     * - [Go: string] Document/tax ID of buyer.
     */
    document: string;
    /**
     * - [Go: string] Email of buyer in Stripe.
     */
    payment_email: string;
    /**
     * - [Go: string] Phone of buyer.
     */
    payment_phone: string;
    /**
     * - [Go: string] Plan key to buy.
     */
    plan: string;
    /**
     * - [Go: string] URL to redirect after successful checkout.
     */
    success_url: string;
    /**
     * - [Go: string] Optional callback URL for redeeming checkout artifact ticket.
     */
    user_exchange_callback_url: string;
};
type apiDszStripeCheckoutResp = {
    payload: apiDszStripeCheckoutRespPayload;
};
type apiDszStripeCheckoutRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier created after payment.
     */
    dataset: string;
    /**
     * - [Go: string] Checkout session ID.
     */
    id: string;
    /**
     * - [Go: string] Checkout session URL.
     */
    url: string;
};
type apiDszTableGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Table file path without scheme.
     */
    path: string;
};
type apiDszTableGetReq = {
    params: apiDszTableGetParams;
};
type apiDszTableGetResp = {
    headers: apiDszTableGetRespHeaders;
};
type apiDszTableGetRespHeaders = {
    /**
     * - [Go: string] Redirect location URL.
     */
    location: string;
};
type apiDszTableListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDszTableListQuery = {
    /**
     * - [Go: string] Pagination cursor.
     */
    from_cursor: string;
    /**
     * - [Go: int] Limit results count.
     */
    limit: number;
    /**
     * - [Go: laketbpathz.Path] Path to list.
     */
    path: string;
    /**
     * - [Go: bool] Whether to list recursively.
     */
    recursive: boolean;
    /**
     * - [Go: fszsignmethod.SignMethod] Sign method for presigned URLs.
     */
    sign_method: string;
    /**
     * - [Go: bool] Whether to include file stats.
     */
    stat: boolean;
};
type apiDszTableListReq = {
    params: apiDszTableListParams;
    query: apiDszTableListQuery;
};
type apiDszTableListResp = {
    payload: apiDszTableListRespPayload;
};
type apiDszTableListRespPayload = {
    /**
     * - Files and tables found.
     */
    files: Array<apiDszTableListRespPayloadFilesElement>;
    /**
     * - [Go: string] Next page pagination cursor.
     */
    next_cursor: string;
};
type apiDszTableListRespPayloadFilesElement = {
    /**
     * - [Go: laketbpathz.Path] Path of file or table.
     */
    path: string;
    /**
     * - [Go: string] Presigned access URL.
     */
    signed_url: string;
    /**
     * - [Go: fsz.FileStat] File metadata and stats.
     */
    stat: dszFileStat;
};
type apiDszUpdatePaymentAutoRenewParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution domain.
     */
    solution: string;
};
type apiDszUpdatePaymentAutoRenewReq = {
    params: apiDszUpdatePaymentAutoRenewParams;
    payload: apiDszUpdatePaymentAutoRenewReqPayload;
};
type apiDszUpdatePaymentAutoRenewReqPayload = {
    /**
     * - [Go: bool] Auto-renew preference flag.
     */
    auto_renew: boolean;
};
type apiDszUpdatePaymentAutoRenewResp = object;
type apiDszUpdateSubscriptionPlanParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution product.
     */
    solution: string;
};
type apiDszUpdateSubscriptionPlanReq = {
    params: apiDszUpdateSubscriptionPlanParams;
    payload: apiDszUpdateSubscriptionPlanReqPayload;
};
type apiDszUpdateSubscriptionPlanReqPayload = {
    /**
     * - [Go: string] Lookup key of new Stripe price.
     */
    plan: string;
};
type apiDszUpdateSubscriptionPlanResp = object;
type apiIngestzEventRelevanceFashionCatalogParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the catalog data.
     */
    dataset: string;
};
type apiIngestzEventRelevanceFashionCatalogReq = {
    params: apiIngestzEventRelevanceFashionCatalogParams;
    payload: apiIngestzEventRelevanceFashionCatalogReqPayload;
};
type apiIngestzEventRelevanceFashionCatalogReqPayload = {
    /**
     * - [Go: string] Catalog entry id.
     */
    id: string;
    /**
     * - [Go: bool] Whether the SKU is inactive.
     */
    inactive: boolean;
    /**
     * - [Go: string] Product identifier.
     */
    product_id: string;
    /**
     * - [Go: string] SKU description.
     */
    sku_ds: string;
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type apiIngestzEventRelevanceFashionCatalogResp = object;
type apiIngestzEventRelevanceFashionEventParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the event data.
     */
    dataset: string;
};
type apiIngestzEventRelevanceFashionEventReq = {
    params: apiIngestzEventRelevanceFashionEventParams;
    payload: apiIngestzEventRelevanceFashionEventReqPayload;
};
type apiIngestzEventRelevanceFashionEventReqPayload = {
    /**
     * - AddToCart event payload. SkuId is required; price must be non-negative.
     */
    add_to_cart: apiIngestzEventRelevanceFashionEventReqPayloadAddToCart;
    /**
     * - Click event payload. SkuId is required; price must be non-negative.
     */
    click: apiIngestzEventRelevanceFashionEventReqPayloadClick;
    /**
     * - [Go: time.Time] Timestamp of event creation (required).
     */
    created_at: dszTime;
    /**
     * - [Go: string] Optional display identifier.
     */
    display_id: string;
    /**
     * - [Go: string] Unique identifier for the event (required).
     */
    id: string;
    /**
     * - Purchase event payload. OrderId is required and skus must not be empty.
     */
    purchase: apiIngestzEventRelevanceFashionEventReqPayloadPurchase;
    /**
     * - Recraw event payload representing raw recommendations. RecId, ModelId, and Payload are required.
     */
    recraw: apiIngestzEventRelevanceFashionEventReqPayloadRecraw;
    /**
     * - Recshow event payload representing displayed recommendations. RecId and Payload are required.
     */
    recshow: apiIngestzEventRelevanceFashionEventReqPayloadRecshow;
    /**
     * - RemoveFromCart event payload. SkuId is required; price must be non-negative.
     */
    remove_from_cart: apiIngestzEventRelevanceFashionEventReqPayloadRemoveFromCart;
    /**
     * - Search event payload. Text is required.
     */
    search: apiIngestzEventRelevanceFashionEventReqPayloadSearch;
    /**
     * - [Go: string] Identifier of the user session (required).
     */
    session_id: string;
    /**
     * - [Go: string] Identifier of the store (required).
     */
    store_id: string;
    /**
     * - [Go: string] Optional user identifier.
     */
    user_id: string;
};
type apiIngestzEventRelevanceFashionEventReqPayloadAddToCart = {
    /**
     * - [Go: float64] Price of the added SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
type apiIngestzEventRelevanceFashionEventReqPayloadClick = {
    /**
     * - [Go: float64] Price of the clicked SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
type apiIngestzEventRelevanceFashionEventReqPayloadPurchase = {
    /**
     * - [Go: string] Order identifier (required).
     */
    order_id: string;
    /**
     * - List of purchased SKUs (must not be empty).
     */
    skus: Array<apiIngestzEventRelevanceFashionEventReqPayloadPurchaseSkusElement>;
};
type apiIngestzEventRelevanceFashionEventReqPayloadPurchaseSkusElement = {
    /**
     * - [Go: int64] Quantity of the purchased item (must be greater than 0).
     */
    qtty: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
    /**
     * - [Go: float64] Unit price of the item (non-negative).
     */
    unit_price: number;
};
type apiIngestzEventRelevanceFashionEventReqPayloadRecraw = {
    /**
     * - [Go: string] Model identifier (required).
     */
    model_id: string;
    /**
     * - [Go: string] Model version string.
     */
    model_version: string;
    /**
     * - [Go: string] Raw recommendation payload (required).
     */
    payload: string;
    /**
     * - [Go: string] Recommendation identifier (required).
     */
    rec_id: string;
};
type apiIngestzEventRelevanceFashionEventReqPayloadRecshow = {
    /**
     * - [Go: string] Model identifier.
     */
    model_id: string;
    /**
     * - [Go: string] Model version string.
     */
    model_version: string;
    /**
     * - [Go: string] Displayed recommendation payload (required).
     */
    payload: string;
    /**
     * - [Go: string] Recommendation identifier (required).
     */
    rec_id: string;
};
type apiIngestzEventRelevanceFashionEventReqPayloadRemoveFromCart = {
    /**
     * - [Go: float64] Price of the removed SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
type apiIngestzEventRelevanceFashionEventReqPayloadSearch = {
    /**
     * - [Go: string] Search query text (required).
     */
    text: string;
};
type apiIngestzEventRelevanceFashionEventResp = object;
type apiIngestzGetUrlParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
     */
    dataset: string;
};
type apiIngestzGetUrlReq = {
    params: apiIngestzGetUrlParams;
    payload: apiIngestzGetUrlReqPayload;
};
type apiIngestzGetUrlReqPayload = {
    /**
     * - [Go: int] Number of presigned upload URLs to generate.
     */
    amount: number;
    /**
     * - Partition key/value pairs that select the table partition the files are ingested into.
     */
    partitions: Record<apiIngestzGetUrlReqPayloadPartitionsKey, apiIngestzGetUrlReqPayloadPartitionsValue>;
    /**
     * - [Go: laketbnamez.TableName] Name of the table, inside the dataset, that receives the uploaded files.
     */
    table: string;
};
type apiIngestzGetUrlReqPayloadPartitionsKey = string;
type apiIngestzGetUrlReqPayloadPartitionsValue = string;
type apiIngestzGetUrlResp = {
    payload: apiIngestzGetUrlRespPayload;
};
type apiIngestzGetUrlRespPayload = {
    /**
     * - [Go: string] Ingestion token that identifies this ingestion and ties the uploaded files together.
     */
    ingest_id: string;
    /**
     * - Presigned PUT URLs, one per requested file; upload each file to its URL.
     */
    uploads: Array<apiIngestzGetUrlRespPayloadUploadsElement>;
};
type apiIngestzGetUrlRespPayloadUploadsElement = string;
type apiIngestzLastBatchSummaryParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
     */
    dataset: string;
};
type apiIngestzLastBatchSummaryQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID associated with the ingestion.
     */
    store_id: string;
    /**
     * - [Go: laketbnamez.TableName] Name of the table inside the dataset.
     */
    table: string;
};
type apiIngestzLastBatchSummaryReq = {
    params: apiIngestzLastBatchSummaryParams;
    query: apiIngestzLastBatchSummaryQuery;
};
type apiIngestzLastBatchSummaryResp = {
    payload: apiIngestzLastBatchSummaryRespPayload;
};
type apiIngestzLastBatchSummaryRespPayload = {
    /**
     * - Summaries of distinct and null counts per column.
     */
    column_summaries: Array<apiIngestzLastBatchSummaryRespPayloadColumnSummariesElement>;
    /**
     * - [Go: string] Timestamp when the batch was successfully ingested.
     */
    ingested_at: string;
    /**
     * - [Go: int] Total number of successfully ingested rows.
     */
    row_count: number;
    /**
     * - [Go: storeid.StoreId] Store ID associated with the ingestion.
     */
    store_id: string;
};
type apiIngestzLastBatchSummaryRespPayloadColumnSummariesElement = {
    /**
     * - [Go: string] Name of the column.
     */
    column_name: string;
    /**
     * - [Go: int] Number of distinct values in the column.
     */
    distinct_count: number;
    /**
     * - [Go: int] Number of null values in the column.
     */
    null_count: number;
};
type apiIngestzStreamRelevanceFashionCatalogParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the stream data.
     */
    dataset: string;
};
type apiIngestzStreamRelevanceFashionCatalogReq = {
    params: apiIngestzStreamRelevanceFashionCatalogParams;
    payload: apiIngestzStreamRelevanceFashionCatalogReqPayload;
};
type apiIngestzStreamRelevanceFashionCatalogReqPayload = {
    /**
     * - Catalog items to ingest.
     */
    data: Array<apiIngestzStreamRelevanceFashionCatalogReqPayloadDataElement>;
};
type apiIngestzStreamRelevanceFashionCatalogReqPayloadDataElement = {
    /**
     * - [Go: string] Catalog entry id.
     */
    id: string;
    /**
     * - [Go: bool] Whether the SKU is inactive.
     */
    inactive: boolean;
    /**
     * - [Go: string] Product identifier.
     */
    product_id: string;
    /**
     * - [Go: string] SKU description.
     */
    sku_ds: string;
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type apiIngestzStreamRelevanceFashionCatalogResp = {
    payload: apiIngestzStreamRelevanceFashionCatalogRespPayload;
};
type apiIngestzStreamRelevanceFashionCatalogRespPayload = {
    /**
     * - [Go: int] Number of ingested catalog items.
     */
    count: number;
};
type apiIngestzStreamRelevanceFashionEventParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the stream data.
     */
    dataset: string;
};
type apiIngestzStreamRelevanceFashionEventReq = {
    params: apiIngestzStreamRelevanceFashionEventParams;
    payload: apiIngestzStreamRelevanceFashionEventReqPayload;
};
type apiIngestzStreamRelevanceFashionEventReqPayload = {
    /**
     * - Telemetry events to ingest.
     */
    data: Array<apiIngestzStreamRelevanceFashionEventReqPayloadDataElement>;
};
type apiIngestzStreamRelevanceFashionEventReqPayloadDataElement = {
    /**
     * - AddToCart event payload. Mutually exclusive with other payloads.
     */
    add_to_cart: apiIngestzStreamRelevanceFashionEventReqPayloadDataElementAddToCart;
    /**
     * - Click event payload. Mutually exclusive with other payloads.
     */
    click: apiIngestzStreamRelevanceFashionEventReqPayloadDataElementClick;
    /**
     * - [Go: time.Time] Timestamp of event creation (required).
     */
    created_at: dszTime;
    /**
     * - [Go: string] Optional display identifier.
     */
    display_id: string;
    /**
     * - [Go: string] Unique identifier for the event (required).
     */
    id: string;
    /**
     * - Purchase event payload. Mutually exclusive with other payloads.
     */
    purchase: apiIngestzStreamRelevanceFashionEventReqPayloadDataElementPurchase;
    /**
     * - Recraw event payload. Mutually exclusive with other payloads.
     */
    recraw: apiIngestzStreamRelevanceFashionEventReqPayloadDataElementRecraw;
    /**
     * - Recshow event payload. Mutually exclusive with other payloads.
     */
    recshow: apiIngestzStreamRelevanceFashionEventReqPayloadDataElementRecshow;
    /**
     * - RemoveFromCart event payload. Mutually exclusive with other payloads.
     */
    remove_from_cart: apiIngestzStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart;
    /**
     * - Search event payload. Mutually exclusive with other payloads.
     */
    search: apiIngestzStreamRelevanceFashionEventReqPayloadDataElementSearch;
    /**
     * - [Go: string] Identifier of the user session (required).
     */
    session_id: string;
    /**
     * - [Go: string] Identifier of the store (required).
     */
    store_id: string;
    /**
     * - [Go: string] Optional user identifier.
     */
    user_id: string;
};
type apiIngestzStreamRelevanceFashionEventReqPayloadDataElementAddToCart = {
    /**
     * - [Go: float64] Price of the added SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
type apiIngestzStreamRelevanceFashionEventReqPayloadDataElementClick = {
    /**
     * - [Go: float64] Price of the clicked SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
type apiIngestzStreamRelevanceFashionEventReqPayloadDataElementPurchase = {
    /**
     * - [Go: string] Order identifier (required).
     */
    order_id: string;
    /**
     * - List of purchased SKUs (must not be empty).
     */
    skus: Array<apiIngestzStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement>;
};
type apiIngestzStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement = {
    /**
     * - [Go: int64] Quantity of the purchased item (must be greater than 0).
     */
    qtty: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
    /**
     * - [Go: float64] Unit price of the item (non-negative).
     */
    unit_price: number;
};
type apiIngestzStreamRelevanceFashionEventReqPayloadDataElementRecraw = {
    /**
     * - [Go: string] Model identifier (required).
     */
    model_id: string;
    /**
     * - [Go: string] Model version string.
     */
    model_version: string;
    /**
     * - [Go: string] Raw recommendation payload (required).
     */
    payload: string;
    /**
     * - [Go: string] Recommendation identifier (required).
     */
    rec_id: string;
};
type apiIngestzStreamRelevanceFashionEventReqPayloadDataElementRecshow = {
    /**
     * - [Go: string] Model identifier.
     */
    model_id: string;
    /**
     * - [Go: string] Model version string.
     */
    model_version: string;
    /**
     * - [Go: string] Displayed recommendation payload (required).
     */
    payload: string;
    /**
     * - [Go: string] Recommendation identifier (required).
     */
    rec_id: string;
};
type apiIngestzStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart = {
    /**
     * - [Go: float64] Price of the removed SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
type apiIngestzStreamRelevanceFashionEventReqPayloadDataElementSearch = {
    /**
     * - [Go: string] Search query text (required).
     */
    text: string;
};
type apiIngestzStreamRelevanceFashionEventResp = {
    payload: apiIngestzStreamRelevanceFashionEventRespPayload;
};
type apiIngestzStreamRelevanceFashionEventRespPayload = {
    /**
     * - [Go: int] Number of ingested telemetry events.
     */
    count: number;
};
type apiPipezGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Pipeline id.
     */
    id: string;
};
type apiPipezGetReq = {
    params: apiPipezGetParams;
};
type apiPipezGetResp = {
    payload: apiPipezGetRespPayload;
};
type apiPipezGetRespPayload = {
    pipeline: apiPipezGetRespPayloadPipeline;
};
type apiPipezGetRespPayloadPipeline = {
    /**
     * - [Go: string] Key identifying runs that cannot overlap.
     */
    concurrent_id: string;
    /**
     * - [Go: string] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Pipeline id.
     */
    id: string;
    /**
     * - [Go: string] Pipeline name.
     */
    name: string;
    /**
     * - [Go: solutiondomain.SolutionDomain] Solution domain of the pipeline.
     */
    solution_domain: string;
    /**
     * - Pipeline states, one per status change.
     */
    states: Array<apiPipezGetRespPayloadPipelineStatesElement>;
};
type apiPipezGetRespPayloadPipelineStatesElement = {
    /**
     * - [Go: string] State creation time.
     */
    created_at: string;
    /**
     * - Params of the run at this state.
     */
    params: Record<apiPipezGetRespPayloadPipelineStatesElementParamsKey, apiPipezGetRespPayloadPipelineStatesElementParamsValue>;
    /**
     * - [Go: string] State status.
     */
    status: string;
};
type apiPipezGetRespPayloadPipelineStatesElementParamsKey = string;
type apiPipezGetRespPayloadPipelineStatesElementParamsValue = any;
type apiPipezListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiPipezListQuery = {
    /**
     * - [Go: string] Cursor to fetch the next page.
     */
    cursor: string;
    /**
     * - [Go: int] Maximum number of results.
     */
    limit: number;
    /**
     * - [Go: string] Filter by pipeline name.
     */
    name: string;
    /**
     * - [Go: solutiondomain.SolutionDomain] Filter by solution domain.
     */
    solution_domain: string;
    /**
     * - [Go: string] Filter by pipeline status.
     */
    status: string;
};
type apiPipezListReq = {
    params: apiPipezListParams;
    query: apiPipezListQuery;
};
type apiPipezListResp = {
    payload: apiPipezListRespPayload;
};
type apiPipezListRespPayload = {
    /**
     * - [Go: string] Cursor for the next page.
     */
    cursor: string;
    /**
     * - List of pipelines.
     */
    pipelines: Array<apiPipezListRespPayloadPipelinesElement>;
};
type apiPipezListRespPayloadPipelinesElement = {
    /**
     * - [Go: string] Key identifying runs that cannot overlap.
     */
    concurrent_id: string;
    /**
     * - [Go: string] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Pipeline id.
     */
    id: string;
    /**
     * - [Go: string] Pipeline name.
     */
    name: string;
    /**
     * - [Go: solutiondomain.SolutionDomain] Solution domain of the pipeline.
     */
    solution_domain: string;
    /**
     * - Pipeline states, one per status change.
     */
    states: Array<apiPipezListRespPayloadPipelinesElementStatesElement>;
};
type apiPipezListRespPayloadPipelinesElementStatesElement = {
    /**
     * - [Go: string] State creation time.
     */
    created_at: string;
    /**
     * - Params of the run at this state.
     */
    params: Record<apiPipezListRespPayloadPipelinesElementStatesElementParamsKey, apiPipezListRespPayloadPipelinesElementStatesElementParamsValue>;
    /**
     * - [Go: string] State status.
     */
    status: string;
};
type apiPipezListRespPayloadPipelinesElementStatesElementParamsKey = string;
type apiPipezListRespPayloadPipelinesElementStatesElementParamsValue = any;
type apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainReq = {
    params: apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainParams;
};
type apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainResp = object;
type apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq = {
    params: apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainParams;
};
type apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp = object;
type apiPipezSchedulerListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiPipezSchedulerListReq = {
    params: apiPipezSchedulerListParams;
};
type apiPipezSchedulerListResp = {
    payload: apiPipezSchedulerListRespPayload;
};
type apiPipezSchedulerListRespPayload = {
    /**
     * - Schedulers configured for the dataset.
     */
    schedulers: Array<apiPipezSchedulerListRespPayloadSchedulersElement>;
};
type apiPipezSchedulerListRespPayloadSchedulersElement = {
    /**
     * - [Go: bool] Whether the scheduler is active.
     */
    active: boolean;
    /**
     * - [Go: string] Dataset identifier.
     */
    dataset: string;
    /**
     * - Parameters configured for the scheduler.
     */
    params: Record<apiPipezSchedulerListRespPayloadSchedulersElementParamsKey, apiPipezSchedulerListRespPayloadSchedulersElementParamsValue>;
    /**
     * - [Go: string] Pipeline name.
     */
    pipename: string;
    /**
     * - [Go: solutiondomain.SolutionDomain] Solution domain of the pipeline.
     */
    solution_domain: string;
};
type apiPipezSchedulerListRespPayloadSchedulersElementParamsKey = string;
type apiPipezSchedulerListRespPayloadSchedulersElementParamsValue = string;
type apiPipezStartRelevanceFashionRelevanceFashionBatchIngestParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReq = {
    params: apiPipezStartRelevanceFashionRelevanceFashionBatchIngestParams;
    payload: apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReqPayload;
};
type apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReqPayload = {
    /**
     * - [Go: string] Batch ingestion id.
     */
    ingest_id: string;
    /**
     * - [Go: laketbnamez.TableName] Table that received the batch.
     */
    table: string;
};
type apiPipezStartRelevanceFashionRelevanceFashionBatchIngestResp = {
    payload: apiPipezStartRelevanceFashionRelevanceFashionBatchIngestRespPayload;
};
type apiPipezStartRelevanceFashionRelevanceFashionBatchIngestRespPayload = {
    /**
     * - [Go: string] Pipeline run identifier.
     */
    id: string;
};
type apiPipezStartRelevanceFashionRelevanceFashionMainParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiPipezStartRelevanceFashionRelevanceFashionMainReq = {
    params: apiPipezStartRelevanceFashionRelevanceFashionMainParams;
};
type apiPipezStartRelevanceFashionRelevanceFashionMainResp = {
    payload: apiPipezStartRelevanceFashionRelevanceFashionMainRespPayload;
};
type apiPipezStartRelevanceFashionRelevanceFashionMainRespPayload = {
    /**
     * - [Go: string] Pipeline run identifier.
     */
    id: string;
};
type apiSampleFractionParams = {
    /**
     * - [Go: float64] Fraction Denominator
     */
    denominator: number;
    /**
     * - [Go: float64] Fraction Numerator
     */
    numerator: number;
};
type apiSampleFractionQuery = {
    /**
     * - [Go: int] Fraction max precision
     */
    precision: number;
    smsg: apiSampleFractionQuerySmsg;
};
type apiSampleFractionQuerySmsg = {
    /**
     * - [Go: string] message string
     */
    message: string;
};
type apiSampleFractionReq = {
    params: apiSampleFractionParams;
    query: apiSampleFractionQuery;
    headers: apiSampleFractionReqHeaders;
    payload: apiSampleFractionReqPayload;
};
type apiSampleFractionReqHeaders = {
    /**
     * - [Go: string] Sample of Trace Id
     */
    x_i6_trace_id: string;
};
type apiSampleFractionReqPayload = {
    messages: Array<apiSampleFractionReqPayloadMessagesElement>;
    /**
     * - [Go: string] Sample reason of this fraction
     */
    reason: string;
};
type apiSampleFractionReqPayloadMessagesElement = {
    /**
     * - [Go: string] message string
     */
    message: string;
};
type apiSampleFractionResp = {
    headers: apiSampleFractionRespHeaders;
    payload: apiSampleFractionRespPayload;
};
type apiSampleFractionRespHeaders = {
    x_i6_smsg: apiSampleFractionRespHeadersXI6Smsg;
    /**
     * - [Go: string] Sample of any trace message
     */
    x_i6_trace_message: string;
};
type apiSampleFractionRespHeadersXI6Smsg = {
    /**
     * - [Go: string] message string
     */
    message: string;
};
type apiSampleFractionRespPayload = {
    /**
     * - [Go: string] Human Fraction Representation
     */
    display: string;
    /**
     * - Output Messages
     */
    messages: Array<apiSampleFractionRespPayloadMessagesElement>;
    /**
     * - [Go: string] Fraction Result
     */
    result: string;
};
type apiSampleFractionRespPayloadMessagesElement = string;
type apiTfzModelMetadataParams = {
    /**
     * - [Go: string] Model name.
     */
    model_name: string;
    /**
     * - [Go: string] Model version.
     */
    version: string;
};
type apiTfzModelMetadataReq = {
    params: apiTfzModelMetadataParams;
};
type apiTfzModelMetadataResp = {
    payload: apiTfzModelMetadataRespPayload;
};
type apiTfzModelMetadataRespPayload = {
    /**
     * - Model input tensors.
     */
    inputs: Array<apiTfzModelMetadataRespPayloadInputsElement>;
    /**
     * - Model output tensors.
     */
    outputs: Array<apiTfzModelMetadataRespPayloadOutputsElement>;
};
type apiTfzModelMetadataRespPayloadInputsElement = {
    /**
     * - [Go: string] Tensor data type.
     */
    dtype: string;
    /**
     * - [Go: int] Tensor index.
     */
    index: number;
    /**
     * - [Go: string] Tensor name.
     */
    name: string;
    /**
     * - Tensor dimensions.
     */
    shape: Array<apiTfzModelMetadataRespPayloadInputsElementShapeElement>;
};
type apiTfzModelMetadataRespPayloadInputsElementShapeElement = number;
type apiTfzModelMetadataRespPayloadOutputsElement = {
    /**
     * - [Go: string] Tensor data type.
     */
    dtype: string;
    /**
     * - [Go: int] Tensor index.
     */
    index: number;
    /**
     * - [Go: string] Tensor name.
     */
    name: string;
    /**
     * - Tensor dimensions.
     */
    shape: Array<apiTfzModelMetadataRespPayloadOutputsElementShapeElement>;
};
type apiTfzModelMetadataRespPayloadOutputsElementShapeElement = number;
type apiTfzModelPredictParams = {
    /**
     * - [Go: string] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Model name.
     */
    model_name: string;
    /**
     * - [Go: string] Model version.
     */
    version: string;
};
type apiTfzModelPredictReq = {
    params: apiTfzModelPredictParams;
    payload: apiTfzModelPredictReqPayload;
};
type apiTfzModelPredictReqPayload = {
    /**
     * - [Go: string] Model inputs.
     */
    inputs: string;
    /**
     * - Model partition key/value pairs.
     */
    model_partitions: Record<apiTfzModelPredictReqPayloadModelPartitionsKey, apiTfzModelPredictReqPayloadModelPartitionsValue>;
};
type apiTfzModelPredictReqPayloadModelPartitionsKey = string;
type apiTfzModelPredictReqPayloadModelPartitionsValue = string;
type apiTfzModelPredictResp = {
    payload: apiTfzModelPredictRespPayload;
};
type apiTfzModelPredictRespPayload = {
    /**
     * - [Go: string] Model outputs.
     */
    outputs: string;
};
type apiUserAuthDeviceCodeReq = {
    payload: apiUserAuthDeviceCodeReqPayload;
};
type apiUserAuthDeviceCodeReqPayload = {
    /**
     * - [Go: string] CLI client identifier requesting device authorization.
     */
    app: string;
};
type apiUserAuthDeviceCodeResp = {
    payload: apiUserAuthDeviceCodeRespPayload;
};
type apiUserAuthDeviceCodeRespPayload = {
    /**
     * - [Go: string] High-entropy internal device verification code for polling.
     */
    device_code: string;
    /**
     * - [Go: int64] Lifetime of device and user codes in seconds.
     */
    expires_in_sec: number;
    /**
     * - [Go: int] Minimum polling interval in seconds.
     */
    interval_sec: number;
    /**
     * - [Go: string] Human-friendly verification code displayed to the user.
     */
    user_code: string;
    /**
     * - [Go: string] Base browser verification URL.
     */
    verification_uri: string;
    /**
     * - [Go: string] Pre-filled browser verification URL including the user_code.
     */
    verification_uri_complete: string;
};
type apiUserAuthDeviceTokenReq = {
    payload: apiUserAuthDeviceTokenReqPayload;
};
type apiUserAuthDeviceTokenReqPayload = {
    /**
     * - [Go: string] Secret device code returned by /auth/device/code.
     */
    device_code: string;
};
type apiUserAuthDeviceTokenResp = {
    payload: apiUserAuthDeviceTokenRespPayload;
};
type apiUserAuthDeviceTokenRespPayload = {
    /**
     * - [Go: int64] Access token expiration epoch millis.
     */
    expires_at: number;
    /**
     * - [Go: int64] User refresh token expiration epoch millis (30 days).
     */
    refresh_token_expires_at: number;
    /**
     * - [Go: string] Status of the device code: pending | authorized | denied | expired.
     */
    status: string;
    /**
     * - [Go: string] Signed user access token JWT (when authorized).
     */
    user_access_token: string;
    /**
     * - [Go: string] Authenticated user UUID.
     */
    user_id: string;
    /**
     * - [Go: string] Opaque user refresh token session (when authorized).
     */
    user_refresh_token: string;
};
type apiUserAuthExchangeReq = {
    payload: apiUserAuthExchangeReqPayload;
};
type apiUserAuthExchangeReqPayload = {
    /**
     * - [Go: string] Authorization code issued by OAuth identity provider callback.
     */
    code: string;
    /**
     * - [Go: string] PKCE code_verifier corresponding to the original code_challenge.
     */
    code_verifier: string;
    /**
     * - [Go: string] Optional extension parameter.
     */
    ext: string;
};
type apiUserAuthExchangeResp = {
    payload: apiUserAuthExchangeRespPayload;
};
type apiUserAuthExchangeRespPayload = {
    /**
     * - [Go: int64] Access token expiration epoch millis.
     */
    expires_at: number;
    /**
     * - [Go: int64] User refresh token expiration epoch millis.
     */
    refresh_token_expires_at: number;
    /**
     * - [Go: string] Signed user access token JWT.
     */
    user_access_token: string;
    /**
     * - [Go: string] Authenticated user UUID.
     */
    user_id: string;
    /**
     * - [Go: string] Opaque user refresh token with new secret.
     */
    user_refresh_token: string;
};
type apiUserAuthGoogleReq = {
    payload: apiUserAuthGoogleReqPayload;
};
type apiUserAuthGoogleReqPayload = {
    /**
     * - [Go: string] Optional client application identifier.
     */
    app: string;
    /**
     * - [Go: string] PKCE code_challenge for authorization flow.
     */
    code_challenge: string;
    /**
     * - [Go: string] Google OpenID Connect ID token credential string.
     */
    id_token: string;
};
type apiUserAuthGoogleResp = {
    payload: apiUserAuthGoogleRespPayload;
};
type apiUserAuthGoogleRespPayload = {
    /**
     * - [Go: string] Authorization code to be exchanged for tokens.
     */
    code: string;
};
type apiUserAuthLogoutReq = {
    payload: apiUserAuthLogoutReqPayload;
};
type apiUserAuthLogoutReqPayload = {
    /**
     * - [Go: string] Human user refresh token to revoke.
     */
    refresh_token: string;
};
type apiUserAuthLogoutResp = {
    payload: apiUserAuthLogoutRespPayload;
};
type apiUserAuthLogoutRespPayload = {
    /**
     * - [Go: bool] Confirmation flag that refresh token was successfully revoked.
     */
    success: boolean;
};
type apiUserAuthMeReq = {
    headers: apiUserAuthMeReqHeaders;
};
type apiUserAuthMeReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token.
     */
    authorization: string;
};
type apiUserAuthMeResp = {
    payload: apiUserAuthMeRespPayload;
};
type apiUserAuthMeRespPayload = {
    /**
     * - [Go: int64] Account creation timestamp in epoch milliseconds.
     */
    created_at: number;
    /**
     * - [Go: string] Redacted email address for display.
     */
    email_redacted: string;
    /**
     * - List of linked identity providers.
     */
    providers: Array<apiUserAuthMeRespPayloadProvidersElement>;
    /**
     * - [Go: string] User unique identifier.
     */
    user_id: string;
};
type apiUserAuthMeRespPayloadProvidersElement = string;
type apiUserAuthPasswordResetReq = {
    payload: apiUserAuthPasswordResetReqPayload;
};
type apiUserAuthPasswordResetReqPayload = {
    /**
     * - [Go: string] Account email address requesting password reset.
     */
    email: string;
};
type apiUserAuthPasswordResetResp = {
    payload: apiUserAuthPasswordResetRespPayload;
};
type apiUserAuthPasswordResetRespPayload = {
    /**
     * - [Go: string] Target account email address.
     */
    email: string;
    /**
     * - [Go: string] Status of password reset request: password_reset_email_sent.
     */
    status: string;
};
type apiUserAuthPasswordSigninReq = {
    payload: apiUserAuthPasswordSigninReqPayload;
};
type apiUserAuthPasswordSigninReqPayload = {
    /**
     * - [Go: string] Optional client application identifier.
     */
    app: string;
    /**
     * - [Go: string] PKCE code_challenge for authorization flow.
     */
    code_challenge: string;
    /**
     * - [Go: string] Account email address.
     */
    email: string;
    /**
     * - [Go: string] Account plaintext password.
     */
    password: string;
};
type apiUserAuthPasswordSigninResp = {
    payload: apiUserAuthPasswordSigninRespPayload;
};
type apiUserAuthPasswordSigninRespPayload = {
    /**
     * - [Go: string] Authorization code to be exchanged for tokens.
     */
    code: string;
};
type apiUserAuthPasswordSignupReq = {
    payload: apiUserAuthPasswordSignupReqPayload;
};
type apiUserAuthPasswordSignupReqPayload = {
    /**
     * - [Go: string] Optional client application identifier.
     */
    app: string;
    /**
     * - [Go: string] Optional PKCE code_challenge.
     */
    code_challenge: string;
    /**
     * - [Go: string] Desired account email address.
     */
    email: string;
    /**
     * - [Go: string] Desired account plaintext password.
     */
    password: string;
};
type apiUserAuthPasswordSignupResp = {
    payload: apiUserAuthPasswordSignupRespPayload;
};
type apiUserAuthPasswordSignupRespPayload = {
    /**
     * - [Go: string] Target account email address.
     */
    email: string;
    /**
     * - [Go: string] Status of user registration: verification_email_sent.
     */
    status: string;
};
type apiUserAuthRefreshReq = {
    payload: apiUserAuthRefreshReqPayload;
};
type apiUserAuthRefreshReqPayload = {
    /**
     * - [Go: string] Opaque user refresh token in format <jti>.<secret>.
     */
    refresh_token: string;
};
type apiUserAuthRefreshResp = {
    payload: apiUserAuthRefreshRespPayload;
};
type apiUserAuthRefreshRespPayload = {
    /**
     * - [Go: int64] Access token expiration epoch millis (1 hour).
     */
    expires_at: number;
    /**
     * - [Go: int64] User refresh token expiration epoch millis (30 days).
     */
    refresh_token_expires_at: number;
    /**
     * - [Go: string] Fresh signed user access token JWT.
     */
    user_access_token: string;
    /**
     * - [Go: string] Authenticated user UUID.
     */
    user_id: string;
    /**
     * - [Go: string] Rotated opaque user refresh token with new secret.
     */
    user_refresh_token: string;
};
type apiUserConfSettingsResp = {
    payload: apiUserConfSettingsRespPayload;
};
type apiUserConfSettingsRespPayload = {
    /**
     * - [Go: int64] Time-to-live for dataset access tokens in seconds.
     */
    dataset_access_token_ttl_seconds: number;
    /**
     * - [Go: int64] Time-to-live for RFC 8628 device codes in seconds.
     */
    device_code_ttl_seconds: number;
    /**
     * - [Go: int64] Maximum idle duration for refresh tokens in seconds before expiration.
     */
    refresh_token_max_idle_seconds: number;
    /**
     * - [Go: int64] Maximum allowed future expiration for Ed25519 request signatures in seconds.
     */
    signed_request_max_ttl_seconds: number;
    /**
     * - [Go: int64] Time-to-live for human user access tokens in seconds.
     */
    user_access_token_ttl_seconds: number;
};
type apiUserDatasetTokenAccessAttenuateReq = {
    headers: apiUserDatasetTokenAccessAttenuateReqHeaders;
    payload: apiUserDatasetTokenAccessAttenuateReqPayload;
};
type apiUserDatasetTokenAccessAttenuateReqHeaders = {
    /**
     * - [Go: string] Parent Bearer dataset access token.
     */
    authorization: string;
};
type apiUserDatasetTokenAccessAttenuateReqPayload = {
    /**
     * - [Go: int64] Requested lifetime in seconds (capped at parent exp).
     */
    exp_seconds: number;
    /**
     * - Additional restrictive label constraints.
     */
    newlabels: Record<apiUserDatasetTokenAccessAttenuateReqPayloadNewlabelsKey, apiUserDatasetTokenAccessAttenuateReqPayloadNewlabelsValue>;
    /**
     * - [Go: grants.Grant] Reduced uint8 grant bitmask.
     */
    subgrants: Grant;
    /**
     * - [Go: solution.Solution] Narrowed solution domain.
     */
    subsolution: string;
};
type apiUserDatasetTokenAccessAttenuateReqPayloadNewlabelsKey = string;
type apiUserDatasetTokenAccessAttenuateReqPayloadNewlabelsValue = string;
type apiUserDatasetTokenAccessAttenuateResp = {
    payload: apiUserDatasetTokenAccessAttenuateRespPayload;
};
type apiUserDatasetTokenAccessAttenuateRespPayload = {
    /**
     * - [Go: string] Attenuated Base64URL dataset access token.
     */
    access_token: string;
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: int64] Expiration epoch milliseconds.
     */
    expires_at: number;
    /**
     * - [Go: grants.Grant] Effective uint8 grant bitmask.
     */
    grants: Grant;
    /**
     * - Effective metadata labels.
     */
    labels: Record<apiUserDatasetTokenAccessAttenuateRespPayloadLabelsKey, apiUserDatasetTokenAccessAttenuateRespPayloadLabelsValue>;
    /**
     * - [Go: solution.Solution] Effective solution domain.
     */
    solution: string;
};
type apiUserDatasetTokenAccessAttenuateRespPayloadLabelsKey = string;
type apiUserDatasetTokenAccessAttenuateRespPayloadLabelsValue = string;
type apiUserDatasetTokenAccessCreateParams = {
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
};
type apiUserDatasetTokenAccessCreateReq = {
    params: apiUserDatasetTokenAccessCreateParams;
    headers: apiUserDatasetTokenAccessCreateReqHeaders;
    payload: apiUserDatasetTokenAccessCreateReqPayload;
};
type apiUserDatasetTokenAccessCreateReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token.
     */
    authorization: string;
};
type apiUserDatasetTokenAccessCreateReqPayload = {
    /**
     * - [Go: string] Base64URL client public key for PoP binding (empty for unbound bearer).
     */
    client_pub_key: string;
    /**
     * - [Go: int64] Requested lifetime in seconds.
     */
    exp_seconds: number;
    /**
     * - [Go: grants.Grant] Compact uint8 grant bitmask.
     */
    grants: Grant;
    /**
     * - Contextual metadata labels.
     */
    labels: Record<apiUserDatasetTokenAccessCreateReqPayloadLabelsKey, apiUserDatasetTokenAccessCreateReqPayloadLabelsValue>;
    /**
     * - [Go: solution.Solution] Target solution domain restriction (empty for all).
     */
    solution: string;
};
type apiUserDatasetTokenAccessCreateReqPayloadLabelsKey = string;
type apiUserDatasetTokenAccessCreateReqPayloadLabelsValue = string;
type apiUserDatasetTokenAccessCreateResp = {
    payload: apiUserDatasetTokenAccessCreateRespPayload;
};
type apiUserDatasetTokenAccessCreateRespPayload = {
    /**
     * - [Go: string] Binary-packed Base64URL dataset access token.
     */
    access_token: string;
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: int64] Expiration epoch milliseconds.
     */
    expires_at: number;
    /**
     * - [Go: grants.Grant] Effective uint8 grant bitmask.
     */
    grants: Grant;
    /**
     * - Contextual metadata labels.
     */
    labels: Record<apiUserDatasetTokenAccessCreateRespPayloadLabelsKey, apiUserDatasetTokenAccessCreateRespPayloadLabelsValue>;
    /**
     * - [Go: solution.Solution] Solution domain restriction.
     */
    solution: string;
};
type apiUserDatasetTokenAccessCreateRespPayloadLabelsKey = string;
type apiUserDatasetTokenAccessCreateRespPayloadLabelsValue = string;
type apiUserDatasetTokenRefreshCreateParams = {
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
};
type apiUserDatasetTokenRefreshCreateReq = {
    params: apiUserDatasetTokenRefreshCreateParams;
    headers: apiUserDatasetTokenRefreshCreateReqHeaders;
    payload: apiUserDatasetTokenRefreshCreateReqPayload;
};
type apiUserDatasetTokenRefreshCreateReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token.
     */
    authorization: string;
};
type apiUserDatasetTokenRefreshCreateReqPayload = {
    /**
     * - [Go: string] Optional description for token management.
     */
    annotation: string;
    /**
     * - [Go: int64] Requested expiration duration in seconds.
     */
    exp_seconds: number;
    /**
     * - [Go: grants.Grant] Grants bitmask.
     */
    grants: Grant;
    /**
     * - Metadata labels.
     */
    labels: Record<apiUserDatasetTokenRefreshCreateReqPayloadLabelsKey, apiUserDatasetTokenRefreshCreateReqPayloadLabelsValue>;
    /**
     * - [Go: solution.Solution] Solution domain restriction.
     */
    solution: string;
};
type apiUserDatasetTokenRefreshCreateReqPayloadLabelsKey = string;
type apiUserDatasetTokenRefreshCreateReqPayloadLabelsValue = string;
type apiUserDatasetTokenRefreshCreateResp = {
    payload: apiUserDatasetTokenRefreshCreateRespPayload;
};
type apiUserDatasetTokenRefreshCreateRespPayload = {
    /**
     * - [Go: string] Description note.
     */
    annotation: string;
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: int64] Expiration epoch milliseconds.
     */
    expires_at: number;
    /**
     * - [Go: grants.Grant] Granted permissions.
     */
    grants: Grant;
    /**
     * - [Go: string] Token JTI public identifier.
     */
    jti: string;
    /**
     * - Metadata labels.
     */
    labels: Record<apiUserDatasetTokenRefreshCreateRespPayloadLabelsKey, apiUserDatasetTokenRefreshCreateRespPayloadLabelsValue>;
    /**
     * - [Go: string] Base64URL-encoded Ed25519 private key (returned once only).
     */
    priv_key: string;
    /**
     * - [Go: solution.Solution] Solution domain restriction.
     */
    solution: string;
};
type apiUserDatasetTokenRefreshCreateRespPayloadLabelsKey = string;
type apiUserDatasetTokenRefreshCreateRespPayloadLabelsValue = string;
type apiUserDatasetTokenRefreshDeleteParams = {
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: string] Token JTI (public key identifier) to revoke.
     */
    jti: string;
};
type apiUserDatasetTokenRefreshDeleteReq = {
    params: apiUserDatasetTokenRefreshDeleteParams;
    headers: apiUserDatasetTokenRefreshDeleteReqHeaders;
};
type apiUserDatasetTokenRefreshDeleteReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token.
     */
    authorization: string;
};
type apiUserDatasetTokenRefreshDeleteResp = object;
type apiUserDatasetTokenRefreshListParams = {
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
};
type apiUserDatasetTokenRefreshListReq = {
    params: apiUserDatasetTokenRefreshListParams;
    headers: apiUserDatasetTokenRefreshListReqHeaders;
};
type apiUserDatasetTokenRefreshListReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token.
     */
    authorization: string;
};
type apiUserDatasetTokenRefreshListResp = {
    payload: apiUserDatasetTokenRefreshListRespPayload;
};
type apiUserDatasetTokenRefreshListRespPayload = {
    /**
     * - List of refresh token records.
     */
    tokens: Array<apiUserDatasetTokenRefreshListRespPayloadTokensElement>;
};
type apiUserDatasetTokenRefreshListRespPayloadTokensElement = {
    /**
     * - [Go: string] Description note.
     */
    annotation: string;
    /**
     * - [Go: int64] Creation timestamp in millis.
     */
    created_at: number;
    /**
     * - [Go: string] User ID who created the token.
     */
    created_by: string;
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: int64] Expiration timestamp in millis.
     */
    expires_at: number;
    /**
     * - [Go: grants.Grant] Grants bitmask.
     */
    grants: Grant;
    /**
     * - [Go: string] Token JTI.
     */
    jti: string;
    /**
     * - Metadata labels.
     */
    labels: Record<apiUserDatasetTokenRefreshListRespPayloadTokensElementLabelsKey, apiUserDatasetTokenRefreshListRespPayloadTokensElementLabelsValue>;
    /**
     * - [Go: int64] Epoch milliseconds when token was last refreshed (0 = never used).
     */
    last_used_at: number;
    /**
     * - [Go: bool] Revocation status flag.
     */
    revoked: boolean;
    /**
     * - [Go: solution.Solution] Solution domain restriction.
     */
    solution: string;
};
type apiUserDatasetTokenRefreshListRespPayloadTokensElementLabelsKey = string;
type apiUserDatasetTokenRefreshListRespPayloadTokensElementLabelsValue = string;
type apiUserDatasetTokenRefreshReq = {
    headers: apiUserDatasetTokenRefreshReqHeaders;
    payload: apiUserDatasetTokenRefreshReqPayload;
};
type apiUserDatasetTokenRefreshReqHeaders = {
    /**
     * - [Go: string] Standalone 121-byte RefreshAssertion Ed25519 signature.
     */
    x_i6_signature: string;
};
type apiUserDatasetTokenRefreshReqPayload = {
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: int64] Requested lifetime in seconds.
     */
    exp_seconds: number;
    /**
     * - Additional restrictive label constraints.
     */
    newlabels: Record<apiUserDatasetTokenRefreshReqPayloadNewlabelsKey, apiUserDatasetTokenRefreshReqPayloadNewlabelsValue>;
    /**
     * - [Go: grants.Grant] Optional reduced grant bitmask.
     */
    subgrants: Grant;
    /**
     * - [Go: solution.Solution] Optional sub-solution restriction.
     */
    subsolution: string;
    /**
     * - [Go: bool] If true, mints an unbound bearer token usable with Authorization: Bearer.
     */
    unbound: boolean;
};
type apiUserDatasetTokenRefreshReqPayloadNewlabelsKey = string;
type apiUserDatasetTokenRefreshReqPayloadNewlabelsValue = string;
type apiUserDatasetTokenRefreshResp = {
    payload: apiUserDatasetTokenRefreshRespPayload;
};
type apiUserDatasetTokenRefreshRespPayload = {
    /**
     * - [Go: string] Binary-packed Base64URL dataset access token.
     */
    access_token: string;
    /**
     * - [Go: lakedsz.Dataset] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: int64] Expiration epoch milliseconds.
     */
    expires_at: number;
    /**
     * - [Go: grants.Grant] Effective uint8 grant bitmask.
     */
    grants: Grant;
    /**
     * - Effective metadata labels.
     */
    labels: Record<apiUserDatasetTokenRefreshRespPayloadLabelsKey, apiUserDatasetTokenRefreshRespPayloadLabelsValue>;
    /**
     * - [Go: solution.Solution] Effective solution domain.
     */
    solution: string;
};
type apiUserDatasetTokenRefreshRespPayloadLabelsKey = string;
type apiUserDatasetTokenRefreshRespPayloadLabelsValue = string;
type apiUserTokenCheckReq = {
    headers: apiUserTokenCheckReqHeaders;
    payload: apiUserTokenCheckReqPayload;
};
type apiUserTokenCheckReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token or dataset token.
     */
    authorization: string;
    /**
     * - [Go: string] Standalone 121-byte RefreshAssertion Ed25519 signature.
     */
    x_i6_signature: string;
};
type apiUserTokenCheckReqPayload = {
    /**
     * - [Go: string] Target request body.
     */
    body: string;
    /**
     * - [Go: string] Target HTTP method.
     */
    method: string;
    /**
     * - [Go: string] Target URL path.
     */
    path: string;
    /**
     * - [Go: string] Target URL query string.
     */
    query: string;
    /**
     * - [Go: string] Request signature (envelope + token) in payload mode.
     */
    signature: string;
    /**
     * - [Go: string] Bearer token in payload mode (User JWT or Dataset Access Token).
     */
    token: string;
};
type apiUserTokenCheckResp = {
    payload: apiUserTokenCheckRespPayload;
};
type apiUserTokenCheckRespPayload = {
    /**
     * - Detailed diagnostic breakdown and server-computed values.
     */
    diagnostics: apiUserTokenCheckRespPayloadDiagnostics;
    /**
     * - [Go: string] Standard error code if invalid.
     */
    error_code: string;
    /**
     * - [Go: string] High-level summary of verification status.
     */
    summary: string;
    /**
     * - [Go: string] Detected credential type: request_signature, user_jwt, or dataset_access_token.
     */
    token_kind: string;
    /**
     * - [Go: bool] Indicates whether credential was mathematically verified.
     */
    valid: boolean;
};
type apiUserTokenCheckRespPayloadDiagnostics = {
    /**
     * - [Go: string] Audience client app extracted from User JWT.
     */
    audience: string;
    /**
     * - Component fields of canonical string.
     */
    breakdown: apiUserTokenCheckRespPayloadDiagnosticsBreakdown;
    /**
     * - [Go: string] Client Ed25519 public key in lowercase hex.
     */
    client_pub_key_hex: string;
    /**
     * - Cryptographic signature verification results.
     */
    crypto_check: apiUserTokenCheckRespPayloadDiagnosticsCryptoCheck;
    /**
     * - [Go: string] Dataset ID from dataset access token.
     */
    dataset: string;
    /**
     * - Embedded dataset access token details.
     */
    embedded_token: apiUserTokenCheckRespPayloadDiagnosticsEmbeddedToken;
    /**
     * - Envelope metadata.
     */
    envelope: apiUserTokenCheckRespPayloadDiagnosticsEnvelope;
    /**
     * - [Go: int64] Expiration timestamp.
     */
    expires_at: number;
    /**
     * - [Go: uint8] Permission bitmask.
     */
    grants: number;
    /**
     * - [Go: string] Actionable troubleshooting guidance.
     */
    hint: string;
    /**
     * - [Go: bool] Reports whether credential has expired.
     */
    is_expired: boolean;
    /**
     * - [Go: string] Dataset token mode: unbound_bearer or sender_constrained.
     */
    mode: string;
    /**
     * - [Go: string] Server-computed canonical string for signatures.
     */
    server_canonical_string: string;
    /**
     * - [Go: uint8] Solutions bitmask.
     */
    solutions: number;
    /**
     * - [Go: int64] Seconds remaining until expiration.
     */
    time_remaining_seconds: number;
    /**
     * - [Go: string] User ID extracted from User JWT.
     */
    user_id: string;
};
type apiUserTokenCheckRespPayloadDiagnosticsBreakdown = {
    /**
     * - [Go: string] SHA-256 digest of request body.
     */
    body_sha256: string;
    /**
     * - [Go: string] Canonical sorted query string.
     */
    canonical_query: string;
    /**
     * - [Go: uint64] Expiration timestamp in epoch seconds.
     */
    exp: number;
    /**
     * - [Go: string] HTTP method.
     */
    method: string;
    /**
     * - [Go: string] Nonce in lowercase hex.
     */
    nonce: string;
    /**
     * - [Go: string] Normalized URL path.
     */
    path: string;
    /**
     * - [Go: string] SHA-256 digest of access token.
     */
    token_sha256: string;
    /**
     * - [Go: bool] Reports whether unsigned body flag was enabled.
     */
    unsigned_body: boolean;
};
type apiUserTokenCheckRespPayloadDiagnosticsCryptoCheck = {
    /**
     * - [Go: bool] Reports whether Ed25519 verification succeeded.
     */
    match: boolean;
    /**
     * - [Go: string] Client public key used to verify signature.
     */
    verified_against_pubkey: string;
};
type apiUserTokenCheckRespPayloadDiagnosticsEmbeddedToken = {
    /**
     * - [Go: string] Client Ed25519 public key in lowercase hex.
     */
    client_pub_key_hex: string;
    /**
     * - [Go: string] Target dataset ID.
     */
    dataset: string;
    /**
     * - [Go: int64] Expiration in epoch milliseconds.
     */
    expires_at: number;
    /**
     * - [Go: uint8] Permission bitmask.
     */
    grants: number;
    /**
     * - [Go: uint8] Solutions bitmask.
     */
    solutions: number;
};
type apiUserTokenCheckRespPayloadDiagnosticsEnvelope = {
    /**
     * - [Go: uint64] Expiration epoch seconds.
     */
    exp: number;
    /**
     * - [Go: bool] Reports whether envelope has expired.
     */
    is_expired: boolean;
    /**
     * - [Go: bool] Reports whether time-windowed replay mode is active.
     */
    is_time_windowed: boolean;
    /**
     * - [Go: string] Nonce in lowercase hex.
     */
    nonce_hex: string;
    /**
     * - [Go: int64] Seconds remaining until expiration.
     */
    time_remaining_seconds: number;
    /**
     * - [Go: uint8] Wire token type identifier.
     */
    token_type: number;
};
type dszFileStat = {
    /**
     * - missing summary
     */
    url: string;
    /**
     * - missing summary
     */
    content_type: string;
    /**
     * - missing summary
     */
    md5: string;
    /**
     * - missing summary
     */
    size: string;
    /**
     * - missing summary
     */
    etag: string;
    /**
     * - missing summary
     */
    created_at: dszTime;
    /**
     * - missing summary
     */
    updated_at: dszTime;
};
type dszTime = string;
type sdkFuncProductRelevanceFashionDashAttachedRevenueInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncProductRelevanceFashionDashAttachedRevenueInputParams;
};
type sdkFuncProductRelevanceFashionDashAttachedRevenueInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
type sdkFuncProductRelevanceFashionDashAttachedRevenueOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncProductRelevanceFashionDashAttachedRevenueOutputResults;
};
type sdkFuncProductRelevanceFashionDashAttachedRevenueOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncProductRelevanceFashionDashAttachedRevenueOutputResultsRowsElement>;
};
type sdkFuncProductRelevanceFashionDashAttachedRevenueOutputResultsRowsElement = {
    /**
     * - [Go: float64] Number of purchases attached to recommendations.
     */
    attached_purchases: number;
    /**
     * - [Go: float64] Revenue attached to recommendations.
     */
    attached_revenue: number;
    /**
     * - [Go: float64] Number of distinct SKUs attached to recommendations.
     */
    attached_skus: number;
    /**
     * - [Go: float64] Average ticket value for attached purchases.
     */
    avg_ticket: number;
};
type sdkFuncProductRelevanceFashionDashAttachedRevenuePartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type sdkFuncProductRelevanceFashionDashAttachedRevenueReq = {
    input: sdkFuncProductRelevanceFashionDashAttachedRevenueInput;
    partitions: sdkFuncProductRelevanceFashionDashAttachedRevenuePartitions;
};
type sdkFuncProductRelevanceFashionDashAttachedRevenueResp = {
    output: sdkFuncProductRelevanceFashionDashAttachedRevenueOutput;
};
type sdkFuncProductRelevanceFashionDashCoverageInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncProductRelevanceFashionDashCoverageInputParams;
};
type sdkFuncProductRelevanceFashionDashCoverageInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
type sdkFuncProductRelevanceFashionDashCoverageOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncProductRelevanceFashionDashCoverageOutputResults;
};
type sdkFuncProductRelevanceFashionDashCoverageOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncProductRelevanceFashionDashCoverageOutputResultsRowsElement>;
};
type sdkFuncProductRelevanceFashionDashCoverageOutputResultsRowsElement = {
    /**
     * - [Go: float64] Bottom 90 coverage percentage.
     */
    bottom_90_coverage: number;
    /**
     * - [Go: float64] Long-tail coverage percentage.
     */
    long_tail_coverage: number;
    /**
     * - [Go: float64] Catalog recommendation coverage percentage.
     */
    recomendation_coverage: number;
    /**
     * - [Go: float64] Recommendable items count.
     */
    recommendable_items: number;
    /**
     * - [Go: float64] Recommended items count.
     */
    recommended_items: number;
    /**
     * - [Go: float64] Top 1 coverage percentage.
     */
    top_1_coverage: number;
    /**
     * - [Go: float64] Top 1 to 5 coverage percentage.
     */
    top_1_to_5_coverage: number;
    /**
     * - [Go: float64] Top 5 to 10 coverage percentage.
     */
    top_5_to_10_coverage: number;
};
type sdkFuncProductRelevanceFashionDashCoveragePartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type sdkFuncProductRelevanceFashionDashCoverageReq = {
    input: sdkFuncProductRelevanceFashionDashCoverageInput;
    partitions: sdkFuncProductRelevanceFashionDashCoveragePartitions;
};
type sdkFuncProductRelevanceFashionDashCoverageResp = {
    output: sdkFuncProductRelevanceFashionDashCoverageOutput;
};
type sdkFuncProductRelevanceFashionDashDisplayMetricsStatusInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncProductRelevanceFashionDashDisplayMetricsStatusInputParams;
};
type sdkFuncProductRelevanceFashionDashDisplayMetricsStatusInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
type sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutputResults;
};
type sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutputResultsRowsElement>;
};
type sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutputResultsRowsElement = {
    /**
     * - [Go: float64] Number of cart adds.
     */
    cart_adds: number;
    /**
     * - [Go: float64] Number of clicks.
     */
    clicks: number;
    /**
     * - [Go: float64] Conversion rate.
     */
    conversion_rate: number;
    /**
     * - [Go: float64] Click-through rate.
     */
    ctr: number;
    /**
     * - [Go: string] ISO-8601 timestamp of last display activity.
     */
    last_display_activity: string;
    /**
     * - [Go: float64] Number of purchases.
     */
    purchases: number;
    /**
     * - [Go: float64] Number of raw recommendations.
     */
    rec_raws: number;
    /**
     * - [Go: float64] Number of recommendations shown.
     */
    rec_shows: number;
    /**
     * - [Go: float64] Total revenue generated.
     */
    revenue: number;
    /**
     * - [Go: string] Source display identifier.
     */
    src_display_id: string;
    /**
     * - [Go: float64] Unique sessions count.
     */
    unique_sessions: number;
    /**
     * - [Go: float64] Performance uplift value.
     */
    uplift: number;
    /**
     * - [Go: string] Status indicator color for uplift.
     */
    uplift_color: string;
};
type sdkFuncProductRelevanceFashionDashDisplayMetricsStatusPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type sdkFuncProductRelevanceFashionDashDisplayMetricsStatusReq = {
    input: sdkFuncProductRelevanceFashionDashDisplayMetricsStatusInput;
    partitions: sdkFuncProductRelevanceFashionDashDisplayMetricsStatusPartitions;
};
type sdkFuncProductRelevanceFashionDashDisplayMetricsStatusResp = {
    output: sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutput;
};
type sdkFuncProductRelevanceFashionDashFunnelInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncProductRelevanceFashionDashFunnelInputParams;
};
type sdkFuncProductRelevanceFashionDashFunnelInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
type sdkFuncProductRelevanceFashionDashFunnelOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncProductRelevanceFashionDashFunnelOutputResults;
};
type sdkFuncProductRelevanceFashionDashFunnelOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncProductRelevanceFashionDashFunnelOutputResultsRowsElement>;
};
type sdkFuncProductRelevanceFashionDashFunnelOutputResultsRowsElement = {
    /**
     * - [Go: string] Event type name.
     */
    event_type: string;
    /**
     * - [Go: string] Whether event originated from recommendation.
     */
    from_rec: string;
    /**
     * - [Go: string] Event count.
     */
    qt_events: string;
};
type sdkFuncProductRelevanceFashionDashFunnelPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type sdkFuncProductRelevanceFashionDashFunnelReq = {
    input: sdkFuncProductRelevanceFashionDashFunnelInput;
    partitions: sdkFuncProductRelevanceFashionDashFunnelPartitions;
};
type sdkFuncProductRelevanceFashionDashFunnelResp = {
    output: sdkFuncProductRelevanceFashionDashFunnelOutput;
};
type sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryInputParams;
};
type sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
type sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResults;
};
type sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResultsRowsElement>;
};
type sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResultsRowsElement = {
    /**
     * - [Go: float64] Number of cart adds.
     */
    cart_adds: number;
    /**
     * - [Go: float64] Number of clicks.
     */
    clicks: number;
    /**
     * - [Go: float64] Conversion rate.
     */
    conversion_rate: number;
    /**
     * - [Go: float64] Participation rate.
     */
    participation: number;
    /**
     * - [Go: float64] Number of purchases.
     */
    purchases: number;
    /**
     * - [Go: float64] Number of recommendations.
     */
    recomendations: number;
    /**
     * - [Go: float64] Total revenue generated.
     */
    revenue: number;
    /**
     * - [Go: string] Showcase category name.
     */
    showcase_category: string;
};
type sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq = {
    input: sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryInput;
    partitions: sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryPartitions;
};
type sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryResp = {
    output: sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput;
};
type sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuInputParams;
};
type sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
type sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutputResults;
};
type sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutputResultsRowsElement>;
};
type sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutputResultsRowsElement = {
    /**
     * - [Go: float64] Number of cart adds.
     */
    cart_adds: number;
    /**
     * - [Go: float64] Number of clicks.
     */
    clicks: number;
    /**
     * - [Go: float64] Conversion rate.
     */
    conversion_rate: number;
    /**
     * - [Go: string] SKU description.
     */
    description: string;
    /**
     * - [Go: float64] Engagement rate.
     */
    engagement_rate: number;
    /**
     * - [Go: float64] Participation rate.
     */
    participation: number;
    /**
     * - [Go: float64] Number of purchases.
     */
    purchases: number;
    /**
     * - [Go: float64] Number of recommendations.
     */
    recomendations: number;
    /**
     * - [Go: float64] Total revenue generated.
     */
    revenue: number;
    /**
     * - [Go: string] Showcase category name.
     */
    showcase_category: string;
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
};
type sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuReq = {
    input: sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuInput;
    partitions: sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuPartitions;
};
type sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuResp = {
    output: sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutput;
};
type sdkFuncProductRelevanceFashionDashListShowcaseCategoriesInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutputResults;
};
type sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutputResultsRowsElement>;
};
type sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutputResultsRowsElement = {
    /**
     * - [Go: string] Showcase category name.
     */
    showcase_category: string;
};
type sdkFuncProductRelevanceFashionDashListShowcaseCategoriesPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type sdkFuncProductRelevanceFashionDashListShowcaseCategoriesReq = {
    input: sdkFuncProductRelevanceFashionDashListShowcaseCategoriesInput;
    partitions: sdkFuncProductRelevanceFashionDashListShowcaseCategoriesPartitions;
};
type sdkFuncProductRelevanceFashionDashListShowcaseCategoriesResp = {
    output: sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutput;
};
type sdkFuncProductRelevanceFashionFbtInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Session identifier.
     */
    session_id: string;
    /**
     * - SKUs to find matches for.
     */
    skus: Array<sdkFuncProductRelevanceFashionFbtInputSkusElement>;
    /**
     * - [Go: string] User identifier.
     */
    user_id: string;
};
type sdkFuncProductRelevanceFashionFbtInputSkusElement = {
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
};
type sdkFuncProductRelevanceFashionFbtOutput = {
    /**
     * - Inference results.
     */
    results: Array<sdkFuncProductRelevanceFashionFbtOutputResultsElement>;
};
type sdkFuncProductRelevanceFashionFbtOutputResultsElement = {
    /**
     * - [Go: float64] Result rating.
     */
    rating: number;
    /**
     * - Matching SKUs.
     */
    skus: Array<sdkFuncProductRelevanceFashionFbtOutputResultsElementSkusElement>;
};
type sdkFuncProductRelevanceFashionFbtOutputResultsElementSkusElement = {
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
};
type sdkFuncProductRelevanceFashionFbtOutputResultsElementSkusElementEnriched = {
    /**
     * - Id of the sku. Required; the only field sent to i6 (in the recshow event)
     */
    sku_id: string;
    /**
     * - Model rating, higher is more relevant. The default selectResults sets the rating of the result the sku was picked from
     */
    rating: number;
    /**
     * - Optional: any data your selectResults attaches to the sku (e.g. name, price, image). Returned to you as is, never sent to i6. The default selectResults does not set it
     */
    enriched: any;
};
type sdkFuncProductRelevanceFashionFbtPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type sdkFuncProductRelevanceFashionFbtReq = {
    input: sdkFuncProductRelevanceFashionFbtInput;
    partitions: sdkFuncProductRelevanceFashionFbtPartitions;
};
type sdkFuncProductRelevanceFashionFbtResp = {
    output: sdkFuncProductRelevanceFashionFbtOutput;
};
type sdkFuncProductRelevanceFashionFbtSelected = {
    /**
     * - Skus to show, in the order selectResults returned them
     */
    results: Array<sdkFuncProductRelevanceFashionFbtOutputResultsElementSkusElementEnriched>;
};
/**
 * @typedef {import("../services/services.js").Services} Services
 */
/**
 * @typedef {import("../invoker/invoker.js").ServiceOptions} ServiceOptions
 */
/**
 * @template T
 * @typedef {T} i6JsonEmbedded
 */
/**
 * [Go: grants.Grant] Compact permission bitmask: 1=System, 2=Admin, 4=Write, 8=Read, 15=All. Combine using bitwise OR (|) or bitmapz.join(...).
 * @typedef {1 | 2 | 4 | 8 | number} Grant
 */
/**
 * apiDszCreateCustomerPortal params
 * @typedef {object} apiDszCreateCustomerPortalParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDszCreateCustomerPortal Request
 * @typedef {object} apiDszCreateCustomerPortalReq
 * @property {apiDszCreateCustomerPortalParams} params
 * @property {apiDszCreateCustomerPortalReqPayload} payload
 */
/**
 * apiDszCreateCustomerPortal reqPayload
 * @typedef {object} apiDszCreateCustomerPortalReqPayload
 * @property {string} locale - [Go: string] Preferred locale for customer portal.
 * @property {string} return_url - [Go: string] Return URL after customer portal session.
 */
/**
 * apiDszCreateCustomerPortal Response
 * @typedef {object} apiDszCreateCustomerPortalResp
 * @property {apiDszCreateCustomerPortalRespPayload} payload
 */
/**
 * apiDszCreateCustomerPortal respPayload
 * @typedef {object} apiDszCreateCustomerPortalRespPayload
 * @property {string} url - [Go: string] Stripe customer portal URL.
 */
/**
 * apiDszCreateStore params
 * @typedef {object} apiDszCreateStoreParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDszCreateStore Request
 * @typedef {object} apiDszCreateStoreReq
 * @property {apiDszCreateStoreParams} params
 * @property {apiDszCreateStoreReqPayload} payload
 */
/**
 * apiDszCreateStore reqPayload
 * @typedef {object} apiDszCreateStoreReqPayload
 * @property {apiDszCreateStoreReqPayloadStore} store - Store details.
 */
/**
 * Store details.
 * @typedef {object} apiDszCreateStoreReqPayloadStore
 * @property {string} id - [Go: storeid.StoreId] Unique identifier of the store.
 * @property {string} name - [Go: string] Human-readable name of the store.
 * @property {Array<apiDszCreateStoreReqPayloadStoreSolutionDomainsElement>} solution_domains - Solution domains associated with this store.
 */
/**
 * [Go: solutiondomain.SolutionDomain] Solution domain association.
 * @typedef {string} apiDszCreateStoreReqPayloadStoreSolutionDomainsElement
 */
/**
 * apiDszCreateStore Response
 * @typedef {object} apiDszCreateStoreResp
 */
/**
 * apiDszDatasetSolutions params
 * @typedef {object} apiDszDatasetSolutionsParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDszDatasetSolutions Request
 * @typedef {object} apiDszDatasetSolutionsReq
 * @property {apiDszDatasetSolutionsParams} params
 */
/**
 * apiDszDatasetSolutions Response
 * @typedef {object} apiDszDatasetSolutionsResp
 * @property {apiDszDatasetSolutionsRespPayload} payload
 */
/**
 * apiDszDatasetSolutions respPayload
 * @typedef {object} apiDszDatasetSolutionsRespPayload
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {Array<apiDszDatasetSolutionsRespPayloadSolutionsElement>} solutions - Active solutions enabled on the dataset.
 */
/**
 * [Go: solution.Solution]
 * @typedef {string} apiDszDatasetSolutionsRespPayloadSolutionsElement
 */
/**
 * apiDszDomainGet params
 * @typedef {object} apiDszDomainGetParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDszDomainGet query
 * @typedef {object} apiDszDomainGetQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID to query.
 */
/**
 * apiDszDomainGet Request
 * @typedef {object} apiDszDomainGetReq
 * @property {apiDszDomainGetParams} params
 * @property {apiDszDomainGetQuery} query
 */
/**
 * apiDszDomainGet Response
 * @typedef {object} apiDszDomainGetResp
 * @property {apiDszDomainGetRespPayload} payload
 */
/**
 * apiDszDomainGet respPayload
 * @typedef {object} apiDszDomainGetRespPayload
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {Array<apiDszDomainGetRespPayloadSolutionsElement>} solutions - Solution domain mappings.
 * @property {string} store_id - [Go: storeid.StoreId] Store ID queried.
 */
/**
 * @typedef {object} apiDszDomainGetRespPayloadSolutionsElement
 * @property {string} domain - [Go: domain.Domain]
 * @property {string} solution - [Go: solution.Solution]
 */
/**
 * apiDszGetSubscription params
 * @typedef {object} apiDszGetSubscriptionParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} solution - [Go: solution.Solution] Solution product.
 */
/**
 * apiDszGetSubscription Request
 * @typedef {object} apiDszGetSubscriptionReq
 * @property {apiDszGetSubscriptionParams} params
 */
/**
 * apiDszGetSubscription Response
 * @typedef {object} apiDszGetSubscriptionResp
 * @property {apiDszGetSubscriptionRespPayload} payload
 */
/**
 * apiDszGetSubscription respPayload
 * @typedef {object} apiDszGetSubscriptionRespPayload
 * @property {dszTime} cancel_at - [Go: time.Time] Cancellation timestamp in UTC.
 * @property {boolean} cancel_at_period_end - [Go: bool] Whether subscription will be canceled at period end.
 * @property {dszTime} created_at - [Go: time.Time] Subscription creation timestamp in UTC.
 * @property {dszTime} current_period_end_at - [Go: time.Time] Current billing period end timestamp in UTC.
 * @property {dszTime} current_period_start_at - [Go: time.Time] Current billing period start timestamp in UTC.
 * @property {dszTime} next_invoice_at - [Go: time.Time] Next invoice timestamp in UTC.
 * @property {string} plan_key - [Go: string] Lookup key of base price in Stripe.
 * @property {string} status - [Go: string] Subscription status in Stripe.
 * @property {dszTime} trial_end_at - [Go: time.Time] Trial end timestamp in UTC.
 * @property {dszTime} trial_start_at - [Go: time.Time] Trial start timestamp in UTC.
 */
/**
 * apiDszListDatasets params
 * @typedef {object} apiDszListDatasetsParams
 * @property {string} userId - [Go: string] User identifier (id).
 */
/**
 * apiDszListDatasets Request
 * @typedef {object} apiDszListDatasetsReq
 * @property {apiDszListDatasetsParams} params
 */
/**
 * apiDszListDatasets Response
 * @typedef {object} apiDszListDatasetsResp
 * @property {apiDszListDatasetsRespPayload} payload
 */
/**
 * apiDszListDatasets respPayload
 * @typedef {object} apiDszListDatasetsRespPayload
 * @property {Array<apiDszListDatasetsRespPayloadDatasetsElement>} datasets - List of datasets available to the user.
 */
/**
 * Dataset represents an Infinity6 dataset container and permissions.
 * @typedef {object} apiDszListDatasetsRespPayloadDatasetsElement
 * @property {Grant} grants - [Go: grants.Grant] Compact grant bitmask held by the user on this dataset.
 * @property {string} id - [Go: string] Unique identifier of the dataset.
 * @property {string} name - [Go: string] Human-readable name of the dataset.
 */
/**
 * apiDszListPayments params
 * @typedef {object} apiDszListPaymentsParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDszListPayments Request
 * @typedef {object} apiDszListPaymentsReq
 * @property {apiDszListPaymentsParams} params
 */
/**
 * apiDszListPayments Response
 * @typedef {object} apiDszListPaymentsResp
 * @property {apiDszListPaymentsRespPayload} payload
 */
/**
 * apiDszListPayments respPayload
 * @typedef {object} apiDszListPaymentsRespPayload
 * @property {Array<apiDszListPaymentsRespPayloadPaymentsElement>} payments - Payment invoice records.
 */
/**
 * @typedef {object} apiDszListPaymentsRespPayloadPaymentsElement
 * @property {number} amount_due - [Go: int64]
 * @property {number} amount_paid - [Go: int64]
 * @property {dszTime} created - [Go: time.Time]
 * @property {string} currency - [Go: string]
 * @property {string} id - [Go: string]
 * @property {string} invoice_pdf_url - [Go: string]
 * @property {Array<apiDszListPaymentsRespPayloadPaymentsElementLinesElement>} lines
 * @property {string} number - [Go: string]
 * @property {dszTime} period_end - [Go: time.Time]
 * @property {dszTime} period_start - [Go: time.Time]
 * @property {string} receipt_pdf_url - [Go: string]
 * @property {string} status - [Go: string]
 */
/**
 * @typedef {object} apiDszListPaymentsRespPayloadPaymentsElementLinesElement
 * @property {number} amount - [Go: int64]
 * @property {string} description - [Go: string]
 * @property {string} id - [Go: string]
 * @property {string} solution - [Go: solution.Solution]
 */
/**
 * apiDszListPlans params
 * @typedef {object} apiDszListPlansParams
 * @property {string} solution - [Go: solution.Solution] Solution product identifier.
 */
/**
 * apiDszListPlans Request
 * @typedef {object} apiDszListPlansReq
 * @property {apiDszListPlansParams} params
 */
/**
 * apiDszListPlans Response
 * @typedef {object} apiDszListPlansResp
 * @property {apiDszListPlansRespPayload} payload
 */
/**
 * apiDszListPlans respPayload
 * @typedef {object} apiDszListPlansRespPayload
 * @property {Array<apiDszListPlansRespPayloadPlansElement>} plans - Available subscription plans.
 */
/**
 * @typedef {object} apiDszListPlansRespPayloadPlansElement
 * @property {number} amount - [Go: int64]
 * @property {string} currency - [Go: string]
 * @property {string} description - [Go: string]
 * @property {string} frequency - [Go: string]
 * @property {number} included_requests - [Go: int64]
 * @property {boolean} included_requests_unlimited - [Go: bool]
 * @property {string} key - [Go: string]
 * @property {number} lic_amount - [Go: int64]
 * @property {string} name - [Go: string]
 * @property {number} req_amount - [Go: int64]
 * @property {string} req_amount_decimal - [Go: string]
 * @property {string} tier - [Go: string]
 */
/**
 * apiDszListStores params
 * @typedef {object} apiDszListStoresParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDszListStores Request
 * @typedef {object} apiDszListStoresReq
 * @property {apiDszListStoresParams} params
 */
/**
 * apiDszListStores Response
 * @typedef {object} apiDszListStoresResp
 * @property {apiDszListStoresRespPayload} payload
 */
/**
 * apiDszListStores respPayload
 * @typedef {object} apiDszListStoresRespPayload
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {Array<apiDszListStoresRespPayloadStoresElement>} stores - Stores configured for the dataset.
 */
/**
 * Store configuration object details.
 * @typedef {object} apiDszListStoresRespPayloadStoresElement
 * @property {string} id - [Go: storeid.StoreId] Unique identifier of the store.
 * @property {string} name - [Go: string] Human-readable name of the store.
 * @property {Array<apiDszListStoresRespPayloadStoresElementSolutionDomainsElement>} solution_domains - Solution domains associated with this store.
 */
/**
 * [Go: solutiondomain.SolutionDomain] Solution domain association.
 * @typedef {string} apiDszListStoresRespPayloadStoresElementSolutionDomainsElement
 */
/**
 * apiDszModelGet params
 * @typedef {object} apiDszModelGetParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} model_name - [Go: string] Model name.
 */
/**
 * apiDszModelGet Request
 * @typedef {object} apiDszModelGetReq
 * @property {apiDszModelGetParams} params
 * @property {apiDszModelGetReqPayload} payload
 */
/**
 * apiDszModelGet reqPayload
 * @typedef {object} apiDszModelGetReqPayload
 * @property {Record<apiDszModelGetReqPayloadModelPartitionsKey, apiDszModelGetReqPayloadModelPartitionsValue>} model_partitions - Partition key-value pairs.
 * @property {string} model_version - [Go: string] Model version.
 */
/**
 * [Go: string]
 * @typedef {string} apiDszModelGetReqPayloadModelPartitionsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiDszModelGetReqPayloadModelPartitionsValue
 */
/**
 * apiDszModelGet Response
 * @typedef {object} apiDszModelGetResp
 * @property {apiDszModelGetRespPayload} payload
 */
/**
 * apiDszModelGet respPayload
 * @typedef {object} apiDszModelGetRespPayload
 * @property {Array<apiDszModelGetRespPayloadUrlsElement>} urls - List of model files with signed access URLs.
 */
/**
 * @typedef {object} apiDszModelGetRespPayloadUrlsElement
 * @property {string} name - [Go: string] File name.
 * @property {string} url - [Go: string] Signed URL.
 */
/**
 * apiDszResultLastBatchSummary params
 * @typedef {object} apiDszResultLastBatchSummaryParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset.
 */
/**
 * apiDszResultLastBatchSummary query
 * @typedef {object} apiDszResultLastBatchSummaryQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID to query.
 * @property {string} table - [Go: laketbnamez.TableName] Table of the batch in question.
 */
/**
 * apiDszResultLastBatchSummary Request
 * @typedef {object} apiDszResultLastBatchSummaryReq
 * @property {apiDszResultLastBatchSummaryParams} params
 * @property {apiDszResultLastBatchSummaryQuery} query
 */
/**
 * apiDszResultLastBatchSummary Response
 * @typedef {object} apiDszResultLastBatchSummaryResp
 * @property {apiDszResultLastBatchSummaryRespPayload} payload
 */
/**
 * apiDszResultLastBatchSummary respPayload
 * @typedef {object} apiDszResultLastBatchSummaryRespPayload
 * @property {apiDszResultLastBatchSummaryRespPayloadData} data - Summary of the batch data loaded into the store datalake.
 */
/**
 * Summary of the batch data loaded into the store datalake.
 * @typedef {object} apiDszResultLastBatchSummaryRespPayloadData
 * @property {Array<apiDszResultLastBatchSummaryRespPayloadDataColumnSummariesElement>} column_summaries - Summaries of distinct and null counts per column.
 * @property {string} ingested_at - [Go: string] Batch ingestion date.
 * @property {number} row_count - [Go: int] Number of rows in the batch.
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * @typedef {object} apiDszResultLastBatchSummaryRespPayloadDataColumnSummariesElement
 * @property {string} column_name - [Go: string] Name of the column.
 * @property {number} distinct_count - [Go: int] Number of distinct values in the column.
 * @property {number} null_count - [Go: int] Number of null values in the column.
 */
/**
 * apiDszResultRelevanceFashionCatalog params
 * @typedef {object} apiDszResultRelevanceFashionCatalogParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset.
 */
/**
 * apiDszResultRelevanceFashionCatalog query
 * @typedef {object} apiDszResultRelevanceFashionCatalogQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID to query.
 */
/**
 * apiDszResultRelevanceFashionCatalog Request
 * @typedef {object} apiDszResultRelevanceFashionCatalogReq
 * @property {apiDszResultRelevanceFashionCatalogParams} params
 * @property {apiDszResultRelevanceFashionCatalogQuery} query
 */
/**
 * apiDszResultRelevanceFashionCatalog Response
 * @typedef {object} apiDszResultRelevanceFashionCatalogResp
 * @property {apiDszResultRelevanceFashionCatalogRespPayload} payload
 */
/**
 * apiDszResultRelevanceFashionCatalog respPayload
 * @typedef {object} apiDszResultRelevanceFashionCatalogRespPayload
 * @property {Array<apiDszResultRelevanceFashionCatalogRespPayloadDataElement>} data - Store simple catalog loaded from the datalake file.
 */
/**
 * @typedef {object} apiDszResultRelevanceFashionCatalogRespPayloadDataElement
 * @property {string} sku_ds - [Go: string] SKU description.
 * @property {string} sku_id - [Go: string] SKU identifier.
 * @property {string} store_id - [Go: storeid.StoreId] Store identifier.
 */
/**
 * apiDszSignedUrl params
 * @typedef {object} apiDszSignedUrlParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDszSignedUrl Request
 * @typedef {object} apiDszSignedUrlReq
 * @property {apiDszSignedUrlParams} params
 * @property {apiDszSignedUrlReqPayload} payload
 */
/**
 * apiDszSignedUrl reqPayload
 * @typedef {object} apiDszSignedUrlReqPayload
 * @property {Array<apiDszSignedUrlReqPayloadPathsElement>} paths - Paths to sign.
 */
/**
 * @typedef {object} apiDszSignedUrlReqPayloadPathsElement
 * @property {string} method - [Go: fszsignmethod.SignMethod]
 * @property {string} path - [Go: laketbpathz.Path]
 */
/**
 * apiDszSignedUrl Response
 * @typedef {object} apiDszSignedUrlResp
 * @property {apiDszSignedUrlRespPayload} payload
 */
/**
 * apiDszSignedUrl respPayload
 * @typedef {object} apiDszSignedUrlRespPayload
 * @property {Array<apiDszSignedUrlRespPayloadUrlsElement>} urls - Signed URLs.
 */
/**
 * @typedef {object} apiDszSignedUrlRespPayloadUrlsElement
 * @property {string} url - [Go: string]
 */
/**
 * apiDszStoreDisplayCreate params
 * @typedef {object} apiDszStoreDisplayCreateParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDszStoreDisplayCreate Request
 * @typedef {object} apiDszStoreDisplayCreateReq
 * @property {apiDszStoreDisplayCreateParams} params
 * @property {apiDszStoreDisplayCreateReqPayload} payload
 */
/**
 * apiDszStoreDisplayCreate reqPayload
 * @typedef {object} apiDszStoreDisplayCreateReqPayload
 * @property {apiDszStoreDisplayCreateReqPayloadDisplay} display - Store display details.
 * @property {string} store_id - [Go: storeid.StoreId] Store ID.
 */
/**
 * Store display details.
 * @typedef {object} apiDszStoreDisplayCreateReqPayloadDisplay
 * @property {string} id - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
 * @property {string} name - [Go: string] Human-readable name of the store display.
 */
/**
 * apiDszStoreDisplayCreate Response
 * @typedef {object} apiDszStoreDisplayCreateResp
 * @property {apiDszStoreDisplayCreateRespPayload} payload
 */
/**
 * apiDszStoreDisplayCreate respPayload
 * @typedef {object} apiDszStoreDisplayCreateRespPayload
 * @property {apiDszStoreDisplayCreateRespPayloadDisplay} display - Created store display details.
 */
/**
 * Created store display details.
 * @typedef {object} apiDszStoreDisplayCreateRespPayloadDisplay
 * @property {string} id - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
 * @property {string} name - [Go: string] Human-readable name of the store display.
 */
/**
 * apiDszStoreDisplayList params
 * @typedef {object} apiDszStoreDisplayListParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDszStoreDisplayList query
 * @typedef {object} apiDszStoreDisplayListQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID to filter displays.
 */
/**
 * apiDszStoreDisplayList Request
 * @typedef {object} apiDszStoreDisplayListReq
 * @property {apiDszStoreDisplayListParams} params
 * @property {apiDszStoreDisplayListQuery} query
 */
/**
 * apiDszStoreDisplayList Response
 * @typedef {object} apiDszStoreDisplayListResp
 * @property {apiDszStoreDisplayListRespPayload} payload
 */
/**
 * apiDszStoreDisplayList respPayload
 * @typedef {object} apiDszStoreDisplayListRespPayload
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {Array<apiDszStoreDisplayListRespPayloadDisplaysElement>} displays - Displays configured for the store.
 * @property {string} store_id - [Go: storeid.StoreId] Store ID queried.
 */
/**
 * Store display configuration details.
 * @typedef {object} apiDszStoreDisplayListRespPayloadDisplaysElement
 * @property {string} id - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
 * @property {string} name - [Go: string] Human-readable name of the store display.
 */
/**
 * apiDszStripeCheckout Request
 * @typedef {object} apiDszStripeCheckoutReq
 * @property {apiDszStripeCheckoutReqPayload} payload
 */
/**
 * apiDszStripeCheckout reqPayload
 * @typedef {object} apiDszStripeCheckoutReqPayload
 * @property {string} campaign_state - [Go: string] Base64 state token with checkout metadata.
 * @property {string} cancel_url - [Go: string] URL to redirect after canceled checkout.
 * @property {string} dataset_name - [Go: string] Dataset name.
 * @property {string} document - [Go: string] Document/tax ID of buyer.
 * @property {string} payment_email - [Go: string] Email of buyer in Stripe.
 * @property {string} payment_phone - [Go: string] Phone of buyer.
 * @property {string} plan - [Go: string] Plan key to buy.
 * @property {string} success_url - [Go: string] URL to redirect after successful checkout.
 * @property {string} user_exchange_callback_url - [Go: string] Optional callback URL for redeeming checkout artifact ticket.
 */
/**
 * apiDszStripeCheckout Response
 * @typedef {object} apiDszStripeCheckoutResp
 * @property {apiDszStripeCheckoutRespPayload} payload
 */
/**
 * apiDszStripeCheckout respPayload
 * @typedef {object} apiDszStripeCheckoutRespPayload
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier created after payment.
 * @property {string} id - [Go: string] Checkout session ID.
 * @property {string} url - [Go: string] Checkout session URL.
 */
/**
 * apiDszTableGet params
 * @typedef {object} apiDszTableGetParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} path - [Go: string] Table file path without scheme.
 */
/**
 * apiDszTableGet Request
 * @typedef {object} apiDszTableGetReq
 * @property {apiDszTableGetParams} params
 */
/**
 * apiDszTableGet Response
 * @typedef {object} apiDszTableGetResp
 * @property {apiDszTableGetRespHeaders} headers
 */
/**
 * apiDszTableGet respHeaders
 * @typedef {object} apiDszTableGetRespHeaders
 * @property {string} location - [Go: string] Redirect location URL.
 */
/**
 * apiDszTableList params
 * @typedef {object} apiDszTableListParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDszTableList query
 * @typedef {object} apiDszTableListQuery
 * @property {string} from_cursor - [Go: string] Pagination cursor.
 * @property {number} limit - [Go: int] Limit results count.
 * @property {string} path - [Go: laketbpathz.Path] Path to list.
 * @property {boolean} recursive - [Go: bool] Whether to list recursively.
 * @property {string} sign_method - [Go: fszsignmethod.SignMethod] Sign method for presigned URLs.
 * @property {boolean} stat - [Go: bool] Whether to include file stats.
 */
/**
 * apiDszTableList Request
 * @typedef {object} apiDszTableListReq
 * @property {apiDszTableListParams} params
 * @property {apiDszTableListQuery} query
 */
/**
 * apiDszTableList Response
 * @typedef {object} apiDszTableListResp
 * @property {apiDszTableListRespPayload} payload
 */
/**
 * apiDszTableList respPayload
 * @typedef {object} apiDszTableListRespPayload
 * @property {Array<apiDszTableListRespPayloadFilesElement>} files - Files and tables found.
 * @property {string} next_cursor - [Go: string] Next page pagination cursor.
 */
/**
 * @typedef {object} apiDszTableListRespPayloadFilesElement
 * @property {string} path - [Go: laketbpathz.Path] Path of file or table.
 * @property {string} signed_url - [Go: string] Presigned access URL.
 * @property {dszFileStat} stat - [Go: fsz.FileStat] File metadata and stats.
 */
/**
 * apiDszUpdatePaymentAutoRenew params
 * @typedef {object} apiDszUpdatePaymentAutoRenewParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} solution - [Go: solution.Solution] Solution domain.
 */
/**
 * apiDszUpdatePaymentAutoRenew Request
 * @typedef {object} apiDszUpdatePaymentAutoRenewReq
 * @property {apiDszUpdatePaymentAutoRenewParams} params
 * @property {apiDszUpdatePaymentAutoRenewReqPayload} payload
 */
/**
 * apiDszUpdatePaymentAutoRenew reqPayload
 * @typedef {object} apiDszUpdatePaymentAutoRenewReqPayload
 * @property {boolean} auto_renew - [Go: bool] Auto-renew preference flag.
 */
/**
 * apiDszUpdatePaymentAutoRenew Response
 * @typedef {object} apiDszUpdatePaymentAutoRenewResp
 */
/**
 * apiDszUpdateSubscriptionPlan params
 * @typedef {object} apiDszUpdateSubscriptionPlanParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} solution - [Go: solution.Solution] Solution product.
 */
/**
 * apiDszUpdateSubscriptionPlan Request
 * @typedef {object} apiDszUpdateSubscriptionPlanReq
 * @property {apiDszUpdateSubscriptionPlanParams} params
 * @property {apiDszUpdateSubscriptionPlanReqPayload} payload
 */
/**
 * apiDszUpdateSubscriptionPlan reqPayload
 * @typedef {object} apiDszUpdateSubscriptionPlanReqPayload
 * @property {string} plan - [Go: string] Lookup key of new Stripe price.
 */
/**
 * apiDszUpdateSubscriptionPlan Response
 * @typedef {object} apiDszUpdateSubscriptionPlanResp
 */
/**
 * apiIngestzEventRelevanceFashionCatalog params
 * @typedef {object} apiIngestzEventRelevanceFashionCatalogParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset that receives the catalog data.
 */
/**
 * apiIngestzEventRelevanceFashionCatalog Request
 * @typedef {object} apiIngestzEventRelevanceFashionCatalogReq
 * @property {apiIngestzEventRelevanceFashionCatalogParams} params
 * @property {apiIngestzEventRelevanceFashionCatalogReqPayload} payload
 */
/**
 * apiIngestzEventRelevanceFashionCatalog reqPayload
 * @typedef {object} apiIngestzEventRelevanceFashionCatalogReqPayload
 * @property {string} id - [Go: string] Catalog entry id.
 * @property {boolean} inactive - [Go: bool] Whether the SKU is inactive.
 * @property {string} product_id - [Go: string] Product identifier.
 * @property {string} sku_ds - [Go: string] SKU description.
 * @property {string} sku_id - [Go: string] SKU identifier.
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * apiIngestzEventRelevanceFashionCatalog Response
 * @typedef {object} apiIngestzEventRelevanceFashionCatalogResp
 */
/**
 * apiIngestzEventRelevanceFashionEvent params
 * @typedef {object} apiIngestzEventRelevanceFashionEventParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset that receives the event data.
 */
/**
 * apiIngestzEventRelevanceFashionEvent Request
 * @typedef {object} apiIngestzEventRelevanceFashionEventReq
 * @property {apiIngestzEventRelevanceFashionEventParams} params
 * @property {apiIngestzEventRelevanceFashionEventReqPayload} payload
 */
/**
 * apiIngestzEventRelevanceFashionEvent reqPayload
 * @typedef {object} apiIngestzEventRelevanceFashionEventReqPayload
 * @property {apiIngestzEventRelevanceFashionEventReqPayloadAddToCart} add_to_cart - AddToCart event payload. SkuId is required; price must be non-negative.
 * @property {apiIngestzEventRelevanceFashionEventReqPayloadClick} click - Click event payload. SkuId is required; price must be non-negative.
 * @property {dszTime} created_at - [Go: time.Time] Timestamp of event creation (required).
 * @property {string} display_id - [Go: string] Optional display identifier.
 * @property {string} id - [Go: string] Unique identifier for the event (required).
 * @property {apiIngestzEventRelevanceFashionEventReqPayloadPurchase} purchase - Purchase event payload. OrderId is required and skus must not be empty.
 * @property {apiIngestzEventRelevanceFashionEventReqPayloadRecraw} recraw - Recraw event payload representing raw recommendations. RecId, ModelId, and Payload are required.
 * @property {apiIngestzEventRelevanceFashionEventReqPayloadRecshow} recshow - Recshow event payload representing displayed recommendations. RecId and Payload are required.
 * @property {apiIngestzEventRelevanceFashionEventReqPayloadRemoveFromCart} remove_from_cart - RemoveFromCart event payload. SkuId is required; price must be non-negative.
 * @property {apiIngestzEventRelevanceFashionEventReqPayloadSearch} search - Search event payload. Text is required.
 * @property {string} session_id - [Go: string] Identifier of the user session (required).
 * @property {string} store_id - [Go: string] Identifier of the store (required).
 * @property {string} user_id - [Go: string] Optional user identifier.
 */
/**
 * AddToCart event payload. SkuId is required; price must be non-negative.
 * @typedef {object} apiIngestzEventRelevanceFashionEventReqPayloadAddToCart
 * @property {number} price - [Go: float64] Price of the added SKU (non-negative).
 * @property {string} sku_id - [Go: string] SKU identifier (required).
 */
/**
 * Click event payload. SkuId is required; price must be non-negative.
 * @typedef {object} apiIngestzEventRelevanceFashionEventReqPayloadClick
 * @property {number} price - [Go: float64] Price of the clicked SKU (non-negative).
 * @property {string} sku_id - [Go: string] SKU identifier (required).
 */
/**
 * Purchase event payload. OrderId is required and skus must not be empty.
 * @typedef {object} apiIngestzEventRelevanceFashionEventReqPayloadPurchase
 * @property {string} order_id - [Go: string] Order identifier (required).
 * @property {Array<apiIngestzEventRelevanceFashionEventReqPayloadPurchaseSkusElement>} skus - List of purchased SKUs (must not be empty).
 */
/**
 * PurchaseSku represents an individual item in a purchase. SkuId is required, unit_price must be non-negative, and qtty must be greater than 0.
 * @typedef {object} apiIngestzEventRelevanceFashionEventReqPayloadPurchaseSkusElement
 * @property {number} qtty - [Go: int64] Quantity of the purchased item (must be greater than 0).
 * @property {string} sku_id - [Go: string] SKU identifier (required).
 * @property {number} unit_price - [Go: float64] Unit price of the item (non-negative).
 */
/**
 * Recraw event payload representing raw recommendations. RecId, ModelId, and Payload are required.
 * @typedef {object} apiIngestzEventRelevanceFashionEventReqPayloadRecraw
 * @property {string} model_id - [Go: string] Model identifier (required).
 * @property {string} model_version - [Go: string] Model version string.
 * @property {string} payload - [Go: string] Raw recommendation payload (required).
 * @property {string} rec_id - [Go: string] Recommendation identifier (required).
 */
/**
 * Recshow event payload representing displayed recommendations. RecId and Payload are required.
 * @typedef {object} apiIngestzEventRelevanceFashionEventReqPayloadRecshow
 * @property {string} model_id - [Go: string] Model identifier.
 * @property {string} model_version - [Go: string] Model version string.
 * @property {string} payload - [Go: string] Displayed recommendation payload (required).
 * @property {string} rec_id - [Go: string] Recommendation identifier (required).
 */
/**
 * RemoveFromCart event payload. SkuId is required; price must be non-negative.
 * @typedef {object} apiIngestzEventRelevanceFashionEventReqPayloadRemoveFromCart
 * @property {number} price - [Go: float64] Price of the removed SKU (non-negative).
 * @property {string} sku_id - [Go: string] SKU identifier (required).
 */
/**
 * Search event payload. Text is required.
 * @typedef {object} apiIngestzEventRelevanceFashionEventReqPayloadSearch
 * @property {string} text - [Go: string] Search query text (required).
 */
/**
 * apiIngestzEventRelevanceFashionEvent Response
 * @typedef {object} apiIngestzEventRelevanceFashionEventResp
 */
/**
 * apiIngestzGetUrl params
 * @typedef {object} apiIngestzGetUrlParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
 */
/**
 * apiIngestzGetUrl Request
 * @typedef {object} apiIngestzGetUrlReq
 * @property {apiIngestzGetUrlParams} params
 * @property {apiIngestzGetUrlReqPayload} payload
 */
/**
 * apiIngestzGetUrl reqPayload
 * @typedef {object} apiIngestzGetUrlReqPayload
 * @property {number} amount - [Go: int] Number of presigned upload URLs to generate.
 * @property {Record<apiIngestzGetUrlReqPayloadPartitionsKey, apiIngestzGetUrlReqPayloadPartitionsValue>} partitions - Partition key/value pairs that select the table partition the files are ingested into.
 * @property {string} table - [Go: laketbnamez.TableName] Name of the table, inside the dataset, that receives the uploaded files.
 */
/**
 * [Go: string]
 * @typedef {string} apiIngestzGetUrlReqPayloadPartitionsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiIngestzGetUrlReqPayloadPartitionsValue
 */
/**
 * apiIngestzGetUrl Response
 * @typedef {object} apiIngestzGetUrlResp
 * @property {apiIngestzGetUrlRespPayload} payload
 */
/**
 * apiIngestzGetUrl respPayload
 * @typedef {object} apiIngestzGetUrlRespPayload
 * @property {string} ingest_id - [Go: string] Ingestion token that identifies this ingestion and ties the uploaded files together.
 * @property {Array<apiIngestzGetUrlRespPayloadUploadsElement>} uploads - Presigned PUT URLs, one per requested file; upload each file to its URL.
 */
/**
 * [Go: string]
 * @typedef {string} apiIngestzGetUrlRespPayloadUploadsElement
 */
/**
 * apiIngestzLastBatchSummary params
 * @typedef {object} apiIngestzLastBatchSummaryParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
 */
/**
 * apiIngestzLastBatchSummary query
 * @typedef {object} apiIngestzLastBatchSummaryQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID associated with the ingestion.
 * @property {string} table - [Go: laketbnamez.TableName] Name of the table inside the dataset.
 */
/**
 * apiIngestzLastBatchSummary Request
 * @typedef {object} apiIngestzLastBatchSummaryReq
 * @property {apiIngestzLastBatchSummaryParams} params
 * @property {apiIngestzLastBatchSummaryQuery} query
 */
/**
 * apiIngestzLastBatchSummary Response
 * @typedef {object} apiIngestzLastBatchSummaryResp
 * @property {apiIngestzLastBatchSummaryRespPayload} payload
 */
/**
 * apiIngestzLastBatchSummary respPayload
 * @typedef {object} apiIngestzLastBatchSummaryRespPayload
 * @property {Array<apiIngestzLastBatchSummaryRespPayloadColumnSummariesElement>} column_summaries - Summaries of distinct and null counts per column.
 * @property {string} ingested_at - [Go: string] Timestamp when the batch was successfully ingested.
 * @property {number} row_count - [Go: int] Total number of successfully ingested rows.
 * @property {string} store_id - [Go: storeid.StoreId] Store ID associated with the ingestion.
 */
/**
 * Summary of distinct and null counts for a single column.
 * @typedef {object} apiIngestzLastBatchSummaryRespPayloadColumnSummariesElement
 * @property {string} column_name - [Go: string] Name of the column.
 * @property {number} distinct_count - [Go: int] Number of distinct values in the column.
 * @property {number} null_count - [Go: int] Number of null values in the column.
 */
/**
 * apiIngestzStreamRelevanceFashionCatalog params
 * @typedef {object} apiIngestzStreamRelevanceFashionCatalogParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset that receives the stream data.
 */
/**
 * apiIngestzStreamRelevanceFashionCatalog Request
 * @typedef {object} apiIngestzStreamRelevanceFashionCatalogReq
 * @property {apiIngestzStreamRelevanceFashionCatalogParams} params
 * @property {apiIngestzStreamRelevanceFashionCatalogReqPayload} payload
 */
/**
 * apiIngestzStreamRelevanceFashionCatalog reqPayload
 * @typedef {object} apiIngestzStreamRelevanceFashionCatalogReqPayload
 * @property {Array<apiIngestzStreamRelevanceFashionCatalogReqPayloadDataElement>} data - Catalog items to ingest.
 */
/**
 * @typedef {object} apiIngestzStreamRelevanceFashionCatalogReqPayloadDataElement
 * @property {string} id - [Go: string] Catalog entry id.
 * @property {boolean} inactive - [Go: bool] Whether the SKU is inactive.
 * @property {string} product_id - [Go: string] Product identifier.
 * @property {string} sku_ds - [Go: string] SKU description.
 * @property {string} sku_id - [Go: string] SKU identifier.
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * apiIngestzStreamRelevanceFashionCatalog Response
 * @typedef {object} apiIngestzStreamRelevanceFashionCatalogResp
 * @property {apiIngestzStreamRelevanceFashionCatalogRespPayload} payload
 */
/**
 * apiIngestzStreamRelevanceFashionCatalog respPayload
 * @typedef {object} apiIngestzStreamRelevanceFashionCatalogRespPayload
 * @property {number} count - [Go: int] Number of ingested catalog items.
 */
/**
 * apiIngestzStreamRelevanceFashionEvent params
 * @typedef {object} apiIngestzStreamRelevanceFashionEventParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset that receives the stream data.
 */
/**
 * apiIngestzStreamRelevanceFashionEvent Request
 * @typedef {object} apiIngestzStreamRelevanceFashionEventReq
 * @property {apiIngestzStreamRelevanceFashionEventParams} params
 * @property {apiIngestzStreamRelevanceFashionEventReqPayload} payload
 */
/**
 * apiIngestzStreamRelevanceFashionEvent reqPayload
 * @typedef {object} apiIngestzStreamRelevanceFashionEventReqPayload
 * @property {Array<apiIngestzStreamRelevanceFashionEventReqPayloadDataElement>} data - Telemetry events to ingest.
 */
/**
 * Event represents an interaction in the Relevance Fashion domain. ID, StoreId, SessionId, and CreatedAt are required. Exactly one payload (Click, AddToCart, RemoveFromCart, Search, Purchase, Recraw, Recshow) must be set. Read-only fields like dataset and ingested_at are set by the system.
 * @typedef {object} apiIngestzStreamRelevanceFashionEventReqPayloadDataElement
 * @property {apiIngestzStreamRelevanceFashionEventReqPayloadDataElementAddToCart} add_to_cart - AddToCart event payload. Mutually exclusive with other payloads.
 * @property {apiIngestzStreamRelevanceFashionEventReqPayloadDataElementClick} click - Click event payload. Mutually exclusive with other payloads.
 * @property {dszTime} created_at - [Go: time.Time] Timestamp of event creation (required).
 * @property {string} display_id - [Go: string] Optional display identifier.
 * @property {string} id - [Go: string] Unique identifier for the event (required).
 * @property {apiIngestzStreamRelevanceFashionEventReqPayloadDataElementPurchase} purchase - Purchase event payload. Mutually exclusive with other payloads.
 * @property {apiIngestzStreamRelevanceFashionEventReqPayloadDataElementRecraw} recraw - Recraw event payload. Mutually exclusive with other payloads.
 * @property {apiIngestzStreamRelevanceFashionEventReqPayloadDataElementRecshow} recshow - Recshow event payload. Mutually exclusive with other payloads.
 * @property {apiIngestzStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart} remove_from_cart - RemoveFromCart event payload. Mutually exclusive with other payloads.
 * @property {apiIngestzStreamRelevanceFashionEventReqPayloadDataElementSearch} search - Search event payload. Mutually exclusive with other payloads.
 * @property {string} session_id - [Go: string] Identifier of the user session (required).
 * @property {string} store_id - [Go: string] Identifier of the store (required).
 * @property {string} user_id - [Go: string] Optional user identifier.
 */
/**
 * AddToCart event payload. Mutually exclusive with other payloads.
 * @typedef {object} apiIngestzStreamRelevanceFashionEventReqPayloadDataElementAddToCart
 * @property {number} price - [Go: float64] Price of the added SKU (non-negative).
 * @property {string} sku_id - [Go: string] SKU identifier (required).
 */
/**
 * Click event payload. Mutually exclusive with other payloads.
 * @typedef {object} apiIngestzStreamRelevanceFashionEventReqPayloadDataElementClick
 * @property {number} price - [Go: float64] Price of the clicked SKU (non-negative).
 * @property {string} sku_id - [Go: string] SKU identifier (required).
 */
/**
 * Purchase event payload. Mutually exclusive with other payloads.
 * @typedef {object} apiIngestzStreamRelevanceFashionEventReqPayloadDataElementPurchase
 * @property {string} order_id - [Go: string] Order identifier (required).
 * @property {Array<apiIngestzStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement>} skus - List of purchased SKUs (must not be empty).
 */
/**
 * PurchaseSku represents an individual item in a purchase. SkuId is required, unit_price must be non-negative, and qtty must be greater than 0.
 * @typedef {object} apiIngestzStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement
 * @property {number} qtty - [Go: int64] Quantity of the purchased item (must be greater than 0).
 * @property {string} sku_id - [Go: string] SKU identifier (required).
 * @property {number} unit_price - [Go: float64] Unit price of the item (non-negative).
 */
/**
 * Recraw event payload. Mutually exclusive with other payloads.
 * @typedef {object} apiIngestzStreamRelevanceFashionEventReqPayloadDataElementRecraw
 * @property {string} model_id - [Go: string] Model identifier (required).
 * @property {string} model_version - [Go: string] Model version string.
 * @property {string} payload - [Go: string] Raw recommendation payload (required).
 * @property {string} rec_id - [Go: string] Recommendation identifier (required).
 */
/**
 * Recshow event payload. Mutually exclusive with other payloads.
 * @typedef {object} apiIngestzStreamRelevanceFashionEventReqPayloadDataElementRecshow
 * @property {string} model_id - [Go: string] Model identifier.
 * @property {string} model_version - [Go: string] Model version string.
 * @property {string} payload - [Go: string] Displayed recommendation payload (required).
 * @property {string} rec_id - [Go: string] Recommendation identifier (required).
 */
/**
 * RemoveFromCart event payload. Mutually exclusive with other payloads.
 * @typedef {object} apiIngestzStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart
 * @property {number} price - [Go: float64] Price of the removed SKU (non-negative).
 * @property {string} sku_id - [Go: string] SKU identifier (required).
 */
/**
 * Search event payload. Mutually exclusive with other payloads.
 * @typedef {object} apiIngestzStreamRelevanceFashionEventReqPayloadDataElementSearch
 * @property {string} text - [Go: string] Search query text (required).
 */
/**
 * apiIngestzStreamRelevanceFashionEvent Response
 * @typedef {object} apiIngestzStreamRelevanceFashionEventResp
 * @property {apiIngestzStreamRelevanceFashionEventRespPayload} payload
 */
/**
 * apiIngestzStreamRelevanceFashionEvent respPayload
 * @typedef {object} apiIngestzStreamRelevanceFashionEventRespPayload
 * @property {number} count - [Go: int] Number of ingested telemetry events.
 */
/**
 * apiPipezGet params
 * @typedef {object} apiPipezGetParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} id - [Go: string] Pipeline id.
 */
/**
 * apiPipezGet Request
 * @typedef {object} apiPipezGetReq
 * @property {apiPipezGetParams} params
 */
/**
 * apiPipezGet Response
 * @typedef {object} apiPipezGetResp
 * @property {apiPipezGetRespPayload} payload
 */
/**
 * apiPipezGet respPayload
 * @typedef {object} apiPipezGetRespPayload
 * @property {apiPipezGetRespPayloadPipeline} pipeline
 */
/**
 * @typedef {object} apiPipezGetRespPayloadPipeline
 * @property {string} concurrent_id - [Go: string] Key identifying runs that cannot overlap.
 * @property {string} dataset - [Go: string] Dataset identifier.
 * @property {string} id - [Go: string] Pipeline id.
 * @property {string} name - [Go: string] Pipeline name.
 * @property {string} solution_domain - [Go: solutiondomain.SolutionDomain] Solution domain of the pipeline.
 * @property {Array<apiPipezGetRespPayloadPipelineStatesElement>} states - Pipeline states, one per status change.
 */
/**
 * @typedef {object} apiPipezGetRespPayloadPipelineStatesElement
 * @property {string} created_at - [Go: string] State creation time.
 * @property {Record<apiPipezGetRespPayloadPipelineStatesElementParamsKey, apiPipezGetRespPayloadPipelineStatesElementParamsValue>} params - Params of the run at this state.
 * @property {string} status - [Go: string] State status.
 */
/**
 * [Go: string]
 * @typedef {string} apiPipezGetRespPayloadPipelineStatesElementParamsKey
 */
/**
 * [Go: any]
 * @typedef {any} apiPipezGetRespPayloadPipelineStatesElementParamsValue
 */
/**
 * apiPipezList params
 * @typedef {object} apiPipezListParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiPipezList query
 * @typedef {object} apiPipezListQuery
 * @property {string} cursor - [Go: string] Cursor to fetch the next page.
 * @property {number} limit - [Go: int] Maximum number of results.
 * @property {string} name - [Go: string] Filter by pipeline name.
 * @property {string} solution_domain - [Go: solutiondomain.SolutionDomain] Filter by solution domain.
 * @property {string} status - [Go: string] Filter by pipeline status.
 */
/**
 * apiPipezList Request
 * @typedef {object} apiPipezListReq
 * @property {apiPipezListParams} params
 * @property {apiPipezListQuery} query
 */
/**
 * apiPipezList Response
 * @typedef {object} apiPipezListResp
 * @property {apiPipezListRespPayload} payload
 */
/**
 * apiPipezList respPayload
 * @typedef {object} apiPipezListRespPayload
 * @property {string} cursor - [Go: string] Cursor for the next page.
 * @property {Array<apiPipezListRespPayloadPipelinesElement>} pipelines - List of pipelines.
 */
/**
 * @typedef {object} apiPipezListRespPayloadPipelinesElement
 * @property {string} concurrent_id - [Go: string] Key identifying runs that cannot overlap.
 * @property {string} dataset - [Go: string] Dataset identifier.
 * @property {string} id - [Go: string] Pipeline id.
 * @property {string} name - [Go: string] Pipeline name.
 * @property {string} solution_domain - [Go: solutiondomain.SolutionDomain] Solution domain of the pipeline.
 * @property {Array<apiPipezListRespPayloadPipelinesElementStatesElement>} states - Pipeline states, one per status change.
 */
/**
 * @typedef {object} apiPipezListRespPayloadPipelinesElementStatesElement
 * @property {string} created_at - [Go: string] State creation time.
 * @property {Record<apiPipezListRespPayloadPipelinesElementStatesElementParamsKey, apiPipezListRespPayloadPipelinesElementStatesElementParamsValue>} params - Params of the run at this state.
 * @property {string} status - [Go: string] State status.
 */
/**
 * [Go: string]
 * @typedef {string} apiPipezListRespPayloadPipelinesElementStatesElementParamsKey
 */
/**
 * [Go: any]
 * @typedef {any} apiPipezListRespPayloadPipelinesElementStatesElementParamsValue
 */
/**
 * apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMain params
 * @typedef {object} apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMain Request
 * @typedef {object} apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainReq
 * @property {apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainParams} params
 */
/**
 * apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMain Response
 * @typedef {object} apiPipezSchedulerActivateRelevanceFashionRelevanceFashionMainResp
 */
/**
 * apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMain params
 * @typedef {object} apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMain Request
 * @typedef {object} apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq
 * @property {apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainParams} params
 */
/**
 * apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMain Response
 * @typedef {object} apiPipezSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp
 */
/**
 * apiPipezSchedulerList params
 * @typedef {object} apiPipezSchedulerListParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiPipezSchedulerList Request
 * @typedef {object} apiPipezSchedulerListReq
 * @property {apiPipezSchedulerListParams} params
 */
/**
 * apiPipezSchedulerList Response
 * @typedef {object} apiPipezSchedulerListResp
 * @property {apiPipezSchedulerListRespPayload} payload
 */
/**
 * apiPipezSchedulerList respPayload
 * @typedef {object} apiPipezSchedulerListRespPayload
 * @property {Array<apiPipezSchedulerListRespPayloadSchedulersElement>} schedulers - Schedulers configured for the dataset.
 */
/**
 * @typedef {object} apiPipezSchedulerListRespPayloadSchedulersElement
 * @property {boolean} active - [Go: bool] Whether the scheduler is active.
 * @property {string} dataset - [Go: string] Dataset identifier.
 * @property {Record<apiPipezSchedulerListRespPayloadSchedulersElementParamsKey, apiPipezSchedulerListRespPayloadSchedulersElementParamsValue>} params - Parameters configured for the scheduler.
 * @property {string} pipename - [Go: string] Pipeline name.
 * @property {string} solution_domain - [Go: solutiondomain.SolutionDomain] Solution domain of the pipeline.
 */
/**
 * [Go: string]
 * @typedef {string} apiPipezSchedulerListRespPayloadSchedulersElementParamsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiPipezSchedulerListRespPayloadSchedulersElementParamsValue
 */
/**
 * apiPipezStartRelevanceFashionRelevanceFashionBatchIngest params
 * @typedef {object} apiPipezStartRelevanceFashionRelevanceFashionBatchIngestParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiPipezStartRelevanceFashionRelevanceFashionBatchIngest Request
 * @typedef {object} apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReq
 * @property {apiPipezStartRelevanceFashionRelevanceFashionBatchIngestParams} params
 * @property {apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReqPayload} payload
 */
/**
 * apiPipezStartRelevanceFashionRelevanceFashionBatchIngest reqPayload
 * @typedef {object} apiPipezStartRelevanceFashionRelevanceFashionBatchIngestReqPayload
 * @property {string} ingest_id - [Go: string] Batch ingestion id.
 * @property {string} table - [Go: laketbnamez.TableName] Table that received the batch.
 */
/**
 * apiPipezStartRelevanceFashionRelevanceFashionBatchIngest Response
 * @typedef {object} apiPipezStartRelevanceFashionRelevanceFashionBatchIngestResp
 * @property {apiPipezStartRelevanceFashionRelevanceFashionBatchIngestRespPayload} payload
 */
/**
 * apiPipezStartRelevanceFashionRelevanceFashionBatchIngest respPayload
 * @typedef {object} apiPipezStartRelevanceFashionRelevanceFashionBatchIngestRespPayload
 * @property {string} id - [Go: string] Pipeline run identifier.
 */
/**
 * apiPipezStartRelevanceFashionRelevanceFashionMain params
 * @typedef {object} apiPipezStartRelevanceFashionRelevanceFashionMainParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiPipezStartRelevanceFashionRelevanceFashionMain Request
 * @typedef {object} apiPipezStartRelevanceFashionRelevanceFashionMainReq
 * @property {apiPipezStartRelevanceFashionRelevanceFashionMainParams} params
 */
/**
 * apiPipezStartRelevanceFashionRelevanceFashionMain Response
 * @typedef {object} apiPipezStartRelevanceFashionRelevanceFashionMainResp
 * @property {apiPipezStartRelevanceFashionRelevanceFashionMainRespPayload} payload
 */
/**
 * apiPipezStartRelevanceFashionRelevanceFashionMain respPayload
 * @typedef {object} apiPipezStartRelevanceFashionRelevanceFashionMainRespPayload
 * @property {string} id - [Go: string] Pipeline run identifier.
 */
/**
 * apiSampleFraction params
 * @typedef {object} apiSampleFractionParams
 * @property {number} denominator - [Go: float64] Fraction Denominator
 * @property {number} numerator - [Go: float64] Fraction Numerator
 */
/**
 * apiSampleFraction query
 * @typedef {object} apiSampleFractionQuery
 * @property {number} precision - [Go: int] Fraction max precision
 * @property {apiSampleFractionQuerySmsg} smsg
 */
/**
 * @typedef {object} apiSampleFractionQuerySmsg
 * @property {string} message - [Go: string] message string
 */
/**
 * apiSampleFraction Request
 * @typedef {object} apiSampleFractionReq
 * @property {apiSampleFractionParams} params
 * @property {apiSampleFractionQuery} query
 * @property {apiSampleFractionReqHeaders} headers
 * @property {apiSampleFractionReqPayload} payload
 */
/**
 * apiSampleFraction reqHeaders
 * @typedef {object} apiSampleFractionReqHeaders
 * @property {string} x_i6_trace_id - [Go: string] Sample of Trace Id
 */
/**
 * apiSampleFraction reqPayload
 * @typedef {object} apiSampleFractionReqPayload
 * @property {Array<apiSampleFractionReqPayloadMessagesElement>} messages
 * @property {string} reason - [Go: string] Sample reason of this fraction
 */
/**
 * message
 * @typedef {object} apiSampleFractionReqPayloadMessagesElement
 * @property {string} message - [Go: string] message string
 */
/**
 * apiSampleFraction Response
 * @typedef {object} apiSampleFractionResp
 * @property {apiSampleFractionRespHeaders} headers
 * @property {apiSampleFractionRespPayload} payload
 */
/**
 * apiSampleFraction respHeaders
 * @typedef {object} apiSampleFractionRespHeaders
 * @property {apiSampleFractionRespHeadersXI6Smsg} x_i6_smsg
 * @property {string} x_i6_trace_message - [Go: string] Sample of any trace message
 */
/**
 * @typedef {object} apiSampleFractionRespHeadersXI6Smsg
 * @property {string} message - [Go: string] message string
 */
/**
 * apiSampleFraction respPayload
 * @typedef {object} apiSampleFractionRespPayload
 * @property {string} display - [Go: string] Human Fraction Representation
 * @property {Array<apiSampleFractionRespPayloadMessagesElement>} messages - Output Messages
 * @property {string} result - [Go: string] Fraction Result
 */
/**
 * [Go: string]
 * @typedef {string} apiSampleFractionRespPayloadMessagesElement
 */
/**
 * apiTfzModelMetadata params
 * @typedef {object} apiTfzModelMetadataParams
 * @property {string} model_name - [Go: string] Model name.
 * @property {string} version - [Go: string] Model version.
 */
/**
 * apiTfzModelMetadata Request
 * @typedef {object} apiTfzModelMetadataReq
 * @property {apiTfzModelMetadataParams} params
 */
/**
 * apiTfzModelMetadata Response
 * @typedef {object} apiTfzModelMetadataResp
 * @property {apiTfzModelMetadataRespPayload} payload
 */
/**
 * apiTfzModelMetadata respPayload
 * @typedef {object} apiTfzModelMetadataRespPayload
 * @property {Array<apiTfzModelMetadataRespPayloadInputsElement>} inputs - Model input tensors.
 * @property {Array<apiTfzModelMetadataRespPayloadOutputsElement>} outputs - Model output tensors.
 */
/**
 * TensorDetail describes an input or output tensor of a model.
 * @typedef {object} apiTfzModelMetadataRespPayloadInputsElement
 * @property {string} dtype - [Go: string] Tensor data type.
 * @property {number} index - [Go: int] Tensor index.
 * @property {string} name - [Go: string] Tensor name.
 * @property {Array<apiTfzModelMetadataRespPayloadInputsElementShapeElement>} shape - Tensor dimensions.
 */
/**
 * [Go: int]
 * @typedef {number} apiTfzModelMetadataRespPayloadInputsElementShapeElement
 */
/**
 * TensorDetail describes an input or output tensor of a model.
 * @typedef {object} apiTfzModelMetadataRespPayloadOutputsElement
 * @property {string} dtype - [Go: string] Tensor data type.
 * @property {number} index - [Go: int] Tensor index.
 * @property {string} name - [Go: string] Tensor name.
 * @property {Array<apiTfzModelMetadataRespPayloadOutputsElementShapeElement>} shape - Tensor dimensions.
 */
/**
 * [Go: int]
 * @typedef {number} apiTfzModelMetadataRespPayloadOutputsElementShapeElement
 */
/**
 * apiTfzModelPredict params
 * @typedef {object} apiTfzModelPredictParams
 * @property {string} dataset - [Go: string] Dataset identifier.
 * @property {string} model_name - [Go: string] Model name.
 * @property {string} version - [Go: string] Model version.
 */
/**
 * apiTfzModelPredict Request
 * @typedef {object} apiTfzModelPredictReq
 * @property {apiTfzModelPredictParams} params
 * @property {apiTfzModelPredictReqPayload} payload
 */
/**
 * apiTfzModelPredict reqPayload
 * @typedef {object} apiTfzModelPredictReqPayload
 * @property {string} inputs - [Go: string] Model inputs.
 * @property {Record<apiTfzModelPredictReqPayloadModelPartitionsKey, apiTfzModelPredictReqPayloadModelPartitionsValue>} model_partitions - Model partition key/value pairs.
 */
/**
 * [Go: string]
 * @typedef {string} apiTfzModelPredictReqPayloadModelPartitionsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiTfzModelPredictReqPayloadModelPartitionsValue
 */
/**
 * apiTfzModelPredict Response
 * @typedef {object} apiTfzModelPredictResp
 * @property {apiTfzModelPredictRespPayload} payload
 */
/**
 * apiTfzModelPredict respPayload
 * @typedef {object} apiTfzModelPredictRespPayload
 * @property {string} outputs - [Go: string] Model outputs.
 */
/**
 * apiUserAuthDeviceCode Request
 * @typedef {object} apiUserAuthDeviceCodeReq
 * @property {apiUserAuthDeviceCodeReqPayload} payload
 */
/**
 * apiUserAuthDeviceCode reqPayload
 * @typedef {object} apiUserAuthDeviceCodeReqPayload
 * @property {string} app - [Go: string] CLI client identifier requesting device authorization.
 */
/**
 * apiUserAuthDeviceCode Response
 * @typedef {object} apiUserAuthDeviceCodeResp
 * @property {apiUserAuthDeviceCodeRespPayload} payload
 */
/**
 * apiUserAuthDeviceCode respPayload
 * @typedef {object} apiUserAuthDeviceCodeRespPayload
 * @property {string} device_code - [Go: string] High-entropy internal device verification code for polling.
 * @property {number} expires_in_sec - [Go: int64] Lifetime of device and user codes in seconds.
 * @property {number} interval_sec - [Go: int] Minimum polling interval in seconds.
 * @property {string} user_code - [Go: string] Human-friendly verification code displayed to the user.
 * @property {string} verification_uri - [Go: string] Base browser verification URL.
 * @property {string} verification_uri_complete - [Go: string] Pre-filled browser verification URL including the user_code.
 */
/**
 * apiUserAuthDeviceToken Request
 * @typedef {object} apiUserAuthDeviceTokenReq
 * @property {apiUserAuthDeviceTokenReqPayload} payload
 */
/**
 * apiUserAuthDeviceToken reqPayload
 * @typedef {object} apiUserAuthDeviceTokenReqPayload
 * @property {string} device_code - [Go: string] Secret device code returned by /auth/device/code.
 */
/**
 * apiUserAuthDeviceToken Response
 * @typedef {object} apiUserAuthDeviceTokenResp
 * @property {apiUserAuthDeviceTokenRespPayload} payload
 */
/**
 * apiUserAuthDeviceToken respPayload
 * @typedef {object} apiUserAuthDeviceTokenRespPayload
 * @property {number} expires_at - [Go: int64] Access token expiration epoch millis.
 * @property {number} refresh_token_expires_at - [Go: int64] User refresh token expiration epoch millis (30 days).
 * @property {string} status - [Go: string] Status of the device code: pending | authorized | denied | expired.
 * @property {string} user_access_token - [Go: string] Signed user access token JWT (when authorized).
 * @property {string} user_id - [Go: string] Authenticated user UUID.
 * @property {string} user_refresh_token - [Go: string] Opaque user refresh token session (when authorized).
 */
/**
 * apiUserAuthExchange Request
 * @typedef {object} apiUserAuthExchangeReq
 * @property {apiUserAuthExchangeReqPayload} payload
 */
/**
 * apiUserAuthExchange reqPayload
 * @typedef {object} apiUserAuthExchangeReqPayload
 * @property {string} code - [Go: string] Authorization code issued by OAuth identity provider callback.
 * @property {string} code_verifier - [Go: string] PKCE code_verifier corresponding to the original code_challenge.
 * @property {string} ext - [Go: string] Optional extension parameter.
 */
/**
 * apiUserAuthExchange Response
 * @typedef {object} apiUserAuthExchangeResp
 * @property {apiUserAuthExchangeRespPayload} payload
 */
/**
 * apiUserAuthExchange respPayload
 * @typedef {object} apiUserAuthExchangeRespPayload
 * @property {number} expires_at - [Go: int64] Access token expiration epoch millis.
 * @property {number} refresh_token_expires_at - [Go: int64] User refresh token expiration epoch millis.
 * @property {string} user_access_token - [Go: string] Signed user access token JWT.
 * @property {string} user_id - [Go: string] Authenticated user UUID.
 * @property {string} user_refresh_token - [Go: string] Opaque user refresh token with new secret.
 */
/**
 * apiUserAuthGoogle Request
 * @typedef {object} apiUserAuthGoogleReq
 * @property {apiUserAuthGoogleReqPayload} payload
 */
/**
 * apiUserAuthGoogle reqPayload
 * @typedef {object} apiUserAuthGoogleReqPayload
 * @property {string} app - [Go: string] Optional client application identifier.
 * @property {string} code_challenge - [Go: string] PKCE code_challenge for authorization flow.
 * @property {string} id_token - [Go: string] Google OpenID Connect ID token credential string.
 */
/**
 * apiUserAuthGoogle Response
 * @typedef {object} apiUserAuthGoogleResp
 * @property {apiUserAuthGoogleRespPayload} payload
 */
/**
 * apiUserAuthGoogle respPayload
 * @typedef {object} apiUserAuthGoogleRespPayload
 * @property {string} code - [Go: string] Authorization code to be exchanged for tokens.
 */
/**
 * apiUserAuthLogout Request
 * @typedef {object} apiUserAuthLogoutReq
 * @property {apiUserAuthLogoutReqPayload} payload
 */
/**
 * apiUserAuthLogout reqPayload
 * @typedef {object} apiUserAuthLogoutReqPayload
 * @property {string} refresh_token - [Go: string] Human user refresh token to revoke.
 */
/**
 * apiUserAuthLogout Response
 * @typedef {object} apiUserAuthLogoutResp
 * @property {apiUserAuthLogoutRespPayload} payload
 */
/**
 * apiUserAuthLogout respPayload
 * @typedef {object} apiUserAuthLogoutRespPayload
 * @property {boolean} success - [Go: bool] Confirmation flag that refresh token was successfully revoked.
 */
/**
 * apiUserAuthMe Request
 * @typedef {object} apiUserAuthMeReq
 * @property {apiUserAuthMeReqHeaders} headers
 */
/**
 * apiUserAuthMe reqHeaders
 * @typedef {object} apiUserAuthMeReqHeaders
 * @property {string} authorization - [Go: string] User Bearer JWT access token.
 */
/**
 * apiUserAuthMe Response
 * @typedef {object} apiUserAuthMeResp
 * @property {apiUserAuthMeRespPayload} payload
 */
/**
 * apiUserAuthMe respPayload
 * @typedef {object} apiUserAuthMeRespPayload
 * @property {number} created_at - [Go: int64] Account creation timestamp in epoch milliseconds.
 * @property {string} email_redacted - [Go: string] Redacted email address for display.
 * @property {Array<apiUserAuthMeRespPayloadProvidersElement>} providers - List of linked identity providers.
 * @property {string} user_id - [Go: string] User unique identifier.
 */
/**
 * [Go: string]
 * @typedef {string} apiUserAuthMeRespPayloadProvidersElement
 */
/**
 * apiUserAuthPasswordReset Request
 * @typedef {object} apiUserAuthPasswordResetReq
 * @property {apiUserAuthPasswordResetReqPayload} payload
 */
/**
 * apiUserAuthPasswordReset reqPayload
 * @typedef {object} apiUserAuthPasswordResetReqPayload
 * @property {string} email - [Go: string] Account email address requesting password reset.
 */
/**
 * apiUserAuthPasswordReset Response
 * @typedef {object} apiUserAuthPasswordResetResp
 * @property {apiUserAuthPasswordResetRespPayload} payload
 */
/**
 * apiUserAuthPasswordReset respPayload
 * @typedef {object} apiUserAuthPasswordResetRespPayload
 * @property {string} email - [Go: string] Target account email address.
 * @property {string} status - [Go: string] Status of password reset request: password_reset_email_sent.
 */
/**
 * apiUserAuthPasswordSignin Request
 * @typedef {object} apiUserAuthPasswordSigninReq
 * @property {apiUserAuthPasswordSigninReqPayload} payload
 */
/**
 * apiUserAuthPasswordSignin reqPayload
 * @typedef {object} apiUserAuthPasswordSigninReqPayload
 * @property {string} app - [Go: string] Optional client application identifier.
 * @property {string} code_challenge - [Go: string] PKCE code_challenge for authorization flow.
 * @property {string} email - [Go: string] Account email address.
 * @property {string} password - [Go: string] Account plaintext password.
 */
/**
 * apiUserAuthPasswordSignin Response
 * @typedef {object} apiUserAuthPasswordSigninResp
 * @property {apiUserAuthPasswordSigninRespPayload} payload
 */
/**
 * apiUserAuthPasswordSignin respPayload
 * @typedef {object} apiUserAuthPasswordSigninRespPayload
 * @property {string} code - [Go: string] Authorization code to be exchanged for tokens.
 */
/**
 * apiUserAuthPasswordSignup Request
 * @typedef {object} apiUserAuthPasswordSignupReq
 * @property {apiUserAuthPasswordSignupReqPayload} payload
 */
/**
 * apiUserAuthPasswordSignup reqPayload
 * @typedef {object} apiUserAuthPasswordSignupReqPayload
 * @property {string} app - [Go: string] Optional client application identifier.
 * @property {string} code_challenge - [Go: string] Optional PKCE code_challenge.
 * @property {string} email - [Go: string] Desired account email address.
 * @property {string} password - [Go: string] Desired account plaintext password.
 */
/**
 * apiUserAuthPasswordSignup Response
 * @typedef {object} apiUserAuthPasswordSignupResp
 * @property {apiUserAuthPasswordSignupRespPayload} payload
 */
/**
 * apiUserAuthPasswordSignup respPayload
 * @typedef {object} apiUserAuthPasswordSignupRespPayload
 * @property {string} email - [Go: string] Target account email address.
 * @property {string} status - [Go: string] Status of user registration: verification_email_sent.
 */
/**
 * apiUserAuthRefresh Request
 * @typedef {object} apiUserAuthRefreshReq
 * @property {apiUserAuthRefreshReqPayload} payload
 */
/**
 * apiUserAuthRefresh reqPayload
 * @typedef {object} apiUserAuthRefreshReqPayload
 * @property {string} refresh_token - [Go: string] Opaque user refresh token in format <jti>.<secret>.
 */
/**
 * apiUserAuthRefresh Response
 * @typedef {object} apiUserAuthRefreshResp
 * @property {apiUserAuthRefreshRespPayload} payload
 */
/**
 * apiUserAuthRefresh respPayload
 * @typedef {object} apiUserAuthRefreshRespPayload
 * @property {number} expires_at - [Go: int64] Access token expiration epoch millis (1 hour).
 * @property {number} refresh_token_expires_at - [Go: int64] User refresh token expiration epoch millis (30 days).
 * @property {string} user_access_token - [Go: string] Fresh signed user access token JWT.
 * @property {string} user_id - [Go: string] Authenticated user UUID.
 * @property {string} user_refresh_token - [Go: string] Rotated opaque user refresh token with new secret.
 */
/**
 * apiUserConfSettings Response
 * @typedef {object} apiUserConfSettingsResp
 * @property {apiUserConfSettingsRespPayload} payload
 */
/**
 * apiUserConfSettings respPayload
 * @typedef {object} apiUserConfSettingsRespPayload
 * @property {number} dataset_access_token_ttl_seconds - [Go: int64] Time-to-live for dataset access tokens in seconds.
 * @property {number} device_code_ttl_seconds - [Go: int64] Time-to-live for RFC 8628 device codes in seconds.
 * @property {number} refresh_token_max_idle_seconds - [Go: int64] Maximum idle duration for refresh tokens in seconds before expiration.
 * @property {number} signed_request_max_ttl_seconds - [Go: int64] Maximum allowed future expiration for Ed25519 request signatures in seconds.
 * @property {number} user_access_token_ttl_seconds - [Go: int64] Time-to-live for human user access tokens in seconds.
 */
/**
 * apiUserDatasetTokenAccessAttenuate Request
 * @typedef {object} apiUserDatasetTokenAccessAttenuateReq
 * @property {apiUserDatasetTokenAccessAttenuateReqHeaders} headers
 * @property {apiUserDatasetTokenAccessAttenuateReqPayload} payload
 */
/**
 * apiUserDatasetTokenAccessAttenuate reqHeaders
 * @typedef {object} apiUserDatasetTokenAccessAttenuateReqHeaders
 * @property {string} authorization - [Go: string] Parent Bearer dataset access token.
 */
/**
 * apiUserDatasetTokenAccessAttenuate reqPayload
 * @typedef {object} apiUserDatasetTokenAccessAttenuateReqPayload
 * @property {number} exp_seconds - [Go: int64] Requested lifetime in seconds (capped at parent exp).
 * @property {Record<apiUserDatasetTokenAccessAttenuateReqPayloadNewlabelsKey, apiUserDatasetTokenAccessAttenuateReqPayloadNewlabelsValue>} newlabels - Additional restrictive label constraints.
 * @property {Grant} subgrants - [Go: grants.Grant] Reduced uint8 grant bitmask.
 * @property {string} subsolution - [Go: solution.Solution] Narrowed solution domain.
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenAccessAttenuateReqPayloadNewlabelsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenAccessAttenuateReqPayloadNewlabelsValue
 */
/**
 * apiUserDatasetTokenAccessAttenuate Response
 * @typedef {object} apiUserDatasetTokenAccessAttenuateResp
 * @property {apiUserDatasetTokenAccessAttenuateRespPayload} payload
 */
/**
 * apiUserDatasetTokenAccessAttenuate respPayload
 * @typedef {object} apiUserDatasetTokenAccessAttenuateRespPayload
 * @property {string} access_token - [Go: string] Attenuated Base64URL dataset access token.
 * @property {string} dataset - [Go: lakedsz.Dataset] Target dataset ID.
 * @property {number} expires_at - [Go: int64] Expiration epoch milliseconds.
 * @property {Grant} grants - [Go: grants.Grant] Effective uint8 grant bitmask.
 * @property {Record<apiUserDatasetTokenAccessAttenuateRespPayloadLabelsKey, apiUserDatasetTokenAccessAttenuateRespPayloadLabelsValue>} labels - Effective metadata labels.
 * @property {string} solution - [Go: solution.Solution] Effective solution domain.
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenAccessAttenuateRespPayloadLabelsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenAccessAttenuateRespPayloadLabelsValue
 */
/**
 * apiUserDatasetTokenAccessCreate params
 * @typedef {object} apiUserDatasetTokenAccessCreateParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Target dataset ID.
 */
/**
 * apiUserDatasetTokenAccessCreate Request
 * @typedef {object} apiUserDatasetTokenAccessCreateReq
 * @property {apiUserDatasetTokenAccessCreateParams} params
 * @property {apiUserDatasetTokenAccessCreateReqHeaders} headers
 * @property {apiUserDatasetTokenAccessCreateReqPayload} payload
 */
/**
 * apiUserDatasetTokenAccessCreate reqHeaders
 * @typedef {object} apiUserDatasetTokenAccessCreateReqHeaders
 * @property {string} authorization - [Go: string] User Bearer JWT access token.
 */
/**
 * apiUserDatasetTokenAccessCreate reqPayload
 * @typedef {object} apiUserDatasetTokenAccessCreateReqPayload
 * @property {string} client_pub_key - [Go: string] Base64URL client public key for PoP binding (empty for unbound bearer).
 * @property {number} exp_seconds - [Go: int64] Requested lifetime in seconds.
 * @property {Grant} grants - [Go: grants.Grant] Compact uint8 grant bitmask.
 * @property {Record<apiUserDatasetTokenAccessCreateReqPayloadLabelsKey, apiUserDatasetTokenAccessCreateReqPayloadLabelsValue>} labels - Contextual metadata labels.
 * @property {string} solution - [Go: solution.Solution] Target solution domain restriction (empty for all).
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenAccessCreateReqPayloadLabelsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenAccessCreateReqPayloadLabelsValue
 */
/**
 * apiUserDatasetTokenAccessCreate Response
 * @typedef {object} apiUserDatasetTokenAccessCreateResp
 * @property {apiUserDatasetTokenAccessCreateRespPayload} payload
 */
/**
 * apiUserDatasetTokenAccessCreate respPayload
 * @typedef {object} apiUserDatasetTokenAccessCreateRespPayload
 * @property {string} access_token - [Go: string] Binary-packed Base64URL dataset access token.
 * @property {string} dataset - [Go: lakedsz.Dataset] Target dataset ID.
 * @property {number} expires_at - [Go: int64] Expiration epoch milliseconds.
 * @property {Grant} grants - [Go: grants.Grant] Effective uint8 grant bitmask.
 * @property {Record<apiUserDatasetTokenAccessCreateRespPayloadLabelsKey, apiUserDatasetTokenAccessCreateRespPayloadLabelsValue>} labels - Contextual metadata labels.
 * @property {string} solution - [Go: solution.Solution] Solution domain restriction.
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenAccessCreateRespPayloadLabelsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenAccessCreateRespPayloadLabelsValue
 */
/**
 * apiUserDatasetTokenRefreshCreate params
 * @typedef {object} apiUserDatasetTokenRefreshCreateParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Target dataset ID.
 */
/**
 * apiUserDatasetTokenRefreshCreate Request
 * @typedef {object} apiUserDatasetTokenRefreshCreateReq
 * @property {apiUserDatasetTokenRefreshCreateParams} params
 * @property {apiUserDatasetTokenRefreshCreateReqHeaders} headers
 * @property {apiUserDatasetTokenRefreshCreateReqPayload} payload
 */
/**
 * apiUserDatasetTokenRefreshCreate reqHeaders
 * @typedef {object} apiUserDatasetTokenRefreshCreateReqHeaders
 * @property {string} authorization - [Go: string] User Bearer JWT access token.
 */
/**
 * apiUserDatasetTokenRefreshCreate reqPayload
 * @typedef {object} apiUserDatasetTokenRefreshCreateReqPayload
 * @property {string} annotation - [Go: string] Optional description for token management.
 * @property {number} exp_seconds - [Go: int64] Requested expiration duration in seconds.
 * @property {Grant} grants - [Go: grants.Grant] Grants bitmask.
 * @property {Record<apiUserDatasetTokenRefreshCreateReqPayloadLabelsKey, apiUserDatasetTokenRefreshCreateReqPayloadLabelsValue>} labels - Metadata labels.
 * @property {string} solution - [Go: solution.Solution] Solution domain restriction.
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenRefreshCreateReqPayloadLabelsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenRefreshCreateReqPayloadLabelsValue
 */
/**
 * apiUserDatasetTokenRefreshCreate Response
 * @typedef {object} apiUserDatasetTokenRefreshCreateResp
 * @property {apiUserDatasetTokenRefreshCreateRespPayload} payload
 */
/**
 * apiUserDatasetTokenRefreshCreate respPayload
 * @typedef {object} apiUserDatasetTokenRefreshCreateRespPayload
 * @property {string} annotation - [Go: string] Description note.
 * @property {string} dataset - [Go: lakedsz.Dataset] Target dataset ID.
 * @property {number} expires_at - [Go: int64] Expiration epoch milliseconds.
 * @property {Grant} grants - [Go: grants.Grant] Granted permissions.
 * @property {string} jti - [Go: string] Token JTI public identifier.
 * @property {Record<apiUserDatasetTokenRefreshCreateRespPayloadLabelsKey, apiUserDatasetTokenRefreshCreateRespPayloadLabelsValue>} labels - Metadata labels.
 * @property {string} priv_key - [Go: string] Base64URL-encoded Ed25519 private key (returned once only).
 * @property {string} solution - [Go: solution.Solution] Solution domain restriction.
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenRefreshCreateRespPayloadLabelsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenRefreshCreateRespPayloadLabelsValue
 */
/**
 * apiUserDatasetTokenRefreshDelete params
 * @typedef {object} apiUserDatasetTokenRefreshDeleteParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Target dataset ID.
 * @property {string} jti - [Go: string] Token JTI (public key identifier) to revoke.
 */
/**
 * apiUserDatasetTokenRefreshDelete Request
 * @typedef {object} apiUserDatasetTokenRefreshDeleteReq
 * @property {apiUserDatasetTokenRefreshDeleteParams} params
 * @property {apiUserDatasetTokenRefreshDeleteReqHeaders} headers
 */
/**
 * apiUserDatasetTokenRefreshDelete reqHeaders
 * @typedef {object} apiUserDatasetTokenRefreshDeleteReqHeaders
 * @property {string} authorization - [Go: string] User Bearer JWT access token.
 */
/**
 * apiUserDatasetTokenRefreshDelete Response
 * @typedef {object} apiUserDatasetTokenRefreshDeleteResp
 */
/**
 * apiUserDatasetTokenRefreshList params
 * @typedef {object} apiUserDatasetTokenRefreshListParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Target dataset ID.
 */
/**
 * apiUserDatasetTokenRefreshList Request
 * @typedef {object} apiUserDatasetTokenRefreshListReq
 * @property {apiUserDatasetTokenRefreshListParams} params
 * @property {apiUserDatasetTokenRefreshListReqHeaders} headers
 */
/**
 * apiUserDatasetTokenRefreshList reqHeaders
 * @typedef {object} apiUserDatasetTokenRefreshListReqHeaders
 * @property {string} authorization - [Go: string] User Bearer JWT access token.
 */
/**
 * apiUserDatasetTokenRefreshList Response
 * @typedef {object} apiUserDatasetTokenRefreshListResp
 * @property {apiUserDatasetTokenRefreshListRespPayload} payload
 */
/**
 * apiUserDatasetTokenRefreshList respPayload
 * @typedef {object} apiUserDatasetTokenRefreshListRespPayload
 * @property {Array<apiUserDatasetTokenRefreshListRespPayloadTokensElement>} tokens - List of refresh token records.
 */
/**
 * @typedef {object} apiUserDatasetTokenRefreshListRespPayloadTokensElement
 * @property {string} annotation - [Go: string] Description note.
 * @property {number} created_at - [Go: int64] Creation timestamp in millis.
 * @property {string} created_by - [Go: string] User ID who created the token.
 * @property {string} dataset - [Go: lakedsz.Dataset] Target dataset ID.
 * @property {number} expires_at - [Go: int64] Expiration timestamp in millis.
 * @property {Grant} grants - [Go: grants.Grant] Grants bitmask.
 * @property {string} jti - [Go: string] Token JTI.
 * @property {Record<apiUserDatasetTokenRefreshListRespPayloadTokensElementLabelsKey, apiUserDatasetTokenRefreshListRespPayloadTokensElementLabelsValue>} labels - Metadata labels.
 * @property {number} last_used_at - [Go: int64] Epoch milliseconds when token was last refreshed (0 = never used).
 * @property {boolean} revoked - [Go: bool] Revocation status flag.
 * @property {string} solution - [Go: solution.Solution] Solution domain restriction.
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenRefreshListRespPayloadTokensElementLabelsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenRefreshListRespPayloadTokensElementLabelsValue
 */
/**
 * apiUserDatasetTokenRefresh Request
 * @typedef {object} apiUserDatasetTokenRefreshReq
 * @property {apiUserDatasetTokenRefreshReqHeaders} headers
 * @property {apiUserDatasetTokenRefreshReqPayload} payload
 */
/**
 * apiUserDatasetTokenRefresh reqHeaders
 * @typedef {object} apiUserDatasetTokenRefreshReqHeaders
 * @property {string} x_i6_signature - [Go: string] Standalone 121-byte RefreshAssertion Ed25519 signature.
 */
/**
 * apiUserDatasetTokenRefresh reqPayload
 * @typedef {object} apiUserDatasetTokenRefreshReqPayload
 * @property {string} dataset - [Go: lakedsz.Dataset] Target dataset ID.
 * @property {number} exp_seconds - [Go: int64] Requested lifetime in seconds.
 * @property {Record<apiUserDatasetTokenRefreshReqPayloadNewlabelsKey, apiUserDatasetTokenRefreshReqPayloadNewlabelsValue>} newlabels - Additional restrictive label constraints.
 * @property {Grant} subgrants - [Go: grants.Grant] Optional reduced grant bitmask.
 * @property {string} subsolution - [Go: solution.Solution] Optional sub-solution restriction.
 * @property {boolean} unbound - [Go: bool] If true, mints an unbound bearer token usable with Authorization: Bearer.
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenRefreshReqPayloadNewlabelsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenRefreshReqPayloadNewlabelsValue
 */
/**
 * apiUserDatasetTokenRefresh Response
 * @typedef {object} apiUserDatasetTokenRefreshResp
 * @property {apiUserDatasetTokenRefreshRespPayload} payload
 */
/**
 * apiUserDatasetTokenRefresh respPayload
 * @typedef {object} apiUserDatasetTokenRefreshRespPayload
 * @property {string} access_token - [Go: string] Binary-packed Base64URL dataset access token.
 * @property {string} dataset - [Go: lakedsz.Dataset] Target dataset ID.
 * @property {number} expires_at - [Go: int64] Expiration epoch milliseconds.
 * @property {Grant} grants - [Go: grants.Grant] Effective uint8 grant bitmask.
 * @property {Record<apiUserDatasetTokenRefreshRespPayloadLabelsKey, apiUserDatasetTokenRefreshRespPayloadLabelsValue>} labels - Effective metadata labels.
 * @property {string} solution - [Go: solution.Solution] Effective solution domain.
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenRefreshRespPayloadLabelsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiUserDatasetTokenRefreshRespPayloadLabelsValue
 */
/**
 * apiUserTokenCheck Request
 * @typedef {object} apiUserTokenCheckReq
 * @property {apiUserTokenCheckReqHeaders} headers
 * @property {apiUserTokenCheckReqPayload} payload
 */
/**
 * apiUserTokenCheck reqHeaders
 * @typedef {object} apiUserTokenCheckReqHeaders
 * @property {string} authorization - [Go: string] User Bearer JWT access token or dataset token.
 * @property {string} x_i6_signature - [Go: string] Standalone 121-byte RefreshAssertion Ed25519 signature.
 */
/**
 * apiUserTokenCheck reqPayload
 * @typedef {object} apiUserTokenCheckReqPayload
 * @property {string} body - [Go: string] Target request body.
 * @property {string} method - [Go: string] Target HTTP method.
 * @property {string} path - [Go: string] Target URL path.
 * @property {string} query - [Go: string] Target URL query string.
 * @property {string} signature - [Go: string] Request signature (envelope + token) in payload mode.
 * @property {string} token - [Go: string] Bearer token in payload mode (User JWT or Dataset Access Token).
 */
/**
 * apiUserTokenCheck Response
 * @typedef {object} apiUserTokenCheckResp
 * @property {apiUserTokenCheckRespPayload} payload
 */
/**
 * apiUserTokenCheck respPayload
 * @typedef {object} apiUserTokenCheckRespPayload
 * @property {apiUserTokenCheckRespPayloadDiagnostics} diagnostics - Detailed diagnostic breakdown and server-computed values.
 * @property {string} error_code - [Go: string] Standard error code if invalid.
 * @property {string} summary - [Go: string] High-level summary of verification status.
 * @property {string} token_kind - [Go: string] Detected credential type: request_signature, user_jwt, or dataset_access_token.
 * @property {boolean} valid - [Go: bool] Indicates whether credential was mathematically verified.
 */
/**
 * Detailed diagnostic breakdown and server-computed values.
 * @typedef {object} apiUserTokenCheckRespPayloadDiagnostics
 * @property {string} audience - [Go: string] Audience client app extracted from User JWT.
 * @property {apiUserTokenCheckRespPayloadDiagnosticsBreakdown} breakdown - Component fields of canonical string.
 * @property {string} client_pub_key_hex - [Go: string] Client Ed25519 public key in lowercase hex.
 * @property {apiUserTokenCheckRespPayloadDiagnosticsCryptoCheck} crypto_check - Cryptographic signature verification results.
 * @property {string} dataset - [Go: string] Dataset ID from dataset access token.
 * @property {apiUserTokenCheckRespPayloadDiagnosticsEmbeddedToken} embedded_token - Embedded dataset access token details.
 * @property {apiUserTokenCheckRespPayloadDiagnosticsEnvelope} envelope - Envelope metadata.
 * @property {number} expires_at - [Go: int64] Expiration timestamp.
 * @property {number} grants - [Go: uint8] Permission bitmask.
 * @property {string} hint - [Go: string] Actionable troubleshooting guidance.
 * @property {boolean} is_expired - [Go: bool] Reports whether credential has expired.
 * @property {string} mode - [Go: string] Dataset token mode: unbound_bearer or sender_constrained.
 * @property {string} server_canonical_string - [Go: string] Server-computed canonical string for signatures.
 * @property {number} solutions - [Go: uint8] Solutions bitmask.
 * @property {number} time_remaining_seconds - [Go: int64] Seconds remaining until expiration.
 * @property {string} user_id - [Go: string] User ID extracted from User JWT.
 */
/**
 * Component fields of canonical string.
 * @typedef {object} apiUserTokenCheckRespPayloadDiagnosticsBreakdown
 * @property {string} body_sha256 - [Go: string] SHA-256 digest of request body.
 * @property {string} canonical_query - [Go: string] Canonical sorted query string.
 * @property {number} exp - [Go: uint64] Expiration timestamp in epoch seconds.
 * @property {string} method - [Go: string] HTTP method.
 * @property {string} nonce - [Go: string] Nonce in lowercase hex.
 * @property {string} path - [Go: string] Normalized URL path.
 * @property {string} token_sha256 - [Go: string] SHA-256 digest of access token.
 * @property {boolean} unsigned_body - [Go: bool] Reports whether unsigned body flag was enabled.
 */
/**
 * Cryptographic signature verification results.
 * @typedef {object} apiUserTokenCheckRespPayloadDiagnosticsCryptoCheck
 * @property {boolean} match - [Go: bool] Reports whether Ed25519 verification succeeded.
 * @property {string} verified_against_pubkey - [Go: string] Client public key used to verify signature.
 */
/**
 * Embedded dataset access token details.
 * @typedef {object} apiUserTokenCheckRespPayloadDiagnosticsEmbeddedToken
 * @property {string} client_pub_key_hex - [Go: string] Client Ed25519 public key in lowercase hex.
 * @property {string} dataset - [Go: string] Target dataset ID.
 * @property {number} expires_at - [Go: int64] Expiration in epoch milliseconds.
 * @property {number} grants - [Go: uint8] Permission bitmask.
 * @property {number} solutions - [Go: uint8] Solutions bitmask.
 */
/**
 * Envelope metadata.
 * @typedef {object} apiUserTokenCheckRespPayloadDiagnosticsEnvelope
 * @property {number} exp - [Go: uint64] Expiration epoch seconds.
 * @property {boolean} is_expired - [Go: bool] Reports whether envelope has expired.
 * @property {boolean} is_time_windowed - [Go: bool] Reports whether time-windowed replay mode is active.
 * @property {string} nonce_hex - [Go: string] Nonce in lowercase hex.
 * @property {number} time_remaining_seconds - [Go: int64] Seconds remaining until expiration.
 * @property {number} token_type - [Go: uint8] Wire token type identifier.
 */
/**
 * @typedef {object} dszFileStat
 * @property {string} url - missing summary
 * @property {string} content_type - missing summary
 * @property {string} md5 - missing summary
 * @property {string} size - missing summary
 * @property {string} etag - missing summary
 * @property {dszTime} created_at - missing summary
 * @property {dszTime} updated_at - missing summary
 */
/**
 * Missing Summary
 * @typedef {string} dszTime
 */
/**
 * sdkFuncProductRelevanceFashionDashAttachedRevenue input
 * @typedef {object} sdkFuncProductRelevanceFashionDashAttachedRevenueInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {sdkFuncProductRelevanceFashionDashAttachedRevenueInputParams} params - Query params.
 */
/**
 * Query params.
 * @typedef {object} sdkFuncProductRelevanceFashionDashAttachedRevenueInputParams
 * @property {string} max_year_month - [Go: string] Last year-month of period (e.g. 2026-11).
 * @property {string} min_year_month - [Go: string] First year-month of period (e.g. 2026-07).
 */
/**
 * sdkFuncProductRelevanceFashionDashAttachedRevenue output
 * @typedef {object} sdkFuncProductRelevanceFashionDashAttachedRevenueOutput
 * @property {sdkFuncProductRelevanceFashionDashAttachedRevenueOutputResults} results - Query results.
 */
/**
 * Query results.
 * @typedef {object} sdkFuncProductRelevanceFashionDashAttachedRevenueOutputResults
 * @property {Array<sdkFuncProductRelevanceFashionDashAttachedRevenueOutputResultsRowsElement>} rows - Result rows.
 */
/**
 * @typedef {object} sdkFuncProductRelevanceFashionDashAttachedRevenueOutputResultsRowsElement
 * @property {number} attached_purchases - [Go: float64] Number of purchases attached to recommendations.
 * @property {number} attached_revenue - [Go: float64] Revenue attached to recommendations.
 * @property {number} attached_skus - [Go: float64] Number of distinct SKUs attached to recommendations.
 * @property {number} avg_ticket - [Go: float64] Average ticket value for attached purchases.
 */
/**
 * sdkFuncProductRelevanceFashionDashAttachedRevenue partitions
 * @typedef {object} sdkFuncProductRelevanceFashionDashAttachedRevenuePartitions
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * sdkFuncProductRelevanceFashionDashAttachedRevenue Request
 * @typedef {object} sdkFuncProductRelevanceFashionDashAttachedRevenueReq
 * @property {sdkFuncProductRelevanceFashionDashAttachedRevenueInput} input
 * @property {sdkFuncProductRelevanceFashionDashAttachedRevenuePartitions} partitions
 */
/**
 * sdkFuncProductRelevanceFashionDashAttachedRevenue Response
 * @typedef {object} sdkFuncProductRelevanceFashionDashAttachedRevenueResp
 * @property {sdkFuncProductRelevanceFashionDashAttachedRevenueOutput} output
 */
/**
 * sdkFuncProductRelevanceFashionDashCoverage input
 * @typedef {object} sdkFuncProductRelevanceFashionDashCoverageInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {sdkFuncProductRelevanceFashionDashCoverageInputParams} params - Query params.
 */
/**
 * Query params.
 * @typedef {object} sdkFuncProductRelevanceFashionDashCoverageInputParams
 * @property {string} max_year_month - [Go: string] Last year-month of period (e.g. 2026-11).
 * @property {string} min_year_month - [Go: string] First year-month of period (e.g. 2026-07).
 */
/**
 * sdkFuncProductRelevanceFashionDashCoverage output
 * @typedef {object} sdkFuncProductRelevanceFashionDashCoverageOutput
 * @property {sdkFuncProductRelevanceFashionDashCoverageOutputResults} results - Query results.
 */
/**
 * Query results.
 * @typedef {object} sdkFuncProductRelevanceFashionDashCoverageOutputResults
 * @property {Array<sdkFuncProductRelevanceFashionDashCoverageOutputResultsRowsElement>} rows - Result rows.
 */
/**
 * @typedef {object} sdkFuncProductRelevanceFashionDashCoverageOutputResultsRowsElement
 * @property {number} bottom_90_coverage - [Go: float64] Bottom 90 coverage percentage.
 * @property {number} long_tail_coverage - [Go: float64] Long-tail coverage percentage.
 * @property {number} recomendation_coverage - [Go: float64] Catalog recommendation coverage percentage.
 * @property {number} recommendable_items - [Go: float64] Recommendable items count.
 * @property {number} recommended_items - [Go: float64] Recommended items count.
 * @property {number} top_1_coverage - [Go: float64] Top 1 coverage percentage.
 * @property {number} top_1_to_5_coverage - [Go: float64] Top 1 to 5 coverage percentage.
 * @property {number} top_5_to_10_coverage - [Go: float64] Top 5 to 10 coverage percentage.
 */
/**
 * sdkFuncProductRelevanceFashionDashCoverage partitions
 * @typedef {object} sdkFuncProductRelevanceFashionDashCoveragePartitions
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * sdkFuncProductRelevanceFashionDashCoverage Request
 * @typedef {object} sdkFuncProductRelevanceFashionDashCoverageReq
 * @property {sdkFuncProductRelevanceFashionDashCoverageInput} input
 * @property {sdkFuncProductRelevanceFashionDashCoveragePartitions} partitions
 */
/**
 * sdkFuncProductRelevanceFashionDashCoverage Response
 * @typedef {object} sdkFuncProductRelevanceFashionDashCoverageResp
 * @property {sdkFuncProductRelevanceFashionDashCoverageOutput} output
 */
/**
 * sdkFuncProductRelevanceFashionDashDisplayMetricsStatus input
 * @typedef {object} sdkFuncProductRelevanceFashionDashDisplayMetricsStatusInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {sdkFuncProductRelevanceFashionDashDisplayMetricsStatusInputParams} params - Query params.
 */
/**
 * Query params.
 * @typedef {object} sdkFuncProductRelevanceFashionDashDisplayMetricsStatusInputParams
 * @property {string} max_year_month - [Go: string] Last year-month of period (e.g. 2026-11).
 * @property {string} min_year_month - [Go: string] First year-month of period (e.g. 2026-07).
 */
/**
 * sdkFuncProductRelevanceFashionDashDisplayMetricsStatus output
 * @typedef {object} sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutput
 * @property {sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutputResults} results - Query results.
 */
/**
 * Query results.
 * @typedef {object} sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutputResults
 * @property {Array<sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutputResultsRowsElement>} rows - Result rows.
 */
/**
 * @typedef {object} sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutputResultsRowsElement
 * @property {number} cart_adds - [Go: float64] Number of cart adds.
 * @property {number} clicks - [Go: float64] Number of clicks.
 * @property {number} conversion_rate - [Go: float64] Conversion rate.
 * @property {number} ctr - [Go: float64] Click-through rate.
 * @property {string} last_display_activity - [Go: string] ISO-8601 timestamp of last display activity.
 * @property {number} purchases - [Go: float64] Number of purchases.
 * @property {number} rec_raws - [Go: float64] Number of raw recommendations.
 * @property {number} rec_shows - [Go: float64] Number of recommendations shown.
 * @property {number} revenue - [Go: float64] Total revenue generated.
 * @property {string} src_display_id - [Go: string] Source display identifier.
 * @property {number} unique_sessions - [Go: float64] Unique sessions count.
 * @property {number} uplift - [Go: float64] Performance uplift value.
 * @property {string} uplift_color - [Go: string] Status indicator color for uplift.
 */
/**
 * sdkFuncProductRelevanceFashionDashDisplayMetricsStatus partitions
 * @typedef {object} sdkFuncProductRelevanceFashionDashDisplayMetricsStatusPartitions
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * sdkFuncProductRelevanceFashionDashDisplayMetricsStatus Request
 * @typedef {object} sdkFuncProductRelevanceFashionDashDisplayMetricsStatusReq
 * @property {sdkFuncProductRelevanceFashionDashDisplayMetricsStatusInput} input
 * @property {sdkFuncProductRelevanceFashionDashDisplayMetricsStatusPartitions} partitions
 */
/**
 * sdkFuncProductRelevanceFashionDashDisplayMetricsStatus Response
 * @typedef {object} sdkFuncProductRelevanceFashionDashDisplayMetricsStatusResp
 * @property {sdkFuncProductRelevanceFashionDashDisplayMetricsStatusOutput} output
 */
/**
 * sdkFuncProductRelevanceFashionDashFunnel input
 * @typedef {object} sdkFuncProductRelevanceFashionDashFunnelInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {sdkFuncProductRelevanceFashionDashFunnelInputParams} params - Query params.
 */
/**
 * Query params.
 * @typedef {object} sdkFuncProductRelevanceFashionDashFunnelInputParams
 * @property {string} max_year_month - [Go: string] Last year-month of period (e.g. 2026-11).
 * @property {string} min_year_month - [Go: string] First year-month of period (e.g. 2026-07).
 */
/**
 * sdkFuncProductRelevanceFashionDashFunnel output
 * @typedef {object} sdkFuncProductRelevanceFashionDashFunnelOutput
 * @property {sdkFuncProductRelevanceFashionDashFunnelOutputResults} results - Query results.
 */
/**
 * Query results.
 * @typedef {object} sdkFuncProductRelevanceFashionDashFunnelOutputResults
 * @property {Array<sdkFuncProductRelevanceFashionDashFunnelOutputResultsRowsElement>} rows - Result rows.
 */
/**
 * @typedef {object} sdkFuncProductRelevanceFashionDashFunnelOutputResultsRowsElement
 * @property {string} event_type - [Go: string] Event type name.
 * @property {string} from_rec - [Go: string] Whether event originated from recommendation.
 * @property {string} qt_events - [Go: string] Event count.
 */
/**
 * sdkFuncProductRelevanceFashionDashFunnel partitions
 * @typedef {object} sdkFuncProductRelevanceFashionDashFunnelPartitions
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * sdkFuncProductRelevanceFashionDashFunnel Request
 * @typedef {object} sdkFuncProductRelevanceFashionDashFunnelReq
 * @property {sdkFuncProductRelevanceFashionDashFunnelInput} input
 * @property {sdkFuncProductRelevanceFashionDashFunnelPartitions} partitions
 */
/**
 * sdkFuncProductRelevanceFashionDashFunnel Response
 * @typedef {object} sdkFuncProductRelevanceFashionDashFunnelResp
 * @property {sdkFuncProductRelevanceFashionDashFunnelOutput} output
 */
/**
 * sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategory input
 * @typedef {object} sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryInputParams} params - Query params.
 */
/**
 * Query params.
 * @typedef {object} sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryInputParams
 * @property {string} max_year_month - [Go: string] Last year-month of period (e.g. 2026-11).
 * @property {string} min_year_month - [Go: string] First year-month of period (e.g. 2026-07).
 */
/**
 * sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategory output
 * @typedef {object} sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput
 * @property {sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResults} results - Query results.
 */
/**
 * Query results.
 * @typedef {object} sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResults
 * @property {Array<sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResultsRowsElement>} rows - Result rows.
 */
/**
 * @typedef {object} sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResultsRowsElement
 * @property {number} cart_adds - [Go: float64] Number of cart adds.
 * @property {number} clicks - [Go: float64] Number of clicks.
 * @property {number} conversion_rate - [Go: float64] Conversion rate.
 * @property {number} participation - [Go: float64] Participation rate.
 * @property {number} purchases - [Go: float64] Number of purchases.
 * @property {number} recomendations - [Go: float64] Number of recommendations.
 * @property {number} revenue - [Go: float64] Total revenue generated.
 * @property {string} showcase_category - [Go: string] Showcase category name.
 */
/**
 * sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategory partitions
 * @typedef {object} sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryPartitions
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategory Request
 * @typedef {object} sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq
 * @property {sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryInput} input
 * @property {sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryPartitions} partitions
 */
/**
 * sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategory Response
 * @typedef {object} sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryResp
 * @property {sdkFuncProductRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput} output
 */
/**
 * sdkFuncProductRelevanceFashionDashImpactedMetricsBySku input
 * @typedef {object} sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuInputParams} params - Query params.
 */
/**
 * Query params.
 * @typedef {object} sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuInputParams
 * @property {string} max_year_month - [Go: string] Last year-month of period (e.g. 2026-11).
 * @property {string} min_year_month - [Go: string] First year-month of period (e.g. 2026-07).
 */
/**
 * sdkFuncProductRelevanceFashionDashImpactedMetricsBySku output
 * @typedef {object} sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutput
 * @property {sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutputResults} results - Query results.
 */
/**
 * Query results.
 * @typedef {object} sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutputResults
 * @property {Array<sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutputResultsRowsElement>} rows - Result rows.
 */
/**
 * @typedef {object} sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutputResultsRowsElement
 * @property {number} cart_adds - [Go: float64] Number of cart adds.
 * @property {number} clicks - [Go: float64] Number of clicks.
 * @property {number} conversion_rate - [Go: float64] Conversion rate.
 * @property {string} description - [Go: string] SKU description.
 * @property {number} engagement_rate - [Go: float64] Engagement rate.
 * @property {number} participation - [Go: float64] Participation rate.
 * @property {number} purchases - [Go: float64] Number of purchases.
 * @property {number} recomendations - [Go: float64] Number of recommendations.
 * @property {number} revenue - [Go: float64] Total revenue generated.
 * @property {string} showcase_category - [Go: string] Showcase category name.
 * @property {string} sku_id - [Go: string] SKU identifier.
 */
/**
 * sdkFuncProductRelevanceFashionDashImpactedMetricsBySku partitions
 * @typedef {object} sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuPartitions
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * sdkFuncProductRelevanceFashionDashImpactedMetricsBySku Request
 * @typedef {object} sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuReq
 * @property {sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuInput} input
 * @property {sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuPartitions} partitions
 */
/**
 * sdkFuncProductRelevanceFashionDashImpactedMetricsBySku Response
 * @typedef {object} sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuResp
 * @property {sdkFuncProductRelevanceFashionDashImpactedMetricsBySkuOutput} output
 */
/**
 * sdkFuncProductRelevanceFashionDashListShowcaseCategories input
 * @typedef {object} sdkFuncProductRelevanceFashionDashListShowcaseCategoriesInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * sdkFuncProductRelevanceFashionDashListShowcaseCategories output
 * @typedef {object} sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutput
 * @property {sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutputResults} results - Query results.
 */
/**
 * Query results.
 * @typedef {object} sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutputResults
 * @property {Array<sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutputResultsRowsElement>} rows - Result rows.
 */
/**
 * @typedef {object} sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutputResultsRowsElement
 * @property {string} showcase_category - [Go: string] Showcase category name.
 */
/**
 * sdkFuncProductRelevanceFashionDashListShowcaseCategories partitions
 * @typedef {object} sdkFuncProductRelevanceFashionDashListShowcaseCategoriesPartitions
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * sdkFuncProductRelevanceFashionDashListShowcaseCategories Request
 * @typedef {object} sdkFuncProductRelevanceFashionDashListShowcaseCategoriesReq
 * @property {sdkFuncProductRelevanceFashionDashListShowcaseCategoriesInput} input
 * @property {sdkFuncProductRelevanceFashionDashListShowcaseCategoriesPartitions} partitions
 */
/**
 * sdkFuncProductRelevanceFashionDashListShowcaseCategories Response
 * @typedef {object} sdkFuncProductRelevanceFashionDashListShowcaseCategoriesResp
 * @property {sdkFuncProductRelevanceFashionDashListShowcaseCategoriesOutput} output
 */
/**
 * sdkFuncProductRelevanceFashionFbt input
 * @typedef {object} sdkFuncProductRelevanceFashionFbtInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} session_id - [Go: string] Session identifier.
 * @property {Array<sdkFuncProductRelevanceFashionFbtInputSkusElement>} skus - SKUs to find matches for.
 * @property {string} user_id - [Go: string] User identifier.
 */
/**
 * @typedef {object} sdkFuncProductRelevanceFashionFbtInputSkusElement
 * @property {string} sku_id - [Go: string] SKU identifier.
 */
/**
 * sdkFuncProductRelevanceFashionFbt output
 * @typedef {object} sdkFuncProductRelevanceFashionFbtOutput
 * @property {Array<sdkFuncProductRelevanceFashionFbtOutputResultsElement>} results - Inference results.
 */
/**
 * @typedef {object} sdkFuncProductRelevanceFashionFbtOutputResultsElement
 * @property {number} rating - [Go: float64] Result rating.
 * @property {Array<sdkFuncProductRelevanceFashionFbtOutputResultsElementSkusElement>} skus - Matching SKUs.
 */
/**
 * @typedef {object} sdkFuncProductRelevanceFashionFbtOutputResultsElementSkusElement
 * @property {string} sku_id - [Go: string] SKU identifier.
 */
/**
 * One recommended sku to show, as picked by selectResults
 * @typedef {object} sdkFuncProductRelevanceFashionFbtOutputResultsElementSkusElementEnriched
 * @property {string} sku_id - Id of the sku. Required; the only field sent to i6 (in the recshow event)
 * @property {number} rating - Model rating, higher is more relevant. The default selectResults sets the rating of the result the sku was picked from
 * @property {*} enriched - Optional: any data your selectResults attaches to the sku (e.g. name, price, image). Returned to you as is, never sent to i6. The default selectResults does not set it
 */
/**
 * sdkFuncProductRelevanceFashionFbt partitions
 * @typedef {object} sdkFuncProductRelevanceFashionFbtPartitions
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * sdkFuncProductRelevanceFashionFbt Request
 * @typedef {object} sdkFuncProductRelevanceFashionFbtReq
 * @property {sdkFuncProductRelevanceFashionFbtInput} input
 * @property {sdkFuncProductRelevanceFashionFbtPartitions} partitions
 */
/**
 * sdkFuncProductRelevanceFashionFbt Response
 * @typedef {object} sdkFuncProductRelevanceFashionFbtResp
 * @property {sdkFuncProductRelevanceFashionFbtOutput} output
 */
/**
 * sdkFuncProductRelevanceFashionFbt Selected: the skus to show, as returned by selectResults
 * @typedef {object} sdkFuncProductRelevanceFashionFbtSelected
 * @property {Array<sdkFuncProductRelevanceFashionFbtOutputResultsElementSkusElementEnriched>} results - Skus to show, in the order selectResults returned them
 */
import "./typedefs.js";
/**
 * @fileoverview Token management client for i6 SDK.
 * Manages storage, retrieval, exchange, and silent renewal of authentication (user) and authorization (dataset) tokens.
 */
export type Services = import("../services/services.js").Services;
export type UserToken = {
    /**
     * - Signed EdDSA user access token JWT.
     */
    user_access_token: string;
    /**
     * - Opaque user refresh token used for session extension.
     */
    user_refresh_token: string;
    /**
     * - Authenticated user unique identifier UUID.
     */
    user_id: string;
    /**
     * - Access token expiration timestamp in epoch milliseconds.
     */
    expires_at: number;
    /**
     * - Refresh token expiration timestamp in epoch milliseconds.
     */
    refresh_token_expires_at?: number;
};
export type CheckoutRedeemResult = UserToken & {
    dataset: string;
};
export type DatasetToken = {
    /**
     * - Binary packed and signed dataset access token string.
     */
    access_token: string;
    /**
     * - Target dataset ID.
     */
    dataset: string;
    /**
     * - Solution domain restriction.
     */
    solution?: string;
    /**
     * - Compact uint8 grant bitmask held over dataset.
     */
    grants: number;
    /**
     * - Access token expiration timestamp in epoch milliseconds.
     */
    expires_at: number;
    /**
     * - Contextual metadata labels.
     */
    labels?: Record<string, string>;
};
/**
 * Client for managing authentication tokens, local storage persistence, token exchanges,
 * automatic user session renewal, and dataset access token derivation.
 */
declare class Tokens {
    /**
     * @private
     * @type {Services}
     */
    _services;
    /**
     * In-flight user refresh promise to prevent duplicate refresh calls during concurrent operations.
     * @private
     * @type {Promise<UserToken|null>|null}
     */
    _refreshPromise;
    /**
     * In-flight dataset token request promises by dataset ID to deduplicate concurrent requests.
     * @private
     * @type {Map<string, Promise<DatasetToken|null>>}
     */
    _datasetTokenPromises;
    /**
     * Constructs a Tokens client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Retrieves the base URL for the i6userz authentication service from SDK configuration.
     * Resolution precedence:
     * 1. `config.servUrls["userz"]`
     * 2. `config.userzUrl`
     * 3. `config.servUrls?.["decsuite"]`
     * 4. Empty string fallback
     * @private
     * @returns {string} The base URL for userz.
     */
    private _getUserzUrl;
    /**
     * Resolves the storage adapter for token persistence.
     * Checks SDK configuration for a custom storage adapter or factory function,
     * falling back to the browser's global `localStorage`.
     * @private
     * @returns {import("../index.js").I6Storage|null} The active storage adapter or null if unavailable.
     */
    private _getStorage;
    /**
     * Checks whether the given user access token is expired or will expire within the given skew window.
     *
     * @param {UserToken|null} [token] - The token object to inspect. If omitted, inspects stored token.
     * @param {number} [skewSeconds=30] - Safety margin in seconds before actual expiration timestamp.
     * @returns {boolean} True if the access token is missing, expired, or expiring within skewSeconds.
     */
    isAccessTokenExpired(token?: UserToken | null, skewSeconds?: number): boolean;
    /**
     * Checks whether the user refresh token is expired.
     *
     * @param {UserToken|null} [token] - The token object to inspect. If omitted, inspects stored token.
     * @returns {boolean} True if the refresh token is missing or its expiration timestamp has elapsed.
     */
    isRefreshTokenExpired(token?: UserToken | null): boolean;
    /**
     * Retrieves the stored user token credentials from storage.
     *
     * @param {boolean} [refreshed] - Optional flag indicating whether to return
     *   a freshly refreshed token.
     * @returns {UserToken|null} The stored user token object containing access and
     *   refresh tokens, or null if no valid session exists in storage.
     */
    getUserToken(refreshed?: boolean): UserToken | null;
    /**
     * Stores user token credentials in storage under `'i6_user_user_token'`.
     *
     * @param {UserToken} token - The user token credentials to store.
     * @returns {void}
     */
    setUserToken(token: UserToken): void;
    /**
     * Retrieves the current user access token directly from storage without expiration checks or refresh attempts.
     * Use {@link Tokens#getValidAccessToken} when fresh/valid credentials are required.
     *
     * @returns {string|undefined} The signed EdDSA user access token JWT,
     *   or undefined if no user is authenticated.
     */
    getAccessToken(): string | undefined;
    /**
     * Clears stored user token credentials from storage.
     * @returns {void}
     */
    clearUserToken(): void;
    /**
     * Exchanges an authorization code and PKCE code verifier for user token credentials
     * via `POST /api/userz/auth/exchange`, and persists them in localStorage.
     * Automatically clears any existing dataset tokens before storing new session credentials.
     *
     * @param {string} code - The authorization code returned by i6userz auth.
     * @param {string} codeVerifier - The PKCE code verifier matching the login challenge.
     * @returns {Promise<UserToken>} The exchanged user token credentials.
     * @throws {Error} If the token exchange request fails or the server returns an error status.
     */
    exchange(code: string, codeVerifier: string): Promise<UserToken>;
    /**
     * Redeems a checkout artifact ticket via `POST /api/decsuite/auth/checkoutredeem`,
     * persists the resulting user token credentials in localStorage (without dataset),
     * and returns the user token credentials along with the target dataset ID.
     * Automatically clears any existing dataset tokens before storing new session credentials.
     *
     * @param {string} checkoutCode - The encrypted checkout ticket issued by checkoutcallback.
     * @returns {Promise<CheckoutRedeemResult>} The redeemed user token credentials and dataset ID.
     * @throws {Error} If the redemption request fails or the server returns an error status.
     */
    redeemCheckout(checkoutCode: string): Promise<CheckoutRedeemResult>;
    /**
     * Refreshes the user access token using the stored user refresh token via `POST /api/userz/refresh-user`.
     * Enforces token family rotation by storing the newly rotated refresh token and fresh access token.
     * If session renewal is revoked or family reuse is detected, wipes the stored user session.
     * Concurrent refresh calls are deduplicated using an in-flight promise cache.
     *
     * @returns {Promise<UserToken|null>} The newly refreshed user token credentials or null if renewal failed.
     */
    refresh(): Promise<UserToken | null>;
    /**
     * Revokes the active user session server-side via `POST /api/userz/auth/logout`.
     * Sends the stored `user_refresh_token` to revoke the entire session token family in userzsession.
     * Clears local tokens regardless of server response to guarantee client session cleanup.
     *
     * @returns {Promise<boolean>} True if revocation completed and tokens were cleared.
     */
    logout(): Promise<boolean>;
    /**
     * Retrieves a guaranteed-valid user access token JWT string.
     *
     * If the stored access token is still valid (not expired within `skewSeconds`), it is returned immediately.
     * If the access token is expired or close to expiring, an automatic silent refresh is performed
     * using the user refresh token.
     * If the user is unauthenticated or the refresh token has expired/been revoked, returns null.
     *
     * @param {number} [skewSeconds=30] - Safety margin in seconds before expiration.
     * @returns {Promise<string|null>} The valid user access token JWT, or null if unauthenticated or session expired.
     */
    getValidAccessToken(skewSeconds?: number): Promise<string | null>;
    /**
     * Retrieves the full map of cached dataset access tokens from storage.
     *
     * @returns {Record<string, DatasetToken>} A dictionary of cached dataset tokens keyed by dataset ID.
     */
    getAllDatasetTokens(): Record<string, DatasetToken>;
    /**
     * Retrieves the cached dataset access token object for a specific dataset from storage.
     *
     * @param {string} dataset - Target dataset ID.
     * @returns {DatasetToken|null} The cached dataset token object, or null if not found.
     */
    getDatasetToken(dataset: string): DatasetToken | null;
    /**
     * Stores a dataset access token credentials object in storage under the given dataset ID.
     *
     * @param {string} dataset - Target dataset ID.
     * @param {DatasetToken} token - The dataset access token credentials to cache.
     * @returns {void}
     */
    setDatasetToken(dataset: string, token: DatasetToken): void;
    /**
     * Clears all cached dataset access tokens from storage.
     * @returns {void}
     */
    clearDatasetTokens(): void;
    /**
     * Checks whether the given dataset access token is expired or will expire within the given skew window.
     *
     * @param {DatasetToken|null} [token] - The dataset token object to inspect.
     * @param {number} [skewSeconds=30] - Safety margin in seconds before expiration.
     * @returns {boolean} True if the token is missing, expired, or expiring within skewSeconds.
     */
    isDatasetTokenExpired(token?: DatasetToken | null, skewSeconds?: number): boolean;
    /**
     * Retrieves a guaranteed-valid dataset access token string for the target dataset.
     *
     * 1. Checks localStorage for a cached dataset token for `dataset`. If present and valid
     *    (not expiring within `skewSeconds`), returns its `access_token` immediately.
     * 2. If expired or not yet cached, retrieves a valid user access token via {@link Tokens#getValidAccessToken}.
     *    If unauthenticated or user session cannot be renewed, returns null.
     * 3. Calls `POST /api/userz/dataset/access-token` on userz requesting all grants (`0x0F`),
     *    which the server clamps to the user's actual grants on that dataset.
     * 4. Caches the resulting {@link DatasetToken} in localStorage under `dataset` and returns the token string.
     * 5. Deduplicates concurrent requests for the same dataset so only a single network request is made.
     *
     * @param {string} dataset - Target dataset ID.
     * @param {number} [skewSeconds=30] - Safety margin in seconds before expiration.
     * @returns {Promise<string|null>} The active dataset access token string, or null if unauthorized/error.
     */
    getValidDatasetAccessToken(dataset: string, skewSeconds?: number): Promise<string | null>;
    /**
     * Clears all session credentials (both user and dataset tokens) from storage.
     * Effectively resets client authentication state.
     *
     * @returns {void}
     */
    clearTokens(): void;
}
export { Tokens };
/**
 * @fileoverview Ingest client for uploading files to the ingestion service.
 */
export type Services = import("../services/services.js").Services;
export type ServiceOptions = import("../invoker/invoker.js").ServiceOptions;
export type Partitions = Record<string, string>;
export type GetUrlParams = {
    /**
     * - Dataset name.
     */
    dataset: string;
    /**
     * - Inbox table name.
     */
    table: string;
    /**
     * - Values for the table partitions, except the ingest id one.
     */
    partitions: Partitions;
    /**
     * - Given to the ingestz-get-url API call.
     */
    serviceOptions?: ServiceOptions;
};
export type UploadProgress = {
    /**
     * - Bytes sent so far.
     */
    loaded: number;
    /**
     * - Total bytes to send (the file size when the browser can't tell).
     */
    total: number;
    /**
     * - Progress from 0 to 100.
     */
    percent: number;
};
export type UploadParams = {
    /**
     * - Dataset the file is ingested into.
     */
    dataset: string;
    /**
     * - Inbox table name.
     */
    table: string;
    /**
     * - Values for the table partitions, except the ingest id one.
     */
    partitions: Partitions;
    /**
     * - The single file to upload.
     */
    file: File;
    /**
     * - Called as the file is sent.
     */
    onProgress?: (progress: UploadProgress) => void;
    /**
     * - Aborts the upload; the promise then rejects with the signal's reason (an AbortError by default).
     */
    signal?: AbortSignal;
    /**
     * - Content-Type of the PUT. Defaults to the file's own type.
     */
    contentType?: string;
    /**
     * - Given to the ingestz-get-url API call (the PUT to the signed URL needs none).
     */
    serviceOptions?: ServiceOptions;
};
export type UploadResult = {
    /**
     * - Id the server assigned to this ingest.
     */
    ingestId: string;
};
/**
 * @typedef {import("../services/services.js").Services} Services
 * @typedef {import("../invoker/invoker.js").ServiceOptions} ServiceOptions
 */
/**
 * Key-value mapping representing dataset table partition values, except the ingest ID.
 * @typedef {Record<string, string>} Partitions
 */
/**
 * Parameters for requesting a signed upload URL from the ingest service.
 * @typedef {Object} GetUrlParams
 * @property {string} dataset - Dataset name.
 * @property {string} table - Inbox table name.
 * @property {Partitions} partitions - Values for the table partitions, except the ingest id one.
 * @property {ServiceOptions} [serviceOptions] - Given to the ingestz-get-url API call.
 */
/**
 * Progress of an upload in flight.
 * @typedef {Object} UploadProgress
 * @property {number} loaded - Bytes sent so far.
 * @property {number} total - Total bytes to send (the file size when the browser can't tell).
 * @property {number} percent - Progress from 0 to 100.
 */
/**
 * Parameters for uploading a single file to the ingest service.
 * @typedef {Object} UploadParams
 * @property {string} dataset - Dataset the file is ingested into.
 * @property {string} table - Inbox table name.
 * @property {Partitions} partitions - Values for the table partitions, except the ingest id one.
 * @property {File} file - The single file to upload.
 * @property {(progress: UploadProgress) => void} [onProgress] - Called as the file is sent.
 * @property {AbortSignal} [signal] - Aborts the upload; the promise then rejects with the signal's reason (an AbortError by default).
 * @property {string} [contentType] - Content-Type of the PUT. Defaults to the file's own type.
 * @property {ServiceOptions} [serviceOptions] - Given to the ingestz-get-url API call (the PUT to the signed URL needs none).
 */
/**
 * Result of a successful upload.
 * @typedef {Object} UploadResult
 * @property {string} ingestId - Id the server assigned to this ingest.
 */
/**
 * Client for handling file uploads to the ingest service.
 */
declare class Ingest {
    #private;
    /**
     * @private
     * @type {Services}
     */
    _services;
    /**
     * Constructs an Ingest client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Asks ingestz for a signed upload URL (ingestz-get-url API) and uploads a single file to it.
     * @param {UploadParams} params - Upload parameters.
     * @returns {Promise<UploadResult>} Resolves with the ingest id on a successful upload.
     */
    upload({ dataset, table, partitions, file, onProgress, signal, contentType, serviceOptions }: UploadParams): Promise<UploadResult>;
    /**
     * Gets one signed PUT URL from the ingestz-get-url API.
     * @private
     * @param {GetUrlParams} params - Parameters for requesting the upload URL.
     * @returns {Promise<{ingestId: string, url: string}>} The ingest id and the signed PUT URL.
     */
    private #getUrl;
    /**
     * Uploads a file to a signed PUT URL using XMLHttpRequest (fetch has no upload progress).
     * @private
     * @param {string} signedPutUrl - The signed URL to PUT the file to.
     * @param {File} file - The file to upload.
     * @param {Pick<UploadParams, "onProgress"|"signal"|"contentType">} opts
     * @returns {Promise<void>} Resolves on a successful upload, rejects on network or HTTP error or abort.
     */
    private #put;
}
export { Ingest };
/**
 * @fileoverview Service container managing SDK service instances and configuration.
 */
import { Invoker } from "../invoker/invoker.js";
import { Auth } from "../auth/auth.js";
import { Tokens } from "../tokens/tokens.js";
import { Ingest } from "../ingest/ingest.js";
import { Apis, SdkFuncs } from "../sdkapis/sdkapis.js";
import { Infer } from "../infer/infer.js";
import { Dash } from "../dash/dash.js";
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
    _auth: Auth | undefined;
    _tokens: Tokens | undefined;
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
     * Creates and returns an Invoker service instance.
     * @returns {Invoker} An instance of the Invoker client.
     */
    invoker(): Invoker;
    /**
     * Creates and returns an Auth service instance.
     * @returns {Auth} An instance of the Auth client.
     */
    auth(): Auth;
    /**
     * Creates and returns a Tokens service instance.
     * @returns {Tokens} An instance of the Tokens client.
     */
    tokens(): Tokens;
    /**
     * Creates and returns an Ingest service instance.
     * @returns {Ingest} An instance of the Ingest client.
     */
    ingest(): Ingest;
    /**
     * Creates and returns an Infer service instance.
     * @returns {Infer} An instance of the Infer client.
     */
    infer(): Infer;
    /**
     * Creates and returns a Dash service instance.
     * @returns {Dash} An instance of the Dash client.
     */
    dash(): Dash;
    /**
     * Creates and returns an Apis service instance.
     * @returns {Apis} An instance of the generated Apis client.
     */
    apis(): Apis;
    /**
    * Creates and returns a Funcs service instance.
    * @returns {SdkFuncs} An instance of the generated SdkFuncs client.
    */
    funcs(): SdkFuncs;
}
export { Services, Apis, SdkFuncs };
/**
 * @fileoverview Gzip compression utilities.
 */
/**
 * Compresses data (string, Uint8Array, or ArrayBuffer) using gzip.
 * @param {string|Uint8Array|ArrayBuffer} data - The data to compress.
 * @returns {Promise<Uint8Array>} The gzipped bytes.
 */
export declare function gzip(data: string | Uint8Array | ArrayBuffer): Promise<Uint8Array>;
/**
 * Decompresses gzipped bytes to a UTF-8 string.
 * @param {Uint8Array|ArrayBuffer} compressedBytes - The gzipped data.
 * @returns {Promise<string>} The decompressed string.
 */
export declare function gunzipString(compressedBytes: Uint8Array | ArrayBuffer): Promise<string>;
/**
 * Decompresses gzipped bytes and returns raw Uint8Array.
 * @param {Uint8Array|ArrayBuffer} compressedBytes - The gzipped data.
 * @returns {Promise<Uint8Array>} The decompressed bytes.
 */
export declare function gunzip(compressedBytes: Uint8Array | ArrayBuffer): Promise<Uint8Array>;
/**
 * Gzips a string and encodes it as a Base64 URL safe string.
 * @param {string} str - The string to compress and encode.
 * @returns {Promise<string>} The Base64 URL safe string.
 */
export declare function gzipStringToBase64Url(str: string): Promise<string>;
/**
 * Decodes a Base64 URL safe string and decompresses it as a UTF-8 string.
 * @param {string} b64Str - The Base64 URL safe string.
 * @returns {Promise<string>} The decompressed string.
 */
export declare function gunzipStringFromBase64Url(b64Str: string): Promise<string>;
/**
 * Gzips a given JSON object or array.
 * @param {any} obj - The JSON serializable object to compress.
 * @returns {Promise<Uint8Array>} The gzipped bytes.
 */
export declare function gzipJson(obj: any): Promise<Uint8Array>;
/**
 * Decompresses a gzipped byte array into a JSON object.
 * @param {Uint8Array|ArrayBuffer} compressedBytes - The gzipped data.
 * @returns {Promise<any>} The parsed JSON object.
 */
export declare function gunzipJson(compressedBytes: Uint8Array | ArrayBuffer): Promise<any>;
/**
 * Gzips a JSON object and encodes it as a Base64 URL safe string.
 * @param {any} obj - The JSON serializable object.
 * @returns {Promise<string>} The Base64 URL safe encoded string of the gzipped JSON.
 */
export declare function gzipJsonToBase64Url(obj: any): Promise<string>;
/**
 * Decodes a Base64 URL safe string, gunzips it, and parses it as JSON.
 * @param {string} b64Str - The Base64 URL safe string containing gzipped JSON.
 * @returns {Promise<any>} The parsed JSON object.
 */
export declare function gunzipJsonFromBase64Url(b64Str: string): Promise<any>;
/**
 * @fileoverview Debug logging of the SDK. Set `window.I6_SDK_DEBUG = true` to see it in the console.
 */
/**
 * @param {string} prefix - Printed first, followed by ":" (e.g. "infer").
 * @returns {(...args: *) => void} A logger that prints only when `window.I6_SDK_DEBUG` is true.
 */
declare const debugLogger: (prefix: string) => (...args: any) => void;
export { debugLogger };
/**
 * @fileoverview Versioned file store on the browser's origin private file system (OPFS).
 *
 * Layout under `i6/fs`:
 *   {name}/version.txt          the released (current) version, if any
 *   {name}/checkedat.txt        timestamp of the last check against remote
 *   {name}/v{version}/etag.txt  the etag the version was created for
 *   {name}/v{version}/blob.bin  the content (written by the caller, see `resolve`)
 *
 * Versions are ISO timestamps, so they sort in creation order.
 */
export type FileRef = {
    /**
     * - File name, a single OPFS directory name (e.g. "model").
     */
    name: string;
    /**
     * - Version id, an ISO timestamp (e.g. "2026-09-29T12:00:00.000Z").
     */
    version: string;
    /**
     * - Etag of the remote content this version was created for.
     */
    etag: string;
    /**
     * - Timestamp of the last check against remote.
     */
    checkedAt?: string;
};
/**
 * Versioned file store. Use the `fs` singleton.
 *
 * A file is created as a new unreleased version, filled, then released to become the
 * current one; releasing removes the older versions.
 */
declare class FS {
    /**
     * Removes the versions older than version.txt, and the whole file if it is left empty.
     * Without version.txt no version is removed.
     * @param {Object} opts
     * @param {string} opts.name - required
     * @returns {Promise<void>}
     */
    cleanFile(opts: {
        name: string;
    }): Promise<void>;
    /**
     * Cleans all files, see cleanFile.
     * @returns {Promise<void>}
     */
    clean(): Promise<void>;
    /**
     * Resolves a version of a file.
     * @param {Object} opts
     * @param {string} opts.name - required
     * @param {string} [opts.version] - defaults to the content of version.txt
     * @returns {Promise<FileRef|null>} a new full FileRef, or null if it does not exist.
     */
    get(opts: {
        name: string;
        version?: string;
    }): Promise<FileRef | null>;
    /**
     * Creates a new version, unless the latest version already has this etag.
     * The new version is not released.
     * @param {Object} opts
     * @param {string} opts.name - required
     * @param {string} opts.etag - required
     * @returns {Promise<FileRef>} a new full FileRef.
     */
    create(opts: {
        name: string;
        etag: string;
    }): Promise<FileRef>;
    /**
     * Returns the bin file path, full (with base). Does not check that it exists, see get.
     * @param {Object} opts
     * @param {string} opts.name - required
     * @param {string} opts.version - required
     * @returns {Promise<string>} e.g. "i6/fs/{name}/v{version}/blob.bin"
     */
    resolve(opts: {
        name: string;
        version: string;
    }): Promise<string>;
    /**
     * Reads the content (blob.bin) of a version.
     * @param {Object} opts
     * @param {string} opts.name - required
     * @param {string} opts.version - required
     * @returns {Promise<Uint8Array>} the bytes of the file.
     * @throws {DOMException} NotFoundError if the version or its blob does not exist.
     */
    read(opts: {
        name: string;
        version: string;
    }): Promise<Uint8Array>;
    /**
     * Makes a version the current one (version.txt), sets checkedat.txt, then cleans older versions.
     * @param {Object} opts
     * @param {string} opts.name - required
     * @param {string} opts.version - required, must exist
     * @returns {Promise<FileRef>} a new full FileRef of the released version.
     */
    release(opts: {
        name: string;
        version: string;
    }): Promise<FileRef>;
    /**
     * Updates checkedat.txt to now (or opts.checkedAt), marking the file as recently checked.
     * @param {Object} opts
     * @param {string} opts.name - required
     * @param {string} [opts.checkedAt] - ISO timestamp, defaults to now
     * @returns {Promise<string>} the timestamp written.
     */
    touch(opts: {
        name: string;
        checkedAt?: string;
    }): Promise<string>;
    /**
     * Removes a version that was never released (e.g. its download failed). Does nothing if it does not exist.
     * @param {Object} opts
     * @param {string} opts.name - required
     * @param {string} opts.version - required, must not be the released one
     * @returns {Promise<void>}
     */
    discard(opts: {
        name: string;
        version: string;
    }): Promise<void>;
}
/** Shared FS instance. */
declare const fs: FS;
export { fs };
/**
 * @fileoverview Keeps a remote file cached in the browser's file system (see fs.js),
 * downloading it only when its etag changes.
 */
export type FileRef = import('../fs/fs.js').FileRef;
/**
 * Downloads remote files into the versioned file store. Use the `downloader` singleton.
 */
declare class Downloader {
    /** @type {Map<string, Promise<FileRef>>} */
    downloads: Map<string, Promise<FileRef>>;
    constructor();
    /**
     * Downloads or revalidates the file by name.
     * If minPreloadTime is specified:
     *   - If no file exists, downloads and awaits the new file.
     *   - If a file exists and is older than minPreloadTime, starts updating in the background and returns the existing file immediately.
     *   - If a file exists and is newer than minPreloadTime, returns the existing file immediately without network requests.
     * If minPreloadTime is omitted, always performs an update check and waits for it (legacy behavior).
     * @param {Object} opts
     * @param {string} opts.name - required, name to store the file under (see fs.js)
     * @param {string} opts.url - required, URL of the file; must answer HEAD with an etag
     * @param {number} [opts.minPreloadTime] - optional, seconds before triggering a background update check
     * @returns {Promise<FileRef>} the FileRef of the up-to-date file (basically to get the version)
     * @throws {TypeError} If name or url is missing.
     * @throws {Error} If the HEAD or GET request fails, or the HEAD response has no etag.
     *   When the server answered, the error has `status` (the HTTP status code).
    */
    update(opts: {
        name: string;
        url: string;
        minPreloadTime?: number;
    }): Promise<FileRef>;
    /**
     * Starts an in-flight download or re-uses an existing one.
     * @param {Object} opts
     * @returns {Promise<FileRef>}
     * @private
     */
    private _startDownload;
    /**
     * @param {Object} opts
     * @param {string} opts.name
     * @param {string} opts.url
     * @returns {Promise<FileRef>}
     * @private
     */
    private _fetchAndUpdate;
}
/** Shared Downloader instance. */
declare const downloader: Downloader;
export { downloader };
/**
 * @fileoverview Sqlite client for the SDK, running sqlite (sql.js, wasm) in the browser.
 *
 * Usage: get the file with the downloader, open it by its OPFS path and always close the
 * connection when done:
 *
 *   const ref = await downloader.update({ name, url })
 *   const conn = await sqlitez.open({ path: await fs.resolve(ref) })
 *   try {
 *     const rows = await conn.query({ query: 'SELECT * FROM t WHERE id = ?', params: [1] })
 *   } finally {
 *     await conn.close()
 *   }
 *
 * The database lives in memory: `update` changes the memory copy, the file is never written back.
 * Every method takes a single `opts` object with the real parameters inside it.
 */
export type SqliteValue = number | string | null | Uint8Array;
export type SqliteRow = Object<string, SqliteValue>;
/**
 * An open in-memory sqlite connection. Obtained from `sqlitez.open`.
 */
declare class SqliteConn {
    #private;
    /**
     * @private
     * @type {Object|null}
     */
    db;
    /**
     * @param {Object} db - The sql.js Database instance.
     */
    constructor(db: Object);
    /**
     * Closes the connection and frees its memory. Calling it more than once does nothing.
     * After `close`, every other method throws.
     * @returns {Promise<void>}
     */
    close(): Promise<void>;
    /**
     * Runs a query and returns its rows.
     * @param {Object} opts
     * @param {string} opts.query - required, the SQL; use `?` for values.
     * @param {SqliteValue[]} [opts.params] - values bound, in order, to the `?` of the query (never concatenate them).
     * @returns {Promise<SqliteRow[]>} The rows (empty array when none), each one an object by column name.
     * @throws {TypeError} If opts.query is missing.
     */
    query(opts: {
        query: string;
        params?: SqliteValue[];
    }): Promise<SqliteRow[]>;
    /**
     * Runs a statement that returns no data (INSERT, UPDATE, CREATE, ...). Only the memory copy changes.
     * @param {Object} opts
     * @param {string} opts.query - required, the SQL; use `?` for values.
     * @param {SqliteValue[]} [opts.params] - values bound, in order, to the `?` of the query.
     * @returns {Promise<void>}
     * @throws {TypeError} If opts.query is missing.
     */
    update(opts: {
        query: string;
        params?: SqliteValue[];
    }): Promise<void>;
    /**
     * Runs a query stored in the `namedqueries` table of the sqlite (columns `name` and `query`).
     * @param {Object} opts
     * @param {string} opts.name - required, the `name` of the stored query.
     * @param {boolean} opts.ignoreIfNotExist - do not fail if named query does not exist.
     * @param {SqliteValue[]} [opts.params] - values bound, in order, to the `?` of the stored query.
     * @returns {Promise<SqliteRow[]>} The rows of the stored query, like `query`.
     * @throws {TypeError} If opts.name is missing.
     */
    namedQuery(opts: {
        name: string;
        ignoreIfNotExist: boolean;
        params?: SqliteValue[];
    }): Promise<SqliteRow[]>;
    /**
     * Like `namedQuery`, but with JSON in and JSON out: each value of `opts.params`
     * is bound as a JSON string to the positional `?1`, `?2`, ... of the stored query, in order (read them in SQL with
     * `json_extract(?1, '$.field')`, `json_each(?2)`, ...). The stored query must return a row with a column `ret`
     * holding a JSON string. That JSON is parsed and returned.
     * The stored query must have a placeholder for every value, otherwise sqlite rejects the bind ("column index out of range").
     * @param {Object} opts
     * @param {string} opts.name - required, the `name` of the stored query (see `namedQuery`).
     * @param {Array<*>} [opts.params] - JSON-serializable values, bound in order as `?1`, `?2`, ... Default: none.
     * @returns {Promise<*>} The parsed `ret` of the first row, or null if there is no row or `ret` is null.
     * @throws {TypeError} If opts.name is missing or opts.params is not an array.
     */
    namedJsonQuery(opts: {
        name: string;
        params?: Array<any>;
    }): Promise<any>;
    /**
     * Like `namedJsonQuery` (same JSON params bound as `?1`, `?2`, ...), but the `ret` column is returned as is,
     * without JSON.parse. Use it when the stored query returns plain text (e.g. for models); use `namedJsonQuery` when it returns JSON (e.g. for dash).
     * @param {Object} opts
     * @param {string} opts.name - required, the `name` of the stored query (see `namedQuery`).
     * @param {Array<*>} [opts.params] - JSON-serializable values, bound in order as `?1`, `?2`, ... Default: none.
     * @returns {Promise<string|null>} The `ret` of the first row as a string, or null if there is no row or `ret` is null.
     * @throws {TypeError} If opts.name is missing or opts.params is not an array.
     */
    namedStringQuery(opts: {
        name: string;
        params?: Array<any>;
    }): Promise<string | null>;
}
/**
 * Sqlitez client. Use the `sqlitez` singleton.
 */
declare class Sqlitez {
    /**
     * Opens a sqlite file of the browser file system into memory.
     * @param {Object} opts
     * @param {string} opts.path - required, OPFS path of the file (what `fs.resolve` returns for a downloaded file).
     * @returns {Promise<SqliteConn>} The connection. The caller must `close()` it.
     * @throws {TypeError} If opts.path is missing.
     */
    open(opts: {
        path: string;
    }): Promise<SqliteConn>;
}
/** Shared Sqlitez instance. */
declare const sqlitez: Sqlitez;
export { sqlitez };
/**
 * @fileoverview Helpers shared by the services that run on files downloaded from i6 (infer, dash).
 */
export type FileRef = import("../fs/fs.js").FileRef;
/**
 * @typedef {import("../fs/fs.js").FileRef} FileRef
 */
/**
 * @param {Object<string, string>} partitions - Partitions, name -> value.
 * @returns {string} A stable key of the partitions, safe as part of a cache file name (e.g. "store_id%3Ds1-version%3Dv1").
 */
declare function partitionsKey(partitions: Record<string, string>): string;
/**
 * @param {*} partitions - Value to check.
 * @returns {boolean} True if it is an object (not an array) whose values are all strings.
 */
declare function isPartitions(partitions: any): boolean;
/**
 * Brings one remote file to the browser cache, downloading it only if its etag changed.
 * @param {string} name - Name of the cached file.
 * @param {string} url - URL of the file.
 * @param {number} [minPreloadTime] - Optional seconds before triggering a background update check.
 * @returns {Promise<FileRef>} The cached file.
 */
declare function downloadFile(name: string, url: string, minPreloadTime?: number): Promise<FileRef>;
export { partitionsKey, isPartitions, downloadFile };
/**
 * @fileoverview Compact variable-length bitmask operations, serialization, and deserialization.
 * Direct JavaScript port of commonz/bitmapz.
 */
/**
 * Combines all given values into a single bitmask using bitwise OR.
 * @param {...(number|bigint)} values - Bitmask values to combine.
 * @returns {number} The combined bitmask.
 */
declare function join(...values: (number | bigint)[]): number;
/**
 * Reports whether current contains all bits in expected.
 * If expected is empty, returns true.
 * @param {number|bigint} current - Bitmask to inspect.
 * @param {...(number|bigint)} expected - Required bits.
 * @returns {boolean} True if current contains all expected bits.
 */
declare function containsAll(current: number | bigint, ...expected: (number | bigint)[]): boolean;
/**
 * Reports whether current contains at least one of the bits in expected.
 * If expected is empty or current is 0, returns false.
 * @param {number|bigint} current - Bitmask to inspect.
 * @param {...(number|bigint)} expected - Expected bits.
 * @returns {boolean} True if current contains any expected bit.
 */
declare function containsAny(current: number | bigint, ...expected: (number | bigint)[]): boolean;
/**
 * Decomposes current into an array of individual set bits in ascending order.
 * If current is 0, returns an empty array.
 * @param {number|bigint} current - Bitmask to split.
 * @returns {number[]} Array of individual set bits.
 */
declare function split(current: number | bigint): number[];
/**
 * Adds or removes the given values from current based on enable.
 * @param {number|bigint} current - Starting bitmask.
 * @param {boolean} enable - True to set bits, false to clear them.
 * @param {...(number|bigint)} values - Bitmask flags to add or remove.
 * @returns {number} The updated bitmask.
 */
declare function set(current: number | bigint, enable: boolean, ...values: (number | bigint)[]): number;
/**
 * Encodes the bitmask v into a compact variable-length byte array (Uint8Array).
 * If v fits in 4 bits (0..15), it is serialized in 1 byte:
 * upper 4 bits are 0000, lower 4 bits store the value.
 * Otherwise, upper 4 bits specify the number of payload bytes (1..8),
 * lower 4 bits are 0000, followed by payload bytes in little-endian order.
 * @param {number|bigint} v - Bitmask value to serialize.
 * @returns {Uint8Array} The serialized bytes.
 */
declare function serialize(v: number | bigint): Uint8Array;
/**
 * Decodes a bitmask from data according to the variable-length encoding.
 * Throws an Error if data is empty, has an invalid length, invalid size,
 * or non-zero lower nibble when size > 0.
 * @param {Uint8Array} data - Binary encoded bitmask.
 * @returns {number|bigint} The decoded bitmask.
 */
declare function deserialize(data: Uint8Array): number | bigint;
declare const bitmapz: Readonly<{
    join: typeof join;
    containsAll: typeof containsAll;
    containsAny: typeof containsAny;
    split: typeof split;
    set: typeof set;
    serialize: typeof serialize;
    deserialize: typeof deserialize;
}>;
export { bitmapz, join, containsAll, containsAny, split, set, serialize, deserialize };
/**
 * @fileoverview Base64 URL safe encoding utilities.
 */
/**
 * Encodes a string or Uint8Array to a Base64 URL safe string.
 * @param {string|Uint8Array|ArrayBuffer} data
 * @returns {string}
 */
export declare function encodeUrlSafe(data: string | Uint8Array | ArrayBuffer): string;
/**
 * Decodes a Base64 URL safe string to a Uint8Array.
 * @param {string} b64UrlSafe
 * @returns {Uint8Array}
 */
export declare function decodeUrlSafeToBytes(b64UrlSafe: string): Uint8Array;
/**
 * Decodes a Base64 URL safe string to a UTF-8 string.
 * @param {string} b64UrlSafe
 * @returns {string}
 */
export declare function decodeUrlSafe(b64UrlSafe: string): string;
