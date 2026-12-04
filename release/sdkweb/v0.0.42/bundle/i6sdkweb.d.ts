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
/**
 * Retrieves authenticated user profile metadata and identity information..
 * @param {*} services - The services container.
 * @param {*} [req] - Function request payload.
 * @param {*} [opts] - Execution options.
 * @returns {Promise<*>}
 */
export declare function call(services: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for authMeV1.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Registers a new user account with email and password credentials..
 * @param {*} services - The services container.
 * @param {*} [req] - Function request payload.
 * @param {*} [opts] - Execution options.
 * @returns {Promise<*>}
 */
export declare function call(services: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for authSignUpV1.
 * @returns {Object}
 */
export declare function sample(): Object;
export declare class AuthFuncSamples {
    authMeV1(): Object;
    authSignInV1(): Object;
    authSignOutV1(): Object;
    authSignUpV1(): Object;
}
export declare class AuthFuncs {
    _services: any;
    samples: AuthFuncSamples;
    constructor(services: any);
    authMeV1(req: any, opts: any): Promise<any>;
    authSignInV1(req: any, opts: any): Promise<any>;
    authSignOutV1(req: any, opts: any): Promise<any>;
    authSignUpV1(req: any, opts: any): Promise<any>;
}
/**
 * Authenticates a user with email and password via PKCE and caches credentials..
 * @param {*} services - The services container.
 * @param {*} [req] - Function request payload.
 * @param {*} [opts] - Execution options.
 * @returns {Promise<*>}
 */
export declare function call(services: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for authSignInV1.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Revokes active user session on the server and removes stored credentials..
 * @param {*} services - The services container.
 * @param {*} [req] - Function request payload.
 * @param {*} [opts] - Execution options.
 * @returns {Promise<*>}
 */
export declare function call(services: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for authSignOutV1.
 * @returns {Object}
 */
export declare function sample(): Object;
export * from "./auth/index.js";
export * from "./dash/index.js";
export * from "./infer/index.js";
export * from "./ingest/index.js";
export * from "./relevance/index.js";
export * from "./tokens/index.js";
/**
 * Executes pre-aggregated analytical SQL queries against local SQLite dashboard bundles..
 * @param {*} services - The services container.
 * @param {*} [req] - Function request payload.
 * @param {*} [opts] - Execution options.
 * @returns {Promise<*>}
 */
export declare function call(services: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for dashQueryV1.
 * @returns {Object}
 */
export declare function sample(): Object;
export declare class DashFuncSamples {
    dashQueryV1(): Object;
}
export declare class DashFuncs {
    _services: any;
    samples: DashFuncSamples;
    constructor(services: any);
    dashQueryV1(req: any, opts: any): Promise<any>;
}
/**
 * Lists the showcase categories of a store..
 * @param {*} services - The services container.
 * @param {*} [req] - Function request payload.
 * @param {*} [opts] - Execution options.
 * @returns {Promise<*>}
 */
export declare function call(services: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for relevanceFashionDashListShowcaseCategoriesV1.
 * @returns {Object}
 */
export declare function sample(): Object;
export declare class RelevanceFuncSamples {
    relevanceFashionDashAttachedRevenueV1(): Object;
    relevanceFashionDashCoverageV1(): Object;
    relevanceFashionDashDisplayMetricsStatusV1(): Object;
    relevanceFashionDashFunnelV1(): Object;
    relevanceFashionDashImpactedMetricsByShowcaseCategoryV1(): Object;
    relevanceFashionDashImpactedMetricsBySkuV1(): Object;
    relevanceFashionDashListShowcaseCategoriesV1(): Object;
    relevanceFashionFbtV1(): Object;
}
export declare class RelevanceFuncs {
    _services: any;
    samples: RelevanceFuncSamples;
    constructor(services: any);
    relevanceFashionDashAttachedRevenueV1(req: any, opts: any): Promise<any>;
    relevanceFashionDashCoverageV1(req: any, opts: any): Promise<any>;
    relevanceFashionDashDisplayMetricsStatusV1(req: any, opts: any): Promise<any>;
    relevanceFashionDashFunnelV1(req: any, opts: any): Promise<any>;
    relevanceFashionDashImpactedMetricsByShowcaseCategoryV1(req: any, opts: any): Promise<any>;
    relevanceFashionDashImpactedMetricsBySkuV1(req: any, opts: any): Promise<any>;
    relevanceFashionDashListShowcaseCategoriesV1(req: any, opts: any): Promise<any>;
    relevanceFashionFbtV1(req: any, opts: any): Promise<any>;
}
/**
 * Gets the metrics impacted by recommendations by SKU for a store and period..
 * @param {*} services - The services container.
 * @param {*} [req] - Function request payload.
 * @param {*} [opts] - Execution options.
 * @returns {Promise<*>}
 */
export declare function call(services: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for relevanceFashionDashImpactedMetricsBySkuV1.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Gets the recommendation coverage of the catalog for a store and period..
 * @param {*} services - The services container.
 * @param {*} [req] - Function request payload.
 * @param {*} [opts] - Execution options.
 * @returns {Promise<*>}
 */
export declare function call(services: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for relevanceFashionDashCoverageV1.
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
 * Sample request for relevanceFashionFbtV1.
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
 * Sample request for relevanceFashionDashImpactedMetricsByShowcaseCategoryV1.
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
 * Sample request for relevanceFashionDashAttachedRevenueV1.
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
 * Sample request for relevanceFashionDashDisplayMetricsStatusV1.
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
 * Sample request for relevanceFashionDashFunnelV1.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Inspects tensor signatures and input/output shapes of registered ML models..
 * @param {*} services - The services container.
 * @param {*} [req] - Function request payload.
 * @param {*} [opts] - Execution options.
 * @returns {Promise<*>}
 */
export declare function call(services: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for inferMetadataV1.
 * @returns {Object}
 */
export declare function sample(): Object;
export declare class InferFuncSamples {
    inferMetadataV1(): Object;
    inferRunV1(): Object;
}
export declare class InferFuncs {
    _services: any;
    samples: InferFuncSamples;
    constructor(services: any);
    inferMetadataV1(req: any, opts: any): Promise<any>;
    inferRunV1(req: any, opts: any): Promise<any>;
}
/**
 * Executes model scoring pipeline against local SQLite models..
 * @param {*} services - The services container.
 * @param {*} [req] - Function request payload.
 * @param {*} [opts] - Execution options.
 * @returns {Promise<*>}
 */
export declare function call(services: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for inferRunV1.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Retrieves and caches a signed ingest token for a target dataset..
 * @param {*} services - The services container.
 * @param {*} [req] - Function request payload.
 * @param {*} [opts] - Execution options.
 * @returns {Promise<*>}
 */
export declare function call(services: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for tokensIngestV1.
 * @returns {Object}
 */
export declare function sample(): Object;
export declare class TokensFuncSamples {
    tokensAccessV1(): Object;
    tokensIngestV1(): Object;
}
export declare class TokensFuncs {
    _services: any;
    samples: TokensFuncSamples;
    constructor(services: any);
    tokensAccessV1(req: any, opts: any): Promise<any>;
    tokensIngestV1(req: any, opts: any): Promise<any>;
}
/**
 * Retrieves a guaranteed-valid user access token string, silently refreshing if expired..
 * @param {*} services - The services container.
 * @param {*} [req] - Function request payload.
 * @param {*} [opts] - Execution options.
 * @returns {Promise<*>}
 */
export declare function call(services: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for tokensAccessV1.
 * @returns {Object}
 */
export declare function sample(): Object;
export declare class IngestFuncSamples {
    ingestUploadV1(): Object;
}
export declare class IngestFuncs {
    _services: any;
    samples: IngestFuncSamples;
    constructor(services: any);
    ingestUploadV1(req: any, opts: any): Promise<any>;
}
/**
 * Streams records or NDJSON files into the platform data lake..
 * @param {*} services - The services container.
 * @param {*} [req] - Function request payload.
 * @param {*} [opts] - Execution options.
 * @returns {Promise<*>}
 */
export declare function call(services: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for ingestUploadV1.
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
export type apiDatasetCreateCustomerPortalParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetCreateCustomerPortalReq = {
    params: apiDatasetCreateCustomerPortalParams;
    payload: apiDatasetCreateCustomerPortalReqPayload;
};
export type apiDatasetCreateCustomerPortalReqPayload = {
    /**
     * - [Go: string] Preferred locale for customer portal.
     */
    locale: string;
    /**
     * - [Go: string] Return URL after customer portal session.
     */
    return_url: string;
};
export type apiDatasetCreateCustomerPortalResp = {
    payload: apiDatasetCreateCustomerPortalRespPayload;
};
export type apiDatasetCreateCustomerPortalRespPayload = {
    /**
     * - [Go: string] Stripe customer portal URL.
     */
    url: string;
};
export type apiDatasetCreateStoreParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetCreateStoreReq = {
    params: apiDatasetCreateStoreParams;
    payload: apiDatasetCreateStoreReqPayload;
};
export type apiDatasetCreateStoreReqPayload = {
    /**
     * - Store details.
     */
    store: apiDatasetCreateStoreReqPayloadStore;
};
export type apiDatasetCreateStoreReqPayloadStore = {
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
    solution_domains: Array<apiDatasetCreateStoreReqPayloadStoreSolutionDomainsElement>;
};
export type apiDatasetCreateStoreReqPayloadStoreSolutionDomainsElement = string;
export type apiDatasetCreateStoreResp = object;
export type apiDatasetDatasetSolutionsParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetDatasetSolutionsReq = {
    params: apiDatasetDatasetSolutionsParams;
};
export type apiDatasetDatasetSolutionsResp = {
    payload: apiDatasetDatasetSolutionsRespPayload;
};
export type apiDatasetDatasetSolutionsRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Active solutions enabled on the dataset.
     */
    solutions: Array<apiDatasetDatasetSolutionsRespPayloadSolutionsElement>;
};
export type apiDatasetDatasetSolutionsRespPayloadSolutionsElement = string;
export type apiDatasetDomainGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetDomainGetQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
};
export type apiDatasetDomainGetReq = {
    params: apiDatasetDomainGetParams;
    query: apiDatasetDomainGetQuery;
};
export type apiDatasetDomainGetResp = {
    payload: apiDatasetDomainGetRespPayload;
};
export type apiDatasetDomainGetRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Solution domain mappings.
     */
    solutions: Array<apiDatasetDomainGetRespPayloadSolutionsElement>;
    /**
     * - [Go: storeid.StoreId] Store ID queried.
     */
    store_id: string;
};
export type apiDatasetDomainGetRespPayloadSolutionsElement = {
    /**
     * - [Go: domain.Domain]
     */
    domain: string;
    /**
     * - [Go: solution.Solution]
     */
    solution: string;
};
export type apiDatasetGetSubscriptionParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution product.
     */
    solution: string;
};
export type apiDatasetGetSubscriptionReq = {
    params: apiDatasetGetSubscriptionParams;
};
export type apiDatasetGetSubscriptionResp = {
    payload: apiDatasetGetSubscriptionRespPayload;
};
export type apiDatasetGetSubscriptionRespPayload = {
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
export type apiDatasetListDatasetsParams = {
    /**
     * - [Go: string] User identifier (id).
     */
    userId: string;
};
export type apiDatasetListDatasetsReq = {
    params: apiDatasetListDatasetsParams;
};
export type apiDatasetListDatasetsResp = {
    payload: apiDatasetListDatasetsRespPayload;
};
export type apiDatasetListDatasetsRespPayload = {
    /**
     * - List of datasets available to the user.
     */
    datasets: Array<apiDatasetListDatasetsRespPayloadDatasetsElement>;
};
export type apiDatasetListDatasetsRespPayloadDatasetsElement = {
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
export type apiDatasetListPaymentsParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetListPaymentsReq = {
    params: apiDatasetListPaymentsParams;
};
export type apiDatasetListPaymentsResp = {
    payload: apiDatasetListPaymentsRespPayload;
};
export type apiDatasetListPaymentsRespPayload = {
    /**
     * - Payment invoice records.
     */
    payments: Array<apiDatasetListPaymentsRespPayloadPaymentsElement>;
};
export type apiDatasetListPaymentsRespPayloadPaymentsElement = {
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
    lines: Array<apiDatasetListPaymentsRespPayloadPaymentsElementLinesElement>;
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
export type apiDatasetListPaymentsRespPayloadPaymentsElementLinesElement = {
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
export type apiDatasetListPlansParams = {
    /**
     * - [Go: solution.Solution] Solution product identifier.
     */
    solution: string;
};
export type apiDatasetListPlansReq = {
    params: apiDatasetListPlansParams;
};
export type apiDatasetListPlansResp = {
    payload: apiDatasetListPlansRespPayload;
};
export type apiDatasetListPlansRespPayload = {
    /**
     * - Available subscription plans.
     */
    plans: Array<apiDatasetListPlansRespPayloadPlansElement>;
};
export type apiDatasetListPlansRespPayloadPlansElement = {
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
export type apiDatasetListStoresParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetListStoresReq = {
    params: apiDatasetListStoresParams;
};
export type apiDatasetListStoresResp = {
    payload: apiDatasetListStoresRespPayload;
};
export type apiDatasetListStoresRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Stores configured for the dataset.
     */
    stores: Array<apiDatasetListStoresRespPayloadStoresElement>;
};
export type apiDatasetListStoresRespPayloadStoresElement = {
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
    solution_domains: Array<apiDatasetListStoresRespPayloadStoresElementSolutionDomainsElement>;
};
export type apiDatasetListStoresRespPayloadStoresElementSolutionDomainsElement = string;
export type apiDatasetModelGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Model name.
     */
    model_name: string;
};
export type apiDatasetModelGetReq = {
    params: apiDatasetModelGetParams;
    payload: apiDatasetModelGetReqPayload;
};
export type apiDatasetModelGetReqPayload = {
    /**
     * - Partition key-value pairs.
     */
    model_partitions: Record<apiDatasetModelGetReqPayloadModelPartitionsKey, apiDatasetModelGetReqPayloadModelPartitionsValue>;
    /**
     * - [Go: string] Model version.
     */
    model_version: string;
};
export type apiDatasetModelGetReqPayloadModelPartitionsKey = string;
export type apiDatasetModelGetReqPayloadModelPartitionsValue = string;
export type apiDatasetModelGetResp = {
    payload: apiDatasetModelGetRespPayload;
};
export type apiDatasetModelGetRespPayload = {
    /**
     * - List of model files with signed access URLs.
     */
    urls: Array<apiDatasetModelGetRespPayloadUrlsElement>;
};
export type apiDatasetModelGetRespPayloadUrlsElement = {
    /**
     * - [Go: string] File name.
     */
    name: string;
    /**
     * - [Go: string] Signed URL.
     */
    url: string;
};
export type apiDatasetResultLastBatchSummaryParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset.
     */
    dataset: string;
};
export type apiDatasetResultLastBatchSummaryQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
    /**
     * - [Go: laketbnamez.TableName] Table of the batch in question.
     */
    table: string;
};
export type apiDatasetResultLastBatchSummaryReq = {
    params: apiDatasetResultLastBatchSummaryParams;
    query: apiDatasetResultLastBatchSummaryQuery;
};
export type apiDatasetResultLastBatchSummaryResp = {
    payload: apiDatasetResultLastBatchSummaryRespPayload;
};
export type apiDatasetResultLastBatchSummaryRespPayload = {
    /**
     * - Summary of the batch data loaded into the store datalake.
     */
    data: apiDatasetResultLastBatchSummaryRespPayloadData;
};
export type apiDatasetResultLastBatchSummaryRespPayloadData = {
    /**
     * - Summaries of distinct and null counts per column.
     */
    column_summaries: Array<apiDatasetResultLastBatchSummaryRespPayloadDataColumnSummariesElement>;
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
export type apiDatasetResultLastBatchSummaryRespPayloadDataColumnSummariesElement = {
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
export type apiDatasetResultRelevanceFashionCatalogParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset.
     */
    dataset: string;
};
export type apiDatasetResultRelevanceFashionCatalogQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
};
export type apiDatasetResultRelevanceFashionCatalogReq = {
    params: apiDatasetResultRelevanceFashionCatalogParams;
    query: apiDatasetResultRelevanceFashionCatalogQuery;
};
export type apiDatasetResultRelevanceFashionCatalogResp = {
    payload: apiDatasetResultRelevanceFashionCatalogRespPayload;
};
export type apiDatasetResultRelevanceFashionCatalogRespPayload = {
    /**
     * - Store simple catalog loaded from the datalake file.
     */
    data: Array<apiDatasetResultRelevanceFashionCatalogRespPayloadDataElement>;
};
export type apiDatasetResultRelevanceFashionCatalogRespPayloadDataElement = {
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
export type apiDatasetSignedUrlParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetSignedUrlReq = {
    params: apiDatasetSignedUrlParams;
    payload: apiDatasetSignedUrlReqPayload;
};
export type apiDatasetSignedUrlReqPayload = {
    /**
     * - Paths to sign.
     */
    paths: Array<apiDatasetSignedUrlReqPayloadPathsElement>;
};
export type apiDatasetSignedUrlReqPayloadPathsElement = {
    /**
     * - [Go: fszsignmethod.SignMethod]
     */
    method: string;
    /**
     * - [Go: laketbpathz.Path]
     */
    path: string;
};
export type apiDatasetSignedUrlResp = {
    payload: apiDatasetSignedUrlRespPayload;
};
export type apiDatasetSignedUrlRespPayload = {
    /**
     * - Signed URLs.
     */
    urls: Array<apiDatasetSignedUrlRespPayloadUrlsElement>;
};
export type apiDatasetSignedUrlRespPayloadUrlsElement = {
    /**
     * - [Go: string]
     */
    url: string;
};
export type apiDatasetStoreDisplayCreateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetStoreDisplayCreateReq = {
    params: apiDatasetStoreDisplayCreateParams;
    payload: apiDatasetStoreDisplayCreateReqPayload;
};
export type apiDatasetStoreDisplayCreateReqPayload = {
    /**
     * - Store display details.
     */
    display: apiDatasetStoreDisplayCreateReqPayloadDisplay;
    /**
     * - [Go: storeid.StoreId] Store ID.
     */
    store_id: string;
};
export type apiDatasetStoreDisplayCreateReqPayloadDisplay = {
    /**
     * - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store display.
     */
    name: string;
};
export type apiDatasetStoreDisplayCreateResp = {
    payload: apiDatasetStoreDisplayCreateRespPayload;
};
export type apiDatasetStoreDisplayCreateRespPayload = {
    /**
     * - Created store display details.
     */
    display: apiDatasetStoreDisplayCreateRespPayloadDisplay;
};
export type apiDatasetStoreDisplayCreateRespPayloadDisplay = {
    /**
     * - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store display.
     */
    name: string;
};
export type apiDatasetStoreDisplayListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetStoreDisplayListQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to filter displays.
     */
    store_id: string;
};
export type apiDatasetStoreDisplayListReq = {
    params: apiDatasetStoreDisplayListParams;
    query: apiDatasetStoreDisplayListQuery;
};
export type apiDatasetStoreDisplayListResp = {
    payload: apiDatasetStoreDisplayListRespPayload;
};
export type apiDatasetStoreDisplayListRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Displays configured for the store.
     */
    displays: Array<apiDatasetStoreDisplayListRespPayloadDisplaysElement>;
    /**
     * - [Go: storeid.StoreId] Store ID queried.
     */
    store_id: string;
};
export type apiDatasetStoreDisplayListRespPayloadDisplaysElement = {
    /**
     * - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store display.
     */
    name: string;
};
export type apiDatasetStripeCheckoutReq = {
    payload: apiDatasetStripeCheckoutReqPayload;
};
export type apiDatasetStripeCheckoutReqPayload = {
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
export type apiDatasetStripeCheckoutResp = {
    payload: apiDatasetStripeCheckoutRespPayload;
};
export type apiDatasetStripeCheckoutRespPayload = {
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
export type apiDatasetTableGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Table file path without scheme.
     */
    path: string;
};
export type apiDatasetTableGetReq = {
    params: apiDatasetTableGetParams;
};
export type apiDatasetTableGetResp = {
    headers: apiDatasetTableGetRespHeaders;
};
export type apiDatasetTableGetRespHeaders = {
    /**
     * - [Go: string] Redirect location URL.
     */
    location: string;
};
export type apiDatasetTableListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetTableListQuery = {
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
export type apiDatasetTableListReq = {
    params: apiDatasetTableListParams;
    query: apiDatasetTableListQuery;
};
export type apiDatasetTableListResp = {
    payload: apiDatasetTableListRespPayload;
};
export type apiDatasetTableListRespPayload = {
    /**
     * - Files and tables found.
     */
    files: Array<apiDatasetTableListRespPayloadFilesElement>;
    /**
     * - [Go: string] Next page pagination cursor.
     */
    next_cursor: string;
};
export type apiDatasetTableListRespPayloadFilesElement = {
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
export type apiDatasetUpdatePaymentAutoRenewParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution domain.
     */
    solution: string;
};
export type apiDatasetUpdatePaymentAutoRenewReq = {
    params: apiDatasetUpdatePaymentAutoRenewParams;
    payload: apiDatasetUpdatePaymentAutoRenewReqPayload;
};
export type apiDatasetUpdatePaymentAutoRenewReqPayload = {
    /**
     * - [Go: bool] Auto-renew preference flag.
     */
    auto_renew: boolean;
};
export type apiDatasetUpdatePaymentAutoRenewResp = object;
export type apiDatasetUpdateSubscriptionPlanParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution product.
     */
    solution: string;
};
export type apiDatasetUpdateSubscriptionPlanReq = {
    params: apiDatasetUpdateSubscriptionPlanParams;
    payload: apiDatasetUpdateSubscriptionPlanReqPayload;
};
export type apiDatasetUpdateSubscriptionPlanReqPayload = {
    /**
     * - [Go: string] Lookup key of new Stripe price.
     */
    plan: string;
};
export type apiDatasetUpdateSubscriptionPlanResp = object;
export type apiIngestEventRelevanceFashionCatalogParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the catalog data.
     */
    dataset: string;
};
export type apiIngestEventRelevanceFashionCatalogReq = {
    params: apiIngestEventRelevanceFashionCatalogParams;
    payload: apiIngestEventRelevanceFashionCatalogReqPayload;
};
export type apiIngestEventRelevanceFashionCatalogReqPayload = {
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
export type apiIngestEventRelevanceFashionCatalogResp = object;
export type apiIngestEventRelevanceFashionEventParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the event data.
     */
    dataset: string;
};
export type apiIngestEventRelevanceFashionEventReq = {
    params: apiIngestEventRelevanceFashionEventParams;
    payload: apiIngestEventRelevanceFashionEventReqPayload;
};
export type apiIngestEventRelevanceFashionEventReqPayload = {
    /**
     * - AddToCart event payload. SkuId is required; price must be non-negative.
     */
    add_to_cart: apiIngestEventRelevanceFashionEventReqPayloadAddToCart;
    /**
     * - Click event payload. SkuId is required; price must be non-negative.
     */
    click: apiIngestEventRelevanceFashionEventReqPayloadClick;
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
    purchase: apiIngestEventRelevanceFashionEventReqPayloadPurchase;
    /**
     * - Recraw event payload representing raw recommendations. RecId, ModelId, and Payload are required.
     */
    recraw: apiIngestEventRelevanceFashionEventReqPayloadRecraw;
    /**
     * - Recshow event payload representing displayed recommendations. RecId and Payload are required.
     */
    recshow: apiIngestEventRelevanceFashionEventReqPayloadRecshow;
    /**
     * - RemoveFromCart event payload. SkuId is required; price must be non-negative.
     */
    remove_from_cart: apiIngestEventRelevanceFashionEventReqPayloadRemoveFromCart;
    /**
     * - Search event payload. Text is required.
     */
    search: apiIngestEventRelevanceFashionEventReqPayloadSearch;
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
export type apiIngestEventRelevanceFashionEventReqPayloadAddToCart = {
    /**
     * - [Go: float64] Price of the added SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
export type apiIngestEventRelevanceFashionEventReqPayloadClick = {
    /**
     * - [Go: float64] Price of the clicked SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
export type apiIngestEventRelevanceFashionEventReqPayloadPurchase = {
    /**
     * - [Go: string] Order identifier (required).
     */
    order_id: string;
    /**
     * - List of purchased SKUs (must not be empty).
     */
    skus: Array<apiIngestEventRelevanceFashionEventReqPayloadPurchaseSkusElement>;
};
export type apiIngestEventRelevanceFashionEventReqPayloadPurchaseSkusElement = {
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
export type apiIngestEventRelevanceFashionEventReqPayloadRecraw = {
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
export type apiIngestEventRelevanceFashionEventReqPayloadRecshow = {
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
export type apiIngestEventRelevanceFashionEventReqPayloadRemoveFromCart = {
    /**
     * - [Go: float64] Price of the removed SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
export type apiIngestEventRelevanceFashionEventReqPayloadSearch = {
    /**
     * - [Go: string] Search query text (required).
     */
    text: string;
};
export type apiIngestEventRelevanceFashionEventResp = object;
export type apiIngestGetUrlParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
     */
    dataset: string;
};
export type apiIngestGetUrlReq = {
    params: apiIngestGetUrlParams;
    payload: apiIngestGetUrlReqPayload;
};
export type apiIngestGetUrlReqPayload = {
    /**
     * - [Go: int] Number of presigned upload URLs to generate.
     */
    amount: number;
    /**
     * - Partition key/value pairs that select the table partition the files are ingested into.
     */
    partitions: Record<apiIngestGetUrlReqPayloadPartitionsKey, apiIngestGetUrlReqPayloadPartitionsValue>;
    /**
     * - [Go: laketbnamez.TableName] Name of the table, inside the dataset, that receives the uploaded files.
     */
    table: string;
};
export type apiIngestGetUrlReqPayloadPartitionsKey = string;
export type apiIngestGetUrlReqPayloadPartitionsValue = string;
export type apiIngestGetUrlResp = {
    payload: apiIngestGetUrlRespPayload;
};
export type apiIngestGetUrlRespPayload = {
    /**
     * - [Go: string] Ingestion token that identifies this ingestion and ties the uploaded files together.
     */
    ingest_id: string;
    /**
     * - Presigned PUT URLs, one per requested file; upload each file to its URL.
     */
    uploads: Array<apiIngestGetUrlRespPayloadUploadsElement>;
};
export type apiIngestGetUrlRespPayloadUploadsElement = string;
export type apiIngestLastBatchSummaryParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
     */
    dataset: string;
};
export type apiIngestLastBatchSummaryQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID associated with the ingestion.
     */
    store_id: string;
    /**
     * - [Go: laketbnamez.TableName] Name of the table inside the dataset.
     */
    table: string;
};
export type apiIngestLastBatchSummaryReq = {
    params: apiIngestLastBatchSummaryParams;
    query: apiIngestLastBatchSummaryQuery;
};
export type apiIngestLastBatchSummaryResp = {
    payload: apiIngestLastBatchSummaryRespPayload;
};
export type apiIngestLastBatchSummaryRespPayload = {
    /**
     * - Summaries of distinct and null counts per column.
     */
    column_summaries: Array<apiIngestLastBatchSummaryRespPayloadColumnSummariesElement>;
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
export type apiIngestLastBatchSummaryRespPayloadColumnSummariesElement = {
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
export type apiIngestStreamRelevanceFashionCatalogParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the stream data.
     */
    dataset: string;
};
export type apiIngestStreamRelevanceFashionCatalogReq = {
    params: apiIngestStreamRelevanceFashionCatalogParams;
    payload: apiIngestStreamRelevanceFashionCatalogReqPayload;
};
export type apiIngestStreamRelevanceFashionCatalogReqPayload = {
    /**
     * - Catalog items to ingest.
     */
    data: Array<apiIngestStreamRelevanceFashionCatalogReqPayloadDataElement>;
};
export type apiIngestStreamRelevanceFashionCatalogReqPayloadDataElement = {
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
export type apiIngestStreamRelevanceFashionCatalogResp = {
    payload: apiIngestStreamRelevanceFashionCatalogRespPayload;
};
export type apiIngestStreamRelevanceFashionCatalogRespPayload = {
    /**
     * - [Go: int] Number of ingested catalog items.
     */
    count: number;
};
export type apiIngestStreamRelevanceFashionEventParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the stream data.
     */
    dataset: string;
};
export type apiIngestStreamRelevanceFashionEventReq = {
    params: apiIngestStreamRelevanceFashionEventParams;
    payload: apiIngestStreamRelevanceFashionEventReqPayload;
};
export type apiIngestStreamRelevanceFashionEventReqPayload = {
    /**
     * - Telemetry events to ingest.
     */
    data: Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElement>;
};
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElement = {
    /**
     * - AddToCart event payload. Mutually exclusive with other payloads.
     */
    add_to_cart: apiIngestStreamRelevanceFashionEventReqPayloadDataElementAddToCart;
    /**
     * - Click event payload. Mutually exclusive with other payloads.
     */
    click: apiIngestStreamRelevanceFashionEventReqPayloadDataElementClick;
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
    purchase: apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchase;
    /**
     * - Recraw event payload. Mutually exclusive with other payloads.
     */
    recraw: apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecraw;
    /**
     * - Recshow event payload. Mutually exclusive with other payloads.
     */
    recshow: apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecshow;
    /**
     * - RemoveFromCart event payload. Mutually exclusive with other payloads.
     */
    remove_from_cart: apiIngestStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart;
    /**
     * - Search event payload. Mutually exclusive with other payloads.
     */
    search: apiIngestStreamRelevanceFashionEventReqPayloadDataElementSearch;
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
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElementAddToCart = {
    /**
     * - [Go: float64] Price of the added SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElementClick = {
    /**
     * - [Go: float64] Price of the clicked SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchase = {
    /**
     * - [Go: string] Order identifier (required).
     */
    order_id: string;
    /**
     * - List of purchased SKUs (must not be empty).
     */
    skus: Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement>;
};
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement = {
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
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecraw = {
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
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecshow = {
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
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart = {
    /**
     * - [Go: float64] Price of the removed SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElementSearch = {
    /**
     * - [Go: string] Search query text (required).
     */
    text: string;
};
export type apiIngestStreamRelevanceFashionEventResp = {
    payload: apiIngestStreamRelevanceFashionEventRespPayload;
};
export type apiIngestStreamRelevanceFashionEventRespPayload = {
    /**
     * - [Go: int] Number of ingested telemetry events.
     */
    count: number;
};
export type apiPipeGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Pipeline id.
     */
    id: string;
};
export type apiPipeGetReq = {
    params: apiPipeGetParams;
};
export type apiPipeGetResp = {
    payload: apiPipeGetRespPayload;
};
export type apiPipeGetRespPayload = {
    pipeline: apiPipeGetRespPayloadPipeline;
};
export type apiPipeGetRespPayloadPipeline = {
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
    states: Array<apiPipeGetRespPayloadPipelineStatesElement>;
};
export type apiPipeGetRespPayloadPipelineStatesElement = {
    /**
     * - [Go: string] State creation time.
     */
    created_at: string;
    /**
     * - Params of the run at this state.
     */
    params: Record<apiPipeGetRespPayloadPipelineStatesElementParamsKey, apiPipeGetRespPayloadPipelineStatesElementParamsValue>;
    /**
     * - [Go: string] State status.
     */
    status: string;
};
export type apiPipeGetRespPayloadPipelineStatesElementParamsKey = string;
export type apiPipeGetRespPayloadPipelineStatesElementParamsValue = any;
export type apiPipeListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipeListQuery = {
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
export type apiPipeListReq = {
    params: apiPipeListParams;
    query: apiPipeListQuery;
};
export type apiPipeListResp = {
    payload: apiPipeListRespPayload;
};
export type apiPipeListRespPayload = {
    /**
     * - [Go: string] Cursor for the next page.
     */
    cursor: string;
    /**
     * - List of pipelines.
     */
    pipelines: Array<apiPipeListRespPayloadPipelinesElement>;
};
export type apiPipeListRespPayloadPipelinesElement = {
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
    states: Array<apiPipeListRespPayloadPipelinesElementStatesElement>;
};
export type apiPipeListRespPayloadPipelinesElementStatesElement = {
    /**
     * - [Go: string] State creation time.
     */
    created_at: string;
    /**
     * - Params of the run at this state.
     */
    params: Record<apiPipeListRespPayloadPipelinesElementStatesElementParamsKey, apiPipeListRespPayloadPipelinesElementStatesElementParamsValue>;
    /**
     * - [Go: string] State status.
     */
    status: string;
};
export type apiPipeListRespPayloadPipelinesElementStatesElementParamsKey = string;
export type apiPipeListRespPayloadPipelinesElementStatesElementParamsValue = any;
export type apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq = {
    params: apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainParams;
};
export type apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainResp = object;
export type apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq = {
    params: apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainParams;
};
export type apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp = object;
export type apiPipeSchedulerListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipeSchedulerListReq = {
    params: apiPipeSchedulerListParams;
};
export type apiPipeSchedulerListResp = {
    payload: apiPipeSchedulerListRespPayload;
};
export type apiPipeSchedulerListRespPayload = {
    /**
     * - Schedulers configured for the dataset.
     */
    schedulers: Array<apiPipeSchedulerListRespPayloadSchedulersElement>;
};
export type apiPipeSchedulerListRespPayloadSchedulersElement = {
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
    params: Record<apiPipeSchedulerListRespPayloadSchedulersElementParamsKey, apiPipeSchedulerListRespPayloadSchedulersElementParamsValue>;
    /**
     * - [Go: string] Pipeline name.
     */
    pipename: string;
    /**
     * - [Go: solutiondomain.SolutionDomain] Solution domain of the pipeline.
     */
    solution_domain: string;
};
export type apiPipeSchedulerListRespPayloadSchedulersElementParamsKey = string;
export type apiPipeSchedulerListRespPayloadSchedulersElementParamsValue = string;
export type apiPipeStartRelevanceFashionRelevanceFashionBatchIngestParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq = {
    params: apiPipeStartRelevanceFashionRelevanceFashionBatchIngestParams;
    payload: apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReqPayload;
};
export type apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReqPayload = {
    /**
     * - [Go: string] Batch ingestion id.
     */
    ingest_id: string;
    /**
     * - [Go: laketbnamez.TableName] Table that received the batch.
     */
    table: string;
};
export type apiPipeStartRelevanceFashionRelevanceFashionBatchIngestResp = {
    payload: apiPipeStartRelevanceFashionRelevanceFashionBatchIngestRespPayload;
};
export type apiPipeStartRelevanceFashionRelevanceFashionBatchIngestRespPayload = {
    /**
     * - [Go: string] Pipeline run identifier.
     */
    id: string;
};
export type apiPipeStartRelevanceFashionRelevanceFashionMainParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipeStartRelevanceFashionRelevanceFashionMainReq = {
    params: apiPipeStartRelevanceFashionRelevanceFashionMainParams;
};
export type apiPipeStartRelevanceFashionRelevanceFashionMainResp = {
    payload: apiPipeStartRelevanceFashionRelevanceFashionMainRespPayload;
};
export type apiPipeStartRelevanceFashionRelevanceFashionMainRespPayload = {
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
export type apiTfModelMetadataParams = {
    /**
     * - [Go: string] Model name.
     */
    model_name: string;
    /**
     * - [Go: string] Model version.
     */
    version: string;
};
export type apiTfModelMetadataReq = {
    params: apiTfModelMetadataParams;
};
export type apiTfModelMetadataResp = {
    payload: apiTfModelMetadataRespPayload;
};
export type apiTfModelMetadataRespPayload = {
    /**
     * - Model input tensors.
     */
    inputs: Array<apiTfModelMetadataRespPayloadInputsElement>;
    /**
     * - Model output tensors.
     */
    outputs: Array<apiTfModelMetadataRespPayloadOutputsElement>;
};
export type apiTfModelMetadataRespPayloadInputsElement = {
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
    shape: Array<apiTfModelMetadataRespPayloadInputsElementShapeElement>;
};
export type apiTfModelMetadataRespPayloadInputsElementShapeElement = number;
export type apiTfModelMetadataRespPayloadOutputsElement = {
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
    shape: Array<apiTfModelMetadataRespPayloadOutputsElementShapeElement>;
};
export type apiTfModelMetadataRespPayloadOutputsElementShapeElement = number;
export type apiTfModelPredictParams = {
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
export type apiTfModelPredictReq = {
    params: apiTfModelPredictParams;
    payload: apiTfModelPredictReqPayload;
};
export type apiTfModelPredictReqPayload = {
    /**
     * - [Go: string] Model inputs.
     */
    inputs: string;
    /**
     * - Model partition key/value pairs.
     */
    model_partitions: Record<apiTfModelPredictReqPayloadModelPartitionsKey, apiTfModelPredictReqPayloadModelPartitionsValue>;
};
export type apiTfModelPredictReqPayloadModelPartitionsKey = string;
export type apiTfModelPredictReqPayloadModelPartitionsValue = string;
export type apiTfModelPredictResp = {
    payload: apiTfModelPredictRespPayload;
};
export type apiTfModelPredictRespPayload = {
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
export type sdkFuncAuthMeInput = {
    /**
     * - [Go: string] Optional bearer access token override.
     */
    access_token: string;
};
export type sdkFuncAuthMeOutput = {
    /**
     * - [Go: int64] Account creation timestamp in milliseconds since epoch.
     */
    created_at: number;
    /**
     * - [Go: string] Redacted user email address.
     */
    email_redacted: string;
    /**
     * - Linked authentication providers (e.g. password, google).
     */
    providers: Array<sdkFuncAuthMeOutputProvidersElement>;
    /**
     * - [Go: string] Unique user identifier.
     */
    user_id: string;
};
export type sdkFuncAuthMeOutputProvidersElement = string;
export type sdkFuncAuthMeReq = {
    input: sdkFuncAuthMeInput;
};
export type sdkFuncAuthMeResp = {
    output: sdkFuncAuthMeOutput;
};
export type sdkFuncAuthSignInInput = {
    /**
     * - [Go: string] Client application identifier.
     */
    app: string;
    /**
     * - [Go: string] Account email address.
     */
    email: string;
    /**
     * - [Go: string] Account password.
     */
    password: string;
};
export type sdkFuncAuthSignInOutput = {
    /**
     * - [Go: int64] Expiration timestamp in seconds since epoch.
     */
    expires_at: number;
    /**
     * - [Go: string] User access token string.
     */
    user_access_token: string;
    /**
     * - [Go: string] Authenticated user identifier.
     */
    user_id: string;
    /**
     * - [Go: string] User refresh token string.
     */
    user_refresh_token: string;
};
export type sdkFuncAuthSignInReq = {
    input: sdkFuncAuthSignInInput;
};
export type sdkFuncAuthSignInResp = {
    output: sdkFuncAuthSignInOutput;
};
export type sdkFuncAuthSignOutInput = {
    /**
     * - [Go: string] Optional refresh token to revoke on the server.
     */
    refresh_token: string;
};
export type sdkFuncAuthSignOutOutput = {
    /**
     * - [Go: bool] Whether sign out and credential clearance succeeded.
     */
    ok: boolean;
};
export type sdkFuncAuthSignOutReq = {
    input: sdkFuncAuthSignOutInput;
};
export type sdkFuncAuthSignOutResp = {
    output: sdkFuncAuthSignOutOutput;
};
export type sdkFuncAuthSignUpInput = {
    /**
     * - [Go: string] Client application identifier.
     */
    app: string;
    /**
     * - [Go: string] Account email address.
     */
    email: string;
    /**
     * - [Go: string] Account password.
     */
    password: string;
};
export type sdkFuncAuthSignUpOutput = {
    /**
     * - [Go: string] Registration status (e.g. verification_email_sent).
     */
    status: string;
    /**
     * - [Go: string] Registered user identifier.
     */
    user_id: string;
};
export type sdkFuncAuthSignUpReq = {
    input: sdkFuncAuthSignUpInput;
};
export type sdkFuncAuthSignUpResp = {
    output: sdkFuncAuthSignUpOutput;
};
export type sdkFuncDashQueryInput = {
    /**
     * - [Go: string] Named query identifier within the analytical dashboard table.
     */
    dash_name: string;
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Optional dynamic query parameter values.
     */
    params: Record<sdkFuncDashQueryInputParamsKey, sdkFuncDashQueryInputParamsValue>;
};
export type sdkFuncDashQueryInputParamsKey = string;
export type sdkFuncDashQueryInputParamsValue = any;
export type sdkFuncDashQueryOutput = {
    /**
     * - [Go: any] Raw hydrated analytical results.
     */
    results: any;
    /**
     * - Analytical query result rows.
     */
    rows: Array<sdkFuncDashQueryOutputRowsElement>;
};
export type sdkFuncDashQueryOutputRowsElement = any;
export type sdkFuncDashQueryPartitions = {
    /**
     * - Partition values for filtering the analytical query.
     */
    partitions: Record<sdkFuncDashQueryPartitionsPartitionsKey, sdkFuncDashQueryPartitionsPartitionsValue>;
    /**
     * - [Go: string] Store or domain partition identifier.
     */
    store_id: string;
};
export type sdkFuncDashQueryPartitionsPartitionsKey = string;
export type sdkFuncDashQueryPartitionsPartitionsValue = string;
export type sdkFuncDashQueryReq = {
    input: sdkFuncDashQueryInput;
    partitions: sdkFuncDashQueryPartitions;
};
export type sdkFuncDashQueryResp = {
    output: sdkFuncDashQueryOutput;
};
export type sdkFuncInferMetadataInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Registered ML model name.
     */
    model_name: string;
};
export type sdkFuncInferMetadataOutput = {
    /**
     * - Model input tensors.
     */
    inputs: Array<sdkFuncInferMetadataOutputInputsElement>;
    /**
     * - Model output tensors.
     */
    outputs: Array<sdkFuncInferMetadataOutputOutputsElement>;
};
export type sdkFuncInferMetadataOutputInputsElement = {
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
    shape: Array<sdkFuncInferMetadataOutputInputsElementShapeElement>;
};
export type sdkFuncInferMetadataOutputInputsElementShapeElement = number;
export type sdkFuncInferMetadataOutputOutputsElement = {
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
    shape: Array<sdkFuncInferMetadataOutputOutputsElementShapeElement>;
};
export type sdkFuncInferMetadataOutputOutputsElementShapeElement = number;
export type sdkFuncInferMetadataOutputResultsElementSkusElementEnriched = {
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
export type sdkFuncInferMetadataPartitions = {
    /**
     * - [Go: string] Model version (e.g. v1).
     */
    version: string;
};
export type sdkFuncInferMetadataReq = {
    input: sdkFuncInferMetadataInput;
    partitions: sdkFuncInferMetadataPartitions;
};
export type sdkFuncInferMetadataResp = {
    output: sdkFuncInferMetadataOutput;
};
export type sdkFuncInferMetadataSelected = {
    /**
     * - Skus to show, in the order selectResults returned them
     */
    results: Array<sdkFuncInferMetadataOutputResultsElementSkusElementEnriched>;
};
export type sdkFuncInferRunInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: int] Maximum recommendation candidates.
     */
    limit: number;
    /**
     * - [Go: string] Registered ML model name.
     */
    model_name: string;
    /**
     * - Dynamic model feature parameters.
     */
    params: Record<sdkFuncInferRunInputParamsKey, sdkFuncInferRunInputParamsValue>;
    /**
     * - [Go: string] Active user session identifier.
     */
    session_id: string;
    /**
     * - [Go: string] Active user identifier.
     */
    user_id: string;
};
export type sdkFuncInferRunInputParamsKey = string;
export type sdkFuncInferRunInputParamsValue = any;
export type sdkFuncInferRunOutput = {
    /**
     * - [Go: string] Unique recommendation batch identifier.
     */
    rec_id: string;
    /**
     * - [Go: any] Raw hydrated inference results.
     */
    results: any;
};
export type sdkFuncInferRunOutputResultsElementSkusElementEnriched = {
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
export type sdkFuncInferRunPartitions = {
    /**
     * - [Go: string] Store or domain partition identifier.
     */
    store_id: string;
    /**
     * - [Go: string] Model version (e.g. v1).
     */
    version: string;
};
export type sdkFuncInferRunReq = {
    input: sdkFuncInferRunInput;
    partitions: sdkFuncInferRunPartitions;
};
export type sdkFuncInferRunResp = {
    output: sdkFuncInferRunOutput;
};
export type sdkFuncInferRunSelected = {
    /**
     * - Skus to show, in the order selectResults returned them
     */
    results: Array<sdkFuncInferRunOutputResultsElementSkusElementEnriched>;
};
export type sdkFuncIngestUploadInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Path to data file to stream into the lake.
     */
    file: string;
    /**
     * - In-memory data records.
     */
    records: Array<sdkFuncIngestUploadInputRecordsElement>;
    /**
     * - [Go: laketbnamez.TableName] Target table name.
     */
    table: string;
};
export type sdkFuncIngestUploadInputRecordsElement = any;
export type sdkFuncIngestUploadOutput = {
    /**
     * - [Go: string] Lake ingestion batch identifier.
     */
    batch_id: string;
    /**
     * - [Go: int] Total records uploaded.
     */
    records_count: number;
    /**
     * - [Go: string] Ingestion batch status.
     */
    status: string;
};
export type sdkFuncIngestUploadPartitions = {
    /**
     * - Partition values for the ingested data batch.
     */
    partitions: Record<sdkFuncIngestUploadPartitionsPartitionsKey, sdkFuncIngestUploadPartitionsPartitionsValue>;
};
export type sdkFuncIngestUploadPartitionsPartitionsKey = string;
export type sdkFuncIngestUploadPartitionsPartitionsValue = string;
export type sdkFuncIngestUploadReq = {
    input: sdkFuncIngestUploadInput;
    partitions: sdkFuncIngestUploadPartitions;
};
export type sdkFuncIngestUploadResp = {
    output: sdkFuncIngestUploadOutput;
};
export type sdkFuncRelevanceFashionDashAttachedRevenueInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncRelevanceFashionDashAttachedRevenueInputParams;
};
export type sdkFuncRelevanceFashionDashAttachedRevenueInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
export type sdkFuncRelevanceFashionDashAttachedRevenueOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashAttachedRevenueOutputResults;
};
export type sdkFuncRelevanceFashionDashAttachedRevenueOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashAttachedRevenueOutputResultsRowsElement>;
};
export type sdkFuncRelevanceFashionDashAttachedRevenueOutputResultsRowsElement = {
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
export type sdkFuncRelevanceFashionDashAttachedRevenuePartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncRelevanceFashionDashAttachedRevenueReq = {
    input: sdkFuncRelevanceFashionDashAttachedRevenueInput;
    partitions: sdkFuncRelevanceFashionDashAttachedRevenuePartitions;
};
export type sdkFuncRelevanceFashionDashAttachedRevenueResp = {
    output: sdkFuncRelevanceFashionDashAttachedRevenueOutput;
};
export type sdkFuncRelevanceFashionDashCoverageInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncRelevanceFashionDashCoverageInputParams;
};
export type sdkFuncRelevanceFashionDashCoverageInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
export type sdkFuncRelevanceFashionDashCoverageOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashCoverageOutputResults;
};
export type sdkFuncRelevanceFashionDashCoverageOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashCoverageOutputResultsRowsElement>;
};
export type sdkFuncRelevanceFashionDashCoverageOutputResultsRowsElement = {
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
export type sdkFuncRelevanceFashionDashCoveragePartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncRelevanceFashionDashCoverageReq = {
    input: sdkFuncRelevanceFashionDashCoverageInput;
    partitions: sdkFuncRelevanceFashionDashCoveragePartitions;
};
export type sdkFuncRelevanceFashionDashCoverageResp = {
    output: sdkFuncRelevanceFashionDashCoverageOutput;
};
export type sdkFuncRelevanceFashionDashDisplayMetricsStatusInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncRelevanceFashionDashDisplayMetricsStatusInputParams;
};
export type sdkFuncRelevanceFashionDashDisplayMetricsStatusInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
export type sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashDisplayMetricsStatusOutputResults;
};
export type sdkFuncRelevanceFashionDashDisplayMetricsStatusOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashDisplayMetricsStatusOutputResultsRowsElement>;
};
export type sdkFuncRelevanceFashionDashDisplayMetricsStatusOutputResultsRowsElement = {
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
export type sdkFuncRelevanceFashionDashDisplayMetricsStatusPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncRelevanceFashionDashDisplayMetricsStatusReq = {
    input: sdkFuncRelevanceFashionDashDisplayMetricsStatusInput;
    partitions: sdkFuncRelevanceFashionDashDisplayMetricsStatusPartitions;
};
export type sdkFuncRelevanceFashionDashDisplayMetricsStatusResp = {
    output: sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput;
};
export type sdkFuncRelevanceFashionDashFunnelInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncRelevanceFashionDashFunnelInputParams;
};
export type sdkFuncRelevanceFashionDashFunnelInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
export type sdkFuncRelevanceFashionDashFunnelOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashFunnelOutputResults;
};
export type sdkFuncRelevanceFashionDashFunnelOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashFunnelOutputResultsRowsElement>;
};
export type sdkFuncRelevanceFashionDashFunnelOutputResultsRowsElement = {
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
export type sdkFuncRelevanceFashionDashFunnelPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncRelevanceFashionDashFunnelReq = {
    input: sdkFuncRelevanceFashionDashFunnelInput;
    partitions: sdkFuncRelevanceFashionDashFunnelPartitions;
};
export type sdkFuncRelevanceFashionDashFunnelResp = {
    output: sdkFuncRelevanceFashionDashFunnelOutput;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryInputParams;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResults;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResultsRowsElement>;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResultsRowsElement = {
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
export type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq = {
    input: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryInput;
    partitions: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryPartitions;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryResp = {
    output: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsBySkuInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncRelevanceFashionDashImpactedMetricsBySkuInputParams;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsBySkuInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutputResults;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutputResultsRowsElement>;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutputResultsRowsElement = {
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
export type sdkFuncRelevanceFashionDashImpactedMetricsBySkuPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq = {
    input: sdkFuncRelevanceFashionDashImpactedMetricsBySkuInput;
    partitions: sdkFuncRelevanceFashionDashImpactedMetricsBySkuPartitions;
};
export type sdkFuncRelevanceFashionDashImpactedMetricsBySkuResp = {
    output: sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput;
};
export type sdkFuncRelevanceFashionDashListShowcaseCategoriesInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashListShowcaseCategoriesOutputResults;
};
export type sdkFuncRelevanceFashionDashListShowcaseCategoriesOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashListShowcaseCategoriesOutputResultsRowsElement>;
};
export type sdkFuncRelevanceFashionDashListShowcaseCategoriesOutputResultsRowsElement = {
    /**
     * - [Go: string] Showcase category name.
     */
    showcase_category: string;
};
export type sdkFuncRelevanceFashionDashListShowcaseCategoriesPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncRelevanceFashionDashListShowcaseCategoriesReq = {
    input: sdkFuncRelevanceFashionDashListShowcaseCategoriesInput;
    partitions: sdkFuncRelevanceFashionDashListShowcaseCategoriesPartitions;
};
export type sdkFuncRelevanceFashionDashListShowcaseCategoriesResp = {
    output: sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput;
};
export type sdkFuncRelevanceFashionFbtInput = {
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
    skus: Array<sdkFuncRelevanceFashionFbtInputSkusElement>;
    /**
     * - [Go: string] User identifier.
     */
    user_id: string;
};
export type sdkFuncRelevanceFashionFbtInputSkusElement = {
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
};
export type sdkFuncRelevanceFashionFbtOutput = {
    /**
     * - Inference results.
     */
    results: Array<sdkFuncRelevanceFashionFbtOutputResultsElement>;
};
export type sdkFuncRelevanceFashionFbtOutputResultsElement = {
    /**
     * - [Go: float64] Result rating.
     */
    rating: number;
    /**
     * - Matching SKUs.
     */
    skus: Array<sdkFuncRelevanceFashionFbtOutputResultsElementSkusElement>;
};
export type sdkFuncRelevanceFashionFbtOutputResultsElementSkusElement = {
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
};
export type sdkFuncRelevanceFashionFbtOutputResultsElementSkusElementEnriched = {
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
export type sdkFuncRelevanceFashionFbtPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
export type sdkFuncRelevanceFashionFbtReq = {
    input: sdkFuncRelevanceFashionFbtInput;
    partitions: sdkFuncRelevanceFashionFbtPartitions;
};
export type sdkFuncRelevanceFashionFbtResp = {
    output: sdkFuncRelevanceFashionFbtOutput;
};
export type sdkFuncRelevanceFashionFbtSelected = {
    /**
     * - Skus to show, in the order selectResults returned them
     */
    results: Array<sdkFuncRelevanceFashionFbtOutputResultsElementSkusElementEnriched>;
};
export type sdkFuncTokensAccessInput = {
    /**
     * - [Go: float64] Clock skew allowance in seconds.
     */
    skew_seconds: number;
};
export type sdkFuncTokensAccessOutput = {
    /**
     * - [Go: string] Guaranteed-valid access token string.
     */
    access_token: string;
    /**
     * - [Go: int64] Expiration timestamp in seconds since epoch.
     */
    expires_at: number;
};
export type sdkFuncTokensAccessReq = {
    input: sdkFuncTokensAccessInput;
};
export type sdkFuncTokensAccessResp = {
    output: sdkFuncTokensAccessOutput;
};
export type sdkFuncTokensIngestInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type sdkFuncTokensIngestOutput = {
    /**
     * - [Go: string] Target dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: int64] Expiration timestamp in seconds since epoch.
     */
    expires_at: number;
    /**
     * - [Go: string] Signed dataset ingestion token.
     */
    ingest_token: string;
};
export type sdkFuncTokensIngestReq = {
    input: sdkFuncTokensIngestInput;
};
export type sdkFuncTokensIngestResp = {
    output: sdkFuncTokensIngestOutput;
};
declare class DatasetApiSamples {
    /**
     * Sample request for createCustomerPortal
     * @returns {apiDatasetCreateCustomerPortalReq}
     */
    createCustomerPortal(): apiDatasetCreateCustomerPortalReq;
    /**
     * Sample request for createStore
     * @returns {apiDatasetCreateStoreReq}
     */
    createStore(): apiDatasetCreateStoreReq;
    /**
     * Sample request for datasetSolutions
     * @returns {apiDatasetDatasetSolutionsReq}
     */
    datasetSolutions(): apiDatasetDatasetSolutionsReq;
    /**
     * Sample request for domainGet
     * @returns {apiDatasetDomainGetReq}
     */
    domainGet(): apiDatasetDomainGetReq;
    /**
     * Sample request for getSubscription
     * @returns {apiDatasetGetSubscriptionReq}
     */
    getSubscription(): apiDatasetGetSubscriptionReq;
    /**
     * Sample request for listDatasets
     * @returns {apiDatasetListDatasetsReq}
     */
    listDatasets(): apiDatasetListDatasetsReq;
    /**
     * Sample request for listPayments
     * @returns {apiDatasetListPaymentsReq}
     */
    listPayments(): apiDatasetListPaymentsReq;
    /**
     * Sample request for listPlans
     * @returns {apiDatasetListPlansReq}
     */
    listPlans(): apiDatasetListPlansReq;
    /**
     * Sample request for listStores
     * @returns {apiDatasetListStoresReq}
     */
    listStores(): apiDatasetListStoresReq;
    /**
     * Sample request for modelGet
     * @returns {apiDatasetModelGetReq}
     */
    modelGet(): apiDatasetModelGetReq;
    /**
     * Sample request for resultLastBatchSummary
     * @returns {apiDatasetResultLastBatchSummaryReq}
     */
    resultLastBatchSummary(): apiDatasetResultLastBatchSummaryReq;
    /**
     * Sample request for resultRelevanceFashionCatalog
     * @returns {apiDatasetResultRelevanceFashionCatalogReq}
     */
    resultRelevanceFashionCatalog(): apiDatasetResultRelevanceFashionCatalogReq;
    /**
     * Sample request for signedUrl
     * @returns {apiDatasetSignedUrlReq}
     */
    signedUrl(): apiDatasetSignedUrlReq;
    /**
     * Sample request for storeDisplayCreate
     * @returns {apiDatasetStoreDisplayCreateReq}
     */
    storeDisplayCreate(): apiDatasetStoreDisplayCreateReq;
    /**
     * Sample request for storeDisplayList
     * @returns {apiDatasetStoreDisplayListReq}
     */
    storeDisplayList(): apiDatasetStoreDisplayListReq;
    /**
     * Sample request for stripeCheckout
     * @returns {apiDatasetStripeCheckoutReq}
     */
    stripeCheckout(): apiDatasetStripeCheckoutReq;
    /**
     * Sample request for tableGet
     * @returns {apiDatasetTableGetReq}
     */
    tableGet(): apiDatasetTableGetReq;
    /**
     * Sample request for tableList
     * @returns {apiDatasetTableListReq}
     */
    tableList(): apiDatasetTableListReq;
    /**
     * Sample request for updatePaymentAutoRenew
     * @returns {apiDatasetUpdatePaymentAutoRenewReq}
     */
    updatePaymentAutoRenew(): apiDatasetUpdatePaymentAutoRenewReq;
    /**
     * Sample request for updateSubscriptionPlan
     * @returns {apiDatasetUpdateSubscriptionPlanReq}
     */
    updateSubscriptionPlan(): apiDatasetUpdateSubscriptionPlanReq;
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
     * @param {apiDatasetCreateCustomerPortalReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetCreateCustomerPortalResp>>}
     */
    createCustomerPortal(req: apiDatasetCreateCustomerPortalReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetCreateCustomerPortalResp>>;
    /**
     * Create Store
     *
     * Registers a new store in a dataset.
     *
     * @param {apiDatasetCreateStoreReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetCreateStoreResp>>}
     */
    createStore(req: apiDatasetCreateStoreReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetCreateStoreResp>>;
    /**
     * List Active Dataset Solutions
     *
     * Lists all active solution domains enabled for a dataset.
     *
     * @param {apiDatasetDatasetSolutionsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetDatasetSolutionsResp>>}
     */
    datasetSolutions(req: apiDatasetDatasetSolutionsReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetDatasetSolutionsResp>>;
    /**
     * Get Store Solution Domain
     *
     * Retrieves the solution domain for a store within a dataset.
     *
     * @param {apiDatasetDomainGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetDomainGetResp>>}
     */
    domainGet(req: apiDatasetDomainGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetDomainGetResp>>;
    /**
     * Get Subscription
     *
     * Gets the plan and status of the Stripe subscription for a dataset solution.
     *
     * @param {apiDatasetGetSubscriptionReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetGetSubscriptionResp>>}
     */
    getSubscription(req: apiDatasetGetSubscriptionReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetGetSubscriptionResp>>;
    /**
     * List Datasets
     *
     * Lists all datasets available to the user.
     *
     * @param {apiDatasetListDatasetsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListDatasetsResp>>}
     */
    listDatasets(req: apiDatasetListDatasetsReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetListDatasetsResp>>;
    /**
     * List Payments
     *
     * Lists all Stripe payment records for a dataset.
     *
     * @param {apiDatasetListPaymentsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListPaymentsResp>>}
     */
    listPayments(req: apiDatasetListPaymentsReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetListPaymentsResp>>;
    /**
     * List Subscription Plans
     *
     * Lists all available subscription pricing plans for a solution product.
     *
     * @param {apiDatasetListPlansReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListPlansResp>>}
     */
    listPlans(req: apiDatasetListPlansReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetListPlansResp>>;
    /**
     * List Stores
     *
     * Lists all stores configured for a dataset.
     *
     * @param {apiDatasetListStoresReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListStoresResp>>}
     */
    listStores(req: apiDatasetListStoresReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetListStoresResp>>;
    /**
     * Get Model Signed URLs
     *
     * Generates presigned URLs for accessing model files in the specified dataset.
     *
     * @param {apiDatasetModelGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetModelGetResp>>}
     */
    modelGet(req: apiDatasetModelGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetModelGetResp>>;
    /**
     * Load Last Batch Summary Result
     *
     * Load a table file from the datalake as JSON and return it.
     *
     * @param {apiDatasetResultLastBatchSummaryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetResultLastBatchSummaryResp>>}
     */
    resultLastBatchSummary(req: apiDatasetResultLastBatchSummaryReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetResultLastBatchSummaryResp>>;
    /**
     * Load Relevance Fashion Catalog Result
     *
     * Load a table file from the datalake as JSON and return it.
     *
     * @param {apiDatasetResultRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetResultRelevanceFashionCatalogResp>>}
     */
    resultRelevanceFashionCatalog(req: apiDatasetResultRelevanceFashionCatalogReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetResultRelevanceFashionCatalogResp>>;
    /**
     * Generate Signed URLs
     *
     * Generates pre-signed storage URLs for dataset lake table paths.
     *
     * @param {apiDatasetSignedUrlReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetSignedUrlResp>>}
     */
    signedUrl(req: apiDatasetSignedUrlReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetSignedUrlResp>>;
    /**
     * Create Store Display
     *
     * Creates or updates a store display configuration.
     *
     * @param {apiDatasetStoreDisplayCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayCreateResp>>}
     */
    storeDisplayCreate(req: apiDatasetStoreDisplayCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayCreateResp>>;
    /**
     * List Store Displays
     *
     * Lists displays configured for a store in a dataset.
     *
     * @param {apiDatasetStoreDisplayListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayListResp>>}
     */
    storeDisplayList(req: apiDatasetStoreDisplayListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayListResp>>;
    /**
     * Create Stripe Checkout
     *
     * Creates a Stripe checkout session for a subscription and returns its ID and URL.
     *
     * @param {apiDatasetStripeCheckoutReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStripeCheckoutResp>>}
     */
    stripeCheckout(req: apiDatasetStripeCheckoutReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetStripeCheckoutResp>>;
    /**
     * Get Dataset Table File
     *
     * Get table file by redirecting to its signed URL.
     *
     * @param {apiDatasetTableGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetTableGetResp>>}
     */
    tableGet(req: apiDatasetTableGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetTableGetResp>>;
    /**
     * List Dataset Tables
     *
     * Lists files and tables in the specified dataset.
     *
     * @param {apiDatasetTableListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetTableListResp>>}
     */
    tableList(req: apiDatasetTableListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetTableListResp>>;
    /**
     * Update Payment Auto-Renew
     *
     * Updates the auto-renewal status for a dataset subscription solution.
     *
     * @param {apiDatasetUpdatePaymentAutoRenewReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetUpdatePaymentAutoRenewResp>>}
     */
    updatePaymentAutoRenew(req: apiDatasetUpdatePaymentAutoRenewReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetUpdatePaymentAutoRenewResp>>;
    /**
     * Update Subscription Plan
     *
     * Updates the plan (price) of the Stripe subscription for a dataset product/solution.
     *
     * @param {apiDatasetUpdateSubscriptionPlanReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetUpdateSubscriptionPlanResp>>}
     */
    updateSubscriptionPlan(req: apiDatasetUpdateSubscriptionPlanReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetUpdateSubscriptionPlanResp>>;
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
     * @returns {apiIngestEventRelevanceFashionCatalogReq}
     */
    eventRelevanceFashionCatalog(): apiIngestEventRelevanceFashionCatalogReq;
    /**
     * Sample request for eventRelevanceFashionEvent
     * @returns {apiIngestEventRelevanceFashionEventReq}
     */
    eventRelevanceFashionEvent(): apiIngestEventRelevanceFashionEventReq;
    /**
     * Sample request for getUrl
     * @returns {apiIngestGetUrlReq}
     */
    getUrl(): apiIngestGetUrlReq;
    /**
     * Sample request for lastBatchSummary
     * @returns {apiIngestLastBatchSummaryReq}
     */
    lastBatchSummary(): apiIngestLastBatchSummaryReq;
    /**
     * Sample request for streamRelevanceFashionCatalog
     * @returns {apiIngestStreamRelevanceFashionCatalogReq}
     */
    streamRelevanceFashionCatalog(): apiIngestStreamRelevanceFashionCatalogReq;
    /**
     * Sample request for streamRelevanceFashionEvent
     * @returns {apiIngestStreamRelevanceFashionEventReq}
     */
    streamRelevanceFashionEvent(): apiIngestStreamRelevanceFashionEventReq;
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
     * @param {apiIngestEventRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestEventRelevanceFashionCatalogResp>>}
     */
    eventRelevanceFashionCatalog(req: apiIngestEventRelevanceFashionCatalogReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestEventRelevanceFashionCatalogResp>>;
    /**
     * Ingest Relevance Fashion Event
     *
     * Ingests telemetry event data into the dataset event table.
     *
     * @param {apiIngestEventRelevanceFashionEventReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestEventRelevanceFashionEventResp>>}
     */
    eventRelevanceFashionEvent(req: apiIngestEventRelevanceFashionEventReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestEventRelevanceFashionEventResp>>;
    /**
     * Get Ingestion Upload URLs
     *
     * Generates presigned PUT URLs and an ingestion token for uploading files into a target dataset table and partitions.
     *
     * @param {apiIngestGetUrlReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestGetUrlResp>>}
     */
    getUrl(req: apiIngestGetUrlReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestGetUrlResp>>;
    /**
     * Get Last Successful Ingestion Data Summary
     *
     * Returns the date of ingestion, rows count and distinct and null columns count.
     *
     * @param {apiIngestLastBatchSummaryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestLastBatchSummaryResp>>}
     */
    lastBatchSummary(req: apiIngestLastBatchSummaryReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestLastBatchSummaryResp>>;
    /**
     * Ingest Relevance Fashion Catalog Stream
     *
     * Ingests a batch of catalog items into the dataset catalog table.
     *
     * @param {apiIngestStreamRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionCatalogResp>>}
     */
    streamRelevanceFashionCatalog(req: apiIngestStreamRelevanceFashionCatalogReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionCatalogResp>>;
    /**
     * Ingest Relevance Fashion Event Stream
     *
     * Ingests a batch of telemetry events into the dataset event table.
     *
     * @param {apiIngestStreamRelevanceFashionEventReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionEventResp>>}
     */
    streamRelevanceFashionEvent(req: apiIngestStreamRelevanceFashionEventReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionEventResp>>;
}
declare class PipeApiSamples {
    /**
     * Sample request for get
     * @returns {apiPipeGetReq}
     */
    get(): apiPipeGetReq;
    /**
     * Sample request for list
     * @returns {apiPipeListReq}
     */
    list(): apiPipeListReq;
    /**
     * Sample request for schedulerActivateRelevanceFashionRelevanceFashionMain
     * @returns {apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq}
     */
    schedulerActivateRelevanceFashionRelevanceFashionMain(): apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq;
    /**
     * Sample request for schedulerDeactivateRelevanceFashionRelevanceFashionMain
     * @returns {apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq}
     */
    schedulerDeactivateRelevanceFashionRelevanceFashionMain(): apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq;
    /**
     * Sample request for schedulerList
     * @returns {apiPipeSchedulerListReq}
     */
    schedulerList(): apiPipeSchedulerListReq;
    /**
     * Sample request for startRelevanceFashionRelevanceFashionBatchIngest
     * @returns {apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq}
     */
    startRelevanceFashionRelevanceFashionBatchIngest(): apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq;
    /**
     * Sample request for startRelevanceFashionRelevanceFashionMain
     * @returns {apiPipeStartRelevanceFashionRelevanceFashionMainReq}
     */
    startRelevanceFashionRelevanceFashionMain(): apiPipeStartRelevanceFashionRelevanceFashionMainReq;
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
     * @param {apiPipeGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeGetResp>>}
     */
    get(req: apiPipeGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeGetResp>>;
    /**
     * List Pipelines
     *
     * Lists the pipelines of a dataset, optionally filtered, with cursor pagination.
     *
     * @param {apiPipeListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeListResp>>}
     */
    list(req: apiPipeListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeListResp>>;
    /**
     * Activate Relevance Fashion Main Pipeline Scheduler
     *
     * Activates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainResp>>}
     */
    schedulerActivateRelevanceFashionRelevanceFashionMain(req: apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainResp>>;
    /**
     * Deactivate Relevance Fashion Main Pipeline Scheduler
     *
     * Deactivates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp>>}
     */
    schedulerDeactivateRelevanceFashionRelevanceFashionMain(req: apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp>>;
    /**
     * List Pipeline Schedulers
     *
     * Lists all pipeline schedulers configured for a dataset.
     *
     * @param {apiPipeSchedulerListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerListResp>>}
     */
    schedulerList(req: apiPipeSchedulerListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerListResp>>;
    /**
     * Start Batch Ingestion Pipeline
     *
     * Starts a batch ingestion pipeline on a dataset with the given params and returns its id.
     *
     * @param {apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeStartRelevanceFashionRelevanceFashionBatchIngestResp>>}
     */
    startRelevanceFashionRelevanceFashionBatchIngest(req: apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeStartRelevanceFashionRelevanceFashionBatchIngestResp>>;
    /**
     * Start Main Pipeline
     *
     * Starts the main relevance fashion pipeline on a dataset and returns its id.
     *
     * @param {apiPipeStartRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeStartRelevanceFashionRelevanceFashionMainResp>>}
     */
    startRelevanceFashionRelevanceFashionMain(req: apiPipeStartRelevanceFashionRelevanceFashionMainReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeStartRelevanceFashionRelevanceFashionMainResp>>;
}
declare class TfApiSamples {
    /**
     * Sample request for modelMetadata
     * @returns {apiTfModelMetadataReq}
     */
    modelMetadata(): apiTfModelMetadataReq;
    /**
     * Sample request for modelPredict
     * @returns {apiTfModelPredictReq}
     */
    modelPredict(): apiTfModelPredictReq;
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
     * @param {apiTfModelMetadataReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfModelMetadataResp>>}
     */
    modelMetadata(req: apiTfModelMetadataReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiTfModelMetadataResp>>;
    /**
     * Model Predict
     *
     * Runs a prediction of a dataset model version on the inference service (tfinfer), sending the model inputs and the model partitions and returning the model outputs.
     *
     * @param {apiTfModelPredictReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfModelPredictResp>>}
     */
    modelPredict(req: apiTfModelPredictReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiTfModelPredictResp>>;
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
     * Sample request for datasetCreateCustomerPortal
     * @returns {apiDatasetCreateCustomerPortalReq}
     */
    datasetCreateCustomerPortal(): apiDatasetCreateCustomerPortalReq;
    /**
     * Sample request for datasetCreateStore
     * @returns {apiDatasetCreateStoreReq}
     */
    datasetCreateStore(): apiDatasetCreateStoreReq;
    /**
     * Sample request for datasetDatasetSolutions
     * @returns {apiDatasetDatasetSolutionsReq}
     */
    datasetDatasetSolutions(): apiDatasetDatasetSolutionsReq;
    /**
     * Sample request for datasetDomainGet
     * @returns {apiDatasetDomainGetReq}
     */
    datasetDomainGet(): apiDatasetDomainGetReq;
    /**
     * Sample request for datasetGetSubscription
     * @returns {apiDatasetGetSubscriptionReq}
     */
    datasetGetSubscription(): apiDatasetGetSubscriptionReq;
    /**
     * Sample request for datasetListDatasets
     * @returns {apiDatasetListDatasetsReq}
     */
    datasetListDatasets(): apiDatasetListDatasetsReq;
    /**
     * Sample request for datasetListPayments
     * @returns {apiDatasetListPaymentsReq}
     */
    datasetListPayments(): apiDatasetListPaymentsReq;
    /**
     * Sample request for datasetListPlans
     * @returns {apiDatasetListPlansReq}
     */
    datasetListPlans(): apiDatasetListPlansReq;
    /**
     * Sample request for datasetListStores
     * @returns {apiDatasetListStoresReq}
     */
    datasetListStores(): apiDatasetListStoresReq;
    /**
     * Sample request for datasetModelGet
     * @returns {apiDatasetModelGetReq}
     */
    datasetModelGet(): apiDatasetModelGetReq;
    /**
     * Sample request for datasetResultLastBatchSummary
     * @returns {apiDatasetResultLastBatchSummaryReq}
     */
    datasetResultLastBatchSummary(): apiDatasetResultLastBatchSummaryReq;
    /**
     * Sample request for datasetResultRelevanceFashionCatalog
     * @returns {apiDatasetResultRelevanceFashionCatalogReq}
     */
    datasetResultRelevanceFashionCatalog(): apiDatasetResultRelevanceFashionCatalogReq;
    /**
     * Sample request for datasetSignedUrl
     * @returns {apiDatasetSignedUrlReq}
     */
    datasetSignedUrl(): apiDatasetSignedUrlReq;
    /**
     * Sample request for datasetStoreDisplayCreate
     * @returns {apiDatasetStoreDisplayCreateReq}
     */
    datasetStoreDisplayCreate(): apiDatasetStoreDisplayCreateReq;
    /**
     * Sample request for datasetStoreDisplayList
     * @returns {apiDatasetStoreDisplayListReq}
     */
    datasetStoreDisplayList(): apiDatasetStoreDisplayListReq;
    /**
     * Sample request for datasetStripeCheckout
     * @returns {apiDatasetStripeCheckoutReq}
     */
    datasetStripeCheckout(): apiDatasetStripeCheckoutReq;
    /**
     * Sample request for datasetTableGet
     * @returns {apiDatasetTableGetReq}
     */
    datasetTableGet(): apiDatasetTableGetReq;
    /**
     * Sample request for datasetTableList
     * @returns {apiDatasetTableListReq}
     */
    datasetTableList(): apiDatasetTableListReq;
    /**
     * Sample request for datasetUpdatePaymentAutoRenew
     * @returns {apiDatasetUpdatePaymentAutoRenewReq}
     */
    datasetUpdatePaymentAutoRenew(): apiDatasetUpdatePaymentAutoRenewReq;
    /**
     * Sample request for datasetUpdateSubscriptionPlan
     * @returns {apiDatasetUpdateSubscriptionPlanReq}
     */
    datasetUpdateSubscriptionPlan(): apiDatasetUpdateSubscriptionPlanReq;
    /**
     * Sample request for ingestEventRelevanceFashionCatalog
     * @returns {apiIngestEventRelevanceFashionCatalogReq}
     */
    ingestEventRelevanceFashionCatalog(): apiIngestEventRelevanceFashionCatalogReq;
    /**
     * Sample request for ingestEventRelevanceFashionEvent
     * @returns {apiIngestEventRelevanceFashionEventReq}
     */
    ingestEventRelevanceFashionEvent(): apiIngestEventRelevanceFashionEventReq;
    /**
     * Sample request for ingestGetUrl
     * @returns {apiIngestGetUrlReq}
     */
    ingestGetUrl(): apiIngestGetUrlReq;
    /**
     * Sample request for ingestLastBatchSummary
     * @returns {apiIngestLastBatchSummaryReq}
     */
    ingestLastBatchSummary(): apiIngestLastBatchSummaryReq;
    /**
     * Sample request for ingestStreamRelevanceFashionCatalog
     * @returns {apiIngestStreamRelevanceFashionCatalogReq}
     */
    ingestStreamRelevanceFashionCatalog(): apiIngestStreamRelevanceFashionCatalogReq;
    /**
     * Sample request for ingestStreamRelevanceFashionEvent
     * @returns {apiIngestStreamRelevanceFashionEventReq}
     */
    ingestStreamRelevanceFashionEvent(): apiIngestStreamRelevanceFashionEventReq;
    /**
     * Sample request for pipeGet
     * @returns {apiPipeGetReq}
     */
    pipeGet(): apiPipeGetReq;
    /**
     * Sample request for pipeList
     * @returns {apiPipeListReq}
     */
    pipeList(): apiPipeListReq;
    /**
     * Sample request for pipeSchedulerActivateRelevanceFashionRelevanceFashionMain
     * @returns {apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq}
     */
    pipeSchedulerActivateRelevanceFashionRelevanceFashionMain(): apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq;
    /**
     * Sample request for pipeSchedulerDeactivateRelevanceFashionRelevanceFashionMain
     * @returns {apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq}
     */
    pipeSchedulerDeactivateRelevanceFashionRelevanceFashionMain(): apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq;
    /**
     * Sample request for pipeSchedulerList
     * @returns {apiPipeSchedulerListReq}
     */
    pipeSchedulerList(): apiPipeSchedulerListReq;
    /**
     * Sample request for pipeStartRelevanceFashionRelevanceFashionBatchIngest
     * @returns {apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq}
     */
    pipeStartRelevanceFashionRelevanceFashionBatchIngest(): apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq;
    /**
     * Sample request for pipeStartRelevanceFashionRelevanceFashionMain
     * @returns {apiPipeStartRelevanceFashionRelevanceFashionMainReq}
     */
    pipeStartRelevanceFashionRelevanceFashionMain(): apiPipeStartRelevanceFashionRelevanceFashionMainReq;
    /**
     * Sample request for tfModelMetadata
     * @returns {apiTfModelMetadataReq}
     */
    tfModelMetadata(): apiTfModelMetadataReq;
    /**
     * Sample request for tfModelPredict
     * @returns {apiTfModelPredictReq}
     */
    tfModelPredict(): apiTfModelPredictReq;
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
     * @param {apiDatasetCreateCustomerPortalReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetCreateCustomerPortalResp>>}
     */
    datasetCreateCustomerPortal(req: apiDatasetCreateCustomerPortalReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetCreateCustomerPortalResp>>;
    /**
     * Create Store
     *
     * Registers a new store in a dataset.
     *
     * @param {apiDatasetCreateStoreReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetCreateStoreResp>>}
     */
    datasetCreateStore(req: apiDatasetCreateStoreReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetCreateStoreResp>>;
    /**
     * List Active Dataset Solutions
     *
     * Lists all active solution domains enabled for a dataset.
     *
     * @param {apiDatasetDatasetSolutionsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetDatasetSolutionsResp>>}
     */
    datasetDatasetSolutions(req: apiDatasetDatasetSolutionsReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetDatasetSolutionsResp>>;
    /**
     * Get Store Solution Domain
     *
     * Retrieves the solution domain for a store within a dataset.
     *
     * @param {apiDatasetDomainGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetDomainGetResp>>}
     */
    datasetDomainGet(req: apiDatasetDomainGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetDomainGetResp>>;
    /**
     * Get Subscription
     *
     * Gets the plan and status of the Stripe subscription for a dataset solution.
     *
     * @param {apiDatasetGetSubscriptionReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetGetSubscriptionResp>>}
     */
    datasetGetSubscription(req: apiDatasetGetSubscriptionReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetGetSubscriptionResp>>;
    /**
     * List Datasets
     *
     * Lists all datasets available to the user.
     *
     * @param {apiDatasetListDatasetsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListDatasetsResp>>}
     */
    datasetListDatasets(req: apiDatasetListDatasetsReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetListDatasetsResp>>;
    /**
     * List Payments
     *
     * Lists all Stripe payment records for a dataset.
     *
     * @param {apiDatasetListPaymentsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListPaymentsResp>>}
     */
    datasetListPayments(req: apiDatasetListPaymentsReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetListPaymentsResp>>;
    /**
     * List Subscription Plans
     *
     * Lists all available subscription pricing plans for a solution product.
     *
     * @param {apiDatasetListPlansReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListPlansResp>>}
     */
    datasetListPlans(req: apiDatasetListPlansReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetListPlansResp>>;
    /**
     * List Stores
     *
     * Lists all stores configured for a dataset.
     *
     * @param {apiDatasetListStoresReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListStoresResp>>}
     */
    datasetListStores(req: apiDatasetListStoresReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetListStoresResp>>;
    /**
     * Get Model Signed URLs
     *
     * Generates presigned URLs for accessing model files in the specified dataset.
     *
     * @param {apiDatasetModelGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetModelGetResp>>}
     */
    datasetModelGet(req: apiDatasetModelGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetModelGetResp>>;
    /**
     * Load Last Batch Summary Result
     *
     * Load a table file from the datalake as JSON and return it.
     *
     * @param {apiDatasetResultLastBatchSummaryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetResultLastBatchSummaryResp>>}
     */
    datasetResultLastBatchSummary(req: apiDatasetResultLastBatchSummaryReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetResultLastBatchSummaryResp>>;
    /**
     * Load Relevance Fashion Catalog Result
     *
     * Load a table file from the datalake as JSON and return it.
     *
     * @param {apiDatasetResultRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetResultRelevanceFashionCatalogResp>>}
     */
    datasetResultRelevanceFashionCatalog(req: apiDatasetResultRelevanceFashionCatalogReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetResultRelevanceFashionCatalogResp>>;
    /**
     * Generate Signed URLs
     *
     * Generates pre-signed storage URLs for dataset lake table paths.
     *
     * @param {apiDatasetSignedUrlReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetSignedUrlResp>>}
     */
    datasetSignedUrl(req: apiDatasetSignedUrlReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetSignedUrlResp>>;
    /**
     * Create Store Display
     *
     * Creates or updates a store display configuration.
     *
     * @param {apiDatasetStoreDisplayCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayCreateResp>>}
     */
    datasetStoreDisplayCreate(req: apiDatasetStoreDisplayCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayCreateResp>>;
    /**
     * List Store Displays
     *
     * Lists displays configured for a store in a dataset.
     *
     * @param {apiDatasetStoreDisplayListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayListResp>>}
     */
    datasetStoreDisplayList(req: apiDatasetStoreDisplayListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayListResp>>;
    /**
     * Create Stripe Checkout
     *
     * Creates a Stripe checkout session for a subscription and returns its ID and URL.
     *
     * @param {apiDatasetStripeCheckoutReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStripeCheckoutResp>>}
     */
    datasetStripeCheckout(req: apiDatasetStripeCheckoutReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetStripeCheckoutResp>>;
    /**
     * Get Dataset Table File
     *
     * Get table file by redirecting to its signed URL.
     *
     * @param {apiDatasetTableGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetTableGetResp>>}
     */
    datasetTableGet(req: apiDatasetTableGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetTableGetResp>>;
    /**
     * List Dataset Tables
     *
     * Lists files and tables in the specified dataset.
     *
     * @param {apiDatasetTableListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetTableListResp>>}
     */
    datasetTableList(req: apiDatasetTableListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetTableListResp>>;
    /**
     * Update Payment Auto-Renew
     *
     * Updates the auto-renewal status for a dataset subscription solution.
     *
     * @param {apiDatasetUpdatePaymentAutoRenewReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetUpdatePaymentAutoRenewResp>>}
     */
    datasetUpdatePaymentAutoRenew(req: apiDatasetUpdatePaymentAutoRenewReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetUpdatePaymentAutoRenewResp>>;
    /**
     * Update Subscription Plan
     *
     * Updates the plan (price) of the Stripe subscription for a dataset product/solution.
     *
     * @param {apiDatasetUpdateSubscriptionPlanReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetUpdateSubscriptionPlanResp>>}
     */
    datasetUpdateSubscriptionPlan(req: apiDatasetUpdateSubscriptionPlanReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetUpdateSubscriptionPlanResp>>;
    /**
     * Ingest Relevance Fashion Catalog Event
     *
     * Ingests catalog item data into the dataset catalog table.
     *
     * @param {apiIngestEventRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestEventRelevanceFashionCatalogResp>>}
     */
    ingestEventRelevanceFashionCatalog(req: apiIngestEventRelevanceFashionCatalogReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestEventRelevanceFashionCatalogResp>>;
    /**
     * Ingest Relevance Fashion Event
     *
     * Ingests telemetry event data into the dataset event table.
     *
     * @param {apiIngestEventRelevanceFashionEventReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestEventRelevanceFashionEventResp>>}
     */
    ingestEventRelevanceFashionEvent(req: apiIngestEventRelevanceFashionEventReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestEventRelevanceFashionEventResp>>;
    /**
     * Get Ingestion Upload URLs
     *
     * Generates presigned PUT URLs and an ingestion token for uploading files into a target dataset table and partitions.
     *
     * @param {apiIngestGetUrlReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestGetUrlResp>>}
     */
    ingestGetUrl(req: apiIngestGetUrlReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestGetUrlResp>>;
    /**
     * Get Last Successful Ingestion Data Summary
     *
     * Returns the date of ingestion, rows count and distinct and null columns count.
     *
     * @param {apiIngestLastBatchSummaryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestLastBatchSummaryResp>>}
     */
    ingestLastBatchSummary(req: apiIngestLastBatchSummaryReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestLastBatchSummaryResp>>;
    /**
     * Ingest Relevance Fashion Catalog Stream
     *
     * Ingests a batch of catalog items into the dataset catalog table.
     *
     * @param {apiIngestStreamRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionCatalogResp>>}
     */
    ingestStreamRelevanceFashionCatalog(req: apiIngestStreamRelevanceFashionCatalogReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionCatalogResp>>;
    /**
     * Ingest Relevance Fashion Event Stream
     *
     * Ingests a batch of telemetry events into the dataset event table.
     *
     * @param {apiIngestStreamRelevanceFashionEventReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionEventResp>>}
     */
    ingestStreamRelevanceFashionEvent(req: apiIngestStreamRelevanceFashionEventReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionEventResp>>;
    /**
     * Get Pipeline
     *
     * Gets a pipeline of a dataset by its id.
     *
     * @param {apiPipeGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeGetResp>>}
     */
    pipeGet(req: apiPipeGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeGetResp>>;
    /**
     * List Pipelines
     *
     * Lists the pipelines of a dataset, optionally filtered, with cursor pagination.
     *
     * @param {apiPipeListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeListResp>>}
     */
    pipeList(req: apiPipeListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeListResp>>;
    /**
     * Activate Relevance Fashion Main Pipeline Scheduler
     *
     * Activates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainResp>>}
     */
    pipeSchedulerActivateRelevanceFashionRelevanceFashionMain(req: apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainResp>>;
    /**
     * Deactivate Relevance Fashion Main Pipeline Scheduler
     *
     * Deactivates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp>>}
     */
    pipeSchedulerDeactivateRelevanceFashionRelevanceFashionMain(req: apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp>>;
    /**
     * List Pipeline Schedulers
     *
     * Lists all pipeline schedulers configured for a dataset.
     *
     * @param {apiPipeSchedulerListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerListResp>>}
     */
    pipeSchedulerList(req: apiPipeSchedulerListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerListResp>>;
    /**
     * Start Batch Ingestion Pipeline
     *
     * Starts a batch ingestion pipeline on a dataset with the given params and returns its id.
     *
     * @param {apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeStartRelevanceFashionRelevanceFashionBatchIngestResp>>}
     */
    pipeStartRelevanceFashionRelevanceFashionBatchIngest(req: apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeStartRelevanceFashionRelevanceFashionBatchIngestResp>>;
    /**
     * Start Main Pipeline
     *
     * Starts the main relevance fashion pipeline on a dataset and returns its id.
     *
     * @param {apiPipeStartRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeStartRelevanceFashionRelevanceFashionMainResp>>}
     */
    pipeStartRelevanceFashionRelevanceFashionMain(req: apiPipeStartRelevanceFashionRelevanceFashionMainReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeStartRelevanceFashionRelevanceFashionMainResp>>;
    /**
     * Get Model Metadata
     *
     * Gets the input and output tensors of a model version.
     *
     * @param {apiTfModelMetadataReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfModelMetadataResp>>}
     */
    tfModelMetadata(req: apiTfModelMetadataReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiTfModelMetadataResp>>;
    /**
     * Model Predict
     *
     * Runs a prediction of a dataset model version on the inference service (tfinfer), sending the model inputs and the model partitions and returning the model outputs.
     *
     * @param {apiTfModelPredictReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfModelPredictResp>>}
     */
    tfModelPredict(req: apiTfModelPredictReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiTfModelPredictResp>>;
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
declare class AuthFuncSamples {
    /**
     * Sample request for meV1
     * @returns {sdkFuncAuthMeReq}
     */
    meV1(): sdkFuncAuthMeReq;
    /**
     * Sample request for signInV1
     * @returns {sdkFuncAuthSignInReq}
     */
    signInV1(): sdkFuncAuthSignInReq;
    /**
     * Sample request for signOutV1
     * @returns {sdkFuncAuthSignOutReq}
     */
    signOutV1(): sdkFuncAuthSignOutReq;
    /**
     * Sample request for signUpV1
     * @returns {sdkFuncAuthSignUpReq}
     */
    signUpV1(): sdkFuncAuthSignUpReq;
}
declare class AuthFuncs {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a AuthFuncs client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Auth Me
     *
     * Retrieves authenticated user profile metadata and identity information.
     *
     * @param {sdkFuncAuthMeReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthMeOutput>}
     */
    meV1(req: sdkFuncAuthMeReq, opts?: ServiceOptions): Promise<sdkFuncAuthMeOutput>;
    /**
     * Auth Sign In
     *
     * Authenticates a user with email and password via PKCE and caches credentials.
     *
     * @param {sdkFuncAuthSignInReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthSignInOutput>}
     */
    signInV1(req: sdkFuncAuthSignInReq, opts?: ServiceOptions): Promise<sdkFuncAuthSignInOutput>;
    /**
     * Auth Sign Out
     *
     * Revokes active user session on the server and removes stored credentials.
     *
     * @param {sdkFuncAuthSignOutReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthSignOutOutput>}
     */
    signOutV1(req: sdkFuncAuthSignOutReq, opts?: ServiceOptions): Promise<sdkFuncAuthSignOutOutput>;
    /**
     * Auth Sign Up
     *
     * Registers a new user account with email and password credentials.
     *
     * @param {sdkFuncAuthSignUpReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthSignUpOutput>}
     */
    signUpV1(req: sdkFuncAuthSignUpReq, opts?: ServiceOptions): Promise<sdkFuncAuthSignUpOutput>;
}
declare class DashFuncSamples {
    /**
     * Sample request for queryV1
     * @returns {sdkFuncDashQueryReq}
     */
    queryV1(): sdkFuncDashQueryReq;
}
declare class DashFuncs {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a DashFuncs client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Dash Query
     *
     * Executes pre-aggregated analytical SQL queries against local SQLite dashboard bundles.
     *
     * @param {sdkFuncDashQueryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncDashQueryOutput>}
     */
    queryV1(req: sdkFuncDashQueryReq, opts?: ServiceOptions): Promise<sdkFuncDashQueryOutput>;
}
declare class InferFuncSamples {
    /**
     * Sample request for metadataV1
     * @returns {sdkFuncInferMetadataReq}
     */
    metadataV1(): sdkFuncInferMetadataReq;
    /**
     * Sample request for runV1
     * @returns {sdkFuncInferRunReq}
     */
    runV1(): sdkFuncInferRunReq;
}
declare class InferFuncs {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a InferFuncs client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Infer Metadata
     *
     * Inspects tensor signatures and input/output shapes of registered ML models.
     *
     * @param {sdkFuncInferMetadataReq} req
     * @param {(req: sdkFuncInferMetadataReq, results: sdkFuncInferMetadataOutput) => Promise<sdkFuncInferMetadataSelected>} [selectResults] - picks which of the recommended skus are shown and may attach your own data to each in enriched; default: for each result, in order, the first sku not in req.input.skus (the cart) and not already picked, with the rating of that result; no duplicates, and results with no such sku are skipped
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncInferMetadataSelected>}
     */
    metadataV1(req: sdkFuncInferMetadataReq, selectResults?: (req: sdkFuncInferMetadataReq, results: sdkFuncInferMetadataOutput) => Promise<sdkFuncInferMetadataSelected>, opts?: ServiceOptions): Promise<sdkFuncInferMetadataSelected>;
    /**
     * Infer Run
     *
     * Executes model scoring pipeline against local SQLite models.
     *
     * @param {sdkFuncInferRunReq} req
     * @param {(req: sdkFuncInferRunReq, results: sdkFuncInferRunOutput) => Promise<sdkFuncInferRunSelected>} [selectResults] - picks which of the recommended skus are shown and may attach your own data to each in enriched; default: for each result, in order, the first sku not in req.input.skus (the cart) and not already picked, with the rating of that result; no duplicates, and results with no such sku are skipped
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncInferRunSelected>}
     */
    runV1(req: sdkFuncInferRunReq, selectResults?: (req: sdkFuncInferRunReq, results: sdkFuncInferRunOutput) => Promise<sdkFuncInferRunSelected>, opts?: ServiceOptions): Promise<sdkFuncInferRunSelected>;
}
declare class IngestFuncSamples {
    /**
     * Sample request for uploadV1
     * @returns {sdkFuncIngestUploadReq}
     */
    uploadV1(): sdkFuncIngestUploadReq;
}
declare class IngestFuncs {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a IngestFuncs client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Ingest Upload
     *
     * Streams records or NDJSON files into the platform data lake.
     *
     * @param {sdkFuncIngestUploadReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncIngestUploadOutput>}
     */
    uploadV1(req: sdkFuncIngestUploadReq, opts?: ServiceOptions): Promise<sdkFuncIngestUploadOutput>;
}
declare class RelevanceFuncSamples {
    /**
     * Sample request for fashionDashAttachedRevenueV1
     * @returns {sdkFuncRelevanceFashionDashAttachedRevenueReq}
     */
    fashionDashAttachedRevenueV1(): sdkFuncRelevanceFashionDashAttachedRevenueReq;
    /**
     * Sample request for fashionDashCoverageV1
     * @returns {sdkFuncRelevanceFashionDashCoverageReq}
     */
    fashionDashCoverageV1(): sdkFuncRelevanceFashionDashCoverageReq;
    /**
     * Sample request for fashionDashDisplayMetricsStatusV1
     * @returns {sdkFuncRelevanceFashionDashDisplayMetricsStatusReq}
     */
    fashionDashDisplayMetricsStatusV1(): sdkFuncRelevanceFashionDashDisplayMetricsStatusReq;
    /**
     * Sample request for fashionDashFunnelV1
     * @returns {sdkFuncRelevanceFashionDashFunnelReq}
     */
    fashionDashFunnelV1(): sdkFuncRelevanceFashionDashFunnelReq;
    /**
     * Sample request for fashionDashImpactedMetricsByShowcaseCategoryV1
     * @returns {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq}
     */
    fashionDashImpactedMetricsByShowcaseCategoryV1(): sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq;
    /**
     * Sample request for fashionDashImpactedMetricsBySkuV1
     * @returns {sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq}
     */
    fashionDashImpactedMetricsBySkuV1(): sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq;
    /**
     * Sample request for fashionDashListShowcaseCategoriesV1
     * @returns {sdkFuncRelevanceFashionDashListShowcaseCategoriesReq}
     */
    fashionDashListShowcaseCategoriesV1(): sdkFuncRelevanceFashionDashListShowcaseCategoriesReq;
    /**
     * Sample request for fashionFbtV1
     * @returns {sdkFuncRelevanceFashionFbtReq}
     */
    fashionFbtV1(): sdkFuncRelevanceFashionFbtReq;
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
     * @param {sdkFuncRelevanceFashionDashAttachedRevenueReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashAttachedRevenueOutput>}
     */
    fashionDashAttachedRevenueV1(req: sdkFuncRelevanceFashionDashAttachedRevenueReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashAttachedRevenueOutput>;
    /**
     * Get Coverage
     *
     * Gets the recommendation coverage of the catalog for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashCoverageReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashCoverageOutput>}
     */
    fashionDashCoverageV1(req: sdkFuncRelevanceFashionDashCoverageReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashCoverageOutput>;
    /**
     * Get Display Metrics Status
     *
     * Gets recommendation metrics, revenue, session counts, and uplift status by display for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashDisplayMetricsStatusReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput>}
     */
    fashionDashDisplayMetricsStatusV1(req: sdkFuncRelevanceFashionDashDisplayMetricsStatusReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput>;
    /**
     * Get Funnel
     *
     * Gets the event counts of the recommendation funnel for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashFunnelReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashFunnelOutput>}
     */
    fashionDashFunnelV1(req: sdkFuncRelevanceFashionDashFunnelReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashFunnelOutput>;
    /**
     * Get Metrics by Category
     *
     * Gets the metrics impacted by recommendations by showcase category for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput>}
     */
    fashionDashImpactedMetricsByShowcaseCategoryV1(req: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput>;
    /**
     * Get Metrics by SKU
     *
     * Gets the metrics impacted by recommendations by SKU for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput>}
     */
    fashionDashImpactedMetricsBySkuV1(req: sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput>;
    /**
     * List Showcase Categories
     *
     * Lists the showcase categories of a store.
     *
     * @param {sdkFuncRelevanceFashionDashListShowcaseCategoriesReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput>}
     */
    fashionDashListShowcaseCategoriesV1(req: sdkFuncRelevanceFashionDashListShowcaseCategoriesReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput>;
    /**
     * Get Bought Together
     *
     * Infers the SKUs frequently bought together with the given SKUs for a store.
     *
     * @param {sdkFuncRelevanceFashionFbtReq} req
     * @param {(req: sdkFuncRelevanceFashionFbtReq, results: sdkFuncRelevanceFashionFbtOutput) => Promise<sdkFuncRelevanceFashionFbtSelected>} [selectResults] - picks which of the recommended skus are shown and may attach your own data to each in enriched; default: for each result, in order, the first sku not in req.input.skus (the cart) and not already picked, with the rating of that result; no duplicates, and results with no such sku are skipped
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionFbtSelected>}
     */
    fashionFbtV1(req: sdkFuncRelevanceFashionFbtReq, selectResults?: (req: sdkFuncRelevanceFashionFbtReq, results: sdkFuncRelevanceFashionFbtOutput) => Promise<sdkFuncRelevanceFashionFbtSelected>, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionFbtSelected>;
}
declare class TokensFuncSamples {
    /**
     * Sample request for accessV1
     * @returns {sdkFuncTokensAccessReq}
     */
    accessV1(): sdkFuncTokensAccessReq;
    /**
     * Sample request for ingestV1
     * @returns {sdkFuncTokensIngestReq}
     */
    ingestV1(): sdkFuncTokensIngestReq;
}
declare class TokensFuncs {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    /**
     * Constructs a TokensFuncs client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Tokens Access
     *
     * Retrieves a guaranteed-valid user access token string, silently refreshing if expired.
     *
     * @param {sdkFuncTokensAccessReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncTokensAccessOutput>}
     */
    accessV1(req: sdkFuncTokensAccessReq, opts?: ServiceOptions): Promise<sdkFuncTokensAccessOutput>;
    /**
     * Tokens Ingest
     *
     * Retrieves and caches a signed ingest token for a target dataset.
     *
     * @param {sdkFuncTokensIngestReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncTokensIngestOutput>}
     */
    ingestV1(req: sdkFuncTokensIngestReq, opts?: ServiceOptions): Promise<sdkFuncTokensIngestOutput>;
}
declare class FuncSamples {
    auth: () => any;
    dash: () => any;
    infer: () => any;
    ingest: () => any;
    relevance: () => any;
    tokens: () => any;
    constructor();
    /**
     * Sample request for authMeV1
     * @returns {sdkFuncAuthMeReq}
     */
    authMeV1(): sdkFuncAuthMeReq;
    /**
     * Sample request for authSignInV1
     * @returns {sdkFuncAuthSignInReq}
     */
    authSignInV1(): sdkFuncAuthSignInReq;
    /**
     * Sample request for authSignOutV1
     * @returns {sdkFuncAuthSignOutReq}
     */
    authSignOutV1(): sdkFuncAuthSignOutReq;
    /**
     * Sample request for authSignUpV1
     * @returns {sdkFuncAuthSignUpReq}
     */
    authSignUpV1(): sdkFuncAuthSignUpReq;
    /**
     * Sample request for dashQueryV1
     * @returns {sdkFuncDashQueryReq}
     */
    dashQueryV1(): sdkFuncDashQueryReq;
    /**
     * Sample request for inferMetadataV1
     * @returns {sdkFuncInferMetadataReq}
     */
    inferMetadataV1(): sdkFuncInferMetadataReq;
    /**
     * Sample request for inferRunV1
     * @returns {sdkFuncInferRunReq}
     */
    inferRunV1(): sdkFuncInferRunReq;
    /**
     * Sample request for ingestUploadV1
     * @returns {sdkFuncIngestUploadReq}
     */
    ingestUploadV1(): sdkFuncIngestUploadReq;
    /**
     * Sample request for relevanceFashionDashAttachedRevenueV1
     * @returns {sdkFuncRelevanceFashionDashAttachedRevenueReq}
     */
    relevanceFashionDashAttachedRevenueV1(): sdkFuncRelevanceFashionDashAttachedRevenueReq;
    /**
     * Sample request for relevanceFashionDashCoverageV1
     * @returns {sdkFuncRelevanceFashionDashCoverageReq}
     */
    relevanceFashionDashCoverageV1(): sdkFuncRelevanceFashionDashCoverageReq;
    /**
     * Sample request for relevanceFashionDashDisplayMetricsStatusV1
     * @returns {sdkFuncRelevanceFashionDashDisplayMetricsStatusReq}
     */
    relevanceFashionDashDisplayMetricsStatusV1(): sdkFuncRelevanceFashionDashDisplayMetricsStatusReq;
    /**
     * Sample request for relevanceFashionDashFunnelV1
     * @returns {sdkFuncRelevanceFashionDashFunnelReq}
     */
    relevanceFashionDashFunnelV1(): sdkFuncRelevanceFashionDashFunnelReq;
    /**
     * Sample request for relevanceFashionDashImpactedMetricsByShowcaseCategoryV1
     * @returns {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq}
     */
    relevanceFashionDashImpactedMetricsByShowcaseCategoryV1(): sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq;
    /**
     * Sample request for relevanceFashionDashImpactedMetricsBySkuV1
     * @returns {sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq}
     */
    relevanceFashionDashImpactedMetricsBySkuV1(): sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq;
    /**
     * Sample request for relevanceFashionDashListShowcaseCategoriesV1
     * @returns {sdkFuncRelevanceFashionDashListShowcaseCategoriesReq}
     */
    relevanceFashionDashListShowcaseCategoriesV1(): sdkFuncRelevanceFashionDashListShowcaseCategoriesReq;
    /**
     * Sample request for relevanceFashionFbtV1
     * @returns {sdkFuncRelevanceFashionFbtReq}
     */
    relevanceFashionFbtV1(): sdkFuncRelevanceFashionFbtReq;
    /**
     * Sample request for tokensAccessV1
     * @returns {sdkFuncTokensAccessReq}
     */
    tokensAccessV1(): sdkFuncTokensAccessReq;
    /**
     * Sample request for tokensIngestV1
     * @returns {sdkFuncTokensIngestReq}
     */
    tokensIngestV1(): sdkFuncTokensIngestReq;
}
declare class SdkFuncs {
    /**
     * @private
     * @type {Services}
     */
    _services;
    samples: () => any;
    auth: () => any;
    dash: () => any;
    infer: () => any;
    ingest: () => any;
    relevance: () => any;
    tokens: () => any;
    /**
     * Constructs an SdkFuncs instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services: Services);
    /**
     * Auth Me
     *
     * Retrieves authenticated user profile metadata and identity information.
     *
     * @param {sdkFuncAuthMeReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthMeOutput>}
     */
    authMeV1(req: sdkFuncAuthMeReq, opts?: ServiceOptions): Promise<sdkFuncAuthMeOutput>;
    /**
     * Auth Sign In
     *
     * Authenticates a user with email and password via PKCE and caches credentials.
     *
     * @param {sdkFuncAuthSignInReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthSignInOutput>}
     */
    authSignInV1(req: sdkFuncAuthSignInReq, opts?: ServiceOptions): Promise<sdkFuncAuthSignInOutput>;
    /**
     * Auth Sign Out
     *
     * Revokes active user session on the server and removes stored credentials.
     *
     * @param {sdkFuncAuthSignOutReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthSignOutOutput>}
     */
    authSignOutV1(req: sdkFuncAuthSignOutReq, opts?: ServiceOptions): Promise<sdkFuncAuthSignOutOutput>;
    /**
     * Auth Sign Up
     *
     * Registers a new user account with email and password credentials.
     *
     * @param {sdkFuncAuthSignUpReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthSignUpOutput>}
     */
    authSignUpV1(req: sdkFuncAuthSignUpReq, opts?: ServiceOptions): Promise<sdkFuncAuthSignUpOutput>;
    /**
     * Dash Query
     *
     * Executes pre-aggregated analytical SQL queries against local SQLite dashboard bundles.
     *
     * @param {sdkFuncDashQueryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncDashQueryOutput>}
     */
    dashQueryV1(req: sdkFuncDashQueryReq, opts?: ServiceOptions): Promise<sdkFuncDashQueryOutput>;
    /**
     * Infer Metadata
     *
     * Inspects tensor signatures and input/output shapes of registered ML models.
     *
     * @param {sdkFuncInferMetadataReq} req
     * @param {(req: sdkFuncInferMetadataReq, results: sdkFuncInferMetadataOutput) => Promise<sdkFuncInferMetadataSelected>} [selectResults] - picks which of the recommended skus are shown and may attach your own data to each in enriched; default: for each result, in order, the first sku not in req.input.skus (the cart) and not already picked, with the rating of that result; no duplicates, and results with no such sku are skipped
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncInferMetadataSelected>}
     */
    inferMetadataV1(req: sdkFuncInferMetadataReq, selectResults?: (req: sdkFuncInferMetadataReq, results: sdkFuncInferMetadataOutput) => Promise<sdkFuncInferMetadataSelected>, opts?: ServiceOptions): Promise<sdkFuncInferMetadataSelected>;
    /**
     * Infer Run
     *
     * Executes model scoring pipeline against local SQLite models.
     *
     * @param {sdkFuncInferRunReq} req
     * @param {(req: sdkFuncInferRunReq, results: sdkFuncInferRunOutput) => Promise<sdkFuncInferRunSelected>} [selectResults] - picks which of the recommended skus are shown and may attach your own data to each in enriched; default: for each result, in order, the first sku not in req.input.skus (the cart) and not already picked, with the rating of that result; no duplicates, and results with no such sku are skipped
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncInferRunSelected>}
     */
    inferRunV1(req: sdkFuncInferRunReq, selectResults?: (req: sdkFuncInferRunReq, results: sdkFuncInferRunOutput) => Promise<sdkFuncInferRunSelected>, opts?: ServiceOptions): Promise<sdkFuncInferRunSelected>;
    /**
     * Ingest Upload
     *
     * Streams records or NDJSON files into the platform data lake.
     *
     * @param {sdkFuncIngestUploadReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncIngestUploadOutput>}
     */
    ingestUploadV1(req: sdkFuncIngestUploadReq, opts?: ServiceOptions): Promise<sdkFuncIngestUploadOutput>;
    /**
     * Get Attached Revenue
     *
     * Gets the revenue attached to recommendations for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashAttachedRevenueReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashAttachedRevenueOutput>}
     */
    relevanceFashionDashAttachedRevenueV1(req: sdkFuncRelevanceFashionDashAttachedRevenueReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashAttachedRevenueOutput>;
    /**
     * Get Coverage
     *
     * Gets the recommendation coverage of the catalog for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashCoverageReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashCoverageOutput>}
     */
    relevanceFashionDashCoverageV1(req: sdkFuncRelevanceFashionDashCoverageReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashCoverageOutput>;
    /**
     * Get Display Metrics Status
     *
     * Gets recommendation metrics, revenue, session counts, and uplift status by display for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashDisplayMetricsStatusReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput>}
     */
    relevanceFashionDashDisplayMetricsStatusV1(req: sdkFuncRelevanceFashionDashDisplayMetricsStatusReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput>;
    /**
     * Get Funnel
     *
     * Gets the event counts of the recommendation funnel for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashFunnelReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashFunnelOutput>}
     */
    relevanceFashionDashFunnelV1(req: sdkFuncRelevanceFashionDashFunnelReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashFunnelOutput>;
    /**
     * Get Metrics by Category
     *
     * Gets the metrics impacted by recommendations by showcase category for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput>}
     */
    relevanceFashionDashImpactedMetricsByShowcaseCategoryV1(req: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput>;
    /**
     * Get Metrics by SKU
     *
     * Gets the metrics impacted by recommendations by SKU for a store and period.
     *
     * @param {sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput>}
     */
    relevanceFashionDashImpactedMetricsBySkuV1(req: sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput>;
    /**
     * List Showcase Categories
     *
     * Lists the showcase categories of a store.
     *
     * @param {sdkFuncRelevanceFashionDashListShowcaseCategoriesReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput>}
     */
    relevanceFashionDashListShowcaseCategoriesV1(req: sdkFuncRelevanceFashionDashListShowcaseCategoriesReq, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput>;
    /**
     * Get Bought Together
     *
     * Infers the SKUs frequently bought together with the given SKUs for a store.
     *
     * @param {sdkFuncRelevanceFashionFbtReq} req
     * @param {(req: sdkFuncRelevanceFashionFbtReq, results: sdkFuncRelevanceFashionFbtOutput) => Promise<sdkFuncRelevanceFashionFbtSelected>} [selectResults] - picks which of the recommended skus are shown and may attach your own data to each in enriched; default: for each result, in order, the first sku not in req.input.skus (the cart) and not already picked, with the rating of that result; no duplicates, and results with no such sku are skipped
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionFbtSelected>}
     */
    relevanceFashionFbtV1(req: sdkFuncRelevanceFashionFbtReq, selectResults?: (req: sdkFuncRelevanceFashionFbtReq, results: sdkFuncRelevanceFashionFbtOutput) => Promise<sdkFuncRelevanceFashionFbtSelected>, opts?: ServiceOptions): Promise<sdkFuncRelevanceFashionFbtSelected>;
    /**
     * Tokens Access
     *
     * Retrieves a guaranteed-valid user access token string, silently refreshing if expired.
     *
     * @param {sdkFuncTokensAccessReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncTokensAccessOutput>}
     */
    tokensAccessV1(req: sdkFuncTokensAccessReq, opts?: ServiceOptions): Promise<sdkFuncTokensAccessOutput>;
    /**
     * Tokens Ingest
     *
     * Retrieves and caches a signed ingest token for a target dataset.
     *
     * @param {sdkFuncTokensIngestReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncTokensIngestOutput>}
     */
    tokensIngestV1(req: sdkFuncTokensIngestReq, opts?: ServiceOptions): Promise<sdkFuncTokensIngestOutput>;
}
export { SdkFuncs, FuncSamples, AuthFuncs, AuthFuncSamples, DashFuncs, DashFuncSamples, InferFuncs, InferFuncSamples, IngestFuncs, IngestFuncSamples, RelevanceFuncs, RelevanceFuncSamples, TokensFuncs, TokensFuncSamples };
/**
 * Activates a scheduler for the relevance fashion main pipeline on a dataset..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for schedulerActivateRelevanceFashionRelevanceFashionMain.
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
 * Sample request for startRelevanceFashionRelevanceFashionBatchIngest.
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
 * Sample request for startRelevanceFashionRelevanceFashionMain.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Lists all pipeline schedulers configured for a dataset..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for schedulerList.
 * @returns {Object}
 */
export declare function sample(): Object;
export declare class PipeApiSamples {
    get(): Object;
    list(): Object;
    schedulerActivateRelevanceFashionRelevanceFashionMain(): Object;
    schedulerDeactivateRelevanceFashionRelevanceFashionMain(): Object;
    schedulerList(): Object;
    startRelevanceFashionRelevanceFashionBatchIngest(): Object;
    startRelevanceFashionRelevanceFashionMain(): Object;
}
export declare class PipeApis {
    _services: any;
    samples: PipeApiSamples;
    constructor(services: any);
    get(req: any, opts: any): Promise<any>;
    list(req: any, opts: any): Promise<any>;
    schedulerActivateRelevanceFashionRelevanceFashionMain(req: any, opts: any): Promise<any>;
    schedulerDeactivateRelevanceFashionRelevanceFashionMain(req: any, opts: any): Promise<any>;
    schedulerList(req: any, opts: any): Promise<any>;
    startRelevanceFashionRelevanceFashionBatchIngest(req: any, opts: any): Promise<any>;
    startRelevanceFashionRelevanceFashionMain(req: any, opts: any): Promise<any>;
}
/**
 * Lists the pipelines of a dataset, optionally filtered, with cursor pagination..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for list.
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
 * Sample request for get.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Deactivates a scheduler for the relevance fashion main pipeline on a dataset..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for schedulerDeactivateRelevanceFashionRelevanceFashionMain.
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
 * Sample request for eventRelevanceFashionEvent.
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
 * Sample request for lastBatchSummary.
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
 * Sample request for streamRelevanceFashionEvent.
 * @returns {Object}
 */
export declare function sample(): Object;
export declare class IngestApiSamples {
    eventRelevanceFashionCatalog(): Object;
    eventRelevanceFashionEvent(): Object;
    getUrl(): Object;
    lastBatchSummary(): Object;
    streamRelevanceFashionCatalog(): Object;
    streamRelevanceFashionEvent(): Object;
}
export declare class IngestApis {
    _services: any;
    samples: IngestApiSamples;
    constructor(services: any);
    eventRelevanceFashionCatalog(req: any, opts: any): Promise<any>;
    eventRelevanceFashionEvent(req: any, opts: any): Promise<any>;
    getUrl(req: any, opts: any): Promise<any>;
    lastBatchSummary(req: any, opts: any): Promise<any>;
    streamRelevanceFashionCatalog(req: any, opts: any): Promise<any>;
    streamRelevanceFashionEvent(req: any, opts: any): Promise<any>;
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
 * Sample request for streamRelevanceFashionCatalog.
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
 * Sample request for eventRelevanceFashionCatalog.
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
 * Sample request for getUrl.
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
 * Sample request for tableGet.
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
 * Sample request for updatePaymentAutoRenew.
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
 * Sample request for listPayments.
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
 * Sample request for resultRelevanceFashionCatalog.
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
 * Sample request for stripeCheckout.
 * @returns {Object}
 */
export declare function sample(): Object;
export declare class DatasetApiSamples {
    createCustomerPortal(): Object;
    createStore(): Object;
    datasetSolutions(): Object;
    domainGet(): Object;
    getSubscription(): Object;
    listDatasets(): Object;
    listPayments(): Object;
    listPlans(): Object;
    listStores(): Object;
    modelGet(): Object;
    resultLastBatchSummary(): Object;
    resultRelevanceFashionCatalog(): Object;
    sampleFraction(): Object;
    signedUrl(): Object;
    storeDisplayCreate(): Object;
    storeDisplayList(): Object;
    stripeCheckout(): Object;
    tableGet(): Object;
    tableList(): Object;
    updatePaymentAutoRenew(): Object;
    updateSubscriptionPlan(): Object;
}
export declare class DatasetApis {
    _services: any;
    samples: DatasetApiSamples;
    constructor(services: any);
    createCustomerPortal(req: any, opts: any): Promise<any>;
    createStore(req: any, opts: any): Promise<any>;
    datasetSolutions(req: any, opts: any): Promise<any>;
    domainGet(req: any, opts: any): Promise<any>;
    getSubscription(req: any, opts: any): Promise<any>;
    listDatasets(req: any, opts: any): Promise<any>;
    listPayments(req: any, opts: any): Promise<any>;
    listPlans(req: any, opts: any): Promise<any>;
    listStores(req: any, opts: any): Promise<any>;
    modelGet(req: any, opts: any): Promise<any>;
    resultLastBatchSummary(req: any, opts: any): Promise<any>;
    resultRelevanceFashionCatalog(req: any, opts: any): Promise<any>;
    sampleFraction(req: any, opts: any): Promise<any>;
    signedUrl(req: any, opts: any): Promise<any>;
    storeDisplayCreate(req: any, opts: any): Promise<any>;
    storeDisplayList(req: any, opts: any): Promise<any>;
    stripeCheckout(req: any, opts: any): Promise<any>;
    tableGet(req: any, opts: any): Promise<any>;
    tableList(req: any, opts: any): Promise<any>;
    updatePaymentAutoRenew(req: any, opts: any): Promise<any>;
    updateSubscriptionPlan(req: any, opts: any): Promise<any>;
}
/**
 * Lists displays configured for a store in a dataset..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for storeDisplayList.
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
 * Sample request for getSubscription.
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
 * Sample request for listDatasets.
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
 * Sample request for updateSubscriptionPlan.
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
 * Sample request for resultLastBatchSummary.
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
 * Sample request for createCustomerPortal.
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
 * Sample request for tableList.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Lists all available subscription pricing plans for a solution product..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for listPlans.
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
 * Sample request for datasetSolutions.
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
 * Sample request for domainGet.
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
 * Sample request for storeDisplayCreate.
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
 * Sample request for signedUrl.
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
 * Registers a new store in a dataset..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for createStore.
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
 * Sample request for listStores.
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
 * Sample request for modelGet.
 * @returns {Object}
 */
export declare function sample(): Object;
/**
 * Runs a prediction of a dataset model version on the inference service (tfinfer), sending the model inputs and the model partitions and returning the model outputs..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for modelPredict.
 * @returns {Object}
 */
export declare function sample(): Object;
export declare class TfApiSamples {
    modelMetadata(): Object;
    modelPredict(): Object;
}
export declare class TfApis {
    _services: any;
    samples: TfApiSamples;
    constructor(services: any);
    modelMetadata(req: any, opts: any): Promise<any>;
    modelPredict(req: any, opts: any): Promise<any>;
}
/**
 * Gets the input and output tensors of a model version..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for modelMetadata.
 * @returns {Object}
 */
export declare function sample(): Object;
type Services = import("../services/services.js").Services;
type ServiceOptions = import("../invoker/invoker.js").ServiceOptions;
type i6JsonEmbedded<T> = T;
type Grant = 1 | 2 | 4 | 8 | number;
type apiDatasetCreateCustomerPortalParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetCreateCustomerPortalReq = {
    params: apiDatasetCreateCustomerPortalParams;
    payload: apiDatasetCreateCustomerPortalReqPayload;
};
type apiDatasetCreateCustomerPortalReqPayload = {
    /**
     * - [Go: string] Preferred locale for customer portal.
     */
    locale: string;
    /**
     * - [Go: string] Return URL after customer portal session.
     */
    return_url: string;
};
type apiDatasetCreateCustomerPortalResp = {
    payload: apiDatasetCreateCustomerPortalRespPayload;
};
type apiDatasetCreateCustomerPortalRespPayload = {
    /**
     * - [Go: string] Stripe customer portal URL.
     */
    url: string;
};
type apiDatasetCreateStoreParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetCreateStoreReq = {
    params: apiDatasetCreateStoreParams;
    payload: apiDatasetCreateStoreReqPayload;
};
type apiDatasetCreateStoreReqPayload = {
    /**
     * - Store details.
     */
    store: apiDatasetCreateStoreReqPayloadStore;
};
type apiDatasetCreateStoreReqPayloadStore = {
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
    solution_domains: Array<apiDatasetCreateStoreReqPayloadStoreSolutionDomainsElement>;
};
type apiDatasetCreateStoreReqPayloadStoreSolutionDomainsElement = string;
type apiDatasetCreateStoreResp = object;
type apiDatasetDatasetSolutionsParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetDatasetSolutionsReq = {
    params: apiDatasetDatasetSolutionsParams;
};
type apiDatasetDatasetSolutionsResp = {
    payload: apiDatasetDatasetSolutionsRespPayload;
};
type apiDatasetDatasetSolutionsRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Active solutions enabled on the dataset.
     */
    solutions: Array<apiDatasetDatasetSolutionsRespPayloadSolutionsElement>;
};
type apiDatasetDatasetSolutionsRespPayloadSolutionsElement = string;
type apiDatasetDomainGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetDomainGetQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
};
type apiDatasetDomainGetReq = {
    params: apiDatasetDomainGetParams;
    query: apiDatasetDomainGetQuery;
};
type apiDatasetDomainGetResp = {
    payload: apiDatasetDomainGetRespPayload;
};
type apiDatasetDomainGetRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Solution domain mappings.
     */
    solutions: Array<apiDatasetDomainGetRespPayloadSolutionsElement>;
    /**
     * - [Go: storeid.StoreId] Store ID queried.
     */
    store_id: string;
};
type apiDatasetDomainGetRespPayloadSolutionsElement = {
    /**
     * - [Go: domain.Domain]
     */
    domain: string;
    /**
     * - [Go: solution.Solution]
     */
    solution: string;
};
type apiDatasetGetSubscriptionParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution product.
     */
    solution: string;
};
type apiDatasetGetSubscriptionReq = {
    params: apiDatasetGetSubscriptionParams;
};
type apiDatasetGetSubscriptionResp = {
    payload: apiDatasetGetSubscriptionRespPayload;
};
type apiDatasetGetSubscriptionRespPayload = {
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
type apiDatasetListDatasetsParams = {
    /**
     * - [Go: string] User identifier (id).
     */
    userId: string;
};
type apiDatasetListDatasetsReq = {
    params: apiDatasetListDatasetsParams;
};
type apiDatasetListDatasetsResp = {
    payload: apiDatasetListDatasetsRespPayload;
};
type apiDatasetListDatasetsRespPayload = {
    /**
     * - List of datasets available to the user.
     */
    datasets: Array<apiDatasetListDatasetsRespPayloadDatasetsElement>;
};
type apiDatasetListDatasetsRespPayloadDatasetsElement = {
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
type apiDatasetListPaymentsParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetListPaymentsReq = {
    params: apiDatasetListPaymentsParams;
};
type apiDatasetListPaymentsResp = {
    payload: apiDatasetListPaymentsRespPayload;
};
type apiDatasetListPaymentsRespPayload = {
    /**
     * - Payment invoice records.
     */
    payments: Array<apiDatasetListPaymentsRespPayloadPaymentsElement>;
};
type apiDatasetListPaymentsRespPayloadPaymentsElement = {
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
    lines: Array<apiDatasetListPaymentsRespPayloadPaymentsElementLinesElement>;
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
type apiDatasetListPaymentsRespPayloadPaymentsElementLinesElement = {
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
type apiDatasetListPlansParams = {
    /**
     * - [Go: solution.Solution] Solution product identifier.
     */
    solution: string;
};
type apiDatasetListPlansReq = {
    params: apiDatasetListPlansParams;
};
type apiDatasetListPlansResp = {
    payload: apiDatasetListPlansRespPayload;
};
type apiDatasetListPlansRespPayload = {
    /**
     * - Available subscription plans.
     */
    plans: Array<apiDatasetListPlansRespPayloadPlansElement>;
};
type apiDatasetListPlansRespPayloadPlansElement = {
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
type apiDatasetListStoresParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetListStoresReq = {
    params: apiDatasetListStoresParams;
};
type apiDatasetListStoresResp = {
    payload: apiDatasetListStoresRespPayload;
};
type apiDatasetListStoresRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Stores configured for the dataset.
     */
    stores: Array<apiDatasetListStoresRespPayloadStoresElement>;
};
type apiDatasetListStoresRespPayloadStoresElement = {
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
    solution_domains: Array<apiDatasetListStoresRespPayloadStoresElementSolutionDomainsElement>;
};
type apiDatasetListStoresRespPayloadStoresElementSolutionDomainsElement = string;
type apiDatasetModelGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Model name.
     */
    model_name: string;
};
type apiDatasetModelGetReq = {
    params: apiDatasetModelGetParams;
    payload: apiDatasetModelGetReqPayload;
};
type apiDatasetModelGetReqPayload = {
    /**
     * - Partition key-value pairs.
     */
    model_partitions: Record<apiDatasetModelGetReqPayloadModelPartitionsKey, apiDatasetModelGetReqPayloadModelPartitionsValue>;
    /**
     * - [Go: string] Model version.
     */
    model_version: string;
};
type apiDatasetModelGetReqPayloadModelPartitionsKey = string;
type apiDatasetModelGetReqPayloadModelPartitionsValue = string;
type apiDatasetModelGetResp = {
    payload: apiDatasetModelGetRespPayload;
};
type apiDatasetModelGetRespPayload = {
    /**
     * - List of model files with signed access URLs.
     */
    urls: Array<apiDatasetModelGetRespPayloadUrlsElement>;
};
type apiDatasetModelGetRespPayloadUrlsElement = {
    /**
     * - [Go: string] File name.
     */
    name: string;
    /**
     * - [Go: string] Signed URL.
     */
    url: string;
};
type apiDatasetResultLastBatchSummaryParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset.
     */
    dataset: string;
};
type apiDatasetResultLastBatchSummaryQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
    /**
     * - [Go: laketbnamez.TableName] Table of the batch in question.
     */
    table: string;
};
type apiDatasetResultLastBatchSummaryReq = {
    params: apiDatasetResultLastBatchSummaryParams;
    query: apiDatasetResultLastBatchSummaryQuery;
};
type apiDatasetResultLastBatchSummaryResp = {
    payload: apiDatasetResultLastBatchSummaryRespPayload;
};
type apiDatasetResultLastBatchSummaryRespPayload = {
    /**
     * - Summary of the batch data loaded into the store datalake.
     */
    data: apiDatasetResultLastBatchSummaryRespPayloadData;
};
type apiDatasetResultLastBatchSummaryRespPayloadData = {
    /**
     * - Summaries of distinct and null counts per column.
     */
    column_summaries: Array<apiDatasetResultLastBatchSummaryRespPayloadDataColumnSummariesElement>;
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
type apiDatasetResultLastBatchSummaryRespPayloadDataColumnSummariesElement = {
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
type apiDatasetResultRelevanceFashionCatalogParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset.
     */
    dataset: string;
};
type apiDatasetResultRelevanceFashionCatalogQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
};
type apiDatasetResultRelevanceFashionCatalogReq = {
    params: apiDatasetResultRelevanceFashionCatalogParams;
    query: apiDatasetResultRelevanceFashionCatalogQuery;
};
type apiDatasetResultRelevanceFashionCatalogResp = {
    payload: apiDatasetResultRelevanceFashionCatalogRespPayload;
};
type apiDatasetResultRelevanceFashionCatalogRespPayload = {
    /**
     * - Store simple catalog loaded from the datalake file.
     */
    data: Array<apiDatasetResultRelevanceFashionCatalogRespPayloadDataElement>;
};
type apiDatasetResultRelevanceFashionCatalogRespPayloadDataElement = {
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
type apiDatasetSignedUrlParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetSignedUrlReq = {
    params: apiDatasetSignedUrlParams;
    payload: apiDatasetSignedUrlReqPayload;
};
type apiDatasetSignedUrlReqPayload = {
    /**
     * - Paths to sign.
     */
    paths: Array<apiDatasetSignedUrlReqPayloadPathsElement>;
};
type apiDatasetSignedUrlReqPayloadPathsElement = {
    /**
     * - [Go: fszsignmethod.SignMethod]
     */
    method: string;
    /**
     * - [Go: laketbpathz.Path]
     */
    path: string;
};
type apiDatasetSignedUrlResp = {
    payload: apiDatasetSignedUrlRespPayload;
};
type apiDatasetSignedUrlRespPayload = {
    /**
     * - Signed URLs.
     */
    urls: Array<apiDatasetSignedUrlRespPayloadUrlsElement>;
};
type apiDatasetSignedUrlRespPayloadUrlsElement = {
    /**
     * - [Go: string]
     */
    url: string;
};
type apiDatasetStoreDisplayCreateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetStoreDisplayCreateReq = {
    params: apiDatasetStoreDisplayCreateParams;
    payload: apiDatasetStoreDisplayCreateReqPayload;
};
type apiDatasetStoreDisplayCreateReqPayload = {
    /**
     * - Store display details.
     */
    display: apiDatasetStoreDisplayCreateReqPayloadDisplay;
    /**
     * - [Go: storeid.StoreId] Store ID.
     */
    store_id: string;
};
type apiDatasetStoreDisplayCreateReqPayloadDisplay = {
    /**
     * - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store display.
     */
    name: string;
};
type apiDatasetStoreDisplayCreateResp = {
    payload: apiDatasetStoreDisplayCreateRespPayload;
};
type apiDatasetStoreDisplayCreateRespPayload = {
    /**
     * - Created store display details.
     */
    display: apiDatasetStoreDisplayCreateRespPayloadDisplay;
};
type apiDatasetStoreDisplayCreateRespPayloadDisplay = {
    /**
     * - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store display.
     */
    name: string;
};
type apiDatasetStoreDisplayListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetStoreDisplayListQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to filter displays.
     */
    store_id: string;
};
type apiDatasetStoreDisplayListReq = {
    params: apiDatasetStoreDisplayListParams;
    query: apiDatasetStoreDisplayListQuery;
};
type apiDatasetStoreDisplayListResp = {
    payload: apiDatasetStoreDisplayListRespPayload;
};
type apiDatasetStoreDisplayListRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Displays configured for the store.
     */
    displays: Array<apiDatasetStoreDisplayListRespPayloadDisplaysElement>;
    /**
     * - [Go: storeid.StoreId] Store ID queried.
     */
    store_id: string;
};
type apiDatasetStoreDisplayListRespPayloadDisplaysElement = {
    /**
     * - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
     */
    id: string;
    /**
     * - [Go: string] Human-readable name of the store display.
     */
    name: string;
};
type apiDatasetStripeCheckoutReq = {
    payload: apiDatasetStripeCheckoutReqPayload;
};
type apiDatasetStripeCheckoutReqPayload = {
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
type apiDatasetStripeCheckoutResp = {
    payload: apiDatasetStripeCheckoutRespPayload;
};
type apiDatasetStripeCheckoutRespPayload = {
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
type apiDatasetTableGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Table file path without scheme.
     */
    path: string;
};
type apiDatasetTableGetReq = {
    params: apiDatasetTableGetParams;
};
type apiDatasetTableGetResp = {
    headers: apiDatasetTableGetRespHeaders;
};
type apiDatasetTableGetRespHeaders = {
    /**
     * - [Go: string] Redirect location URL.
     */
    location: string;
};
type apiDatasetTableListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetTableListQuery = {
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
type apiDatasetTableListReq = {
    params: apiDatasetTableListParams;
    query: apiDatasetTableListQuery;
};
type apiDatasetTableListResp = {
    payload: apiDatasetTableListRespPayload;
};
type apiDatasetTableListRespPayload = {
    /**
     * - Files and tables found.
     */
    files: Array<apiDatasetTableListRespPayloadFilesElement>;
    /**
     * - [Go: string] Next page pagination cursor.
     */
    next_cursor: string;
};
type apiDatasetTableListRespPayloadFilesElement = {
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
type apiDatasetUpdatePaymentAutoRenewParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution domain.
     */
    solution: string;
};
type apiDatasetUpdatePaymentAutoRenewReq = {
    params: apiDatasetUpdatePaymentAutoRenewParams;
    payload: apiDatasetUpdatePaymentAutoRenewReqPayload;
};
type apiDatasetUpdatePaymentAutoRenewReqPayload = {
    /**
     * - [Go: bool] Auto-renew preference flag.
     */
    auto_renew: boolean;
};
type apiDatasetUpdatePaymentAutoRenewResp = object;
type apiDatasetUpdateSubscriptionPlanParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution product.
     */
    solution: string;
};
type apiDatasetUpdateSubscriptionPlanReq = {
    params: apiDatasetUpdateSubscriptionPlanParams;
    payload: apiDatasetUpdateSubscriptionPlanReqPayload;
};
type apiDatasetUpdateSubscriptionPlanReqPayload = {
    /**
     * - [Go: string] Lookup key of new Stripe price.
     */
    plan: string;
};
type apiDatasetUpdateSubscriptionPlanResp = object;
type apiIngestEventRelevanceFashionCatalogParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the catalog data.
     */
    dataset: string;
};
type apiIngestEventRelevanceFashionCatalogReq = {
    params: apiIngestEventRelevanceFashionCatalogParams;
    payload: apiIngestEventRelevanceFashionCatalogReqPayload;
};
type apiIngestEventRelevanceFashionCatalogReqPayload = {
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
type apiIngestEventRelevanceFashionCatalogResp = object;
type apiIngestEventRelevanceFashionEventParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the event data.
     */
    dataset: string;
};
type apiIngestEventRelevanceFashionEventReq = {
    params: apiIngestEventRelevanceFashionEventParams;
    payload: apiIngestEventRelevanceFashionEventReqPayload;
};
type apiIngestEventRelevanceFashionEventReqPayload = {
    /**
     * - AddToCart event payload. SkuId is required; price must be non-negative.
     */
    add_to_cart: apiIngestEventRelevanceFashionEventReqPayloadAddToCart;
    /**
     * - Click event payload. SkuId is required; price must be non-negative.
     */
    click: apiIngestEventRelevanceFashionEventReqPayloadClick;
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
    purchase: apiIngestEventRelevanceFashionEventReqPayloadPurchase;
    /**
     * - Recraw event payload representing raw recommendations. RecId, ModelId, and Payload are required.
     */
    recraw: apiIngestEventRelevanceFashionEventReqPayloadRecraw;
    /**
     * - Recshow event payload representing displayed recommendations. RecId and Payload are required.
     */
    recshow: apiIngestEventRelevanceFashionEventReqPayloadRecshow;
    /**
     * - RemoveFromCart event payload. SkuId is required; price must be non-negative.
     */
    remove_from_cart: apiIngestEventRelevanceFashionEventReqPayloadRemoveFromCart;
    /**
     * - Search event payload. Text is required.
     */
    search: apiIngestEventRelevanceFashionEventReqPayloadSearch;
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
type apiIngestEventRelevanceFashionEventReqPayloadAddToCart = {
    /**
     * - [Go: float64] Price of the added SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
type apiIngestEventRelevanceFashionEventReqPayloadClick = {
    /**
     * - [Go: float64] Price of the clicked SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
type apiIngestEventRelevanceFashionEventReqPayloadPurchase = {
    /**
     * - [Go: string] Order identifier (required).
     */
    order_id: string;
    /**
     * - List of purchased SKUs (must not be empty).
     */
    skus: Array<apiIngestEventRelevanceFashionEventReqPayloadPurchaseSkusElement>;
};
type apiIngestEventRelevanceFashionEventReqPayloadPurchaseSkusElement = {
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
type apiIngestEventRelevanceFashionEventReqPayloadRecraw = {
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
type apiIngestEventRelevanceFashionEventReqPayloadRecshow = {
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
type apiIngestEventRelevanceFashionEventReqPayloadRemoveFromCart = {
    /**
     * - [Go: float64] Price of the removed SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
type apiIngestEventRelevanceFashionEventReqPayloadSearch = {
    /**
     * - [Go: string] Search query text (required).
     */
    text: string;
};
type apiIngestEventRelevanceFashionEventResp = object;
type apiIngestGetUrlParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
     */
    dataset: string;
};
type apiIngestGetUrlReq = {
    params: apiIngestGetUrlParams;
    payload: apiIngestGetUrlReqPayload;
};
type apiIngestGetUrlReqPayload = {
    /**
     * - [Go: int] Number of presigned upload URLs to generate.
     */
    amount: number;
    /**
     * - Partition key/value pairs that select the table partition the files are ingested into.
     */
    partitions: Record<apiIngestGetUrlReqPayloadPartitionsKey, apiIngestGetUrlReqPayloadPartitionsValue>;
    /**
     * - [Go: laketbnamez.TableName] Name of the table, inside the dataset, that receives the uploaded files.
     */
    table: string;
};
type apiIngestGetUrlReqPayloadPartitionsKey = string;
type apiIngestGetUrlReqPayloadPartitionsValue = string;
type apiIngestGetUrlResp = {
    payload: apiIngestGetUrlRespPayload;
};
type apiIngestGetUrlRespPayload = {
    /**
     * - [Go: string] Ingestion token that identifies this ingestion and ties the uploaded files together.
     */
    ingest_id: string;
    /**
     * - Presigned PUT URLs, one per requested file; upload each file to its URL.
     */
    uploads: Array<apiIngestGetUrlRespPayloadUploadsElement>;
};
type apiIngestGetUrlRespPayloadUploadsElement = string;
type apiIngestLastBatchSummaryParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
     */
    dataset: string;
};
type apiIngestLastBatchSummaryQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID associated with the ingestion.
     */
    store_id: string;
    /**
     * - [Go: laketbnamez.TableName] Name of the table inside the dataset.
     */
    table: string;
};
type apiIngestLastBatchSummaryReq = {
    params: apiIngestLastBatchSummaryParams;
    query: apiIngestLastBatchSummaryQuery;
};
type apiIngestLastBatchSummaryResp = {
    payload: apiIngestLastBatchSummaryRespPayload;
};
type apiIngestLastBatchSummaryRespPayload = {
    /**
     * - Summaries of distinct and null counts per column.
     */
    column_summaries: Array<apiIngestLastBatchSummaryRespPayloadColumnSummariesElement>;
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
type apiIngestLastBatchSummaryRespPayloadColumnSummariesElement = {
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
type apiIngestStreamRelevanceFashionCatalogParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the stream data.
     */
    dataset: string;
};
type apiIngestStreamRelevanceFashionCatalogReq = {
    params: apiIngestStreamRelevanceFashionCatalogParams;
    payload: apiIngestStreamRelevanceFashionCatalogReqPayload;
};
type apiIngestStreamRelevanceFashionCatalogReqPayload = {
    /**
     * - Catalog items to ingest.
     */
    data: Array<apiIngestStreamRelevanceFashionCatalogReqPayloadDataElement>;
};
type apiIngestStreamRelevanceFashionCatalogReqPayloadDataElement = {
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
type apiIngestStreamRelevanceFashionCatalogResp = {
    payload: apiIngestStreamRelevanceFashionCatalogRespPayload;
};
type apiIngestStreamRelevanceFashionCatalogRespPayload = {
    /**
     * - [Go: int] Number of ingested catalog items.
     */
    count: number;
};
type apiIngestStreamRelevanceFashionEventParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the stream data.
     */
    dataset: string;
};
type apiIngestStreamRelevanceFashionEventReq = {
    params: apiIngestStreamRelevanceFashionEventParams;
    payload: apiIngestStreamRelevanceFashionEventReqPayload;
};
type apiIngestStreamRelevanceFashionEventReqPayload = {
    /**
     * - Telemetry events to ingest.
     */
    data: Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElement>;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElement = {
    /**
     * - AddToCart event payload. Mutually exclusive with other payloads.
     */
    add_to_cart: apiIngestStreamRelevanceFashionEventReqPayloadDataElementAddToCart;
    /**
     * - Click event payload. Mutually exclusive with other payloads.
     */
    click: apiIngestStreamRelevanceFashionEventReqPayloadDataElementClick;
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
    purchase: apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchase;
    /**
     * - Recraw event payload. Mutually exclusive with other payloads.
     */
    recraw: apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecraw;
    /**
     * - Recshow event payload. Mutually exclusive with other payloads.
     */
    recshow: apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecshow;
    /**
     * - RemoveFromCart event payload. Mutually exclusive with other payloads.
     */
    remove_from_cart: apiIngestStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart;
    /**
     * - Search event payload. Mutually exclusive with other payloads.
     */
    search: apiIngestStreamRelevanceFashionEventReqPayloadDataElementSearch;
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
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementAddToCart = {
    /**
     * - [Go: float64] Price of the added SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementClick = {
    /**
     * - [Go: float64] Price of the clicked SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchase = {
    /**
     * - [Go: string] Order identifier (required).
     */
    order_id: string;
    /**
     * - List of purchased SKUs (must not be empty).
     */
    skus: Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement>;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement = {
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
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecraw = {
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
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecshow = {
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
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart = {
    /**
     * - [Go: float64] Price of the removed SKU (non-negative).
     */
    price: number;
    /**
     * - [Go: string] SKU identifier (required).
     */
    sku_id: string;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementSearch = {
    /**
     * - [Go: string] Search query text (required).
     */
    text: string;
};
type apiIngestStreamRelevanceFashionEventResp = {
    payload: apiIngestStreamRelevanceFashionEventRespPayload;
};
type apiIngestStreamRelevanceFashionEventRespPayload = {
    /**
     * - [Go: int] Number of ingested telemetry events.
     */
    count: number;
};
type apiPipeGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Pipeline id.
     */
    id: string;
};
type apiPipeGetReq = {
    params: apiPipeGetParams;
};
type apiPipeGetResp = {
    payload: apiPipeGetRespPayload;
};
type apiPipeGetRespPayload = {
    pipeline: apiPipeGetRespPayloadPipeline;
};
type apiPipeGetRespPayloadPipeline = {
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
    states: Array<apiPipeGetRespPayloadPipelineStatesElement>;
};
type apiPipeGetRespPayloadPipelineStatesElement = {
    /**
     * - [Go: string] State creation time.
     */
    created_at: string;
    /**
     * - Params of the run at this state.
     */
    params: Record<apiPipeGetRespPayloadPipelineStatesElementParamsKey, apiPipeGetRespPayloadPipelineStatesElementParamsValue>;
    /**
     * - [Go: string] State status.
     */
    status: string;
};
type apiPipeGetRespPayloadPipelineStatesElementParamsKey = string;
type apiPipeGetRespPayloadPipelineStatesElementParamsValue = any;
type apiPipeListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiPipeListQuery = {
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
type apiPipeListReq = {
    params: apiPipeListParams;
    query: apiPipeListQuery;
};
type apiPipeListResp = {
    payload: apiPipeListRespPayload;
};
type apiPipeListRespPayload = {
    /**
     * - [Go: string] Cursor for the next page.
     */
    cursor: string;
    /**
     * - List of pipelines.
     */
    pipelines: Array<apiPipeListRespPayloadPipelinesElement>;
};
type apiPipeListRespPayloadPipelinesElement = {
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
    states: Array<apiPipeListRespPayloadPipelinesElementStatesElement>;
};
type apiPipeListRespPayloadPipelinesElementStatesElement = {
    /**
     * - [Go: string] State creation time.
     */
    created_at: string;
    /**
     * - Params of the run at this state.
     */
    params: Record<apiPipeListRespPayloadPipelinesElementStatesElementParamsKey, apiPipeListRespPayloadPipelinesElementStatesElementParamsValue>;
    /**
     * - [Go: string] State status.
     */
    status: string;
};
type apiPipeListRespPayloadPipelinesElementStatesElementParamsKey = string;
type apiPipeListRespPayloadPipelinesElementStatesElementParamsValue = any;
type apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq = {
    params: apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainParams;
};
type apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainResp = object;
type apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq = {
    params: apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainParams;
};
type apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp = object;
type apiPipeSchedulerListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiPipeSchedulerListReq = {
    params: apiPipeSchedulerListParams;
};
type apiPipeSchedulerListResp = {
    payload: apiPipeSchedulerListRespPayload;
};
type apiPipeSchedulerListRespPayload = {
    /**
     * - Schedulers configured for the dataset.
     */
    schedulers: Array<apiPipeSchedulerListRespPayloadSchedulersElement>;
};
type apiPipeSchedulerListRespPayloadSchedulersElement = {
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
    params: Record<apiPipeSchedulerListRespPayloadSchedulersElementParamsKey, apiPipeSchedulerListRespPayloadSchedulersElementParamsValue>;
    /**
     * - [Go: string] Pipeline name.
     */
    pipename: string;
    /**
     * - [Go: solutiondomain.SolutionDomain] Solution domain of the pipeline.
     */
    solution_domain: string;
};
type apiPipeSchedulerListRespPayloadSchedulersElementParamsKey = string;
type apiPipeSchedulerListRespPayloadSchedulersElementParamsValue = string;
type apiPipeStartRelevanceFashionRelevanceFashionBatchIngestParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq = {
    params: apiPipeStartRelevanceFashionRelevanceFashionBatchIngestParams;
    payload: apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReqPayload;
};
type apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReqPayload = {
    /**
     * - [Go: string] Batch ingestion id.
     */
    ingest_id: string;
    /**
     * - [Go: laketbnamez.TableName] Table that received the batch.
     */
    table: string;
};
type apiPipeStartRelevanceFashionRelevanceFashionBatchIngestResp = {
    payload: apiPipeStartRelevanceFashionRelevanceFashionBatchIngestRespPayload;
};
type apiPipeStartRelevanceFashionRelevanceFashionBatchIngestRespPayload = {
    /**
     * - [Go: string] Pipeline run identifier.
     */
    id: string;
};
type apiPipeStartRelevanceFashionRelevanceFashionMainParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiPipeStartRelevanceFashionRelevanceFashionMainReq = {
    params: apiPipeStartRelevanceFashionRelevanceFashionMainParams;
};
type apiPipeStartRelevanceFashionRelevanceFashionMainResp = {
    payload: apiPipeStartRelevanceFashionRelevanceFashionMainRespPayload;
};
type apiPipeStartRelevanceFashionRelevanceFashionMainRespPayload = {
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
type apiTfModelMetadataParams = {
    /**
     * - [Go: string] Model name.
     */
    model_name: string;
    /**
     * - [Go: string] Model version.
     */
    version: string;
};
type apiTfModelMetadataReq = {
    params: apiTfModelMetadataParams;
};
type apiTfModelMetadataResp = {
    payload: apiTfModelMetadataRespPayload;
};
type apiTfModelMetadataRespPayload = {
    /**
     * - Model input tensors.
     */
    inputs: Array<apiTfModelMetadataRespPayloadInputsElement>;
    /**
     * - Model output tensors.
     */
    outputs: Array<apiTfModelMetadataRespPayloadOutputsElement>;
};
type apiTfModelMetadataRespPayloadInputsElement = {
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
    shape: Array<apiTfModelMetadataRespPayloadInputsElementShapeElement>;
};
type apiTfModelMetadataRespPayloadInputsElementShapeElement = number;
type apiTfModelMetadataRespPayloadOutputsElement = {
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
    shape: Array<apiTfModelMetadataRespPayloadOutputsElementShapeElement>;
};
type apiTfModelMetadataRespPayloadOutputsElementShapeElement = number;
type apiTfModelPredictParams = {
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
type apiTfModelPredictReq = {
    params: apiTfModelPredictParams;
    payload: apiTfModelPredictReqPayload;
};
type apiTfModelPredictReqPayload = {
    /**
     * - [Go: string] Model inputs.
     */
    inputs: string;
    /**
     * - Model partition key/value pairs.
     */
    model_partitions: Record<apiTfModelPredictReqPayloadModelPartitionsKey, apiTfModelPredictReqPayloadModelPartitionsValue>;
};
type apiTfModelPredictReqPayloadModelPartitionsKey = string;
type apiTfModelPredictReqPayloadModelPartitionsValue = string;
type apiTfModelPredictResp = {
    payload: apiTfModelPredictRespPayload;
};
type apiTfModelPredictRespPayload = {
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
type sdkFuncAuthMeInput = {
    /**
     * - [Go: string] Optional bearer access token override.
     */
    access_token: string;
};
type sdkFuncAuthMeOutput = {
    /**
     * - [Go: int64] Account creation timestamp in milliseconds since epoch.
     */
    created_at: number;
    /**
     * - [Go: string] Redacted user email address.
     */
    email_redacted: string;
    /**
     * - Linked authentication providers (e.g. password, google).
     */
    providers: Array<sdkFuncAuthMeOutputProvidersElement>;
    /**
     * - [Go: string] Unique user identifier.
     */
    user_id: string;
};
type sdkFuncAuthMeOutputProvidersElement = string;
type sdkFuncAuthMeReq = {
    input: sdkFuncAuthMeInput;
};
type sdkFuncAuthMeResp = {
    output: sdkFuncAuthMeOutput;
};
type sdkFuncAuthSignInInput = {
    /**
     * - [Go: string] Client application identifier.
     */
    app: string;
    /**
     * - [Go: string] Account email address.
     */
    email: string;
    /**
     * - [Go: string] Account password.
     */
    password: string;
};
type sdkFuncAuthSignInOutput = {
    /**
     * - [Go: int64] Expiration timestamp in seconds since epoch.
     */
    expires_at: number;
    /**
     * - [Go: string] User access token string.
     */
    user_access_token: string;
    /**
     * - [Go: string] Authenticated user identifier.
     */
    user_id: string;
    /**
     * - [Go: string] User refresh token string.
     */
    user_refresh_token: string;
};
type sdkFuncAuthSignInReq = {
    input: sdkFuncAuthSignInInput;
};
type sdkFuncAuthSignInResp = {
    output: sdkFuncAuthSignInOutput;
};
type sdkFuncAuthSignOutInput = {
    /**
     * - [Go: string] Optional refresh token to revoke on the server.
     */
    refresh_token: string;
};
type sdkFuncAuthSignOutOutput = {
    /**
     * - [Go: bool] Whether sign out and credential clearance succeeded.
     */
    ok: boolean;
};
type sdkFuncAuthSignOutReq = {
    input: sdkFuncAuthSignOutInput;
};
type sdkFuncAuthSignOutResp = {
    output: sdkFuncAuthSignOutOutput;
};
type sdkFuncAuthSignUpInput = {
    /**
     * - [Go: string] Client application identifier.
     */
    app: string;
    /**
     * - [Go: string] Account email address.
     */
    email: string;
    /**
     * - [Go: string] Account password.
     */
    password: string;
};
type sdkFuncAuthSignUpOutput = {
    /**
     * - [Go: string] Registration status (e.g. verification_email_sent).
     */
    status: string;
    /**
     * - [Go: string] Registered user identifier.
     */
    user_id: string;
};
type sdkFuncAuthSignUpReq = {
    input: sdkFuncAuthSignUpInput;
};
type sdkFuncAuthSignUpResp = {
    output: sdkFuncAuthSignUpOutput;
};
type sdkFuncDashQueryInput = {
    /**
     * - [Go: string] Named query identifier within the analytical dashboard table.
     */
    dash_name: string;
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Optional dynamic query parameter values.
     */
    params: Record<sdkFuncDashQueryInputParamsKey, sdkFuncDashQueryInputParamsValue>;
};
type sdkFuncDashQueryInputParamsKey = string;
type sdkFuncDashQueryInputParamsValue = any;
type sdkFuncDashQueryOutput = {
    /**
     * - [Go: any] Raw hydrated analytical results.
     */
    results: any;
    /**
     * - Analytical query result rows.
     */
    rows: Array<sdkFuncDashQueryOutputRowsElement>;
};
type sdkFuncDashQueryOutputRowsElement = any;
type sdkFuncDashQueryPartitions = {
    /**
     * - Partition values for filtering the analytical query.
     */
    partitions: Record<sdkFuncDashQueryPartitionsPartitionsKey, sdkFuncDashQueryPartitionsPartitionsValue>;
    /**
     * - [Go: string] Store or domain partition identifier.
     */
    store_id: string;
};
type sdkFuncDashQueryPartitionsPartitionsKey = string;
type sdkFuncDashQueryPartitionsPartitionsValue = string;
type sdkFuncDashQueryReq = {
    input: sdkFuncDashQueryInput;
    partitions: sdkFuncDashQueryPartitions;
};
type sdkFuncDashQueryResp = {
    output: sdkFuncDashQueryOutput;
};
type sdkFuncInferMetadataInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Registered ML model name.
     */
    model_name: string;
};
type sdkFuncInferMetadataOutput = {
    /**
     * - Model input tensors.
     */
    inputs: Array<sdkFuncInferMetadataOutputInputsElement>;
    /**
     * - Model output tensors.
     */
    outputs: Array<sdkFuncInferMetadataOutputOutputsElement>;
};
type sdkFuncInferMetadataOutputInputsElement = {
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
    shape: Array<sdkFuncInferMetadataOutputInputsElementShapeElement>;
};
type sdkFuncInferMetadataOutputInputsElementShapeElement = number;
type sdkFuncInferMetadataOutputOutputsElement = {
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
    shape: Array<sdkFuncInferMetadataOutputOutputsElementShapeElement>;
};
type sdkFuncInferMetadataOutputOutputsElementShapeElement = number;
type sdkFuncInferMetadataOutputResultsElementSkusElementEnriched = {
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
type sdkFuncInferMetadataPartitions = {
    /**
     * - [Go: string] Model version (e.g. v1).
     */
    version: string;
};
type sdkFuncInferMetadataReq = {
    input: sdkFuncInferMetadataInput;
    partitions: sdkFuncInferMetadataPartitions;
};
type sdkFuncInferMetadataResp = {
    output: sdkFuncInferMetadataOutput;
};
type sdkFuncInferMetadataSelected = {
    /**
     * - Skus to show, in the order selectResults returned them
     */
    results: Array<sdkFuncInferMetadataOutputResultsElementSkusElementEnriched>;
};
type sdkFuncInferRunInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: int] Maximum recommendation candidates.
     */
    limit: number;
    /**
     * - [Go: string] Registered ML model name.
     */
    model_name: string;
    /**
     * - Dynamic model feature parameters.
     */
    params: Record<sdkFuncInferRunInputParamsKey, sdkFuncInferRunInputParamsValue>;
    /**
     * - [Go: string] Active user session identifier.
     */
    session_id: string;
    /**
     * - [Go: string] Active user identifier.
     */
    user_id: string;
};
type sdkFuncInferRunInputParamsKey = string;
type sdkFuncInferRunInputParamsValue = any;
type sdkFuncInferRunOutput = {
    /**
     * - [Go: string] Unique recommendation batch identifier.
     */
    rec_id: string;
    /**
     * - [Go: any] Raw hydrated inference results.
     */
    results: any;
};
type sdkFuncInferRunOutputResultsElementSkusElementEnriched = {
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
type sdkFuncInferRunPartitions = {
    /**
     * - [Go: string] Store or domain partition identifier.
     */
    store_id: string;
    /**
     * - [Go: string] Model version (e.g. v1).
     */
    version: string;
};
type sdkFuncInferRunReq = {
    input: sdkFuncInferRunInput;
    partitions: sdkFuncInferRunPartitions;
};
type sdkFuncInferRunResp = {
    output: sdkFuncInferRunOutput;
};
type sdkFuncInferRunSelected = {
    /**
     * - Skus to show, in the order selectResults returned them
     */
    results: Array<sdkFuncInferRunOutputResultsElementSkusElementEnriched>;
};
type sdkFuncIngestUploadInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: string] Path to data file to stream into the lake.
     */
    file: string;
    /**
     * - In-memory data records.
     */
    records: Array<sdkFuncIngestUploadInputRecordsElement>;
    /**
     * - [Go: laketbnamez.TableName] Target table name.
     */
    table: string;
};
type sdkFuncIngestUploadInputRecordsElement = any;
type sdkFuncIngestUploadOutput = {
    /**
     * - [Go: string] Lake ingestion batch identifier.
     */
    batch_id: string;
    /**
     * - [Go: int] Total records uploaded.
     */
    records_count: number;
    /**
     * - [Go: string] Ingestion batch status.
     */
    status: string;
};
type sdkFuncIngestUploadPartitions = {
    /**
     * - Partition values for the ingested data batch.
     */
    partitions: Record<sdkFuncIngestUploadPartitionsPartitionsKey, sdkFuncIngestUploadPartitionsPartitionsValue>;
};
type sdkFuncIngestUploadPartitionsPartitionsKey = string;
type sdkFuncIngestUploadPartitionsPartitionsValue = string;
type sdkFuncIngestUploadReq = {
    input: sdkFuncIngestUploadInput;
    partitions: sdkFuncIngestUploadPartitions;
};
type sdkFuncIngestUploadResp = {
    output: sdkFuncIngestUploadOutput;
};
type sdkFuncRelevanceFashionDashAttachedRevenueInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncRelevanceFashionDashAttachedRevenueInputParams;
};
type sdkFuncRelevanceFashionDashAttachedRevenueInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
type sdkFuncRelevanceFashionDashAttachedRevenueOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashAttachedRevenueOutputResults;
};
type sdkFuncRelevanceFashionDashAttachedRevenueOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashAttachedRevenueOutputResultsRowsElement>;
};
type sdkFuncRelevanceFashionDashAttachedRevenueOutputResultsRowsElement = {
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
type sdkFuncRelevanceFashionDashAttachedRevenuePartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type sdkFuncRelevanceFashionDashAttachedRevenueReq = {
    input: sdkFuncRelevanceFashionDashAttachedRevenueInput;
    partitions: sdkFuncRelevanceFashionDashAttachedRevenuePartitions;
};
type sdkFuncRelevanceFashionDashAttachedRevenueResp = {
    output: sdkFuncRelevanceFashionDashAttachedRevenueOutput;
};
type sdkFuncRelevanceFashionDashCoverageInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncRelevanceFashionDashCoverageInputParams;
};
type sdkFuncRelevanceFashionDashCoverageInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
type sdkFuncRelevanceFashionDashCoverageOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashCoverageOutputResults;
};
type sdkFuncRelevanceFashionDashCoverageOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashCoverageOutputResultsRowsElement>;
};
type sdkFuncRelevanceFashionDashCoverageOutputResultsRowsElement = {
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
type sdkFuncRelevanceFashionDashCoveragePartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type sdkFuncRelevanceFashionDashCoverageReq = {
    input: sdkFuncRelevanceFashionDashCoverageInput;
    partitions: sdkFuncRelevanceFashionDashCoveragePartitions;
};
type sdkFuncRelevanceFashionDashCoverageResp = {
    output: sdkFuncRelevanceFashionDashCoverageOutput;
};
type sdkFuncRelevanceFashionDashDisplayMetricsStatusInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncRelevanceFashionDashDisplayMetricsStatusInputParams;
};
type sdkFuncRelevanceFashionDashDisplayMetricsStatusInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
type sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashDisplayMetricsStatusOutputResults;
};
type sdkFuncRelevanceFashionDashDisplayMetricsStatusOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashDisplayMetricsStatusOutputResultsRowsElement>;
};
type sdkFuncRelevanceFashionDashDisplayMetricsStatusOutputResultsRowsElement = {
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
type sdkFuncRelevanceFashionDashDisplayMetricsStatusPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type sdkFuncRelevanceFashionDashDisplayMetricsStatusReq = {
    input: sdkFuncRelevanceFashionDashDisplayMetricsStatusInput;
    partitions: sdkFuncRelevanceFashionDashDisplayMetricsStatusPartitions;
};
type sdkFuncRelevanceFashionDashDisplayMetricsStatusResp = {
    output: sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput;
};
type sdkFuncRelevanceFashionDashFunnelInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncRelevanceFashionDashFunnelInputParams;
};
type sdkFuncRelevanceFashionDashFunnelInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
type sdkFuncRelevanceFashionDashFunnelOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashFunnelOutputResults;
};
type sdkFuncRelevanceFashionDashFunnelOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashFunnelOutputResultsRowsElement>;
};
type sdkFuncRelevanceFashionDashFunnelOutputResultsRowsElement = {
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
type sdkFuncRelevanceFashionDashFunnelPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type sdkFuncRelevanceFashionDashFunnelReq = {
    input: sdkFuncRelevanceFashionDashFunnelInput;
    partitions: sdkFuncRelevanceFashionDashFunnelPartitions;
};
type sdkFuncRelevanceFashionDashFunnelResp = {
    output: sdkFuncRelevanceFashionDashFunnelOutput;
};
type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryInputParams;
};
type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResults;
};
type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResultsRowsElement>;
};
type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResultsRowsElement = {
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
type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq = {
    input: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryInput;
    partitions: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryPartitions;
};
type sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryResp = {
    output: sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput;
};
type sdkFuncRelevanceFashionDashImpactedMetricsBySkuInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Query params.
     */
    params: sdkFuncRelevanceFashionDashImpactedMetricsBySkuInputParams;
};
type sdkFuncRelevanceFashionDashImpactedMetricsBySkuInputParams = {
    /**
     * - [Go: string] Last year-month of period (e.g. 2026-11).
     */
    max_year_month: string;
    /**
     * - [Go: string] First year-month of period (e.g. 2026-07).
     */
    min_year_month: string;
};
type sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutputResults;
};
type sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutputResultsRowsElement>;
};
type sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutputResultsRowsElement = {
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
type sdkFuncRelevanceFashionDashImpactedMetricsBySkuPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq = {
    input: sdkFuncRelevanceFashionDashImpactedMetricsBySkuInput;
    partitions: sdkFuncRelevanceFashionDashImpactedMetricsBySkuPartitions;
};
type sdkFuncRelevanceFashionDashImpactedMetricsBySkuResp = {
    output: sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput;
};
type sdkFuncRelevanceFashionDashListShowcaseCategoriesInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput = {
    /**
     * - Query results.
     */
    results: sdkFuncRelevanceFashionDashListShowcaseCategoriesOutputResults;
};
type sdkFuncRelevanceFashionDashListShowcaseCategoriesOutputResults = {
    /**
     * - Result rows.
     */
    rows: Array<sdkFuncRelevanceFashionDashListShowcaseCategoriesOutputResultsRowsElement>;
};
type sdkFuncRelevanceFashionDashListShowcaseCategoriesOutputResultsRowsElement = {
    /**
     * - [Go: string] Showcase category name.
     */
    showcase_category: string;
};
type sdkFuncRelevanceFashionDashListShowcaseCategoriesPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type sdkFuncRelevanceFashionDashListShowcaseCategoriesReq = {
    input: sdkFuncRelevanceFashionDashListShowcaseCategoriesInput;
    partitions: sdkFuncRelevanceFashionDashListShowcaseCategoriesPartitions;
};
type sdkFuncRelevanceFashionDashListShowcaseCategoriesResp = {
    output: sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput;
};
type sdkFuncRelevanceFashionFbtInput = {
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
    skus: Array<sdkFuncRelevanceFashionFbtInputSkusElement>;
    /**
     * - [Go: string] User identifier.
     */
    user_id: string;
};
type sdkFuncRelevanceFashionFbtInputSkusElement = {
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
};
type sdkFuncRelevanceFashionFbtOutput = {
    /**
     * - Inference results.
     */
    results: Array<sdkFuncRelevanceFashionFbtOutputResultsElement>;
};
type sdkFuncRelevanceFashionFbtOutputResultsElement = {
    /**
     * - [Go: float64] Result rating.
     */
    rating: number;
    /**
     * - Matching SKUs.
     */
    skus: Array<sdkFuncRelevanceFashionFbtOutputResultsElementSkusElement>;
};
type sdkFuncRelevanceFashionFbtOutputResultsElementSkusElement = {
    /**
     * - [Go: string] SKU identifier.
     */
    sku_id: string;
};
type sdkFuncRelevanceFashionFbtOutputResultsElementSkusElementEnriched = {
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
type sdkFuncRelevanceFashionFbtPartitions = {
    /**
     * - [Go: string] Store identifier.
     */
    store_id: string;
};
type sdkFuncRelevanceFashionFbtReq = {
    input: sdkFuncRelevanceFashionFbtInput;
    partitions: sdkFuncRelevanceFashionFbtPartitions;
};
type sdkFuncRelevanceFashionFbtResp = {
    output: sdkFuncRelevanceFashionFbtOutput;
};
type sdkFuncRelevanceFashionFbtSelected = {
    /**
     * - Skus to show, in the order selectResults returned them
     */
    results: Array<sdkFuncRelevanceFashionFbtOutputResultsElementSkusElementEnriched>;
};
type sdkFuncTokensAccessInput = {
    /**
     * - [Go: float64] Clock skew allowance in seconds.
     */
    skew_seconds: number;
};
type sdkFuncTokensAccessOutput = {
    /**
     * - [Go: string] Guaranteed-valid access token string.
     */
    access_token: string;
    /**
     * - [Go: int64] Expiration timestamp in seconds since epoch.
     */
    expires_at: number;
};
type sdkFuncTokensAccessReq = {
    input: sdkFuncTokensAccessInput;
};
type sdkFuncTokensAccessResp = {
    output: sdkFuncTokensAccessOutput;
};
type sdkFuncTokensIngestInput = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type sdkFuncTokensIngestOutput = {
    /**
     * - [Go: string] Target dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: int64] Expiration timestamp in seconds since epoch.
     */
    expires_at: number;
    /**
     * - [Go: string] Signed dataset ingestion token.
     */
    ingest_token: string;
};
type sdkFuncTokensIngestReq = {
    input: sdkFuncTokensIngestInput;
};
type sdkFuncTokensIngestResp = {
    output: sdkFuncTokensIngestOutput;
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
 * apiDatasetCreateCustomerPortal params
 * @typedef {object} apiDatasetCreateCustomerPortalParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetCreateCustomerPortal Request
 * @typedef {object} apiDatasetCreateCustomerPortalReq
 * @property {apiDatasetCreateCustomerPortalParams} params
 * @property {apiDatasetCreateCustomerPortalReqPayload} payload
 */
/**
 * apiDatasetCreateCustomerPortal reqPayload
 * @typedef {object} apiDatasetCreateCustomerPortalReqPayload
 * @property {string} locale - [Go: string] Preferred locale for customer portal.
 * @property {string} return_url - [Go: string] Return URL after customer portal session.
 */
/**
 * apiDatasetCreateCustomerPortal Response
 * @typedef {object} apiDatasetCreateCustomerPortalResp
 * @property {apiDatasetCreateCustomerPortalRespPayload} payload
 */
/**
 * apiDatasetCreateCustomerPortal respPayload
 * @typedef {object} apiDatasetCreateCustomerPortalRespPayload
 * @property {string} url - [Go: string] Stripe customer portal URL.
 */
/**
 * apiDatasetCreateStore params
 * @typedef {object} apiDatasetCreateStoreParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetCreateStore Request
 * @typedef {object} apiDatasetCreateStoreReq
 * @property {apiDatasetCreateStoreParams} params
 * @property {apiDatasetCreateStoreReqPayload} payload
 */
/**
 * apiDatasetCreateStore reqPayload
 * @typedef {object} apiDatasetCreateStoreReqPayload
 * @property {apiDatasetCreateStoreReqPayloadStore} store - Store details.
 */
/**
 * Store details.
 * @typedef {object} apiDatasetCreateStoreReqPayloadStore
 * @property {string} id - [Go: storeid.StoreId] Unique identifier of the store.
 * @property {string} name - [Go: string] Human-readable name of the store.
 * @property {Array<apiDatasetCreateStoreReqPayloadStoreSolutionDomainsElement>} solution_domains - Solution domains associated with this store.
 */
/**
 * [Go: solutiondomain.SolutionDomain] Solution domain association.
 * @typedef {string} apiDatasetCreateStoreReqPayloadStoreSolutionDomainsElement
 */
/**
 * apiDatasetCreateStore Response
 * @typedef {object} apiDatasetCreateStoreResp
 */
/**
 * apiDatasetDatasetSolutions params
 * @typedef {object} apiDatasetDatasetSolutionsParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetDatasetSolutions Request
 * @typedef {object} apiDatasetDatasetSolutionsReq
 * @property {apiDatasetDatasetSolutionsParams} params
 */
/**
 * apiDatasetDatasetSolutions Response
 * @typedef {object} apiDatasetDatasetSolutionsResp
 * @property {apiDatasetDatasetSolutionsRespPayload} payload
 */
/**
 * apiDatasetDatasetSolutions respPayload
 * @typedef {object} apiDatasetDatasetSolutionsRespPayload
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {Array<apiDatasetDatasetSolutionsRespPayloadSolutionsElement>} solutions - Active solutions enabled on the dataset.
 */
/**
 * [Go: solution.Solution]
 * @typedef {string} apiDatasetDatasetSolutionsRespPayloadSolutionsElement
 */
/**
 * apiDatasetDomainGet params
 * @typedef {object} apiDatasetDomainGetParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetDomainGet query
 * @typedef {object} apiDatasetDomainGetQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID to query.
 */
/**
 * apiDatasetDomainGet Request
 * @typedef {object} apiDatasetDomainGetReq
 * @property {apiDatasetDomainGetParams} params
 * @property {apiDatasetDomainGetQuery} query
 */
/**
 * apiDatasetDomainGet Response
 * @typedef {object} apiDatasetDomainGetResp
 * @property {apiDatasetDomainGetRespPayload} payload
 */
/**
 * apiDatasetDomainGet respPayload
 * @typedef {object} apiDatasetDomainGetRespPayload
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {Array<apiDatasetDomainGetRespPayloadSolutionsElement>} solutions - Solution domain mappings.
 * @property {string} store_id - [Go: storeid.StoreId] Store ID queried.
 */
/**
 * @typedef {object} apiDatasetDomainGetRespPayloadSolutionsElement
 * @property {string} domain - [Go: domain.Domain]
 * @property {string} solution - [Go: solution.Solution]
 */
/**
 * apiDatasetGetSubscription params
 * @typedef {object} apiDatasetGetSubscriptionParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} solution - [Go: solution.Solution] Solution product.
 */
/**
 * apiDatasetGetSubscription Request
 * @typedef {object} apiDatasetGetSubscriptionReq
 * @property {apiDatasetGetSubscriptionParams} params
 */
/**
 * apiDatasetGetSubscription Response
 * @typedef {object} apiDatasetGetSubscriptionResp
 * @property {apiDatasetGetSubscriptionRespPayload} payload
 */
/**
 * apiDatasetGetSubscription respPayload
 * @typedef {object} apiDatasetGetSubscriptionRespPayload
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
 * apiDatasetListDatasets params
 * @typedef {object} apiDatasetListDatasetsParams
 * @property {string} userId - [Go: string] User identifier (id).
 */
/**
 * apiDatasetListDatasets Request
 * @typedef {object} apiDatasetListDatasetsReq
 * @property {apiDatasetListDatasetsParams} params
 */
/**
 * apiDatasetListDatasets Response
 * @typedef {object} apiDatasetListDatasetsResp
 * @property {apiDatasetListDatasetsRespPayload} payload
 */
/**
 * apiDatasetListDatasets respPayload
 * @typedef {object} apiDatasetListDatasetsRespPayload
 * @property {Array<apiDatasetListDatasetsRespPayloadDatasetsElement>} datasets - List of datasets available to the user.
 */
/**
 * Dataset represents an Infinity6 dataset container and permissions.
 * @typedef {object} apiDatasetListDatasetsRespPayloadDatasetsElement
 * @property {Grant} grants - [Go: grants.Grant] Compact grant bitmask held by the user on this dataset.
 * @property {string} id - [Go: string] Unique identifier of the dataset.
 * @property {string} name - [Go: string] Human-readable name of the dataset.
 */
/**
 * apiDatasetListPayments params
 * @typedef {object} apiDatasetListPaymentsParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetListPayments Request
 * @typedef {object} apiDatasetListPaymentsReq
 * @property {apiDatasetListPaymentsParams} params
 */
/**
 * apiDatasetListPayments Response
 * @typedef {object} apiDatasetListPaymentsResp
 * @property {apiDatasetListPaymentsRespPayload} payload
 */
/**
 * apiDatasetListPayments respPayload
 * @typedef {object} apiDatasetListPaymentsRespPayload
 * @property {Array<apiDatasetListPaymentsRespPayloadPaymentsElement>} payments - Payment invoice records.
 */
/**
 * @typedef {object} apiDatasetListPaymentsRespPayloadPaymentsElement
 * @property {number} amount_due - [Go: int64]
 * @property {number} amount_paid - [Go: int64]
 * @property {dszTime} created - [Go: time.Time]
 * @property {string} currency - [Go: string]
 * @property {string} id - [Go: string]
 * @property {string} invoice_pdf_url - [Go: string]
 * @property {Array<apiDatasetListPaymentsRespPayloadPaymentsElementLinesElement>} lines
 * @property {string} number - [Go: string]
 * @property {dszTime} period_end - [Go: time.Time]
 * @property {dszTime} period_start - [Go: time.Time]
 * @property {string} receipt_pdf_url - [Go: string]
 * @property {string} status - [Go: string]
 */
/**
 * @typedef {object} apiDatasetListPaymentsRespPayloadPaymentsElementLinesElement
 * @property {number} amount - [Go: int64]
 * @property {string} description - [Go: string]
 * @property {string} id - [Go: string]
 * @property {string} solution - [Go: solution.Solution]
 */
/**
 * apiDatasetListPlans params
 * @typedef {object} apiDatasetListPlansParams
 * @property {string} solution - [Go: solution.Solution] Solution product identifier.
 */
/**
 * apiDatasetListPlans Request
 * @typedef {object} apiDatasetListPlansReq
 * @property {apiDatasetListPlansParams} params
 */
/**
 * apiDatasetListPlans Response
 * @typedef {object} apiDatasetListPlansResp
 * @property {apiDatasetListPlansRespPayload} payload
 */
/**
 * apiDatasetListPlans respPayload
 * @typedef {object} apiDatasetListPlansRespPayload
 * @property {Array<apiDatasetListPlansRespPayloadPlansElement>} plans - Available subscription plans.
 */
/**
 * @typedef {object} apiDatasetListPlansRespPayloadPlansElement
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
 * apiDatasetListStores params
 * @typedef {object} apiDatasetListStoresParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetListStores Request
 * @typedef {object} apiDatasetListStoresReq
 * @property {apiDatasetListStoresParams} params
 */
/**
 * apiDatasetListStores Response
 * @typedef {object} apiDatasetListStoresResp
 * @property {apiDatasetListStoresRespPayload} payload
 */
/**
 * apiDatasetListStores respPayload
 * @typedef {object} apiDatasetListStoresRespPayload
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {Array<apiDatasetListStoresRespPayloadStoresElement>} stores - Stores configured for the dataset.
 */
/**
 * Store configuration object details.
 * @typedef {object} apiDatasetListStoresRespPayloadStoresElement
 * @property {string} id - [Go: storeid.StoreId] Unique identifier of the store.
 * @property {string} name - [Go: string] Human-readable name of the store.
 * @property {Array<apiDatasetListStoresRespPayloadStoresElementSolutionDomainsElement>} solution_domains - Solution domains associated with this store.
 */
/**
 * [Go: solutiondomain.SolutionDomain] Solution domain association.
 * @typedef {string} apiDatasetListStoresRespPayloadStoresElementSolutionDomainsElement
 */
/**
 * apiDatasetModelGet params
 * @typedef {object} apiDatasetModelGetParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} model_name - [Go: string] Model name.
 */
/**
 * apiDatasetModelGet Request
 * @typedef {object} apiDatasetModelGetReq
 * @property {apiDatasetModelGetParams} params
 * @property {apiDatasetModelGetReqPayload} payload
 */
/**
 * apiDatasetModelGet reqPayload
 * @typedef {object} apiDatasetModelGetReqPayload
 * @property {Record<apiDatasetModelGetReqPayloadModelPartitionsKey, apiDatasetModelGetReqPayloadModelPartitionsValue>} model_partitions - Partition key-value pairs.
 * @property {string} model_version - [Go: string] Model version.
 */
/**
 * [Go: string]
 * @typedef {string} apiDatasetModelGetReqPayloadModelPartitionsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiDatasetModelGetReqPayloadModelPartitionsValue
 */
/**
 * apiDatasetModelGet Response
 * @typedef {object} apiDatasetModelGetResp
 * @property {apiDatasetModelGetRespPayload} payload
 */
/**
 * apiDatasetModelGet respPayload
 * @typedef {object} apiDatasetModelGetRespPayload
 * @property {Array<apiDatasetModelGetRespPayloadUrlsElement>} urls - List of model files with signed access URLs.
 */
/**
 * @typedef {object} apiDatasetModelGetRespPayloadUrlsElement
 * @property {string} name - [Go: string] File name.
 * @property {string} url - [Go: string] Signed URL.
 */
/**
 * apiDatasetResultLastBatchSummary params
 * @typedef {object} apiDatasetResultLastBatchSummaryParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset.
 */
/**
 * apiDatasetResultLastBatchSummary query
 * @typedef {object} apiDatasetResultLastBatchSummaryQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID to query.
 * @property {string} table - [Go: laketbnamez.TableName] Table of the batch in question.
 */
/**
 * apiDatasetResultLastBatchSummary Request
 * @typedef {object} apiDatasetResultLastBatchSummaryReq
 * @property {apiDatasetResultLastBatchSummaryParams} params
 * @property {apiDatasetResultLastBatchSummaryQuery} query
 */
/**
 * apiDatasetResultLastBatchSummary Response
 * @typedef {object} apiDatasetResultLastBatchSummaryResp
 * @property {apiDatasetResultLastBatchSummaryRespPayload} payload
 */
/**
 * apiDatasetResultLastBatchSummary respPayload
 * @typedef {object} apiDatasetResultLastBatchSummaryRespPayload
 * @property {apiDatasetResultLastBatchSummaryRespPayloadData} data - Summary of the batch data loaded into the store datalake.
 */
/**
 * Summary of the batch data loaded into the store datalake.
 * @typedef {object} apiDatasetResultLastBatchSummaryRespPayloadData
 * @property {Array<apiDatasetResultLastBatchSummaryRespPayloadDataColumnSummariesElement>} column_summaries - Summaries of distinct and null counts per column.
 * @property {string} ingested_at - [Go: string] Batch ingestion date.
 * @property {number} row_count - [Go: int] Number of rows in the batch.
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * @typedef {object} apiDatasetResultLastBatchSummaryRespPayloadDataColumnSummariesElement
 * @property {string} column_name - [Go: string] Name of the column.
 * @property {number} distinct_count - [Go: int] Number of distinct values in the column.
 * @property {number} null_count - [Go: int] Number of null values in the column.
 */
/**
 * apiDatasetResultRelevanceFashionCatalog params
 * @typedef {object} apiDatasetResultRelevanceFashionCatalogParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset.
 */
/**
 * apiDatasetResultRelevanceFashionCatalog query
 * @typedef {object} apiDatasetResultRelevanceFashionCatalogQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID to query.
 */
/**
 * apiDatasetResultRelevanceFashionCatalog Request
 * @typedef {object} apiDatasetResultRelevanceFashionCatalogReq
 * @property {apiDatasetResultRelevanceFashionCatalogParams} params
 * @property {apiDatasetResultRelevanceFashionCatalogQuery} query
 */
/**
 * apiDatasetResultRelevanceFashionCatalog Response
 * @typedef {object} apiDatasetResultRelevanceFashionCatalogResp
 * @property {apiDatasetResultRelevanceFashionCatalogRespPayload} payload
 */
/**
 * apiDatasetResultRelevanceFashionCatalog respPayload
 * @typedef {object} apiDatasetResultRelevanceFashionCatalogRespPayload
 * @property {Array<apiDatasetResultRelevanceFashionCatalogRespPayloadDataElement>} data - Store simple catalog loaded from the datalake file.
 */
/**
 * @typedef {object} apiDatasetResultRelevanceFashionCatalogRespPayloadDataElement
 * @property {string} sku_ds - [Go: string] SKU description.
 * @property {string} sku_id - [Go: string] SKU identifier.
 * @property {string} store_id - [Go: storeid.StoreId] Store identifier.
 */
/**
 * apiDatasetSignedUrl params
 * @typedef {object} apiDatasetSignedUrlParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetSignedUrl Request
 * @typedef {object} apiDatasetSignedUrlReq
 * @property {apiDatasetSignedUrlParams} params
 * @property {apiDatasetSignedUrlReqPayload} payload
 */
/**
 * apiDatasetSignedUrl reqPayload
 * @typedef {object} apiDatasetSignedUrlReqPayload
 * @property {Array<apiDatasetSignedUrlReqPayloadPathsElement>} paths - Paths to sign.
 */
/**
 * @typedef {object} apiDatasetSignedUrlReqPayloadPathsElement
 * @property {string} method - [Go: fszsignmethod.SignMethod]
 * @property {string} path - [Go: laketbpathz.Path]
 */
/**
 * apiDatasetSignedUrl Response
 * @typedef {object} apiDatasetSignedUrlResp
 * @property {apiDatasetSignedUrlRespPayload} payload
 */
/**
 * apiDatasetSignedUrl respPayload
 * @typedef {object} apiDatasetSignedUrlRespPayload
 * @property {Array<apiDatasetSignedUrlRespPayloadUrlsElement>} urls - Signed URLs.
 */
/**
 * @typedef {object} apiDatasetSignedUrlRespPayloadUrlsElement
 * @property {string} url - [Go: string]
 */
/**
 * apiDatasetStoreDisplayCreate params
 * @typedef {object} apiDatasetStoreDisplayCreateParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetStoreDisplayCreate Request
 * @typedef {object} apiDatasetStoreDisplayCreateReq
 * @property {apiDatasetStoreDisplayCreateParams} params
 * @property {apiDatasetStoreDisplayCreateReqPayload} payload
 */
/**
 * apiDatasetStoreDisplayCreate reqPayload
 * @typedef {object} apiDatasetStoreDisplayCreateReqPayload
 * @property {apiDatasetStoreDisplayCreateReqPayloadDisplay} display - Store display details.
 * @property {string} store_id - [Go: storeid.StoreId] Store ID.
 */
/**
 * Store display details.
 * @typedef {object} apiDatasetStoreDisplayCreateReqPayloadDisplay
 * @property {string} id - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
 * @property {string} name - [Go: string] Human-readable name of the store display.
 */
/**
 * apiDatasetStoreDisplayCreate Response
 * @typedef {object} apiDatasetStoreDisplayCreateResp
 * @property {apiDatasetStoreDisplayCreateRespPayload} payload
 */
/**
 * apiDatasetStoreDisplayCreate respPayload
 * @typedef {object} apiDatasetStoreDisplayCreateRespPayload
 * @property {apiDatasetStoreDisplayCreateRespPayloadDisplay} display - Created store display details.
 */
/**
 * Created store display details.
 * @typedef {object} apiDatasetStoreDisplayCreateRespPayloadDisplay
 * @property {string} id - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
 * @property {string} name - [Go: string] Human-readable name of the store display.
 */
/**
 * apiDatasetStoreDisplayList params
 * @typedef {object} apiDatasetStoreDisplayListParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetStoreDisplayList query
 * @typedef {object} apiDatasetStoreDisplayListQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID to filter displays.
 */
/**
 * apiDatasetStoreDisplayList Request
 * @typedef {object} apiDatasetStoreDisplayListReq
 * @property {apiDatasetStoreDisplayListParams} params
 * @property {apiDatasetStoreDisplayListQuery} query
 */
/**
 * apiDatasetStoreDisplayList Response
 * @typedef {object} apiDatasetStoreDisplayListResp
 * @property {apiDatasetStoreDisplayListRespPayload} payload
 */
/**
 * apiDatasetStoreDisplayList respPayload
 * @typedef {object} apiDatasetStoreDisplayListRespPayload
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {Array<apiDatasetStoreDisplayListRespPayloadDisplaysElement>} displays - Displays configured for the store.
 * @property {string} store_id - [Go: storeid.StoreId] Store ID queried.
 */
/**
 * Store display configuration details.
 * @typedef {object} apiDatasetStoreDisplayListRespPayloadDisplaysElement
 * @property {string} id - [Go: storedisplayid.StoreDisplayId] Unique identifier of the store display.
 * @property {string} name - [Go: string] Human-readable name of the store display.
 */
/**
 * apiDatasetStripeCheckout Request
 * @typedef {object} apiDatasetStripeCheckoutReq
 * @property {apiDatasetStripeCheckoutReqPayload} payload
 */
/**
 * apiDatasetStripeCheckout reqPayload
 * @typedef {object} apiDatasetStripeCheckoutReqPayload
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
 * apiDatasetStripeCheckout Response
 * @typedef {object} apiDatasetStripeCheckoutResp
 * @property {apiDatasetStripeCheckoutRespPayload} payload
 */
/**
 * apiDatasetStripeCheckout respPayload
 * @typedef {object} apiDatasetStripeCheckoutRespPayload
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier created after payment.
 * @property {string} id - [Go: string] Checkout session ID.
 * @property {string} url - [Go: string] Checkout session URL.
 */
/**
 * apiDatasetTableGet params
 * @typedef {object} apiDatasetTableGetParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} path - [Go: string] Table file path without scheme.
 */
/**
 * apiDatasetTableGet Request
 * @typedef {object} apiDatasetTableGetReq
 * @property {apiDatasetTableGetParams} params
 */
/**
 * apiDatasetTableGet Response
 * @typedef {object} apiDatasetTableGetResp
 * @property {apiDatasetTableGetRespHeaders} headers
 */
/**
 * apiDatasetTableGet respHeaders
 * @typedef {object} apiDatasetTableGetRespHeaders
 * @property {string} location - [Go: string] Redirect location URL.
 */
/**
 * apiDatasetTableList params
 * @typedef {object} apiDatasetTableListParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetTableList query
 * @typedef {object} apiDatasetTableListQuery
 * @property {string} from_cursor - [Go: string] Pagination cursor.
 * @property {number} limit - [Go: int] Limit results count.
 * @property {string} path - [Go: laketbpathz.Path] Path to list.
 * @property {boolean} recursive - [Go: bool] Whether to list recursively.
 * @property {string} sign_method - [Go: fszsignmethod.SignMethod] Sign method for presigned URLs.
 * @property {boolean} stat - [Go: bool] Whether to include file stats.
 */
/**
 * apiDatasetTableList Request
 * @typedef {object} apiDatasetTableListReq
 * @property {apiDatasetTableListParams} params
 * @property {apiDatasetTableListQuery} query
 */
/**
 * apiDatasetTableList Response
 * @typedef {object} apiDatasetTableListResp
 * @property {apiDatasetTableListRespPayload} payload
 */
/**
 * apiDatasetTableList respPayload
 * @typedef {object} apiDatasetTableListRespPayload
 * @property {Array<apiDatasetTableListRespPayloadFilesElement>} files - Files and tables found.
 * @property {string} next_cursor - [Go: string] Next page pagination cursor.
 */
/**
 * @typedef {object} apiDatasetTableListRespPayloadFilesElement
 * @property {string} path - [Go: laketbpathz.Path] Path of file or table.
 * @property {string} signed_url - [Go: string] Presigned access URL.
 * @property {dszFileStat} stat - [Go: fsz.FileStat] File metadata and stats.
 */
/**
 * apiDatasetUpdatePaymentAutoRenew params
 * @typedef {object} apiDatasetUpdatePaymentAutoRenewParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} solution - [Go: solution.Solution] Solution domain.
 */
/**
 * apiDatasetUpdatePaymentAutoRenew Request
 * @typedef {object} apiDatasetUpdatePaymentAutoRenewReq
 * @property {apiDatasetUpdatePaymentAutoRenewParams} params
 * @property {apiDatasetUpdatePaymentAutoRenewReqPayload} payload
 */
/**
 * apiDatasetUpdatePaymentAutoRenew reqPayload
 * @typedef {object} apiDatasetUpdatePaymentAutoRenewReqPayload
 * @property {boolean} auto_renew - [Go: bool] Auto-renew preference flag.
 */
/**
 * apiDatasetUpdatePaymentAutoRenew Response
 * @typedef {object} apiDatasetUpdatePaymentAutoRenewResp
 */
/**
 * apiDatasetUpdateSubscriptionPlan params
 * @typedef {object} apiDatasetUpdateSubscriptionPlanParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} solution - [Go: solution.Solution] Solution product.
 */
/**
 * apiDatasetUpdateSubscriptionPlan Request
 * @typedef {object} apiDatasetUpdateSubscriptionPlanReq
 * @property {apiDatasetUpdateSubscriptionPlanParams} params
 * @property {apiDatasetUpdateSubscriptionPlanReqPayload} payload
 */
/**
 * apiDatasetUpdateSubscriptionPlan reqPayload
 * @typedef {object} apiDatasetUpdateSubscriptionPlanReqPayload
 * @property {string} plan - [Go: string] Lookup key of new Stripe price.
 */
/**
 * apiDatasetUpdateSubscriptionPlan Response
 * @typedef {object} apiDatasetUpdateSubscriptionPlanResp
 */
/**
 * apiIngestEventRelevanceFashionCatalog params
 * @typedef {object} apiIngestEventRelevanceFashionCatalogParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset that receives the catalog data.
 */
/**
 * apiIngestEventRelevanceFashionCatalog Request
 * @typedef {object} apiIngestEventRelevanceFashionCatalogReq
 * @property {apiIngestEventRelevanceFashionCatalogParams} params
 * @property {apiIngestEventRelevanceFashionCatalogReqPayload} payload
 */
/**
 * apiIngestEventRelevanceFashionCatalog reqPayload
 * @typedef {object} apiIngestEventRelevanceFashionCatalogReqPayload
 * @property {string} id - [Go: string] Catalog entry id.
 * @property {boolean} inactive - [Go: bool] Whether the SKU is inactive.
 * @property {string} product_id - [Go: string] Product identifier.
 * @property {string} sku_ds - [Go: string] SKU description.
 * @property {string} sku_id - [Go: string] SKU identifier.
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * apiIngestEventRelevanceFashionCatalog Response
 * @typedef {object} apiIngestEventRelevanceFashionCatalogResp
 */
/**
 * apiIngestEventRelevanceFashionEvent params
 * @typedef {object} apiIngestEventRelevanceFashionEventParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset that receives the event data.
 */
/**
 * apiIngestEventRelevanceFashionEvent Request
 * @typedef {object} apiIngestEventRelevanceFashionEventReq
 * @property {apiIngestEventRelevanceFashionEventParams} params
 * @property {apiIngestEventRelevanceFashionEventReqPayload} payload
 */
/**
 * apiIngestEventRelevanceFashionEvent reqPayload
 * @typedef {object} apiIngestEventRelevanceFashionEventReqPayload
 * @property {apiIngestEventRelevanceFashionEventReqPayloadAddToCart} add_to_cart - AddToCart event payload. SkuId is required; price must be non-negative.
 * @property {apiIngestEventRelevanceFashionEventReqPayloadClick} click - Click event payload. SkuId is required; price must be non-negative.
 * @property {dszTime} created_at - [Go: time.Time] Timestamp of event creation (required).
 * @property {string} display_id - [Go: string] Optional display identifier.
 * @property {string} id - [Go: string] Unique identifier for the event (required).
 * @property {apiIngestEventRelevanceFashionEventReqPayloadPurchase} purchase - Purchase event payload. OrderId is required and skus must not be empty.
 * @property {apiIngestEventRelevanceFashionEventReqPayloadRecraw} recraw - Recraw event payload representing raw recommendations. RecId, ModelId, and Payload are required.
 * @property {apiIngestEventRelevanceFashionEventReqPayloadRecshow} recshow - Recshow event payload representing displayed recommendations. RecId and Payload are required.
 * @property {apiIngestEventRelevanceFashionEventReqPayloadRemoveFromCart} remove_from_cart - RemoveFromCart event payload. SkuId is required; price must be non-negative.
 * @property {apiIngestEventRelevanceFashionEventReqPayloadSearch} search - Search event payload. Text is required.
 * @property {string} session_id - [Go: string] Identifier of the user session (required).
 * @property {string} store_id - [Go: string] Identifier of the store (required).
 * @property {string} user_id - [Go: string] Optional user identifier.
 */
/**
 * AddToCart event payload. SkuId is required; price must be non-negative.
 * @typedef {object} apiIngestEventRelevanceFashionEventReqPayloadAddToCart
 * @property {number} price - [Go: float64] Price of the added SKU (non-negative).
 * @property {string} sku_id - [Go: string] SKU identifier (required).
 */
/**
 * Click event payload. SkuId is required; price must be non-negative.
 * @typedef {object} apiIngestEventRelevanceFashionEventReqPayloadClick
 * @property {number} price - [Go: float64] Price of the clicked SKU (non-negative).
 * @property {string} sku_id - [Go: string] SKU identifier (required).
 */
/**
 * Purchase event payload. OrderId is required and skus must not be empty.
 * @typedef {object} apiIngestEventRelevanceFashionEventReqPayloadPurchase
 * @property {string} order_id - [Go: string] Order identifier (required).
 * @property {Array<apiIngestEventRelevanceFashionEventReqPayloadPurchaseSkusElement>} skus - List of purchased SKUs (must not be empty).
 */
/**
 * PurchaseSku represents an individual item in a purchase. SkuId is required, unit_price must be non-negative, and qtty must be greater than 0.
 * @typedef {object} apiIngestEventRelevanceFashionEventReqPayloadPurchaseSkusElement
 * @property {number} qtty - [Go: int64] Quantity of the purchased item (must be greater than 0).
 * @property {string} sku_id - [Go: string] SKU identifier (required).
 * @property {number} unit_price - [Go: float64] Unit price of the item (non-negative).
 */
/**
 * Recraw event payload representing raw recommendations. RecId, ModelId, and Payload are required.
 * @typedef {object} apiIngestEventRelevanceFashionEventReqPayloadRecraw
 * @property {string} model_id - [Go: string] Model identifier (required).
 * @property {string} model_version - [Go: string] Model version string.
 * @property {string} payload - [Go: string] Raw recommendation payload (required).
 * @property {string} rec_id - [Go: string] Recommendation identifier (required).
 */
/**
 * Recshow event payload representing displayed recommendations. RecId and Payload are required.
 * @typedef {object} apiIngestEventRelevanceFashionEventReqPayloadRecshow
 * @property {string} model_id - [Go: string] Model identifier.
 * @property {string} model_version - [Go: string] Model version string.
 * @property {string} payload - [Go: string] Displayed recommendation payload (required).
 * @property {string} rec_id - [Go: string] Recommendation identifier (required).
 */
/**
 * RemoveFromCart event payload. SkuId is required; price must be non-negative.
 * @typedef {object} apiIngestEventRelevanceFashionEventReqPayloadRemoveFromCart
 * @property {number} price - [Go: float64] Price of the removed SKU (non-negative).
 * @property {string} sku_id - [Go: string] SKU identifier (required).
 */
/**
 * Search event payload. Text is required.
 * @typedef {object} apiIngestEventRelevanceFashionEventReqPayloadSearch
 * @property {string} text - [Go: string] Search query text (required).
 */
/**
 * apiIngestEventRelevanceFashionEvent Response
 * @typedef {object} apiIngestEventRelevanceFashionEventResp
 */
/**
 * apiIngestGetUrl params
 * @typedef {object} apiIngestGetUrlParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
 */
/**
 * apiIngestGetUrl Request
 * @typedef {object} apiIngestGetUrlReq
 * @property {apiIngestGetUrlParams} params
 * @property {apiIngestGetUrlReqPayload} payload
 */
/**
 * apiIngestGetUrl reqPayload
 * @typedef {object} apiIngestGetUrlReqPayload
 * @property {number} amount - [Go: int] Number of presigned upload URLs to generate.
 * @property {Record<apiIngestGetUrlReqPayloadPartitionsKey, apiIngestGetUrlReqPayloadPartitionsValue>} partitions - Partition key/value pairs that select the table partition the files are ingested into.
 * @property {string} table - [Go: laketbnamez.TableName] Name of the table, inside the dataset, that receives the uploaded files.
 */
/**
 * [Go: string]
 * @typedef {string} apiIngestGetUrlReqPayloadPartitionsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiIngestGetUrlReqPayloadPartitionsValue
 */
/**
 * apiIngestGetUrl Response
 * @typedef {object} apiIngestGetUrlResp
 * @property {apiIngestGetUrlRespPayload} payload
 */
/**
 * apiIngestGetUrl respPayload
 * @typedef {object} apiIngestGetUrlRespPayload
 * @property {string} ingest_id - [Go: string] Ingestion token that identifies this ingestion and ties the uploaded files together.
 * @property {Array<apiIngestGetUrlRespPayloadUploadsElement>} uploads - Presigned PUT URLs, one per requested file; upload each file to its URL.
 */
/**
 * [Go: string]
 * @typedef {string} apiIngestGetUrlRespPayloadUploadsElement
 */
/**
 * apiIngestLastBatchSummary params
 * @typedef {object} apiIngestLastBatchSummaryParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
 */
/**
 * apiIngestLastBatchSummary query
 * @typedef {object} apiIngestLastBatchSummaryQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID associated with the ingestion.
 * @property {string} table - [Go: laketbnamez.TableName] Name of the table inside the dataset.
 */
/**
 * apiIngestLastBatchSummary Request
 * @typedef {object} apiIngestLastBatchSummaryReq
 * @property {apiIngestLastBatchSummaryParams} params
 * @property {apiIngestLastBatchSummaryQuery} query
 */
/**
 * apiIngestLastBatchSummary Response
 * @typedef {object} apiIngestLastBatchSummaryResp
 * @property {apiIngestLastBatchSummaryRespPayload} payload
 */
/**
 * apiIngestLastBatchSummary respPayload
 * @typedef {object} apiIngestLastBatchSummaryRespPayload
 * @property {Array<apiIngestLastBatchSummaryRespPayloadColumnSummariesElement>} column_summaries - Summaries of distinct and null counts per column.
 * @property {string} ingested_at - [Go: string] Timestamp when the batch was successfully ingested.
 * @property {number} row_count - [Go: int] Total number of successfully ingested rows.
 * @property {string} store_id - [Go: storeid.StoreId] Store ID associated with the ingestion.
 */
/**
 * Summary of distinct and null counts for a single column.
 * @typedef {object} apiIngestLastBatchSummaryRespPayloadColumnSummariesElement
 * @property {string} column_name - [Go: string] Name of the column.
 * @property {number} distinct_count - [Go: int] Number of distinct values in the column.
 * @property {number} null_count - [Go: int] Number of null values in the column.
 */
/**
 * apiIngestStreamRelevanceFashionCatalog params
 * @typedef {object} apiIngestStreamRelevanceFashionCatalogParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset that receives the stream data.
 */
/**
 * apiIngestStreamRelevanceFashionCatalog Request
 * @typedef {object} apiIngestStreamRelevanceFashionCatalogReq
 * @property {apiIngestStreamRelevanceFashionCatalogParams} params
 * @property {apiIngestStreamRelevanceFashionCatalogReqPayload} payload
 */
/**
 * apiIngestStreamRelevanceFashionCatalog reqPayload
 * @typedef {object} apiIngestStreamRelevanceFashionCatalogReqPayload
 * @property {Array<apiIngestStreamRelevanceFashionCatalogReqPayloadDataElement>} data - Catalog items to ingest.
 */
/**
 * @typedef {object} apiIngestStreamRelevanceFashionCatalogReqPayloadDataElement
 * @property {string} id - [Go: string] Catalog entry id.
 * @property {boolean} inactive - [Go: bool] Whether the SKU is inactive.
 * @property {string} product_id - [Go: string] Product identifier.
 * @property {string} sku_ds - [Go: string] SKU description.
 * @property {string} sku_id - [Go: string] SKU identifier.
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * apiIngestStreamRelevanceFashionCatalog Response
 * @typedef {object} apiIngestStreamRelevanceFashionCatalogResp
 * @property {apiIngestStreamRelevanceFashionCatalogRespPayload} payload
 */
/**
 * apiIngestStreamRelevanceFashionCatalog respPayload
 * @typedef {object} apiIngestStreamRelevanceFashionCatalogRespPayload
 * @property {number} count - [Go: int] Number of ingested catalog items.
 */
/**
 * apiIngestStreamRelevanceFashionEvent params
 * @typedef {object} apiIngestStreamRelevanceFashionEventParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset that receives the stream data.
 */
/**
 * apiIngestStreamRelevanceFashionEvent Request
 * @typedef {object} apiIngestStreamRelevanceFashionEventReq
 * @property {apiIngestStreamRelevanceFashionEventParams} params
 * @property {apiIngestStreamRelevanceFashionEventReqPayload} payload
 */
/**
 * apiIngestStreamRelevanceFashionEvent reqPayload
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayload
 * @property {Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElement>} data - Telemetry events to ingest.
 */
/**
 * Event represents an interaction in the Relevance Fashion domain. ID, StoreId, SessionId, and CreatedAt are required. Exactly one payload (Click, AddToCart, RemoveFromCart, Search, Purchase, Recraw, Recshow) must be set. Read-only fields like dataset and ingested_at are set by the system.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElement
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementAddToCart} add_to_cart - AddToCart event payload. Mutually exclusive with other payloads.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementClick} click - Click event payload. Mutually exclusive with other payloads.
 * @property {dszTime} created_at - [Go: time.Time] Timestamp of event creation (required).
 * @property {string} display_id - [Go: string] Optional display identifier.
 * @property {string} id - [Go: string] Unique identifier for the event (required).
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchase} purchase - Purchase event payload. Mutually exclusive with other payloads.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecraw} recraw - Recraw event payload. Mutually exclusive with other payloads.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecshow} recshow - Recshow event payload. Mutually exclusive with other payloads.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart} remove_from_cart - RemoveFromCart event payload. Mutually exclusive with other payloads.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementSearch} search - Search event payload. Mutually exclusive with other payloads.
 * @property {string} session_id - [Go: string] Identifier of the user session (required).
 * @property {string} store_id - [Go: string] Identifier of the store (required).
 * @property {string} user_id - [Go: string] Optional user identifier.
 */
/**
 * AddToCart event payload. Mutually exclusive with other payloads.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementAddToCart
 * @property {number} price - [Go: float64] Price of the added SKU (non-negative).
 * @property {string} sku_id - [Go: string] SKU identifier (required).
 */
/**
 * Click event payload. Mutually exclusive with other payloads.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementClick
 * @property {number} price - [Go: float64] Price of the clicked SKU (non-negative).
 * @property {string} sku_id - [Go: string] SKU identifier (required).
 */
/**
 * Purchase event payload. Mutually exclusive with other payloads.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchase
 * @property {string} order_id - [Go: string] Order identifier (required).
 * @property {Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement>} skus - List of purchased SKUs (must not be empty).
 */
/**
 * PurchaseSku represents an individual item in a purchase. SkuId is required, unit_price must be non-negative, and qtty must be greater than 0.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement
 * @property {number} qtty - [Go: int64] Quantity of the purchased item (must be greater than 0).
 * @property {string} sku_id - [Go: string] SKU identifier (required).
 * @property {number} unit_price - [Go: float64] Unit price of the item (non-negative).
 */
/**
 * Recraw event payload. Mutually exclusive with other payloads.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecraw
 * @property {string} model_id - [Go: string] Model identifier (required).
 * @property {string} model_version - [Go: string] Model version string.
 * @property {string} payload - [Go: string] Raw recommendation payload (required).
 * @property {string} rec_id - [Go: string] Recommendation identifier (required).
 */
/**
 * Recshow event payload. Mutually exclusive with other payloads.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecshow
 * @property {string} model_id - [Go: string] Model identifier.
 * @property {string} model_version - [Go: string] Model version string.
 * @property {string} payload - [Go: string] Displayed recommendation payload (required).
 * @property {string} rec_id - [Go: string] Recommendation identifier (required).
 */
/**
 * RemoveFromCart event payload. Mutually exclusive with other payloads.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart
 * @property {number} price - [Go: float64] Price of the removed SKU (non-negative).
 * @property {string} sku_id - [Go: string] SKU identifier (required).
 */
/**
 * Search event payload. Mutually exclusive with other payloads.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementSearch
 * @property {string} text - [Go: string] Search query text (required).
 */
/**
 * apiIngestStreamRelevanceFashionEvent Response
 * @typedef {object} apiIngestStreamRelevanceFashionEventResp
 * @property {apiIngestStreamRelevanceFashionEventRespPayload} payload
 */
/**
 * apiIngestStreamRelevanceFashionEvent respPayload
 * @typedef {object} apiIngestStreamRelevanceFashionEventRespPayload
 * @property {number} count - [Go: int] Number of ingested telemetry events.
 */
/**
 * apiPipeGet params
 * @typedef {object} apiPipeGetParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} id - [Go: string] Pipeline id.
 */
/**
 * apiPipeGet Request
 * @typedef {object} apiPipeGetReq
 * @property {apiPipeGetParams} params
 */
/**
 * apiPipeGet Response
 * @typedef {object} apiPipeGetResp
 * @property {apiPipeGetRespPayload} payload
 */
/**
 * apiPipeGet respPayload
 * @typedef {object} apiPipeGetRespPayload
 * @property {apiPipeGetRespPayloadPipeline} pipeline
 */
/**
 * @typedef {object} apiPipeGetRespPayloadPipeline
 * @property {string} concurrent_id - [Go: string] Key identifying runs that cannot overlap.
 * @property {string} dataset - [Go: string] Dataset identifier.
 * @property {string} id - [Go: string] Pipeline id.
 * @property {string} name - [Go: string] Pipeline name.
 * @property {string} solution_domain - [Go: solutiondomain.SolutionDomain] Solution domain of the pipeline.
 * @property {Array<apiPipeGetRespPayloadPipelineStatesElement>} states - Pipeline states, one per status change.
 */
/**
 * @typedef {object} apiPipeGetRespPayloadPipelineStatesElement
 * @property {string} created_at - [Go: string] State creation time.
 * @property {Record<apiPipeGetRespPayloadPipelineStatesElementParamsKey, apiPipeGetRespPayloadPipelineStatesElementParamsValue>} params - Params of the run at this state.
 * @property {string} status - [Go: string] State status.
 */
/**
 * [Go: string]
 * @typedef {string} apiPipeGetRespPayloadPipelineStatesElementParamsKey
 */
/**
 * [Go: any]
 * @typedef {any} apiPipeGetRespPayloadPipelineStatesElementParamsValue
 */
/**
 * apiPipeList params
 * @typedef {object} apiPipeListParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiPipeList query
 * @typedef {object} apiPipeListQuery
 * @property {string} cursor - [Go: string] Cursor to fetch the next page.
 * @property {number} limit - [Go: int] Maximum number of results.
 * @property {string} name - [Go: string] Filter by pipeline name.
 * @property {string} solution_domain - [Go: solutiondomain.SolutionDomain] Filter by solution domain.
 * @property {string} status - [Go: string] Filter by pipeline status.
 */
/**
 * apiPipeList Request
 * @typedef {object} apiPipeListReq
 * @property {apiPipeListParams} params
 * @property {apiPipeListQuery} query
 */
/**
 * apiPipeList Response
 * @typedef {object} apiPipeListResp
 * @property {apiPipeListRespPayload} payload
 */
/**
 * apiPipeList respPayload
 * @typedef {object} apiPipeListRespPayload
 * @property {string} cursor - [Go: string] Cursor for the next page.
 * @property {Array<apiPipeListRespPayloadPipelinesElement>} pipelines - List of pipelines.
 */
/**
 * @typedef {object} apiPipeListRespPayloadPipelinesElement
 * @property {string} concurrent_id - [Go: string] Key identifying runs that cannot overlap.
 * @property {string} dataset - [Go: string] Dataset identifier.
 * @property {string} id - [Go: string] Pipeline id.
 * @property {string} name - [Go: string] Pipeline name.
 * @property {string} solution_domain - [Go: solutiondomain.SolutionDomain] Solution domain of the pipeline.
 * @property {Array<apiPipeListRespPayloadPipelinesElementStatesElement>} states - Pipeline states, one per status change.
 */
/**
 * @typedef {object} apiPipeListRespPayloadPipelinesElementStatesElement
 * @property {string} created_at - [Go: string] State creation time.
 * @property {Record<apiPipeListRespPayloadPipelinesElementStatesElementParamsKey, apiPipeListRespPayloadPipelinesElementStatesElementParamsValue>} params - Params of the run at this state.
 * @property {string} status - [Go: string] State status.
 */
/**
 * [Go: string]
 * @typedef {string} apiPipeListRespPayloadPipelinesElementStatesElementParamsKey
 */
/**
 * [Go: any]
 * @typedef {any} apiPipeListRespPayloadPipelinesElementStatesElementParamsValue
 */
/**
 * apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMain params
 * @typedef {object} apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMain Request
 * @typedef {object} apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq
 * @property {apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainParams} params
 */
/**
 * apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMain Response
 * @typedef {object} apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainResp
 */
/**
 * apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMain params
 * @typedef {object} apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMain Request
 * @typedef {object} apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq
 * @property {apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainParams} params
 */
/**
 * apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMain Response
 * @typedef {object} apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp
 */
/**
 * apiPipeSchedulerList params
 * @typedef {object} apiPipeSchedulerListParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiPipeSchedulerList Request
 * @typedef {object} apiPipeSchedulerListReq
 * @property {apiPipeSchedulerListParams} params
 */
/**
 * apiPipeSchedulerList Response
 * @typedef {object} apiPipeSchedulerListResp
 * @property {apiPipeSchedulerListRespPayload} payload
 */
/**
 * apiPipeSchedulerList respPayload
 * @typedef {object} apiPipeSchedulerListRespPayload
 * @property {Array<apiPipeSchedulerListRespPayloadSchedulersElement>} schedulers - Schedulers configured for the dataset.
 */
/**
 * @typedef {object} apiPipeSchedulerListRespPayloadSchedulersElement
 * @property {boolean} active - [Go: bool] Whether the scheduler is active.
 * @property {string} dataset - [Go: string] Dataset identifier.
 * @property {Record<apiPipeSchedulerListRespPayloadSchedulersElementParamsKey, apiPipeSchedulerListRespPayloadSchedulersElementParamsValue>} params - Parameters configured for the scheduler.
 * @property {string} pipename - [Go: string] Pipeline name.
 * @property {string} solution_domain - [Go: solutiondomain.SolutionDomain] Solution domain of the pipeline.
 */
/**
 * [Go: string]
 * @typedef {string} apiPipeSchedulerListRespPayloadSchedulersElementParamsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiPipeSchedulerListRespPayloadSchedulersElementParamsValue
 */
/**
 * apiPipeStartRelevanceFashionRelevanceFashionBatchIngest params
 * @typedef {object} apiPipeStartRelevanceFashionRelevanceFashionBatchIngestParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiPipeStartRelevanceFashionRelevanceFashionBatchIngest Request
 * @typedef {object} apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq
 * @property {apiPipeStartRelevanceFashionRelevanceFashionBatchIngestParams} params
 * @property {apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReqPayload} payload
 */
/**
 * apiPipeStartRelevanceFashionRelevanceFashionBatchIngest reqPayload
 * @typedef {object} apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReqPayload
 * @property {string} ingest_id - [Go: string] Batch ingestion id.
 * @property {string} table - [Go: laketbnamez.TableName] Table that received the batch.
 */
/**
 * apiPipeStartRelevanceFashionRelevanceFashionBatchIngest Response
 * @typedef {object} apiPipeStartRelevanceFashionRelevanceFashionBatchIngestResp
 * @property {apiPipeStartRelevanceFashionRelevanceFashionBatchIngestRespPayload} payload
 */
/**
 * apiPipeStartRelevanceFashionRelevanceFashionBatchIngest respPayload
 * @typedef {object} apiPipeStartRelevanceFashionRelevanceFashionBatchIngestRespPayload
 * @property {string} id - [Go: string] Pipeline run identifier.
 */
/**
 * apiPipeStartRelevanceFashionRelevanceFashionMain params
 * @typedef {object} apiPipeStartRelevanceFashionRelevanceFashionMainParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiPipeStartRelevanceFashionRelevanceFashionMain Request
 * @typedef {object} apiPipeStartRelevanceFashionRelevanceFashionMainReq
 * @property {apiPipeStartRelevanceFashionRelevanceFashionMainParams} params
 */
/**
 * apiPipeStartRelevanceFashionRelevanceFashionMain Response
 * @typedef {object} apiPipeStartRelevanceFashionRelevanceFashionMainResp
 * @property {apiPipeStartRelevanceFashionRelevanceFashionMainRespPayload} payload
 */
/**
 * apiPipeStartRelevanceFashionRelevanceFashionMain respPayload
 * @typedef {object} apiPipeStartRelevanceFashionRelevanceFashionMainRespPayload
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
 * apiTfModelMetadata params
 * @typedef {object} apiTfModelMetadataParams
 * @property {string} model_name - [Go: string] Model name.
 * @property {string} version - [Go: string] Model version.
 */
/**
 * apiTfModelMetadata Request
 * @typedef {object} apiTfModelMetadataReq
 * @property {apiTfModelMetadataParams} params
 */
/**
 * apiTfModelMetadata Response
 * @typedef {object} apiTfModelMetadataResp
 * @property {apiTfModelMetadataRespPayload} payload
 */
/**
 * apiTfModelMetadata respPayload
 * @typedef {object} apiTfModelMetadataRespPayload
 * @property {Array<apiTfModelMetadataRespPayloadInputsElement>} inputs - Model input tensors.
 * @property {Array<apiTfModelMetadataRespPayloadOutputsElement>} outputs - Model output tensors.
 */
/**
 * TensorDetail describes an input or output tensor of a model.
 * @typedef {object} apiTfModelMetadataRespPayloadInputsElement
 * @property {string} dtype - [Go: string] Tensor data type.
 * @property {number} index - [Go: int] Tensor index.
 * @property {string} name - [Go: string] Tensor name.
 * @property {Array<apiTfModelMetadataRespPayloadInputsElementShapeElement>} shape - Tensor dimensions.
 */
/**
 * [Go: int]
 * @typedef {number} apiTfModelMetadataRespPayloadInputsElementShapeElement
 */
/**
 * TensorDetail describes an input or output tensor of a model.
 * @typedef {object} apiTfModelMetadataRespPayloadOutputsElement
 * @property {string} dtype - [Go: string] Tensor data type.
 * @property {number} index - [Go: int] Tensor index.
 * @property {string} name - [Go: string] Tensor name.
 * @property {Array<apiTfModelMetadataRespPayloadOutputsElementShapeElement>} shape - Tensor dimensions.
 */
/**
 * [Go: int]
 * @typedef {number} apiTfModelMetadataRespPayloadOutputsElementShapeElement
 */
/**
 * apiTfModelPredict params
 * @typedef {object} apiTfModelPredictParams
 * @property {string} dataset - [Go: string] Dataset identifier.
 * @property {string} model_name - [Go: string] Model name.
 * @property {string} version - [Go: string] Model version.
 */
/**
 * apiTfModelPredict Request
 * @typedef {object} apiTfModelPredictReq
 * @property {apiTfModelPredictParams} params
 * @property {apiTfModelPredictReqPayload} payload
 */
/**
 * apiTfModelPredict reqPayload
 * @typedef {object} apiTfModelPredictReqPayload
 * @property {string} inputs - [Go: string] Model inputs.
 * @property {Record<apiTfModelPredictReqPayloadModelPartitionsKey, apiTfModelPredictReqPayloadModelPartitionsValue>} model_partitions - Model partition key/value pairs.
 */
/**
 * [Go: string]
 * @typedef {string} apiTfModelPredictReqPayloadModelPartitionsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiTfModelPredictReqPayloadModelPartitionsValue
 */
/**
 * apiTfModelPredict Response
 * @typedef {object} apiTfModelPredictResp
 * @property {apiTfModelPredictRespPayload} payload
 */
/**
 * apiTfModelPredict respPayload
 * @typedef {object} apiTfModelPredictRespPayload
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
 * sdkFuncAuthMe input
 * @typedef {object} sdkFuncAuthMeInput
 * @property {string} access_token - [Go: string] Optional bearer access token override.
 */
/**
 * sdkFuncAuthMe output
 * @typedef {object} sdkFuncAuthMeOutput
 * @property {number} created_at - [Go: int64] Account creation timestamp in milliseconds since epoch.
 * @property {string} email_redacted - [Go: string] Redacted user email address.
 * @property {Array<sdkFuncAuthMeOutputProvidersElement>} providers - Linked authentication providers (e.g. password, google).
 * @property {string} user_id - [Go: string] Unique user identifier.
 */
/**
 * [Go: string]
 * @typedef {string} sdkFuncAuthMeOutputProvidersElement
 */
/**
 * sdkFuncAuthMe Request
 * @typedef {object} sdkFuncAuthMeReq
 * @property {sdkFuncAuthMeInput} input
 */
/**
 * sdkFuncAuthMe Response
 * @typedef {object} sdkFuncAuthMeResp
 * @property {sdkFuncAuthMeOutput} output
 */
/**
 * sdkFuncAuthSignIn input
 * @typedef {object} sdkFuncAuthSignInInput
 * @property {string} app - [Go: string] Client application identifier.
 * @property {string} email - [Go: string] Account email address.
 * @property {string} password - [Go: string] Account password.
 */
/**
 * sdkFuncAuthSignIn output
 * @typedef {object} sdkFuncAuthSignInOutput
 * @property {number} expires_at - [Go: int64] Expiration timestamp in seconds since epoch.
 * @property {string} user_access_token - [Go: string] User access token string.
 * @property {string} user_id - [Go: string] Authenticated user identifier.
 * @property {string} user_refresh_token - [Go: string] User refresh token string.
 */
/**
 * sdkFuncAuthSignIn Request
 * @typedef {object} sdkFuncAuthSignInReq
 * @property {sdkFuncAuthSignInInput} input
 */
/**
 * sdkFuncAuthSignIn Response
 * @typedef {object} sdkFuncAuthSignInResp
 * @property {sdkFuncAuthSignInOutput} output
 */
/**
 * sdkFuncAuthSignOut input
 * @typedef {object} sdkFuncAuthSignOutInput
 * @property {string} refresh_token - [Go: string] Optional refresh token to revoke on the server.
 */
/**
 * sdkFuncAuthSignOut output
 * @typedef {object} sdkFuncAuthSignOutOutput
 * @property {boolean} ok - [Go: bool] Whether sign out and credential clearance succeeded.
 */
/**
 * sdkFuncAuthSignOut Request
 * @typedef {object} sdkFuncAuthSignOutReq
 * @property {sdkFuncAuthSignOutInput} input
 */
/**
 * sdkFuncAuthSignOut Response
 * @typedef {object} sdkFuncAuthSignOutResp
 * @property {sdkFuncAuthSignOutOutput} output
 */
/**
 * sdkFuncAuthSignUp input
 * @typedef {object} sdkFuncAuthSignUpInput
 * @property {string} app - [Go: string] Client application identifier.
 * @property {string} email - [Go: string] Account email address.
 * @property {string} password - [Go: string] Account password.
 */
/**
 * sdkFuncAuthSignUp output
 * @typedef {object} sdkFuncAuthSignUpOutput
 * @property {string} status - [Go: string] Registration status (e.g. verification_email_sent).
 * @property {string} user_id - [Go: string] Registered user identifier.
 */
/**
 * sdkFuncAuthSignUp Request
 * @typedef {object} sdkFuncAuthSignUpReq
 * @property {sdkFuncAuthSignUpInput} input
 */
/**
 * sdkFuncAuthSignUp Response
 * @typedef {object} sdkFuncAuthSignUpResp
 * @property {sdkFuncAuthSignUpOutput} output
 */
/**
 * sdkFuncDashQuery input
 * @typedef {object} sdkFuncDashQueryInput
 * @property {string} dash_name - [Go: string] Named query identifier within the analytical dashboard table.
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {Record<sdkFuncDashQueryInputParamsKey, sdkFuncDashQueryInputParamsValue>} params - Optional dynamic query parameter values.
 */
/**
 * [Go: string]
 * @typedef {string} sdkFuncDashQueryInputParamsKey
 */
/**
 * [Go: any]
 * @typedef {any} sdkFuncDashQueryInputParamsValue
 */
/**
 * sdkFuncDashQuery output
 * @typedef {object} sdkFuncDashQueryOutput
 * @property {any} results - [Go: any] Raw hydrated analytical results.
 * @property {Array<sdkFuncDashQueryOutputRowsElement>} rows - Analytical query result rows.
 */
/**
 * [Go: any]
 * @typedef {any} sdkFuncDashQueryOutputRowsElement
 */
/**
 * sdkFuncDashQuery partitions
 * @typedef {object} sdkFuncDashQueryPartitions
 * @property {Record<sdkFuncDashQueryPartitionsPartitionsKey, sdkFuncDashQueryPartitionsPartitionsValue>} partitions - Partition values for filtering the analytical query.
 * @property {string} store_id - [Go: string] Store or domain partition identifier.
 */
/**
 * [Go: string]
 * @typedef {string} sdkFuncDashQueryPartitionsPartitionsKey
 */
/**
 * [Go: string]
 * @typedef {string} sdkFuncDashQueryPartitionsPartitionsValue
 */
/**
 * sdkFuncDashQuery Request
 * @typedef {object} sdkFuncDashQueryReq
 * @property {sdkFuncDashQueryInput} input
 * @property {sdkFuncDashQueryPartitions} partitions
 */
/**
 * sdkFuncDashQuery Response
 * @typedef {object} sdkFuncDashQueryResp
 * @property {sdkFuncDashQueryOutput} output
 */
/**
 * sdkFuncInferMetadata input
 * @typedef {object} sdkFuncInferMetadataInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} model_name - [Go: string] Registered ML model name.
 */
/**
 * sdkFuncInferMetadata output
 * @typedef {object} sdkFuncInferMetadataOutput
 * @property {Array<sdkFuncInferMetadataOutputInputsElement>} inputs - Model input tensors.
 * @property {Array<sdkFuncInferMetadataOutputOutputsElement>} outputs - Model output tensors.
 */
/**
 * TensorDetail describes an input or output tensor signature of a model.
 * @typedef {object} sdkFuncInferMetadataOutputInputsElement
 * @property {string} dtype - [Go: string] Tensor data type.
 * @property {number} index - [Go: int] Tensor index.
 * @property {string} name - [Go: string] Tensor name.
 * @property {Array<sdkFuncInferMetadataOutputInputsElementShapeElement>} shape - Tensor dimensions.
 */
/**
 * [Go: int]
 * @typedef {number} sdkFuncInferMetadataOutputInputsElementShapeElement
 */
/**
 * TensorDetail describes an input or output tensor signature of a model.
 * @typedef {object} sdkFuncInferMetadataOutputOutputsElement
 * @property {string} dtype - [Go: string] Tensor data type.
 * @property {number} index - [Go: int] Tensor index.
 * @property {string} name - [Go: string] Tensor name.
 * @property {Array<sdkFuncInferMetadataOutputOutputsElementShapeElement>} shape - Tensor dimensions.
 */
/**
 * [Go: int]
 * @typedef {number} sdkFuncInferMetadataOutputOutputsElementShapeElement
 */
/**
 * One recommended sku to show, as picked by selectResults
 * @typedef {object} sdkFuncInferMetadataOutputResultsElementSkusElementEnriched
 * @property {string} sku_id - Id of the sku. Required; the only field sent to i6 (in the recshow event)
 * @property {number} rating - Model rating, higher is more relevant. The default selectResults sets the rating of the result the sku was picked from
 * @property {*} enriched - Optional: any data your selectResults attaches to the sku (e.g. name, price, image). Returned to you as is, never sent to i6. The default selectResults does not set it
 */
/**
 * sdkFuncInferMetadata partitions
 * @typedef {object} sdkFuncInferMetadataPartitions
 * @property {string} version - [Go: string] Model version (e.g. v1).
 */
/**
 * sdkFuncInferMetadata Request
 * @typedef {object} sdkFuncInferMetadataReq
 * @property {sdkFuncInferMetadataInput} input
 * @property {sdkFuncInferMetadataPartitions} partitions
 */
/**
 * sdkFuncInferMetadata Response
 * @typedef {object} sdkFuncInferMetadataResp
 * @property {sdkFuncInferMetadataOutput} output
 */
/**
 * sdkFuncInferMetadata Selected: the skus to show, as returned by selectResults
 * @typedef {object} sdkFuncInferMetadataSelected
 * @property {Array<sdkFuncInferMetadataOutputResultsElementSkusElementEnriched>} results - Skus to show, in the order selectResults returned them
 */
/**
 * sdkFuncInferRun input
 * @typedef {object} sdkFuncInferRunInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {number} limit - [Go: int] Maximum recommendation candidates.
 * @property {string} model_name - [Go: string] Registered ML model name.
 * @property {Record<sdkFuncInferRunInputParamsKey, sdkFuncInferRunInputParamsValue>} params - Dynamic model feature parameters.
 * @property {string} session_id - [Go: string] Active user session identifier.
 * @property {string} user_id - [Go: string] Active user identifier.
 */
/**
 * [Go: string]
 * @typedef {string} sdkFuncInferRunInputParamsKey
 */
/**
 * [Go: any]
 * @typedef {any} sdkFuncInferRunInputParamsValue
 */
/**
 * sdkFuncInferRun output
 * @typedef {object} sdkFuncInferRunOutput
 * @property {string} rec_id - [Go: string] Unique recommendation batch identifier.
 * @property {any} results - [Go: any] Raw hydrated inference results.
 */
/**
 * One recommended sku to show, as picked by selectResults
 * @typedef {object} sdkFuncInferRunOutputResultsElementSkusElementEnriched
 * @property {string} sku_id - Id of the sku. Required; the only field sent to i6 (in the recshow event)
 * @property {number} rating - Model rating, higher is more relevant. The default selectResults sets the rating of the result the sku was picked from
 * @property {*} enriched - Optional: any data your selectResults attaches to the sku (e.g. name, price, image). Returned to you as is, never sent to i6. The default selectResults does not set it
 */
/**
 * sdkFuncInferRun partitions
 * @typedef {object} sdkFuncInferRunPartitions
 * @property {string} store_id - [Go: string] Store or domain partition identifier.
 * @property {string} version - [Go: string] Model version (e.g. v1).
 */
/**
 * sdkFuncInferRun Request
 * @typedef {object} sdkFuncInferRunReq
 * @property {sdkFuncInferRunInput} input
 * @property {sdkFuncInferRunPartitions} partitions
 */
/**
 * sdkFuncInferRun Response
 * @typedef {object} sdkFuncInferRunResp
 * @property {sdkFuncInferRunOutput} output
 */
/**
 * sdkFuncInferRun Selected: the skus to show, as returned by selectResults
 * @typedef {object} sdkFuncInferRunSelected
 * @property {Array<sdkFuncInferRunOutputResultsElementSkusElementEnriched>} results - Skus to show, in the order selectResults returned them
 */
/**
 * sdkFuncIngestUpload input
 * @typedef {object} sdkFuncIngestUploadInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} file - [Go: string] Path to data file to stream into the lake.
 * @property {Array<sdkFuncIngestUploadInputRecordsElement>} records - In-memory data records.
 * @property {string} table - [Go: laketbnamez.TableName] Target table name.
 */
/**
 * [Go: any]
 * @typedef {any} sdkFuncIngestUploadInputRecordsElement
 */
/**
 * sdkFuncIngestUpload output
 * @typedef {object} sdkFuncIngestUploadOutput
 * @property {string} batch_id - [Go: string] Lake ingestion batch identifier.
 * @property {number} records_count - [Go: int] Total records uploaded.
 * @property {string} status - [Go: string] Ingestion batch status.
 */
/**
 * sdkFuncIngestUpload partitions
 * @typedef {object} sdkFuncIngestUploadPartitions
 * @property {Record<sdkFuncIngestUploadPartitionsPartitionsKey, sdkFuncIngestUploadPartitionsPartitionsValue>} partitions - Partition values for the ingested data batch.
 */
/**
 * [Go: string]
 * @typedef {string} sdkFuncIngestUploadPartitionsPartitionsKey
 */
/**
 * [Go: string]
 * @typedef {string} sdkFuncIngestUploadPartitionsPartitionsValue
 */
/**
 * sdkFuncIngestUpload Request
 * @typedef {object} sdkFuncIngestUploadReq
 * @property {sdkFuncIngestUploadInput} input
 * @property {sdkFuncIngestUploadPartitions} partitions
 */
/**
 * sdkFuncIngestUpload Response
 * @typedef {object} sdkFuncIngestUploadResp
 * @property {sdkFuncIngestUploadOutput} output
 */
/**
 * sdkFuncRelevanceFashionDashAttachedRevenue input
 * @typedef {object} sdkFuncRelevanceFashionDashAttachedRevenueInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {sdkFuncRelevanceFashionDashAttachedRevenueInputParams} params - Query params.
 */
/**
 * Query params.
 * @typedef {object} sdkFuncRelevanceFashionDashAttachedRevenueInputParams
 * @property {string} max_year_month - [Go: string] Last year-month of period (e.g. 2026-11).
 * @property {string} min_year_month - [Go: string] First year-month of period (e.g. 2026-07).
 */
/**
 * sdkFuncRelevanceFashionDashAttachedRevenue output
 * @typedef {object} sdkFuncRelevanceFashionDashAttachedRevenueOutput
 * @property {sdkFuncRelevanceFashionDashAttachedRevenueOutputResults} results - Query results.
 */
/**
 * Query results.
 * @typedef {object} sdkFuncRelevanceFashionDashAttachedRevenueOutputResults
 * @property {Array<sdkFuncRelevanceFashionDashAttachedRevenueOutputResultsRowsElement>} rows - Result rows.
 */
/**
 * @typedef {object} sdkFuncRelevanceFashionDashAttachedRevenueOutputResultsRowsElement
 * @property {number} attached_purchases - [Go: float64] Number of purchases attached to recommendations.
 * @property {number} attached_revenue - [Go: float64] Revenue attached to recommendations.
 * @property {number} attached_skus - [Go: float64] Number of distinct SKUs attached to recommendations.
 * @property {number} avg_ticket - [Go: float64] Average ticket value for attached purchases.
 */
/**
 * sdkFuncRelevanceFashionDashAttachedRevenue partitions
 * @typedef {object} sdkFuncRelevanceFashionDashAttachedRevenuePartitions
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * sdkFuncRelevanceFashionDashAttachedRevenue Request
 * @typedef {object} sdkFuncRelevanceFashionDashAttachedRevenueReq
 * @property {sdkFuncRelevanceFashionDashAttachedRevenueInput} input
 * @property {sdkFuncRelevanceFashionDashAttachedRevenuePartitions} partitions
 */
/**
 * sdkFuncRelevanceFashionDashAttachedRevenue Response
 * @typedef {object} sdkFuncRelevanceFashionDashAttachedRevenueResp
 * @property {sdkFuncRelevanceFashionDashAttachedRevenueOutput} output
 */
/**
 * sdkFuncRelevanceFashionDashCoverage input
 * @typedef {object} sdkFuncRelevanceFashionDashCoverageInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {sdkFuncRelevanceFashionDashCoverageInputParams} params - Query params.
 */
/**
 * Query params.
 * @typedef {object} sdkFuncRelevanceFashionDashCoverageInputParams
 * @property {string} max_year_month - [Go: string] Last year-month of period (e.g. 2026-11).
 * @property {string} min_year_month - [Go: string] First year-month of period (e.g. 2026-07).
 */
/**
 * sdkFuncRelevanceFashionDashCoverage output
 * @typedef {object} sdkFuncRelevanceFashionDashCoverageOutput
 * @property {sdkFuncRelevanceFashionDashCoverageOutputResults} results - Query results.
 */
/**
 * Query results.
 * @typedef {object} sdkFuncRelevanceFashionDashCoverageOutputResults
 * @property {Array<sdkFuncRelevanceFashionDashCoverageOutputResultsRowsElement>} rows - Result rows.
 */
/**
 * @typedef {object} sdkFuncRelevanceFashionDashCoverageOutputResultsRowsElement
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
 * sdkFuncRelevanceFashionDashCoverage partitions
 * @typedef {object} sdkFuncRelevanceFashionDashCoveragePartitions
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * sdkFuncRelevanceFashionDashCoverage Request
 * @typedef {object} sdkFuncRelevanceFashionDashCoverageReq
 * @property {sdkFuncRelevanceFashionDashCoverageInput} input
 * @property {sdkFuncRelevanceFashionDashCoveragePartitions} partitions
 */
/**
 * sdkFuncRelevanceFashionDashCoverage Response
 * @typedef {object} sdkFuncRelevanceFashionDashCoverageResp
 * @property {sdkFuncRelevanceFashionDashCoverageOutput} output
 */
/**
 * sdkFuncRelevanceFashionDashDisplayMetricsStatus input
 * @typedef {object} sdkFuncRelevanceFashionDashDisplayMetricsStatusInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {sdkFuncRelevanceFashionDashDisplayMetricsStatusInputParams} params - Query params.
 */
/**
 * Query params.
 * @typedef {object} sdkFuncRelevanceFashionDashDisplayMetricsStatusInputParams
 * @property {string} max_year_month - [Go: string] Last year-month of period (e.g. 2026-11).
 * @property {string} min_year_month - [Go: string] First year-month of period (e.g. 2026-07).
 */
/**
 * sdkFuncRelevanceFashionDashDisplayMetricsStatus output
 * @typedef {object} sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput
 * @property {sdkFuncRelevanceFashionDashDisplayMetricsStatusOutputResults} results - Query results.
 */
/**
 * Query results.
 * @typedef {object} sdkFuncRelevanceFashionDashDisplayMetricsStatusOutputResults
 * @property {Array<sdkFuncRelevanceFashionDashDisplayMetricsStatusOutputResultsRowsElement>} rows - Result rows.
 */
/**
 * @typedef {object} sdkFuncRelevanceFashionDashDisplayMetricsStatusOutputResultsRowsElement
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
 * sdkFuncRelevanceFashionDashDisplayMetricsStatus partitions
 * @typedef {object} sdkFuncRelevanceFashionDashDisplayMetricsStatusPartitions
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * sdkFuncRelevanceFashionDashDisplayMetricsStatus Request
 * @typedef {object} sdkFuncRelevanceFashionDashDisplayMetricsStatusReq
 * @property {sdkFuncRelevanceFashionDashDisplayMetricsStatusInput} input
 * @property {sdkFuncRelevanceFashionDashDisplayMetricsStatusPartitions} partitions
 */
/**
 * sdkFuncRelevanceFashionDashDisplayMetricsStatus Response
 * @typedef {object} sdkFuncRelevanceFashionDashDisplayMetricsStatusResp
 * @property {sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput} output
 */
/**
 * sdkFuncRelevanceFashionDashFunnel input
 * @typedef {object} sdkFuncRelevanceFashionDashFunnelInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {sdkFuncRelevanceFashionDashFunnelInputParams} params - Query params.
 */
/**
 * Query params.
 * @typedef {object} sdkFuncRelevanceFashionDashFunnelInputParams
 * @property {string} max_year_month - [Go: string] Last year-month of period (e.g. 2026-11).
 * @property {string} min_year_month - [Go: string] First year-month of period (e.g. 2026-07).
 */
/**
 * sdkFuncRelevanceFashionDashFunnel output
 * @typedef {object} sdkFuncRelevanceFashionDashFunnelOutput
 * @property {sdkFuncRelevanceFashionDashFunnelOutputResults} results - Query results.
 */
/**
 * Query results.
 * @typedef {object} sdkFuncRelevanceFashionDashFunnelOutputResults
 * @property {Array<sdkFuncRelevanceFashionDashFunnelOutputResultsRowsElement>} rows - Result rows.
 */
/**
 * @typedef {object} sdkFuncRelevanceFashionDashFunnelOutputResultsRowsElement
 * @property {string} event_type - [Go: string] Event type name.
 * @property {string} from_rec - [Go: string] Whether event originated from recommendation.
 * @property {string} qt_events - [Go: string] Event count.
 */
/**
 * sdkFuncRelevanceFashionDashFunnel partitions
 * @typedef {object} sdkFuncRelevanceFashionDashFunnelPartitions
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * sdkFuncRelevanceFashionDashFunnel Request
 * @typedef {object} sdkFuncRelevanceFashionDashFunnelReq
 * @property {sdkFuncRelevanceFashionDashFunnelInput} input
 * @property {sdkFuncRelevanceFashionDashFunnelPartitions} partitions
 */
/**
 * sdkFuncRelevanceFashionDashFunnel Response
 * @typedef {object} sdkFuncRelevanceFashionDashFunnelResp
 * @property {sdkFuncRelevanceFashionDashFunnelOutput} output
 */
/**
 * sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategory input
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryInputParams} params - Query params.
 */
/**
 * Query params.
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryInputParams
 * @property {string} max_year_month - [Go: string] Last year-month of period (e.g. 2026-11).
 * @property {string} min_year_month - [Go: string] First year-month of period (e.g. 2026-07).
 */
/**
 * sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategory output
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput
 * @property {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResults} results - Query results.
 */
/**
 * Query results.
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResults
 * @property {Array<sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResultsRowsElement>} rows - Result rows.
 */
/**
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutputResultsRowsElement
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
 * sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategory partitions
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryPartitions
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategory Request
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq
 * @property {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryInput} input
 * @property {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryPartitions} partitions
 */
/**
 * sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategory Response
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryResp
 * @property {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput} output
 */
/**
 * sdkFuncRelevanceFashionDashImpactedMetricsBySku input
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsBySkuInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {sdkFuncRelevanceFashionDashImpactedMetricsBySkuInputParams} params - Query params.
 */
/**
 * Query params.
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsBySkuInputParams
 * @property {string} max_year_month - [Go: string] Last year-month of period (e.g. 2026-11).
 * @property {string} min_year_month - [Go: string] First year-month of period (e.g. 2026-07).
 */
/**
 * sdkFuncRelevanceFashionDashImpactedMetricsBySku output
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput
 * @property {sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutputResults} results - Query results.
 */
/**
 * Query results.
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutputResults
 * @property {Array<sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutputResultsRowsElement>} rows - Result rows.
 */
/**
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutputResultsRowsElement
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
 * sdkFuncRelevanceFashionDashImpactedMetricsBySku partitions
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsBySkuPartitions
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * sdkFuncRelevanceFashionDashImpactedMetricsBySku Request
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq
 * @property {sdkFuncRelevanceFashionDashImpactedMetricsBySkuInput} input
 * @property {sdkFuncRelevanceFashionDashImpactedMetricsBySkuPartitions} partitions
 */
/**
 * sdkFuncRelevanceFashionDashImpactedMetricsBySku Response
 * @typedef {object} sdkFuncRelevanceFashionDashImpactedMetricsBySkuResp
 * @property {sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput} output
 */
/**
 * sdkFuncRelevanceFashionDashListShowcaseCategories input
 * @typedef {object} sdkFuncRelevanceFashionDashListShowcaseCategoriesInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * sdkFuncRelevanceFashionDashListShowcaseCategories output
 * @typedef {object} sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput
 * @property {sdkFuncRelevanceFashionDashListShowcaseCategoriesOutputResults} results - Query results.
 */
/**
 * Query results.
 * @typedef {object} sdkFuncRelevanceFashionDashListShowcaseCategoriesOutputResults
 * @property {Array<sdkFuncRelevanceFashionDashListShowcaseCategoriesOutputResultsRowsElement>} rows - Result rows.
 */
/**
 * @typedef {object} sdkFuncRelevanceFashionDashListShowcaseCategoriesOutputResultsRowsElement
 * @property {string} showcase_category - [Go: string] Showcase category name.
 */
/**
 * sdkFuncRelevanceFashionDashListShowcaseCategories partitions
 * @typedef {object} sdkFuncRelevanceFashionDashListShowcaseCategoriesPartitions
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * sdkFuncRelevanceFashionDashListShowcaseCategories Request
 * @typedef {object} sdkFuncRelevanceFashionDashListShowcaseCategoriesReq
 * @property {sdkFuncRelevanceFashionDashListShowcaseCategoriesInput} input
 * @property {sdkFuncRelevanceFashionDashListShowcaseCategoriesPartitions} partitions
 */
/**
 * sdkFuncRelevanceFashionDashListShowcaseCategories Response
 * @typedef {object} sdkFuncRelevanceFashionDashListShowcaseCategoriesResp
 * @property {sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput} output
 */
/**
 * sdkFuncRelevanceFashionFbt input
 * @typedef {object} sdkFuncRelevanceFashionFbtInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} session_id - [Go: string] Session identifier.
 * @property {Array<sdkFuncRelevanceFashionFbtInputSkusElement>} skus - SKUs to find matches for.
 * @property {string} user_id - [Go: string] User identifier.
 */
/**
 * @typedef {object} sdkFuncRelevanceFashionFbtInputSkusElement
 * @property {string} sku_id - [Go: string] SKU identifier.
 */
/**
 * sdkFuncRelevanceFashionFbt output
 * @typedef {object} sdkFuncRelevanceFashionFbtOutput
 * @property {Array<sdkFuncRelevanceFashionFbtOutputResultsElement>} results - Inference results.
 */
/**
 * @typedef {object} sdkFuncRelevanceFashionFbtOutputResultsElement
 * @property {number} rating - [Go: float64] Result rating.
 * @property {Array<sdkFuncRelevanceFashionFbtOutputResultsElementSkusElement>} skus - Matching SKUs.
 */
/**
 * @typedef {object} sdkFuncRelevanceFashionFbtOutputResultsElementSkusElement
 * @property {string} sku_id - [Go: string] SKU identifier.
 */
/**
 * One recommended sku to show, as picked by selectResults
 * @typedef {object} sdkFuncRelevanceFashionFbtOutputResultsElementSkusElementEnriched
 * @property {string} sku_id - Id of the sku. Required; the only field sent to i6 (in the recshow event)
 * @property {number} rating - Model rating, higher is more relevant. The default selectResults sets the rating of the result the sku was picked from
 * @property {*} enriched - Optional: any data your selectResults attaches to the sku (e.g. name, price, image). Returned to you as is, never sent to i6. The default selectResults does not set it
 */
/**
 * sdkFuncRelevanceFashionFbt partitions
 * @typedef {object} sdkFuncRelevanceFashionFbtPartitions
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * sdkFuncRelevanceFashionFbt Request
 * @typedef {object} sdkFuncRelevanceFashionFbtReq
 * @property {sdkFuncRelevanceFashionFbtInput} input
 * @property {sdkFuncRelevanceFashionFbtPartitions} partitions
 */
/**
 * sdkFuncRelevanceFashionFbt Response
 * @typedef {object} sdkFuncRelevanceFashionFbtResp
 * @property {sdkFuncRelevanceFashionFbtOutput} output
 */
/**
 * sdkFuncRelevanceFashionFbt Selected: the skus to show, as returned by selectResults
 * @typedef {object} sdkFuncRelevanceFashionFbtSelected
 * @property {Array<sdkFuncRelevanceFashionFbtOutputResultsElementSkusElementEnriched>} results - Skus to show, in the order selectResults returned them
 */
/**
 * sdkFuncTokensAccess input
 * @typedef {object} sdkFuncTokensAccessInput
 * @property {number} skew_seconds - [Go: float64] Clock skew allowance in seconds.
 */
/**
 * sdkFuncTokensAccess output
 * @typedef {object} sdkFuncTokensAccessOutput
 * @property {string} access_token - [Go: string] Guaranteed-valid access token string.
 * @property {number} expires_at - [Go: int64] Expiration timestamp in seconds since epoch.
 */
/**
 * sdkFuncTokensAccess Request
 * @typedef {object} sdkFuncTokensAccessReq
 * @property {sdkFuncTokensAccessInput} input
 */
/**
 * sdkFuncTokensAccess Response
 * @typedef {object} sdkFuncTokensAccessResp
 * @property {sdkFuncTokensAccessOutput} output
 */
/**
 * sdkFuncTokensIngest input
 * @typedef {object} sdkFuncTokensIngestInput
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * sdkFuncTokensIngest output
 * @typedef {object} sdkFuncTokensIngestOutput
 * @property {string} dataset - [Go: string] Target dataset identifier.
 * @property {number} expires_at - [Go: int64] Expiration timestamp in seconds since epoch.
 * @property {string} ingest_token - [Go: string] Signed dataset ingestion token.
 */
/**
 * sdkFuncTokensIngest Request
 * @typedef {object} sdkFuncTokensIngestReq
 * @property {sdkFuncTokensIngestInput} input
 */
/**
 * sdkFuncTokensIngest Response
 * @typedef {object} sdkFuncTokensIngestResp
 * @property {sdkFuncTokensIngestOutput} output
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
