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
     * - API name to send events to (e.g. "ingestStreamRelevanceFashionEvent" or "none").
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
     * - API name to send events to (e.g. "ingestStreamRelevanceFashionEvent" or "none").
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
    tokensRegisterV1(): Object;
}
export declare class TokensFuncs {
    _services: any;
    samples: TokensFuncSamples;
    constructor(services: any);
    tokensAccessV1(req: any, opts: any): Promise<any>;
    tokensIngestV1(req: any, opts: any): Promise<any>;
    tokensRegisterV1(req: any, opts: any): Promise<any>;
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
/**
 * Registers and activates an authentication token or machine key into the client token store..
 * @param {*} services - The services container.
 * @param {*} [req] - Function request payload.
 * @param {*} [opts] - Execution options.
 * @returns {Promise<*>}
 */
export declare function call(services: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for tokensRegisterV1.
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
export type apiDatasetCustomerPortalCreateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetCustomerPortalCreateReq = {
    params: apiDatasetCustomerPortalCreateParams;
    payload: apiDatasetCustomerPortalCreateReqPayload;
};
export type apiDatasetCustomerPortalCreateReqPayload = {
    /**
     * - [Go: string] Preferred locale for customer portal.
     */
    locale: string;
    /**
     * - [Go: string] Return URL after customer portal session.
     */
    return_url: string;
};
export type apiDatasetCustomerPortalCreateResp = {
    payload: apiDatasetCustomerPortalCreateRespPayload;
};
export type apiDatasetCustomerPortalCreateRespPayload = {
    /**
     * - [Go: string] Stripe customer portal URL.
     */
    url: string;
};
export type apiDatasetDatasetsListParams = {
    /**
     * - [Go: string] User identifier (id).
     */
    userId: string;
};
export type apiDatasetDatasetsListReq = {
    params: apiDatasetDatasetsListParams;
};
export type apiDatasetDatasetsListResp = {
    payload: apiDatasetDatasetsListRespPayload;
};
export type apiDatasetDatasetsListRespPayload = {
    /**
     * - List of datasets available to the user.
     */
    datasets: Array<apiDatasetDatasetsListRespPayloadDatasetsElement>;
};
export type apiDatasetDatasetsListRespPayloadDatasetsElement = {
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
     * - [Go: domain.Domain] Business domain the solution runs on for the store, such as fashion.
     */
    domain: string;
    /**
     * - [Go: solution.Solution] Solution product of the store, such as relevance.
     */
    solution: string;
};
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
export type apiDatasetPaymentAutoRenewUpdateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution domain.
     */
    solution: string;
};
export type apiDatasetPaymentAutoRenewUpdateReq = {
    params: apiDatasetPaymentAutoRenewUpdateParams;
    payload: apiDatasetPaymentAutoRenewUpdateReqPayload;
};
export type apiDatasetPaymentAutoRenewUpdateReqPayload = {
    /**
     * - [Go: bool] Auto-renew preference flag.
     */
    auto_renew: boolean;
};
export type apiDatasetPaymentAutoRenewUpdateResp = object;
export type apiDatasetPaymentsListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetPaymentsListReq = {
    params: apiDatasetPaymentsListParams;
};
export type apiDatasetPaymentsListResp = {
    payload: apiDatasetPaymentsListRespPayload;
};
export type apiDatasetPaymentsListRespPayload = {
    /**
     * - Payment invoice records.
     */
    payments: Array<apiDatasetPaymentsListRespPayloadPaymentsElement>;
};
export type apiDatasetPaymentsListRespPayloadPaymentsElement = {
    /**
     * - [Go: int64] Amount due, in the minor unit of the currency.
     */
    amount_due: number;
    /**
     * - [Go: int64] Amount paid, in the minor unit of the currency.
     */
    amount_paid: number;
    /**
     * - [Go: time.Time] When the invoice was created (UTC).
     */
    created: dszTime;
    /**
     * - [Go: string] Three-letter ISO currency code, in lowercase.
     */
    currency: string;
    /**
     * - [Go: string] Stripe invoice identifier.
     */
    id: string;
    /**
     * - [Go: string] URL to download the invoice PDF.
     */
    invoice_pdf_url: string;
    /**
     * - Invoice line items.
     */
    lines: Array<apiDatasetPaymentsListRespPayloadPaymentsElementLinesElement>;
    /**
     * - [Go: string] Invoice number, as shown on the invoice.
     */
    number: string;
    /**
     * - [Go: time.Time] End of the billing period (UTC).
     */
    period_end: dszTime;
    /**
     * - [Go: time.Time] Start of the billing period (UTC).
     */
    period_start: dszTime;
    /**
     * - [Go: string] URL to download the receipt PDF.
     */
    receipt_pdf_url: string;
    /**
     * - [Go: string] Stripe invoice status: draft, open, paid, uncollectible or void.
     */
    status: string;
};
export type apiDatasetPaymentsListRespPayloadPaymentsElementLinesElement = {
    /**
     * - [Go: int64] Line amount, in the minor unit of the currency.
     */
    amount: number;
    /**
     * - [Go: string] Line description, as shown on the invoice.
     */
    description: string;
    /**
     * - [Go: string] Stripe invoice line identifier.
     */
    id: string;
    /**
     * - [Go: solution.Solution] Solution product the line charges for.
     */
    solution: string;
};
export type apiDatasetPlansListParams = {
    /**
     * - [Go: solution.Solution] Solution product identifier.
     */
    solution: string;
};
export type apiDatasetPlansListReq = {
    params: apiDatasetPlansListParams;
};
export type apiDatasetPlansListResp = {
    payload: apiDatasetPlansListRespPayload;
};
export type apiDatasetPlansListRespPayload = {
    /**
     * - Available subscription plans.
     */
    plans: Array<apiDatasetPlansListRespPayloadPlansElement>;
};
export type apiDatasetPlansListRespPayloadPlansElement = {
    /**
     * - [Go: int64] License price, in the minor unit of the currency. Kept for compatibility; equals lic_amount.
     */
    amount: number;
    /**
     * - [Go: string] Three-letter ISO currency code, in lowercase.
     */
    currency: string;
    /**
     * - [Go: string] Description of the license price, from Stripe.
     */
    description: string;
    /**
     * - [Go: string] Billing frequency, taken from the key.
     */
    frequency: string;
    /**
     * - [Go: int64] Requests included for free each period. Absent when not informed or unlimited.
     */
    included_requests: number;
    /**
     * - [Go: bool] Whether requests are free with no limit.
     */
    included_requests_unlimited: boolean;
    /**
     * - [Go: string] Plan lookup key, in the form {solution}_{tier}_{frequency}_{name}.
     */
    key: string;
    /**
     * - [Go: int64] License price, in the minor unit of the currency.
     */
    lic_amount: number;
    /**
     * - [Go: string] Plan name, taken from the key.
     */
    name: string;
    /**
     * - [Go: int64] Request price, in the minor unit of the currency.
     */
    req_amount: number;
    /**
     * - [Go: string] Price per request above the included requests, in cents with decimal places, as Stripe returns it. Empty when Stripe has no such value.
     */
    req_amount_decimal: string;
    /**
     * - [Go: string] Plan tier, taken from the key.
     */
    tier: string;
};
export type apiDatasetResultLastBatchSummaryGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset.
     */
    dataset: string;
};
export type apiDatasetResultLastBatchSummaryGetQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
    /**
     * - [Go: laketbnamez.TableName] Table of the batch in question.
     */
    table: string;
};
export type apiDatasetResultLastBatchSummaryGetReq = {
    params: apiDatasetResultLastBatchSummaryGetParams;
    query: apiDatasetResultLastBatchSummaryGetQuery;
};
export type apiDatasetResultLastBatchSummaryGetResp = {
    payload: apiDatasetResultLastBatchSummaryGetRespPayload;
};
export type apiDatasetResultLastBatchSummaryGetRespPayload = {
    /**
     * - Summary of the batch data loaded into the store datalake.
     */
    data: apiDatasetResultLastBatchSummaryGetRespPayloadData;
};
export type apiDatasetResultLastBatchSummaryGetRespPayloadData = {
    /**
     * - Summaries of distinct and null counts per column.
     */
    column_summaries: Array<apiDatasetResultLastBatchSummaryGetRespPayloadDataColumnSummariesElement>;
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
export type apiDatasetResultLastBatchSummaryGetRespPayloadDataColumnSummariesElement = {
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
export type apiDatasetResultRelevanceFashionCatalogGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset.
     */
    dataset: string;
};
export type apiDatasetResultRelevanceFashionCatalogGetQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
};
export type apiDatasetResultRelevanceFashionCatalogGetReq = {
    params: apiDatasetResultRelevanceFashionCatalogGetParams;
    query: apiDatasetResultRelevanceFashionCatalogGetQuery;
};
export type apiDatasetResultRelevanceFashionCatalogGetResp = {
    payload: apiDatasetResultRelevanceFashionCatalogGetRespPayload;
};
export type apiDatasetResultRelevanceFashionCatalogGetRespPayload = {
    /**
     * - Store simple catalog loaded from the datalake file.
     */
    data: Array<apiDatasetResultRelevanceFashionCatalogGetRespPayloadDataElement>;
};
export type apiDatasetResultRelevanceFashionCatalogGetRespPayloadDataElement = {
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
export type apiDatasetSignedUrlCreateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetSignedUrlCreateReq = {
    params: apiDatasetSignedUrlCreateParams;
    payload: apiDatasetSignedUrlCreateReqPayload;
};
export type apiDatasetSignedUrlCreateReqPayload = {
    /**
     * - Paths to sign.
     */
    paths: Array<apiDatasetSignedUrlCreateReqPayloadPathsElement>;
};
export type apiDatasetSignedUrlCreateReqPayloadPathsElement = {
    /**
     * - [Go: fszsignmethod.SignMethod] HTTP method the URL is signed for: GET, PUT or DELETE.
     */
    method: string;
    /**
     * - [Go: laketbpathz.Path] Lake table path to sign.
     */
    path: string;
};
export type apiDatasetSignedUrlCreateResp = {
    payload: apiDatasetSignedUrlCreateRespPayload;
};
export type apiDatasetSignedUrlCreateRespPayload = {
    /**
     * - Signed URLs.
     */
    urls: Array<apiDatasetSignedUrlCreateRespPayloadUrlsElement>;
};
export type apiDatasetSignedUrlCreateRespPayloadUrlsElement = {
    /**
     * - [Go: string] Pre-signed storage URL.
     */
    url: string;
};
export type apiDatasetSolutionsListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetSolutionsListReq = {
    params: apiDatasetSolutionsListParams;
};
export type apiDatasetSolutionsListResp = {
    payload: apiDatasetSolutionsListRespPayload;
};
export type apiDatasetSolutionsListRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Active solutions enabled on the dataset.
     */
    solutions: Array<apiDatasetSolutionsListRespPayloadSolutionsElement>;
};
export type apiDatasetSolutionsListRespPayloadSolutionsElement = string;
export type apiDatasetStoreCreateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetStoreCreateReq = {
    params: apiDatasetStoreCreateParams;
    payload: apiDatasetStoreCreateReqPayload;
};
export type apiDatasetStoreCreateReqPayload = {
    /**
     * - Store details.
     */
    store: apiDatasetStoreCreateReqPayloadStore;
};
export type apiDatasetStoreCreateReqPayloadStore = {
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
    solution_domains: Array<apiDatasetStoreCreateReqPayloadStoreSolutionDomainsElement>;
};
export type apiDatasetStoreCreateReqPayloadStoreSolutionDomainsElement = string;
export type apiDatasetStoreCreateResp = object;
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
export type apiDatasetStoreListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiDatasetStoreListReq = {
    params: apiDatasetStoreListParams;
};
export type apiDatasetStoreListResp = {
    payload: apiDatasetStoreListRespPayload;
};
export type apiDatasetStoreListRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Stores configured for the dataset.
     */
    stores: Array<apiDatasetStoreListRespPayloadStoresElement>;
};
export type apiDatasetStoreListRespPayloadStoresElement = {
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
    solution_domains: Array<apiDatasetStoreListRespPayloadStoresElementSolutionDomainsElement>;
};
export type apiDatasetStoreListRespPayloadStoresElementSolutionDomainsElement = string;
export type apiDatasetStripeCheckoutCreateReq = {
    payload: apiDatasetStripeCheckoutCreateReqPayload;
};
export type apiDatasetStripeCheckoutCreateReqPayload = {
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
export type apiDatasetStripeCheckoutCreateResp = {
    payload: apiDatasetStripeCheckoutCreateRespPayload;
};
export type apiDatasetStripeCheckoutCreateRespPayload = {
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
export type apiDatasetSubscriptionGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution product.
     */
    solution: string;
};
export type apiDatasetSubscriptionGetReq = {
    params: apiDatasetSubscriptionGetParams;
};
export type apiDatasetSubscriptionGetResp = {
    payload: apiDatasetSubscriptionGetRespPayload;
};
export type apiDatasetSubscriptionGetRespPayload = {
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
export type apiDatasetSubscriptionPlanUpdateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution product.
     */
    solution: string;
};
export type apiDatasetSubscriptionPlanUpdateReq = {
    params: apiDatasetSubscriptionPlanUpdateParams;
    payload: apiDatasetSubscriptionPlanUpdateReqPayload;
};
export type apiDatasetSubscriptionPlanUpdateReqPayload = {
    /**
     * - [Go: string] Lookup key of new Stripe price.
     */
    plan: string;
};
export type apiDatasetSubscriptionPlanUpdateResp = object;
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
export type apiIngestLastBatchSummaryGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
     */
    dataset: string;
};
export type apiIngestLastBatchSummaryGetQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID associated with the ingestion.
     */
    store_id: string;
    /**
     * - [Go: laketbnamez.TableName] Name of the table inside the dataset.
     */
    table: string;
};
export type apiIngestLastBatchSummaryGetReq = {
    params: apiIngestLastBatchSummaryGetParams;
    query: apiIngestLastBatchSummaryGetQuery;
};
export type apiIngestLastBatchSummaryGetResp = {
    payload: apiIngestLastBatchSummaryGetRespPayload;
};
export type apiIngestLastBatchSummaryGetRespPayload = {
    /**
     * - Summaries of distinct and null counts per column.
     */
    column_summaries: Array<apiIngestLastBatchSummaryGetRespPayloadColumnSummariesElement>;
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
export type apiIngestLastBatchSummaryGetRespPayloadColumnSummariesElement = {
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
     * - [Go: string] Dataset is the target dataset name populated during ingestion.
     */
    dataset: string;
    /**
     * - [Go: string] ID is the unique identifier for the catalog record.
     */
    id: string;
    /**
     * - [Go: bool] Inactive indicates whether the SKU is currently inactive or discontinued.
     */
    inactive: boolean;
    /**
     * - [Go: string] IngestedAt is the timestamp when the record was ingested.
     */
    ingested_at: string;
    /**
     * - [Go: string] ProductId is the identifier of the parent product.
     */
    product_id: string;
    /**
     * - [Go: string] SkuDs is the description or display name of the SKU.
     */
    sku_ds: string;
    /**
     * - [Go: string] SkuId is the unique identifier for the specific SKU.
     */
    sku_id: string;
    /**
     * - [Go: string] StoreId is the identifier of the store owning this catalog item.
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
     * - AddToCart is the payload for add-to-cart events.
     */
    add_to_cart: apiIngestStreamRelevanceFashionEventReqPayloadDataElementAddToCart;
    /**
     * - Click is the payload for product click events.
     */
    click: apiIngestStreamRelevanceFashionEventReqPayloadDataElementClick;
    /**
     * - [Go: time.Time] CreatedAt is the timestamp when the event occurred.
     */
    created_at: dszTime;
    /**
     * - [Go: string] Dataset is the target dataset name populated during ingestion.
     */
    dataset: string;
    /**
     * - [Go: string] DisplayId is the optional showcase or display identifier where recommendations were presented.
     */
    display_id: string;
    /**
     * - [Go: string] ID is the unique identifier for the event.
     */
    id: string;
    /**
     * - [Go: string] IngestedAt is the timestamp when the event was ingested.
     */
    ingested_at: string;
    /**
     * - Purchase is the payload for purchase or order completion events.
     */
    purchase: apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchase;
    /**
     * - Recraw is the payload for raw recommendation model output events.
     */
    recraw: apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecraw;
    /**
     * - Recshow is the payload for recommendation display or impression events.
     */
    recshow: apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecshow;
    /**
     * - RemoveFromCart is the payload for remove-from-cart events.
     */
    remove_from_cart: apiIngestStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart;
    /**
     * - Search is the payload for search query events.
     */
    search: apiIngestStreamRelevanceFashionEventReqPayloadDataElementSearch;
    /**
     * - [Go: string] SessionId is the user browsing session identifier.
     */
    session_id: string;
    /**
     * - [Go: string] StoreId is the identifier of the store where the event occurred.
     */
    store_id: string;
    /**
     * - [Go: string] UserId is the optional identifier of the user who performed the action.
     */
    user_id: string;
};
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElementAddToCart = {
    /**
     * - [Go: float64] Price is the SKU price at the time of adding to cart (must be non-negative).
     */
    price: number;
    /**
     * - [Go: string] SkuId is the SKU identifier added to the cart.
     */
    sku_id: string;
};
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElementClick = {
    /**
     * - [Go: float64] Price is the product/SKU price at the time of the click (must be non-negative).
     */
    price: number;
    /**
     * - [Go: string] SkuId is the SKU identifier that was clicked.
     */
    sku_id: string;
};
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchase = {
    /**
     * - [Go: string] OrderId is the unique identifier for the purchase order.
     */
    order_id: string;
    /**
     * - Skus is the list of purchased SKU items in the order.
     */
    skus: Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement>;
};
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement = {
    /**
     * - [Go: int64] Qtty is the quantity purchased (must be greater than 0).
     */
    qtty: number;
    /**
     * - [Go: string] SkuId is the purchased SKU identifier.
     */
    sku_id: string;
    /**
     * - [Go: float64] UnitPrice is the unit price of the SKU (must be non-negative).
     */
    unit_price: number;
};
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecraw = {
    /**
     * - [Go: string] ModelId is the identifier of the recommendation model.
     */
    model_id: string;
    /**
     * - [Go: string] ModelVersion is the version string of the model.
     */
    model_version: string;
    /**
     * - [Go: string] Payload is the raw model recommendation output data.
     */
    payload: string;
    /**
     * - [Go: string] RecId is the recommendation generation identifier.
     */
    rec_id: string;
};
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecshow = {
    /**
     * - [Go: string] ModelId is the identifier of the recommendation model.
     */
    model_id: string;
    /**
     * - [Go: string] ModelVersion is the version string of the model.
     */
    model_version: string;
    /**
     * - [Go: string] Payload is the recommendation display payload data.
     */
    payload: string;
    /**
     * - [Go: string] RecId is the recommendation generation identifier.
     */
    rec_id: string;
};
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart = {
    /**
     * - [Go: float64] Price is the SKU price at the time of removal (must be non-negative).
     */
    price: number;
    /**
     * - [Go: string] SkuId is the SKU identifier removed from the cart.
     */
    sku_id: string;
};
export type apiIngestStreamRelevanceFashionEventReqPayloadDataElementSearch = {
    /**
     * - [Go: string] Text is the search query text entered by the user.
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
export type apiIngestUrlGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
     */
    dataset: string;
};
export type apiIngestUrlGetReq = {
    params: apiIngestUrlGetParams;
    payload: apiIngestUrlGetReqPayload;
};
export type apiIngestUrlGetReqPayload = {
    /**
     * - [Go: int] Number of presigned upload URLs to generate.
     */
    amount: number;
    /**
     * - Partition key/value pairs that select the table partition the files are ingested into.
     */
    partitions: Record<apiIngestUrlGetReqPayloadPartitionsKey, apiIngestUrlGetReqPayloadPartitionsValue>;
    /**
     * - [Go: laketbnamez.TableName] Name of the table, inside the dataset, that receives the uploaded files.
     */
    table: string;
};
export type apiIngestUrlGetReqPayloadPartitionsKey = string;
export type apiIngestUrlGetReqPayloadPartitionsValue = string;
export type apiIngestUrlGetResp = {
    payload: apiIngestUrlGetRespPayload;
};
export type apiIngestUrlGetRespPayload = {
    /**
     * - [Go: string] Ingestion token that identifies this ingestion and ties the uploaded files together.
     */
    ingest_id: string;
    /**
     * - Presigned PUT URLs, one per requested file; upload each file to its URL.
     */
    uploads: Array<apiIngestUrlGetRespPayloadUploadsElement>;
};
export type apiIngestUrlGetRespPayloadUploadsElement = string;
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
    /**
     * - Pipeline and its states.
     */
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
export type apiPipeRelevanceFashionBatchIngestStartParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipeRelevanceFashionBatchIngestStartReq = {
    params: apiPipeRelevanceFashionBatchIngestStartParams;
    payload: apiPipeRelevanceFashionBatchIngestStartReqPayload;
};
export type apiPipeRelevanceFashionBatchIngestStartReqPayload = {
    /**
     * - [Go: string] Batch ingestion id.
     */
    ingest_id: string;
    /**
     * - [Go: laketbnamez.TableName] Table that received the batch.
     */
    table: string;
};
export type apiPipeRelevanceFashionBatchIngestStartResp = {
    payload: apiPipeRelevanceFashionBatchIngestStartRespPayload;
};
export type apiPipeRelevanceFashionBatchIngestStartRespPayload = {
    /**
     * - [Go: string] Pipeline run identifier.
     */
    id: string;
};
export type apiPipeRelevanceFashionMainStartParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipeRelevanceFashionMainStartReq = {
    params: apiPipeRelevanceFashionMainStartParams;
};
export type apiPipeRelevanceFashionMainStartResp = {
    payload: apiPipeRelevanceFashionMainStartRespPayload;
};
export type apiPipeRelevanceFashionMainStartRespPayload = {
    /**
     * - [Go: string] Pipeline run identifier.
     */
    id: string;
};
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
export type apiPipeSchedulerRelevanceFashionMainActivateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipeSchedulerRelevanceFashionMainActivateReq = {
    params: apiPipeSchedulerRelevanceFashionMainActivateParams;
};
export type apiPipeSchedulerRelevanceFashionMainActivateResp = object;
export type apiPipeSchedulerRelevanceFashionMainDeactivateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
export type apiPipeSchedulerRelevanceFashionMainDeactivateReq = {
    params: apiPipeSchedulerRelevanceFashionMainDeactivateParams;
};
export type apiPipeSchedulerRelevanceFashionMainDeactivateResp = object;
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
export type apiTfModelMetadataGetParams = {
    /**
     * - [Go: string] Model name.
     */
    model_name: string;
    /**
     * - [Go: string] Model version.
     */
    version: string;
};
export type apiTfModelMetadataGetReq = {
    params: apiTfModelMetadataGetParams;
};
export type apiTfModelMetadataGetResp = {
    payload: apiTfModelMetadataGetRespPayload;
};
export type apiTfModelMetadataGetRespPayload = {
    /**
     * - Model input tensors.
     */
    inputs: Array<apiTfModelMetadataGetRespPayloadInputsElement>;
    /**
     * - Model output tensors.
     */
    outputs: Array<apiTfModelMetadataGetRespPayloadOutputsElement>;
};
export type apiTfModelMetadataGetRespPayloadInputsElement = {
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
    shape: Array<apiTfModelMetadataGetRespPayloadInputsElementShapeElement>;
};
export type apiTfModelMetadataGetRespPayloadInputsElementShapeElement = number;
export type apiTfModelMetadataGetRespPayloadOutputsElement = {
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
    shape: Array<apiTfModelMetadataGetRespPayloadOutputsElementShapeElement>;
};
export type apiTfModelMetadataGetRespPayloadOutputsElementShapeElement = number;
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
export type apiUserAuthDeviceCodeCreateReq = {
    payload: apiUserAuthDeviceCodeCreateReqPayload;
};
export type apiUserAuthDeviceCodeCreateReqPayload = {
    /**
     * - [Go: string] CLI client identifier requesting device authorization.
     */
    app: string;
};
export type apiUserAuthDeviceCodeCreateResp = {
    payload: apiUserAuthDeviceCodeCreateRespPayload;
};
export type apiUserAuthDeviceCodeCreateRespPayload = {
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
export type apiUserAuthDeviceTokenCreateReq = {
    payload: apiUserAuthDeviceTokenCreateReqPayload;
};
export type apiUserAuthDeviceTokenCreateReqPayload = {
    /**
     * - [Go: string] Secret device code returned by /auth/device/code.
     */
    device_code: string;
};
export type apiUserAuthDeviceTokenCreateResp = {
    payload: apiUserAuthDeviceTokenCreateRespPayload;
};
export type apiUserAuthDeviceTokenCreateRespPayload = {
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
export type apiUserAuthGoogleSigninReq = {
    payload: apiUserAuthGoogleSigninReqPayload;
};
export type apiUserAuthGoogleSigninReqPayload = {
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
export type apiUserAuthGoogleSigninResp = {
    payload: apiUserAuthGoogleSigninRespPayload;
};
export type apiUserAuthGoogleSigninRespPayload = {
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
export type apiUserAuthMeGetReq = {
    headers: apiUserAuthMeGetReqHeaders;
};
export type apiUserAuthMeGetReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token.
     */
    authorization: string;
};
export type apiUserAuthMeGetResp = {
    payload: apiUserAuthMeGetRespPayload;
};
export type apiUserAuthMeGetRespPayload = {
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
    providers: Array<apiUserAuthMeGetRespPayloadProvidersElement>;
    /**
     * - [Go: string] User unique identifier.
     */
    user_id: string;
};
export type apiUserAuthMeGetRespPayloadProvidersElement = string;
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
export type apiUserConfSettingsGetResp = {
    payload: apiUserConfSettingsGetRespPayload;
};
export type apiUserConfSettingsGetRespPayload = {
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
export type sdkFuncTokensRegisterInput = {
    /**
     * - [Go: string] Target dataset identifier override.
     */
    dataset: string;
    /**
     * - [Go: bool] Bypass network verification and register token locally.
     */
    offline: boolean;
    /**
     * - [Go: string] Raw token string or Ed25519 private key.
     */
    token: string;
};
export type sdkFuncTokensRegisterOutput = {
    /**
     * - [Go: string] Target dataset identifier if applicable.
     */
    dataset: string;
    /**
     * - [Go: int64] Expiration timestamp in epoch milliseconds (0 if non-expiring).
     */
    expires_at: number;
    /**
     * - [Go: string] Target identity (user ID or dataset).
     */
    target: string;
    /**
     * - [Go: string] Identified token category (user_access, user_refresh, dataset_refresh, or dataset_bearer).
     */
    type: string;
    /**
     * - [Go: string] Authenticated user identifier if applicable.
     */
    user_id: string;
};
export type sdkFuncTokensRegisterReq = {
    input: sdkFuncTokensRegisterInput;
};
export type sdkFuncTokensRegisterResp = {
    output: sdkFuncTokensRegisterOutput;
};
declare class DatasetApiSamples {
    /**
     * Sample request for customerPortalCreate
     * @returns {apiDatasetCustomerPortalCreateReq}
     */
    customerPortalCreate(): apiDatasetCustomerPortalCreateReq;
    /**
     * Sample request for datasetsList
     * @returns {apiDatasetDatasetsListReq}
     */
    datasetsList(): apiDatasetDatasetsListReq;
    /**
     * Sample request for domainGet
     * @returns {apiDatasetDomainGetReq}
     */
    domainGet(): apiDatasetDomainGetReq;
    /**
     * Sample request for modelGet
     * @returns {apiDatasetModelGetReq}
     */
    modelGet(): apiDatasetModelGetReq;
    /**
     * Sample request for paymentAutoRenewUpdate
     * @returns {apiDatasetPaymentAutoRenewUpdateReq}
     */
    paymentAutoRenewUpdate(): apiDatasetPaymentAutoRenewUpdateReq;
    /**
     * Sample request for paymentsList
     * @returns {apiDatasetPaymentsListReq}
     */
    paymentsList(): apiDatasetPaymentsListReq;
    /**
     * Sample request for plansList
     * @returns {apiDatasetPlansListReq}
     */
    plansList(): apiDatasetPlansListReq;
    /**
     * Sample request for resultLastBatchSummaryGet
     * @returns {apiDatasetResultLastBatchSummaryGetReq}
     */
    resultLastBatchSummaryGet(): apiDatasetResultLastBatchSummaryGetReq;
    /**
     * Sample request for resultRelevanceFashionCatalogGet
     * @returns {apiDatasetResultRelevanceFashionCatalogGetReq}
     */
    resultRelevanceFashionCatalogGet(): apiDatasetResultRelevanceFashionCatalogGetReq;
    /**
     * Sample request for signedUrlCreate
     * @returns {apiDatasetSignedUrlCreateReq}
     */
    signedUrlCreate(): apiDatasetSignedUrlCreateReq;
    /**
     * Sample request for solutionsList
     * @returns {apiDatasetSolutionsListReq}
     */
    solutionsList(): apiDatasetSolutionsListReq;
    /**
     * Sample request for storeCreate
     * @returns {apiDatasetStoreCreateReq}
     */
    storeCreate(): apiDatasetStoreCreateReq;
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
     * Sample request for storeList
     * @returns {apiDatasetStoreListReq}
     */
    storeList(): apiDatasetStoreListReq;
    /**
     * Sample request for stripeCheckoutCreate
     * @returns {apiDatasetStripeCheckoutCreateReq}
     */
    stripeCheckoutCreate(): apiDatasetStripeCheckoutCreateReq;
    /**
     * Sample request for subscriptionGet
     * @returns {apiDatasetSubscriptionGetReq}
     */
    subscriptionGet(): apiDatasetSubscriptionGetReq;
    /**
     * Sample request for subscriptionPlanUpdate
     * @returns {apiDatasetSubscriptionPlanUpdateReq}
     */
    subscriptionPlanUpdate(): apiDatasetSubscriptionPlanUpdateReq;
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
     * @param {apiDatasetCustomerPortalCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetCustomerPortalCreateResp>>}
     */
    customerPortalCreate(req: apiDatasetCustomerPortalCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetCustomerPortalCreateResp>>;
    /**
     * List Datasets
     *
     * Lists all datasets available to the user.
     *
     * @param {apiDatasetDatasetsListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetDatasetsListResp>>}
     */
    datasetsList(req: apiDatasetDatasetsListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetDatasetsListResp>>;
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
     * Update Payment Auto-Renew
     *
     * Updates the auto-renewal status for a dataset subscription solution.
     *
     * @param {apiDatasetPaymentAutoRenewUpdateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetPaymentAutoRenewUpdateResp>>}
     */
    paymentAutoRenewUpdate(req: apiDatasetPaymentAutoRenewUpdateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetPaymentAutoRenewUpdateResp>>;
    /**
     * List Payments
     *
     * Lists all Stripe payment records for a dataset.
     *
     * @param {apiDatasetPaymentsListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetPaymentsListResp>>}
     */
    paymentsList(req: apiDatasetPaymentsListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetPaymentsListResp>>;
    /**
     * List Subscription Plans
     *
     * Lists all available subscription pricing plans for a solution product.
     *
     * @param {apiDatasetPlansListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetPlansListResp>>}
     */
    plansList(req: apiDatasetPlansListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetPlansListResp>>;
    /**
     * Load Last Batch Summary Result
     *
     * Load a table file from the datalake as JSON and return it.
     *
     * @param {apiDatasetResultLastBatchSummaryGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetResultLastBatchSummaryGetResp>>}
     */
    resultLastBatchSummaryGet(req: apiDatasetResultLastBatchSummaryGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetResultLastBatchSummaryGetResp>>;
    /**
     * Load Relevance Fashion Catalog Result
     *
     * Load a table file from the datalake as JSON and return it.
     *
     * @param {apiDatasetResultRelevanceFashionCatalogGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetResultRelevanceFashionCatalogGetResp>>}
     */
    resultRelevanceFashionCatalogGet(req: apiDatasetResultRelevanceFashionCatalogGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetResultRelevanceFashionCatalogGetResp>>;
    /**
     * Generate Signed URLs
     *
     * Generates pre-signed storage URLs for dataset lake table paths.
     *
     * @param {apiDatasetSignedUrlCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetSignedUrlCreateResp>>}
     */
    signedUrlCreate(req: apiDatasetSignedUrlCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetSignedUrlCreateResp>>;
    /**
     * List Active Dataset Solutions
     *
     * Lists all active solution domains enabled for a dataset.
     *
     * @param {apiDatasetSolutionsListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetSolutionsListResp>>}
     */
    solutionsList(req: apiDatasetSolutionsListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetSolutionsListResp>>;
    /**
     * Create Store
     *
     * Registers a new store in a dataset.
     *
     * @param {apiDatasetStoreCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreCreateResp>>}
     */
    storeCreate(req: apiDatasetStoreCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreCreateResp>>;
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
     * List Stores
     *
     * Lists all stores configured for a dataset.
     *
     * @param {apiDatasetStoreListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreListResp>>}
     */
    storeList(req: apiDatasetStoreListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreListResp>>;
    /**
     * Create Stripe Checkout
     *
     * Creates a Stripe checkout session for a subscription and returns its ID and URL.
     *
     * @param {apiDatasetStripeCheckoutCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStripeCheckoutCreateResp>>}
     */
    stripeCheckoutCreate(req: apiDatasetStripeCheckoutCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetStripeCheckoutCreateResp>>;
    /**
     * Get Subscription
     *
     * Gets the plan and status of the Stripe subscription for a dataset solution.
     *
     * @param {apiDatasetSubscriptionGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetSubscriptionGetResp>>}
     */
    subscriptionGet(req: apiDatasetSubscriptionGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetSubscriptionGetResp>>;
    /**
     * Update Subscription Plan
     *
     * Updates the plan (price) of the Stripe subscription for a dataset product/solution.
     *
     * @param {apiDatasetSubscriptionPlanUpdateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetSubscriptionPlanUpdateResp>>}
     */
    subscriptionPlanUpdate(req: apiDatasetSubscriptionPlanUpdateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetSubscriptionPlanUpdateResp>>;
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
}
declare class IngestApiSamples {
    /**
     * Sample request for lastBatchSummaryGet
     * @returns {apiIngestLastBatchSummaryGetReq}
     */
    lastBatchSummaryGet(): apiIngestLastBatchSummaryGetReq;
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
    /**
     * Sample request for urlGet
     * @returns {apiIngestUrlGetReq}
     */
    urlGet(): apiIngestUrlGetReq;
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
     * Get Last Successful Ingestion Data Summary
     *
     * Returns the date of ingestion, rows count and distinct and null columns count.
     *
     * @param {apiIngestLastBatchSummaryGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestLastBatchSummaryGetResp>>}
     */
    lastBatchSummaryGet(req: apiIngestLastBatchSummaryGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestLastBatchSummaryGetResp>>;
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
    /**
     * Get Ingestion Upload URLs
     *
     * Generates presigned PUT URLs and an ingestion token for uploading files into a target dataset table and partitions.
     *
     * @param {apiIngestUrlGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestUrlGetResp>>}
     */
    urlGet(req: apiIngestUrlGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestUrlGetResp>>;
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
     * Sample request for relevanceFashionBatchIngestStart
     * @returns {apiPipeRelevanceFashionBatchIngestStartReq}
     */
    relevanceFashionBatchIngestStart(): apiPipeRelevanceFashionBatchIngestStartReq;
    /**
     * Sample request for relevanceFashionMainStart
     * @returns {apiPipeRelevanceFashionMainStartReq}
     */
    relevanceFashionMainStart(): apiPipeRelevanceFashionMainStartReq;
    /**
     * Sample request for schedulerList
     * @returns {apiPipeSchedulerListReq}
     */
    schedulerList(): apiPipeSchedulerListReq;
    /**
     * Sample request for schedulerRelevanceFashionMainActivate
     * @returns {apiPipeSchedulerRelevanceFashionMainActivateReq}
     */
    schedulerRelevanceFashionMainActivate(): apiPipeSchedulerRelevanceFashionMainActivateReq;
    /**
     * Sample request for schedulerRelevanceFashionMainDeactivate
     * @returns {apiPipeSchedulerRelevanceFashionMainDeactivateReq}
     */
    schedulerRelevanceFashionMainDeactivate(): apiPipeSchedulerRelevanceFashionMainDeactivateReq;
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
     * Start Batch Ingestion Pipeline
     *
     * Starts a batch ingestion pipeline on a dataset with the given params and returns its id.
     *
     * @param {apiPipeRelevanceFashionBatchIngestStartReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeRelevanceFashionBatchIngestStartResp>>}
     */
    relevanceFashionBatchIngestStart(req: apiPipeRelevanceFashionBatchIngestStartReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeRelevanceFashionBatchIngestStartResp>>;
    /**
     * Start Main Pipeline
     *
     * Starts the main relevance fashion pipeline on a dataset and returns its id.
     *
     * @param {apiPipeRelevanceFashionMainStartReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeRelevanceFashionMainStartResp>>}
     */
    relevanceFashionMainStart(req: apiPipeRelevanceFashionMainStartReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeRelevanceFashionMainStartResp>>;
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
     * Activate Relevance Fashion Main Pipeline Scheduler
     *
     * Activates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiPipeSchedulerRelevanceFashionMainActivateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerRelevanceFashionMainActivateResp>>}
     */
    schedulerRelevanceFashionMainActivate(req: apiPipeSchedulerRelevanceFashionMainActivateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerRelevanceFashionMainActivateResp>>;
    /**
     * Deactivate Relevance Fashion Main Pipeline Scheduler
     *
     * Deactivates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiPipeSchedulerRelevanceFashionMainDeactivateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerRelevanceFashionMainDeactivateResp>>}
     */
    schedulerRelevanceFashionMainDeactivate(req: apiPipeSchedulerRelevanceFashionMainDeactivateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerRelevanceFashionMainDeactivateResp>>;
}
declare class TfApiSamples {
    /**
     * Sample request for modelMetadataGet
     * @returns {apiTfModelMetadataGetReq}
     */
    modelMetadataGet(): apiTfModelMetadataGetReq;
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
     * @param {apiTfModelMetadataGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfModelMetadataGetResp>>}
     */
    modelMetadataGet(req: apiTfModelMetadataGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiTfModelMetadataGetResp>>;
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
     * Sample request for authDeviceCodeCreate
     * @returns {apiUserAuthDeviceCodeCreateReq}
     */
    authDeviceCodeCreate(): apiUserAuthDeviceCodeCreateReq;
    /**
     * Sample request for authDeviceTokenCreate
     * @returns {apiUserAuthDeviceTokenCreateReq}
     */
    authDeviceTokenCreate(): apiUserAuthDeviceTokenCreateReq;
    /**
     * Sample request for authExchange
     * @returns {apiUserAuthExchangeReq}
     */
    authExchange(): apiUserAuthExchangeReq;
    /**
     * Sample request for authGoogleSignin
     * @returns {apiUserAuthGoogleSigninReq}
     */
    authGoogleSignin(): apiUserAuthGoogleSigninReq;
    /**
     * Sample request for authLogout
     * @returns {apiUserAuthLogoutReq}
     */
    authLogout(): apiUserAuthLogoutReq;
    /**
     * Sample request for authMeGet
     * @returns {apiUserAuthMeGetReq}
     */
    authMeGet(): apiUserAuthMeGetReq;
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
     * Sample request for confSettingsGet
     * @returns {apiUserConfSettingsGetReq}
     */
    confSettingsGet(): apiUserConfSettingsGetReq;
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
     * @param {apiUserAuthDeviceCodeCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceCodeCreateResp>>}
     */
    authDeviceCodeCreate(req: apiUserAuthDeviceCodeCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceCodeCreateResp>>;
    /**
     * Device Token Polling & Exchange
     *
     * Polled by CLI clients to check status and exchange an authorized device code for active user tokens.
     *
     * @param {apiUserAuthDeviceTokenCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceTokenCreateResp>>}
     */
    authDeviceTokenCreate(req: apiUserAuthDeviceTokenCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceTokenCreateResp>>;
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
     * @param {apiUserAuthGoogleSigninReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthGoogleSigninResp>>}
     */
    authGoogleSignin(req: apiUserAuthGoogleSigninReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthGoogleSigninResp>>;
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
     * @param {apiUserAuthMeGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthMeGetResp>>}
     */
    authMeGet(req: apiUserAuthMeGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthMeGetResp>>;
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
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserConfSettingsGetResp>>}
     */
    confSettingsGet(opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserConfSettingsGetResp>>;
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
    dummy: () => any;
    ingest: () => any;
    pipe: () => any;
    tf: () => any;
    user: () => any;
    constructor();
    /**
     * Sample request for datasetCustomerPortalCreate
     * @returns {apiDatasetCustomerPortalCreateReq}
     */
    datasetCustomerPortalCreate(): apiDatasetCustomerPortalCreateReq;
    /**
     * Sample request for datasetDatasetsList
     * @returns {apiDatasetDatasetsListReq}
     */
    datasetDatasetsList(): apiDatasetDatasetsListReq;
    /**
     * Sample request for datasetDomainGet
     * @returns {apiDatasetDomainGetReq}
     */
    datasetDomainGet(): apiDatasetDomainGetReq;
    /**
     * Sample request for datasetModelGet
     * @returns {apiDatasetModelGetReq}
     */
    datasetModelGet(): apiDatasetModelGetReq;
    /**
     * Sample request for datasetPaymentAutoRenewUpdate
     * @returns {apiDatasetPaymentAutoRenewUpdateReq}
     */
    datasetPaymentAutoRenewUpdate(): apiDatasetPaymentAutoRenewUpdateReq;
    /**
     * Sample request for datasetPaymentsList
     * @returns {apiDatasetPaymentsListReq}
     */
    datasetPaymentsList(): apiDatasetPaymentsListReq;
    /**
     * Sample request for datasetPlansList
     * @returns {apiDatasetPlansListReq}
     */
    datasetPlansList(): apiDatasetPlansListReq;
    /**
     * Sample request for datasetResultLastBatchSummaryGet
     * @returns {apiDatasetResultLastBatchSummaryGetReq}
     */
    datasetResultLastBatchSummaryGet(): apiDatasetResultLastBatchSummaryGetReq;
    /**
     * Sample request for datasetResultRelevanceFashionCatalogGet
     * @returns {apiDatasetResultRelevanceFashionCatalogGetReq}
     */
    datasetResultRelevanceFashionCatalogGet(): apiDatasetResultRelevanceFashionCatalogGetReq;
    /**
     * Sample request for datasetSignedUrlCreate
     * @returns {apiDatasetSignedUrlCreateReq}
     */
    datasetSignedUrlCreate(): apiDatasetSignedUrlCreateReq;
    /**
     * Sample request for datasetSolutionsList
     * @returns {apiDatasetSolutionsListReq}
     */
    datasetSolutionsList(): apiDatasetSolutionsListReq;
    /**
     * Sample request for datasetStoreCreate
     * @returns {apiDatasetStoreCreateReq}
     */
    datasetStoreCreate(): apiDatasetStoreCreateReq;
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
     * Sample request for datasetStoreList
     * @returns {apiDatasetStoreListReq}
     */
    datasetStoreList(): apiDatasetStoreListReq;
    /**
     * Sample request for datasetStripeCheckoutCreate
     * @returns {apiDatasetStripeCheckoutCreateReq}
     */
    datasetStripeCheckoutCreate(): apiDatasetStripeCheckoutCreateReq;
    /**
     * Sample request for datasetSubscriptionGet
     * @returns {apiDatasetSubscriptionGetReq}
     */
    datasetSubscriptionGet(): apiDatasetSubscriptionGetReq;
    /**
     * Sample request for datasetSubscriptionPlanUpdate
     * @returns {apiDatasetSubscriptionPlanUpdateReq}
     */
    datasetSubscriptionPlanUpdate(): apiDatasetSubscriptionPlanUpdateReq;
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
     * Sample request for ingestLastBatchSummaryGet
     * @returns {apiIngestLastBatchSummaryGetReq}
     */
    ingestLastBatchSummaryGet(): apiIngestLastBatchSummaryGetReq;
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
     * Sample request for ingestUrlGet
     * @returns {apiIngestUrlGetReq}
     */
    ingestUrlGet(): apiIngestUrlGetReq;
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
     * Sample request for pipeRelevanceFashionBatchIngestStart
     * @returns {apiPipeRelevanceFashionBatchIngestStartReq}
     */
    pipeRelevanceFashionBatchIngestStart(): apiPipeRelevanceFashionBatchIngestStartReq;
    /**
     * Sample request for pipeRelevanceFashionMainStart
     * @returns {apiPipeRelevanceFashionMainStartReq}
     */
    pipeRelevanceFashionMainStart(): apiPipeRelevanceFashionMainStartReq;
    /**
     * Sample request for pipeSchedulerList
     * @returns {apiPipeSchedulerListReq}
     */
    pipeSchedulerList(): apiPipeSchedulerListReq;
    /**
     * Sample request for pipeSchedulerRelevanceFashionMainActivate
     * @returns {apiPipeSchedulerRelevanceFashionMainActivateReq}
     */
    pipeSchedulerRelevanceFashionMainActivate(): apiPipeSchedulerRelevanceFashionMainActivateReq;
    /**
     * Sample request for pipeSchedulerRelevanceFashionMainDeactivate
     * @returns {apiPipeSchedulerRelevanceFashionMainDeactivateReq}
     */
    pipeSchedulerRelevanceFashionMainDeactivate(): apiPipeSchedulerRelevanceFashionMainDeactivateReq;
    /**
     * Sample request for tfModelMetadataGet
     * @returns {apiTfModelMetadataGetReq}
     */
    tfModelMetadataGet(): apiTfModelMetadataGetReq;
    /**
     * Sample request for tfModelPredict
     * @returns {apiTfModelPredictReq}
     */
    tfModelPredict(): apiTfModelPredictReq;
    /**
     * Sample request for userAuthDeviceCodeCreate
     * @returns {apiUserAuthDeviceCodeCreateReq}
     */
    userAuthDeviceCodeCreate(): apiUserAuthDeviceCodeCreateReq;
    /**
     * Sample request for userAuthDeviceTokenCreate
     * @returns {apiUserAuthDeviceTokenCreateReq}
     */
    userAuthDeviceTokenCreate(): apiUserAuthDeviceTokenCreateReq;
    /**
     * Sample request for userAuthExchange
     * @returns {apiUserAuthExchangeReq}
     */
    userAuthExchange(): apiUserAuthExchangeReq;
    /**
     * Sample request for userAuthGoogleSignin
     * @returns {apiUserAuthGoogleSigninReq}
     */
    userAuthGoogleSignin(): apiUserAuthGoogleSigninReq;
    /**
     * Sample request for userAuthLogout
     * @returns {apiUserAuthLogoutReq}
     */
    userAuthLogout(): apiUserAuthLogoutReq;
    /**
     * Sample request for userAuthMeGet
     * @returns {apiUserAuthMeGetReq}
     */
    userAuthMeGet(): apiUserAuthMeGetReq;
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
     * Sample request for userConfSettingsGet
     * @returns {apiUserConfSettingsGetReq}
     */
    userConfSettingsGet(): apiUserConfSettingsGetReq;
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
    dummy: () => any;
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
     * @param {apiDatasetCustomerPortalCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetCustomerPortalCreateResp>>}
     */
    datasetCustomerPortalCreate(req: apiDatasetCustomerPortalCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetCustomerPortalCreateResp>>;
    /**
     * List Datasets
     *
     * Lists all datasets available to the user.
     *
     * @param {apiDatasetDatasetsListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetDatasetsListResp>>}
     */
    datasetDatasetsList(req: apiDatasetDatasetsListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetDatasetsListResp>>;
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
     * Update Payment Auto-Renew
     *
     * Updates the auto-renewal status for a dataset subscription solution.
     *
     * @param {apiDatasetPaymentAutoRenewUpdateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetPaymentAutoRenewUpdateResp>>}
     */
    datasetPaymentAutoRenewUpdate(req: apiDatasetPaymentAutoRenewUpdateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetPaymentAutoRenewUpdateResp>>;
    /**
     * List Payments
     *
     * Lists all Stripe payment records for a dataset.
     *
     * @param {apiDatasetPaymentsListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetPaymentsListResp>>}
     */
    datasetPaymentsList(req: apiDatasetPaymentsListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetPaymentsListResp>>;
    /**
     * List Subscription Plans
     *
     * Lists all available subscription pricing plans for a solution product.
     *
     * @param {apiDatasetPlansListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetPlansListResp>>}
     */
    datasetPlansList(req: apiDatasetPlansListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetPlansListResp>>;
    /**
     * Load Last Batch Summary Result
     *
     * Load a table file from the datalake as JSON and return it.
     *
     * @param {apiDatasetResultLastBatchSummaryGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetResultLastBatchSummaryGetResp>>}
     */
    datasetResultLastBatchSummaryGet(req: apiDatasetResultLastBatchSummaryGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetResultLastBatchSummaryGetResp>>;
    /**
     * Load Relevance Fashion Catalog Result
     *
     * Load a table file from the datalake as JSON and return it.
     *
     * @param {apiDatasetResultRelevanceFashionCatalogGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetResultRelevanceFashionCatalogGetResp>>}
     */
    datasetResultRelevanceFashionCatalogGet(req: apiDatasetResultRelevanceFashionCatalogGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetResultRelevanceFashionCatalogGetResp>>;
    /**
     * Generate Signed URLs
     *
     * Generates pre-signed storage URLs for dataset lake table paths.
     *
     * @param {apiDatasetSignedUrlCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetSignedUrlCreateResp>>}
     */
    datasetSignedUrlCreate(req: apiDatasetSignedUrlCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetSignedUrlCreateResp>>;
    /**
     * List Active Dataset Solutions
     *
     * Lists all active solution domains enabled for a dataset.
     *
     * @param {apiDatasetSolutionsListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetSolutionsListResp>>}
     */
    datasetSolutionsList(req: apiDatasetSolutionsListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetSolutionsListResp>>;
    /**
     * Create Store
     *
     * Registers a new store in a dataset.
     *
     * @param {apiDatasetStoreCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreCreateResp>>}
     */
    datasetStoreCreate(req: apiDatasetStoreCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreCreateResp>>;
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
     * List Stores
     *
     * Lists all stores configured for a dataset.
     *
     * @param {apiDatasetStoreListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreListResp>>}
     */
    datasetStoreList(req: apiDatasetStoreListReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreListResp>>;
    /**
     * Create Stripe Checkout
     *
     * Creates a Stripe checkout session for a subscription and returns its ID and URL.
     *
     * @param {apiDatasetStripeCheckoutCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStripeCheckoutCreateResp>>}
     */
    datasetStripeCheckoutCreate(req: apiDatasetStripeCheckoutCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetStripeCheckoutCreateResp>>;
    /**
     * Get Subscription
     *
     * Gets the plan and status of the Stripe subscription for a dataset solution.
     *
     * @param {apiDatasetSubscriptionGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetSubscriptionGetResp>>}
     */
    datasetSubscriptionGet(req: apiDatasetSubscriptionGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetSubscriptionGetResp>>;
    /**
     * Update Subscription Plan
     *
     * Updates the plan (price) of the Stripe subscription for a dataset product/solution.
     *
     * @param {apiDatasetSubscriptionPlanUpdateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetSubscriptionPlanUpdateResp>>}
     */
    datasetSubscriptionPlanUpdate(req: apiDatasetSubscriptionPlanUpdateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiDatasetSubscriptionPlanUpdateResp>>;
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
     * Get Last Successful Ingestion Data Summary
     *
     * Returns the date of ingestion, rows count and distinct and null columns count.
     *
     * @param {apiIngestLastBatchSummaryGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestLastBatchSummaryGetResp>>}
     */
    ingestLastBatchSummaryGet(req: apiIngestLastBatchSummaryGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestLastBatchSummaryGetResp>>;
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
     * Get Ingestion Upload URLs
     *
     * Generates presigned PUT URLs and an ingestion token for uploading files into a target dataset table and partitions.
     *
     * @param {apiIngestUrlGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestUrlGetResp>>}
     */
    ingestUrlGet(req: apiIngestUrlGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiIngestUrlGetResp>>;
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
     * Start Batch Ingestion Pipeline
     *
     * Starts a batch ingestion pipeline on a dataset with the given params and returns its id.
     *
     * @param {apiPipeRelevanceFashionBatchIngestStartReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeRelevanceFashionBatchIngestStartResp>>}
     */
    pipeRelevanceFashionBatchIngestStart(req: apiPipeRelevanceFashionBatchIngestStartReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeRelevanceFashionBatchIngestStartResp>>;
    /**
     * Start Main Pipeline
     *
     * Starts the main relevance fashion pipeline on a dataset and returns its id.
     *
     * @param {apiPipeRelevanceFashionMainStartReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeRelevanceFashionMainStartResp>>}
     */
    pipeRelevanceFashionMainStart(req: apiPipeRelevanceFashionMainStartReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeRelevanceFashionMainStartResp>>;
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
     * Activate Relevance Fashion Main Pipeline Scheduler
     *
     * Activates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiPipeSchedulerRelevanceFashionMainActivateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerRelevanceFashionMainActivateResp>>}
     */
    pipeSchedulerRelevanceFashionMainActivate(req: apiPipeSchedulerRelevanceFashionMainActivateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerRelevanceFashionMainActivateResp>>;
    /**
     * Deactivate Relevance Fashion Main Pipeline Scheduler
     *
     * Deactivates a scheduler for the relevance fashion main pipeline on a dataset.
     *
     * @param {apiPipeSchedulerRelevanceFashionMainDeactivateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerRelevanceFashionMainDeactivateResp>>}
     */
    pipeSchedulerRelevanceFashionMainDeactivate(req: apiPipeSchedulerRelevanceFashionMainDeactivateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerRelevanceFashionMainDeactivateResp>>;
    /**
     * Get Model Metadata
     *
     * Gets the input and output tensors of a model version.
     *
     * @param {apiTfModelMetadataGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfModelMetadataGetResp>>}
     */
    tfModelMetadataGet(req: apiTfModelMetadataGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiTfModelMetadataGetResp>>;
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
     * @param {apiUserAuthDeviceCodeCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceCodeCreateResp>>}
     */
    userAuthDeviceCodeCreate(req: apiUserAuthDeviceCodeCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceCodeCreateResp>>;
    /**
     * Device Token Polling & Exchange
     *
     * Polled by CLI clients to check status and exchange an authorized device code for active user tokens.
     *
     * @param {apiUserAuthDeviceTokenCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceTokenCreateResp>>}
     */
    userAuthDeviceTokenCreate(req: apiUserAuthDeviceTokenCreateReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceTokenCreateResp>>;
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
     * @param {apiUserAuthGoogleSigninReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthGoogleSigninResp>>}
     */
    userAuthGoogleSignin(req: apiUserAuthGoogleSigninReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthGoogleSigninResp>>;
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
     * @param {apiUserAuthMeGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthMeGetResp>>}
     */
    userAuthMeGet(req: apiUserAuthMeGetReq, opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserAuthMeGetResp>>;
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
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserConfSettingsGetResp>>}
     */
    userConfSettingsGet(opts?: ServiceOptions): Promise<import("../invoker/invoker.js").Resp<apiUserConfSettingsGetResp>>;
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
    /**
     * Sample request for registerV1
     * @returns {sdkFuncTokensRegisterReq}
     */
    registerV1(): sdkFuncTokensRegisterReq;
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
    /**
     * Tokens Register
     *
     * Registers and activates an authentication token or machine key into the client token store.
     *
     * @param {sdkFuncTokensRegisterReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncTokensRegisterOutput>}
     */
    registerV1(req: sdkFuncTokensRegisterReq, opts?: ServiceOptions): Promise<sdkFuncTokensRegisterOutput>;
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
    /**
     * Sample request for tokensRegisterV1
     * @returns {sdkFuncTokensRegisterReq}
     */
    tokensRegisterV1(): sdkFuncTokensRegisterReq;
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
    /**
     * Tokens Register
     *
     * Registers and activates an authentication token or machine key into the client token store.
     *
     * @param {sdkFuncTokensRegisterReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncTokensRegisterOutput>}
     */
    tokensRegisterV1(req: sdkFuncTokensRegisterReq, opts?: ServiceOptions): Promise<sdkFuncTokensRegisterOutput>;
}
export { SdkFuncs, FuncSamples, AuthFuncs, AuthFuncSamples, DashFuncs, DashFuncSamples, InferFuncs, InferFuncSamples, IngestFuncs, IngestFuncSamples, RelevanceFuncs, RelevanceFuncSamples, TokensFuncs, TokensFuncSamples };
/**
 * Starts the main relevance fashion pipeline on a dataset and returns its id..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for relevanceFashionMainStart.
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
/**
 * Deactivates a scheduler for the relevance fashion main pipeline on a dataset..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for schedulerRelevanceFashionMainDeactivate.
 * @returns {Object}
 */
export declare function sample(): Object;
export declare class PipeApiSamples {
    get(): Object;
    list(): Object;
    relevanceFashionBatchIngestStart(): Object;
    relevanceFashionMainStart(): Object;
    schedulerList(): Object;
    schedulerRelevanceFashionMainActivate(): Object;
    schedulerRelevanceFashionMainDeactivate(): Object;
}
export declare class PipeApis {
    _services: any;
    samples: PipeApiSamples;
    constructor(services: any);
    get(req: any, opts: any): Promise<any>;
    list(req: any, opts: any): Promise<any>;
    relevanceFashionBatchIngestStart(req: any, opts: any): Promise<any>;
    relevanceFashionMainStart(req: any, opts: any): Promise<any>;
    schedulerList(req: any, opts: any): Promise<any>;
    schedulerRelevanceFashionMainActivate(req: any, opts: any): Promise<any>;
    schedulerRelevanceFashionMainDeactivate(req: any, opts: any): Promise<any>;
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
 * Starts a batch ingestion pipeline on a dataset with the given params and returns its id..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for relevanceFashionBatchIngestStart.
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
 * Activates a scheduler for the relevance fashion main pipeline on a dataset..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for schedulerRelevanceFashionMainActivate.
 * @returns {Object}
 */
export declare function sample(): Object;
export declare class DummyApiSamples {
    sampleFraction(): Object;
}
export declare class DummyApis {
    _services: any;
    samples: DummyApiSamples;
    constructor(services: any);
    sampleFraction(req: any, opts: any): Promise<any>;
}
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
export * from "./dataset/index.js";
export * from "./dummy/index.js";
export * from "./ingest/index.js";
export * from "./pipe/index.js";
export * from "./tf/index.js";
export * from "./user/index.js";
/**
 * Polled by CLI clients to check status and exchange an authorized device code for active user tokens..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for authDeviceTokenCreate.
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
/**
 * Retrieves public operational policies and token expiration parameters..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for confSettingsGet.
 * @returns {Object}
 */
export declare function sample(): Object;
export declare class UserApiSamples {
    authDeviceCodeCreate(): Object;
    authDeviceTokenCreate(): Object;
    authExchange(): Object;
    authGoogleSignin(): Object;
    authLogout(): Object;
    authMeGet(): Object;
    authPasswordReset(): Object;
    authPasswordSignin(): Object;
    authPasswordSignup(): Object;
    authRefresh(): Object;
    confSettingsGet(): Object;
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
    authDeviceCodeCreate(req: any, opts: any): Promise<any>;
    authDeviceTokenCreate(req: any, opts: any): Promise<any>;
    authExchange(req: any, opts: any): Promise<any>;
    authGoogleSignin(req: any, opts: any): Promise<any>;
    authLogout(req: any, opts: any): Promise<any>;
    authMeGet(req: any, opts: any): Promise<any>;
    authPasswordReset(req: any, opts: any): Promise<any>;
    authPasswordSignin(req: any, opts: any): Promise<any>;
    authPasswordSignup(req: any, opts: any): Promise<any>;
    authRefresh(req: any, opts: any): Promise<any>;
    confSettingsGet(req: any, opts: any): Promise<any>;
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
 * Initiates an RFC 8628 device authorization flow for CLI and remote headless SSH sessions..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for authDeviceCodeCreate.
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
 * Sample request for authGoogleSignin.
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
 * Retrieves current authenticated user identity profile metadata..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for authMeGet.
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
 * Returns the date of ingestion, rows count and distinct and null columns count..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for lastBatchSummaryGet.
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
/**
 * Generates presigned PUT URLs and an ingestion token for uploading files into a target dataset table and partitions..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for urlGet.
 * @returns {Object}
 */
export declare function sample(): Object;
export declare class IngestApiSamples {
    lastBatchSummaryGet(): Object;
    streamRelevanceFashionCatalog(): Object;
    streamRelevanceFashionEvent(): Object;
    urlGet(): Object;
}
export declare class IngestApis {
    _services: any;
    samples: IngestApiSamples;
    constructor(services: any);
    lastBatchSummaryGet(req: any, opts: any): Promise<any>;
    streamRelevanceFashionCatalog(req: any, opts: any): Promise<any>;
    streamRelevanceFashionEvent(req: any, opts: any): Promise<any>;
    urlGet(req: any, opts: any): Promise<any>;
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
 * Lists all stores configured for a dataset..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for storeList.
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
 * Sample request for signedUrlCreate.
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
 * Sample request for subscriptionGet.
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
 * Sample request for storeCreate.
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
 * Sample request for solutionsList.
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
 * Sample request for datasetsList.
 * @returns {Object}
 */
export declare function sample(): Object;
export declare class DatasetApiSamples {
    customerPortalCreate(): Object;
    datasetsList(): Object;
    domainGet(): Object;
    modelGet(): Object;
    paymentAutoRenewUpdate(): Object;
    paymentsList(): Object;
    plansList(): Object;
    resultLastBatchSummaryGet(): Object;
    resultRelevanceFashionCatalogGet(): Object;
    signedUrlCreate(): Object;
    solutionsList(): Object;
    storeCreate(): Object;
    storeDisplayCreate(): Object;
    storeDisplayList(): Object;
    storeList(): Object;
    stripeCheckoutCreate(): Object;
    subscriptionGet(): Object;
    subscriptionPlanUpdate(): Object;
    tableGet(): Object;
    tableList(): Object;
}
export declare class DatasetApis {
    _services: any;
    samples: DatasetApiSamples;
    constructor(services: any);
    customerPortalCreate(req: any, opts: any): Promise<any>;
    datasetsList(req: any, opts: any): Promise<any>;
    domainGet(req: any, opts: any): Promise<any>;
    modelGet(req: any, opts: any): Promise<any>;
    paymentAutoRenewUpdate(req: any, opts: any): Promise<any>;
    paymentsList(req: any, opts: any): Promise<any>;
    plansList(req: any, opts: any): Promise<any>;
    resultLastBatchSummaryGet(req: any, opts: any): Promise<any>;
    resultRelevanceFashionCatalogGet(req: any, opts: any): Promise<any>;
    signedUrlCreate(req: any, opts: any): Promise<any>;
    solutionsList(req: any, opts: any): Promise<any>;
    storeCreate(req: any, opts: any): Promise<any>;
    storeDisplayCreate(req: any, opts: any): Promise<any>;
    storeDisplayList(req: any, opts: any): Promise<any>;
    storeList(req: any, opts: any): Promise<any>;
    stripeCheckoutCreate(req: any, opts: any): Promise<any>;
    subscriptionGet(req: any, opts: any): Promise<any>;
    subscriptionPlanUpdate(req: any, opts: any): Promise<any>;
    tableGet(req: any, opts: any): Promise<any>;
    tableList(req: any, opts: any): Promise<any>;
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
 * Load a table file from the datalake as JSON and return it..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for resultLastBatchSummaryGet.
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
 * Sample request for resultRelevanceFashionCatalogGet.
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
 * Updates the auto-renewal status for a dataset subscription solution..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for paymentAutoRenewUpdate.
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
 * Lists all Stripe payment records for a dataset..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for paymentsList.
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
 * Sample request for plansList.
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
 * Sample request for subscriptionPlanUpdate.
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
 * Creates a customer portal session for managing subscription and billing..
 * @param {*} invoker - The invoker instance.
 * @param {*} [req] - Request payload.
 * @param {*} [opts] - Invocation options.
 * @returns {Promise<*>}
 */
export declare function call(invoker: any, req?: any, opts?: any): Promise<any>;
/**
 * Sample request for customerPortalCreate.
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
 * Sample request for stripeCheckoutCreate.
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
    modelMetadataGet(): Object;
    modelPredict(): Object;
}
export declare class TfApis {
    _services: any;
    samples: TfApiSamples;
    constructor(services: any);
    modelMetadataGet(req: any, opts: any): Promise<any>;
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
 * Sample request for modelMetadataGet.
 * @returns {Object}
 */
export declare function sample(): Object;
type Services = import("../services/services.js").Services;
type ServiceOptions = import("../invoker/invoker.js").ServiceOptions;
type i6JsonEmbedded<T> = T;
type Grant = 1 | 2 | 4 | 8 | number;
type apiDatasetCustomerPortalCreateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetCustomerPortalCreateReq = {
    params: apiDatasetCustomerPortalCreateParams;
    payload: apiDatasetCustomerPortalCreateReqPayload;
};
type apiDatasetCustomerPortalCreateReqPayload = {
    /**
     * - [Go: string] Preferred locale for customer portal.
     */
    locale: string;
    /**
     * - [Go: string] Return URL after customer portal session.
     */
    return_url: string;
};
type apiDatasetCustomerPortalCreateResp = {
    payload: apiDatasetCustomerPortalCreateRespPayload;
};
type apiDatasetCustomerPortalCreateRespPayload = {
    /**
     * - [Go: string] Stripe customer portal URL.
     */
    url: string;
};
type apiDatasetDatasetsListParams = {
    /**
     * - [Go: string] User identifier (id).
     */
    userId: string;
};
type apiDatasetDatasetsListReq = {
    params: apiDatasetDatasetsListParams;
};
type apiDatasetDatasetsListResp = {
    payload: apiDatasetDatasetsListRespPayload;
};
type apiDatasetDatasetsListRespPayload = {
    /**
     * - List of datasets available to the user.
     */
    datasets: Array<apiDatasetDatasetsListRespPayloadDatasetsElement>;
};
type apiDatasetDatasetsListRespPayloadDatasetsElement = {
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
     * - [Go: domain.Domain] Business domain the solution runs on for the store, such as fashion.
     */
    domain: string;
    /**
     * - [Go: solution.Solution] Solution product of the store, such as relevance.
     */
    solution: string;
};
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
type apiDatasetPaymentAutoRenewUpdateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution domain.
     */
    solution: string;
};
type apiDatasetPaymentAutoRenewUpdateReq = {
    params: apiDatasetPaymentAutoRenewUpdateParams;
    payload: apiDatasetPaymentAutoRenewUpdateReqPayload;
};
type apiDatasetPaymentAutoRenewUpdateReqPayload = {
    /**
     * - [Go: bool] Auto-renew preference flag.
     */
    auto_renew: boolean;
};
type apiDatasetPaymentAutoRenewUpdateResp = object;
type apiDatasetPaymentsListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetPaymentsListReq = {
    params: apiDatasetPaymentsListParams;
};
type apiDatasetPaymentsListResp = {
    payload: apiDatasetPaymentsListRespPayload;
};
type apiDatasetPaymentsListRespPayload = {
    /**
     * - Payment invoice records.
     */
    payments: Array<apiDatasetPaymentsListRespPayloadPaymentsElement>;
};
type apiDatasetPaymentsListRespPayloadPaymentsElement = {
    /**
     * - [Go: int64] Amount due, in the minor unit of the currency.
     */
    amount_due: number;
    /**
     * - [Go: int64] Amount paid, in the minor unit of the currency.
     */
    amount_paid: number;
    /**
     * - [Go: time.Time] When the invoice was created (UTC).
     */
    created: dszTime;
    /**
     * - [Go: string] Three-letter ISO currency code, in lowercase.
     */
    currency: string;
    /**
     * - [Go: string] Stripe invoice identifier.
     */
    id: string;
    /**
     * - [Go: string] URL to download the invoice PDF.
     */
    invoice_pdf_url: string;
    /**
     * - Invoice line items.
     */
    lines: Array<apiDatasetPaymentsListRespPayloadPaymentsElementLinesElement>;
    /**
     * - [Go: string] Invoice number, as shown on the invoice.
     */
    number: string;
    /**
     * - [Go: time.Time] End of the billing period (UTC).
     */
    period_end: dszTime;
    /**
     * - [Go: time.Time] Start of the billing period (UTC).
     */
    period_start: dszTime;
    /**
     * - [Go: string] URL to download the receipt PDF.
     */
    receipt_pdf_url: string;
    /**
     * - [Go: string] Stripe invoice status: draft, open, paid, uncollectible or void.
     */
    status: string;
};
type apiDatasetPaymentsListRespPayloadPaymentsElementLinesElement = {
    /**
     * - [Go: int64] Line amount, in the minor unit of the currency.
     */
    amount: number;
    /**
     * - [Go: string] Line description, as shown on the invoice.
     */
    description: string;
    /**
     * - [Go: string] Stripe invoice line identifier.
     */
    id: string;
    /**
     * - [Go: solution.Solution] Solution product the line charges for.
     */
    solution: string;
};
type apiDatasetPlansListParams = {
    /**
     * - [Go: solution.Solution] Solution product identifier.
     */
    solution: string;
};
type apiDatasetPlansListReq = {
    params: apiDatasetPlansListParams;
};
type apiDatasetPlansListResp = {
    payload: apiDatasetPlansListRespPayload;
};
type apiDatasetPlansListRespPayload = {
    /**
     * - Available subscription plans.
     */
    plans: Array<apiDatasetPlansListRespPayloadPlansElement>;
};
type apiDatasetPlansListRespPayloadPlansElement = {
    /**
     * - [Go: int64] License price, in the minor unit of the currency. Kept for compatibility; equals lic_amount.
     */
    amount: number;
    /**
     * - [Go: string] Three-letter ISO currency code, in lowercase.
     */
    currency: string;
    /**
     * - [Go: string] Description of the license price, from Stripe.
     */
    description: string;
    /**
     * - [Go: string] Billing frequency, taken from the key.
     */
    frequency: string;
    /**
     * - [Go: int64] Requests included for free each period. Absent when not informed or unlimited.
     */
    included_requests: number;
    /**
     * - [Go: bool] Whether requests are free with no limit.
     */
    included_requests_unlimited: boolean;
    /**
     * - [Go: string] Plan lookup key, in the form {solution}_{tier}_{frequency}_{name}.
     */
    key: string;
    /**
     * - [Go: int64] License price, in the minor unit of the currency.
     */
    lic_amount: number;
    /**
     * - [Go: string] Plan name, taken from the key.
     */
    name: string;
    /**
     * - [Go: int64] Request price, in the minor unit of the currency.
     */
    req_amount: number;
    /**
     * - [Go: string] Price per request above the included requests, in cents with decimal places, as Stripe returns it. Empty when Stripe has no such value.
     */
    req_amount_decimal: string;
    /**
     * - [Go: string] Plan tier, taken from the key.
     */
    tier: string;
};
type apiDatasetResultLastBatchSummaryGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset.
     */
    dataset: string;
};
type apiDatasetResultLastBatchSummaryGetQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
    /**
     * - [Go: laketbnamez.TableName] Table of the batch in question.
     */
    table: string;
};
type apiDatasetResultLastBatchSummaryGetReq = {
    params: apiDatasetResultLastBatchSummaryGetParams;
    query: apiDatasetResultLastBatchSummaryGetQuery;
};
type apiDatasetResultLastBatchSummaryGetResp = {
    payload: apiDatasetResultLastBatchSummaryGetRespPayload;
};
type apiDatasetResultLastBatchSummaryGetRespPayload = {
    /**
     * - Summary of the batch data loaded into the store datalake.
     */
    data: apiDatasetResultLastBatchSummaryGetRespPayloadData;
};
type apiDatasetResultLastBatchSummaryGetRespPayloadData = {
    /**
     * - Summaries of distinct and null counts per column.
     */
    column_summaries: Array<apiDatasetResultLastBatchSummaryGetRespPayloadDataColumnSummariesElement>;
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
type apiDatasetResultLastBatchSummaryGetRespPayloadDataColumnSummariesElement = {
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
type apiDatasetResultRelevanceFashionCatalogGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset.
     */
    dataset: string;
};
type apiDatasetResultRelevanceFashionCatalogGetQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID to query.
     */
    store_id: string;
};
type apiDatasetResultRelevanceFashionCatalogGetReq = {
    params: apiDatasetResultRelevanceFashionCatalogGetParams;
    query: apiDatasetResultRelevanceFashionCatalogGetQuery;
};
type apiDatasetResultRelevanceFashionCatalogGetResp = {
    payload: apiDatasetResultRelevanceFashionCatalogGetRespPayload;
};
type apiDatasetResultRelevanceFashionCatalogGetRespPayload = {
    /**
     * - Store simple catalog loaded from the datalake file.
     */
    data: Array<apiDatasetResultRelevanceFashionCatalogGetRespPayloadDataElement>;
};
type apiDatasetResultRelevanceFashionCatalogGetRespPayloadDataElement = {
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
type apiDatasetSignedUrlCreateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetSignedUrlCreateReq = {
    params: apiDatasetSignedUrlCreateParams;
    payload: apiDatasetSignedUrlCreateReqPayload;
};
type apiDatasetSignedUrlCreateReqPayload = {
    /**
     * - Paths to sign.
     */
    paths: Array<apiDatasetSignedUrlCreateReqPayloadPathsElement>;
};
type apiDatasetSignedUrlCreateReqPayloadPathsElement = {
    /**
     * - [Go: fszsignmethod.SignMethod] HTTP method the URL is signed for: GET, PUT or DELETE.
     */
    method: string;
    /**
     * - [Go: laketbpathz.Path] Lake table path to sign.
     */
    path: string;
};
type apiDatasetSignedUrlCreateResp = {
    payload: apiDatasetSignedUrlCreateRespPayload;
};
type apiDatasetSignedUrlCreateRespPayload = {
    /**
     * - Signed URLs.
     */
    urls: Array<apiDatasetSignedUrlCreateRespPayloadUrlsElement>;
};
type apiDatasetSignedUrlCreateRespPayloadUrlsElement = {
    /**
     * - [Go: string] Pre-signed storage URL.
     */
    url: string;
};
type apiDatasetSolutionsListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetSolutionsListReq = {
    params: apiDatasetSolutionsListParams;
};
type apiDatasetSolutionsListResp = {
    payload: apiDatasetSolutionsListRespPayload;
};
type apiDatasetSolutionsListRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Active solutions enabled on the dataset.
     */
    solutions: Array<apiDatasetSolutionsListRespPayloadSolutionsElement>;
};
type apiDatasetSolutionsListRespPayloadSolutionsElement = string;
type apiDatasetStoreCreateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetStoreCreateReq = {
    params: apiDatasetStoreCreateParams;
    payload: apiDatasetStoreCreateReqPayload;
};
type apiDatasetStoreCreateReqPayload = {
    /**
     * - Store details.
     */
    store: apiDatasetStoreCreateReqPayloadStore;
};
type apiDatasetStoreCreateReqPayloadStore = {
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
    solution_domains: Array<apiDatasetStoreCreateReqPayloadStoreSolutionDomainsElement>;
};
type apiDatasetStoreCreateReqPayloadStoreSolutionDomainsElement = string;
type apiDatasetStoreCreateResp = object;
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
type apiDatasetStoreListParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiDatasetStoreListReq = {
    params: apiDatasetStoreListParams;
};
type apiDatasetStoreListResp = {
    payload: apiDatasetStoreListRespPayload;
};
type apiDatasetStoreListRespPayload = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - Stores configured for the dataset.
     */
    stores: Array<apiDatasetStoreListRespPayloadStoresElement>;
};
type apiDatasetStoreListRespPayloadStoresElement = {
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
    solution_domains: Array<apiDatasetStoreListRespPayloadStoresElementSolutionDomainsElement>;
};
type apiDatasetStoreListRespPayloadStoresElementSolutionDomainsElement = string;
type apiDatasetStripeCheckoutCreateReq = {
    payload: apiDatasetStripeCheckoutCreateReqPayload;
};
type apiDatasetStripeCheckoutCreateReqPayload = {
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
type apiDatasetStripeCheckoutCreateResp = {
    payload: apiDatasetStripeCheckoutCreateRespPayload;
};
type apiDatasetStripeCheckoutCreateRespPayload = {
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
type apiDatasetSubscriptionGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution product.
     */
    solution: string;
};
type apiDatasetSubscriptionGetReq = {
    params: apiDatasetSubscriptionGetParams;
};
type apiDatasetSubscriptionGetResp = {
    payload: apiDatasetSubscriptionGetRespPayload;
};
type apiDatasetSubscriptionGetRespPayload = {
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
type apiDatasetSubscriptionPlanUpdateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
    /**
     * - [Go: solution.Solution] Solution product.
     */
    solution: string;
};
type apiDatasetSubscriptionPlanUpdateReq = {
    params: apiDatasetSubscriptionPlanUpdateParams;
    payload: apiDatasetSubscriptionPlanUpdateReqPayload;
};
type apiDatasetSubscriptionPlanUpdateReqPayload = {
    /**
     * - [Go: string] Lookup key of new Stripe price.
     */
    plan: string;
};
type apiDatasetSubscriptionPlanUpdateResp = object;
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
type apiIngestLastBatchSummaryGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
     */
    dataset: string;
};
type apiIngestLastBatchSummaryGetQuery = {
    /**
     * - [Go: storeid.StoreId] Store ID associated with the ingestion.
     */
    store_id: string;
    /**
     * - [Go: laketbnamez.TableName] Name of the table inside the dataset.
     */
    table: string;
};
type apiIngestLastBatchSummaryGetReq = {
    params: apiIngestLastBatchSummaryGetParams;
    query: apiIngestLastBatchSummaryGetQuery;
};
type apiIngestLastBatchSummaryGetResp = {
    payload: apiIngestLastBatchSummaryGetRespPayload;
};
type apiIngestLastBatchSummaryGetRespPayload = {
    /**
     * - Summaries of distinct and null counts per column.
     */
    column_summaries: Array<apiIngestLastBatchSummaryGetRespPayloadColumnSummariesElement>;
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
type apiIngestLastBatchSummaryGetRespPayloadColumnSummariesElement = {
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
     * - [Go: string] Dataset is the target dataset name populated during ingestion.
     */
    dataset: string;
    /**
     * - [Go: string] ID is the unique identifier for the catalog record.
     */
    id: string;
    /**
     * - [Go: bool] Inactive indicates whether the SKU is currently inactive or discontinued.
     */
    inactive: boolean;
    /**
     * - [Go: string] IngestedAt is the timestamp when the record was ingested.
     */
    ingested_at: string;
    /**
     * - [Go: string] ProductId is the identifier of the parent product.
     */
    product_id: string;
    /**
     * - [Go: string] SkuDs is the description or display name of the SKU.
     */
    sku_ds: string;
    /**
     * - [Go: string] SkuId is the unique identifier for the specific SKU.
     */
    sku_id: string;
    /**
     * - [Go: string] StoreId is the identifier of the store owning this catalog item.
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
     * - AddToCart is the payload for add-to-cart events.
     */
    add_to_cart: apiIngestStreamRelevanceFashionEventReqPayloadDataElementAddToCart;
    /**
     * - Click is the payload for product click events.
     */
    click: apiIngestStreamRelevanceFashionEventReqPayloadDataElementClick;
    /**
     * - [Go: time.Time] CreatedAt is the timestamp when the event occurred.
     */
    created_at: dszTime;
    /**
     * - [Go: string] Dataset is the target dataset name populated during ingestion.
     */
    dataset: string;
    /**
     * - [Go: string] DisplayId is the optional showcase or display identifier where recommendations were presented.
     */
    display_id: string;
    /**
     * - [Go: string] ID is the unique identifier for the event.
     */
    id: string;
    /**
     * - [Go: string] IngestedAt is the timestamp when the event was ingested.
     */
    ingested_at: string;
    /**
     * - Purchase is the payload for purchase or order completion events.
     */
    purchase: apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchase;
    /**
     * - Recraw is the payload for raw recommendation model output events.
     */
    recraw: apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecraw;
    /**
     * - Recshow is the payload for recommendation display or impression events.
     */
    recshow: apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecshow;
    /**
     * - RemoveFromCart is the payload for remove-from-cart events.
     */
    remove_from_cart: apiIngestStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart;
    /**
     * - Search is the payload for search query events.
     */
    search: apiIngestStreamRelevanceFashionEventReqPayloadDataElementSearch;
    /**
     * - [Go: string] SessionId is the user browsing session identifier.
     */
    session_id: string;
    /**
     * - [Go: string] StoreId is the identifier of the store where the event occurred.
     */
    store_id: string;
    /**
     * - [Go: string] UserId is the optional identifier of the user who performed the action.
     */
    user_id: string;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementAddToCart = {
    /**
     * - [Go: float64] Price is the SKU price at the time of adding to cart (must be non-negative).
     */
    price: number;
    /**
     * - [Go: string] SkuId is the SKU identifier added to the cart.
     */
    sku_id: string;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementClick = {
    /**
     * - [Go: float64] Price is the product/SKU price at the time of the click (must be non-negative).
     */
    price: number;
    /**
     * - [Go: string] SkuId is the SKU identifier that was clicked.
     */
    sku_id: string;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchase = {
    /**
     * - [Go: string] OrderId is the unique identifier for the purchase order.
     */
    order_id: string;
    /**
     * - Skus is the list of purchased SKU items in the order.
     */
    skus: Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement>;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement = {
    /**
     * - [Go: int64] Qtty is the quantity purchased (must be greater than 0).
     */
    qtty: number;
    /**
     * - [Go: string] SkuId is the purchased SKU identifier.
     */
    sku_id: string;
    /**
     * - [Go: float64] UnitPrice is the unit price of the SKU (must be non-negative).
     */
    unit_price: number;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecraw = {
    /**
     * - [Go: string] ModelId is the identifier of the recommendation model.
     */
    model_id: string;
    /**
     * - [Go: string] ModelVersion is the version string of the model.
     */
    model_version: string;
    /**
     * - [Go: string] Payload is the raw model recommendation output data.
     */
    payload: string;
    /**
     * - [Go: string] RecId is the recommendation generation identifier.
     */
    rec_id: string;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecshow = {
    /**
     * - [Go: string] ModelId is the identifier of the recommendation model.
     */
    model_id: string;
    /**
     * - [Go: string] ModelVersion is the version string of the model.
     */
    model_version: string;
    /**
     * - [Go: string] Payload is the recommendation display payload data.
     */
    payload: string;
    /**
     * - [Go: string] RecId is the recommendation generation identifier.
     */
    rec_id: string;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart = {
    /**
     * - [Go: float64] Price is the SKU price at the time of removal (must be non-negative).
     */
    price: number;
    /**
     * - [Go: string] SkuId is the SKU identifier removed from the cart.
     */
    sku_id: string;
};
type apiIngestStreamRelevanceFashionEventReqPayloadDataElementSearch = {
    /**
     * - [Go: string] Text is the search query text entered by the user.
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
type apiIngestUrlGetParams = {
    /**
     * - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
     */
    dataset: string;
};
type apiIngestUrlGetReq = {
    params: apiIngestUrlGetParams;
    payload: apiIngestUrlGetReqPayload;
};
type apiIngestUrlGetReqPayload = {
    /**
     * - [Go: int] Number of presigned upload URLs to generate.
     */
    amount: number;
    /**
     * - Partition key/value pairs that select the table partition the files are ingested into.
     */
    partitions: Record<apiIngestUrlGetReqPayloadPartitionsKey, apiIngestUrlGetReqPayloadPartitionsValue>;
    /**
     * - [Go: laketbnamez.TableName] Name of the table, inside the dataset, that receives the uploaded files.
     */
    table: string;
};
type apiIngestUrlGetReqPayloadPartitionsKey = string;
type apiIngestUrlGetReqPayloadPartitionsValue = string;
type apiIngestUrlGetResp = {
    payload: apiIngestUrlGetRespPayload;
};
type apiIngestUrlGetRespPayload = {
    /**
     * - [Go: string] Ingestion token that identifies this ingestion and ties the uploaded files together.
     */
    ingest_id: string;
    /**
     * - Presigned PUT URLs, one per requested file; upload each file to its URL.
     */
    uploads: Array<apiIngestUrlGetRespPayloadUploadsElement>;
};
type apiIngestUrlGetRespPayloadUploadsElement = string;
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
    /**
     * - Pipeline and its states.
     */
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
type apiPipeRelevanceFashionBatchIngestStartParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiPipeRelevanceFashionBatchIngestStartReq = {
    params: apiPipeRelevanceFashionBatchIngestStartParams;
    payload: apiPipeRelevanceFashionBatchIngestStartReqPayload;
};
type apiPipeRelevanceFashionBatchIngestStartReqPayload = {
    /**
     * - [Go: string] Batch ingestion id.
     */
    ingest_id: string;
    /**
     * - [Go: laketbnamez.TableName] Table that received the batch.
     */
    table: string;
};
type apiPipeRelevanceFashionBatchIngestStartResp = {
    payload: apiPipeRelevanceFashionBatchIngestStartRespPayload;
};
type apiPipeRelevanceFashionBatchIngestStartRespPayload = {
    /**
     * - [Go: string] Pipeline run identifier.
     */
    id: string;
};
type apiPipeRelevanceFashionMainStartParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiPipeRelevanceFashionMainStartReq = {
    params: apiPipeRelevanceFashionMainStartParams;
};
type apiPipeRelevanceFashionMainStartResp = {
    payload: apiPipeRelevanceFashionMainStartRespPayload;
};
type apiPipeRelevanceFashionMainStartRespPayload = {
    /**
     * - [Go: string] Pipeline run identifier.
     */
    id: string;
};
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
type apiPipeSchedulerRelevanceFashionMainActivateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiPipeSchedulerRelevanceFashionMainActivateReq = {
    params: apiPipeSchedulerRelevanceFashionMainActivateParams;
};
type apiPipeSchedulerRelevanceFashionMainActivateResp = object;
type apiPipeSchedulerRelevanceFashionMainDeactivateParams = {
    /**
     * - [Go: lakedsz.Dataset] Dataset identifier.
     */
    dataset: string;
};
type apiPipeSchedulerRelevanceFashionMainDeactivateReq = {
    params: apiPipeSchedulerRelevanceFashionMainDeactivateParams;
};
type apiPipeSchedulerRelevanceFashionMainDeactivateResp = object;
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
type apiTfModelMetadataGetParams = {
    /**
     * - [Go: string] Model name.
     */
    model_name: string;
    /**
     * - [Go: string] Model version.
     */
    version: string;
};
type apiTfModelMetadataGetReq = {
    params: apiTfModelMetadataGetParams;
};
type apiTfModelMetadataGetResp = {
    payload: apiTfModelMetadataGetRespPayload;
};
type apiTfModelMetadataGetRespPayload = {
    /**
     * - Model input tensors.
     */
    inputs: Array<apiTfModelMetadataGetRespPayloadInputsElement>;
    /**
     * - Model output tensors.
     */
    outputs: Array<apiTfModelMetadataGetRespPayloadOutputsElement>;
};
type apiTfModelMetadataGetRespPayloadInputsElement = {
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
    shape: Array<apiTfModelMetadataGetRespPayloadInputsElementShapeElement>;
};
type apiTfModelMetadataGetRespPayloadInputsElementShapeElement = number;
type apiTfModelMetadataGetRespPayloadOutputsElement = {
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
    shape: Array<apiTfModelMetadataGetRespPayloadOutputsElementShapeElement>;
};
type apiTfModelMetadataGetRespPayloadOutputsElementShapeElement = number;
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
type apiUserAuthDeviceCodeCreateReq = {
    payload: apiUserAuthDeviceCodeCreateReqPayload;
};
type apiUserAuthDeviceCodeCreateReqPayload = {
    /**
     * - [Go: string] CLI client identifier requesting device authorization.
     */
    app: string;
};
type apiUserAuthDeviceCodeCreateResp = {
    payload: apiUserAuthDeviceCodeCreateRespPayload;
};
type apiUserAuthDeviceCodeCreateRespPayload = {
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
type apiUserAuthDeviceTokenCreateReq = {
    payload: apiUserAuthDeviceTokenCreateReqPayload;
};
type apiUserAuthDeviceTokenCreateReqPayload = {
    /**
     * - [Go: string] Secret device code returned by /auth/device/code.
     */
    device_code: string;
};
type apiUserAuthDeviceTokenCreateResp = {
    payload: apiUserAuthDeviceTokenCreateRespPayload;
};
type apiUserAuthDeviceTokenCreateRespPayload = {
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
type apiUserAuthGoogleSigninReq = {
    payload: apiUserAuthGoogleSigninReqPayload;
};
type apiUserAuthGoogleSigninReqPayload = {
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
type apiUserAuthGoogleSigninResp = {
    payload: apiUserAuthGoogleSigninRespPayload;
};
type apiUserAuthGoogleSigninRespPayload = {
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
type apiUserAuthMeGetReq = {
    headers: apiUserAuthMeGetReqHeaders;
};
type apiUserAuthMeGetReqHeaders = {
    /**
     * - [Go: string] User Bearer JWT access token.
     */
    authorization: string;
};
type apiUserAuthMeGetResp = {
    payload: apiUserAuthMeGetRespPayload;
};
type apiUserAuthMeGetRespPayload = {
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
    providers: Array<apiUserAuthMeGetRespPayloadProvidersElement>;
    /**
     * - [Go: string] User unique identifier.
     */
    user_id: string;
};
type apiUserAuthMeGetRespPayloadProvidersElement = string;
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
type apiUserConfSettingsGetResp = {
    payload: apiUserConfSettingsGetRespPayload;
};
type apiUserConfSettingsGetRespPayload = {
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
type sdkFuncTokensRegisterInput = {
    /**
     * - [Go: string] Target dataset identifier override.
     */
    dataset: string;
    /**
     * - [Go: bool] Bypass network verification and register token locally.
     */
    offline: boolean;
    /**
     * - [Go: string] Raw token string or Ed25519 private key.
     */
    token: string;
};
type sdkFuncTokensRegisterOutput = {
    /**
     * - [Go: string] Target dataset identifier if applicable.
     */
    dataset: string;
    /**
     * - [Go: int64] Expiration timestamp in epoch milliseconds (0 if non-expiring).
     */
    expires_at: number;
    /**
     * - [Go: string] Target identity (user ID or dataset).
     */
    target: string;
    /**
     * - [Go: string] Identified token category (user_access, user_refresh, dataset_refresh, or dataset_bearer).
     */
    type: string;
    /**
     * - [Go: string] Authenticated user identifier if applicable.
     */
    user_id: string;
};
type sdkFuncTokensRegisterReq = {
    input: sdkFuncTokensRegisterInput;
};
type sdkFuncTokensRegisterResp = {
    output: sdkFuncTokensRegisterOutput;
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
 * apiDatasetCustomerPortalCreate params
 * @typedef {object} apiDatasetCustomerPortalCreateParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetCustomerPortalCreate Request
 * @typedef {object} apiDatasetCustomerPortalCreateReq
 * @property {apiDatasetCustomerPortalCreateParams} params
 * @property {apiDatasetCustomerPortalCreateReqPayload} payload
 */
/**
 * apiDatasetCustomerPortalCreate reqPayload
 * @typedef {object} apiDatasetCustomerPortalCreateReqPayload
 * @property {string} locale - [Go: string] Preferred locale for customer portal.
 * @property {string} return_url - [Go: string] Return URL after customer portal session.
 */
/**
 * apiDatasetCustomerPortalCreate Response
 * @typedef {object} apiDatasetCustomerPortalCreateResp
 * @property {apiDatasetCustomerPortalCreateRespPayload} payload
 */
/**
 * apiDatasetCustomerPortalCreate respPayload
 * @typedef {object} apiDatasetCustomerPortalCreateRespPayload
 * @property {string} url - [Go: string] Stripe customer portal URL.
 */
/**
 * apiDatasetDatasetsList params
 * @typedef {object} apiDatasetDatasetsListParams
 * @property {string} userId - [Go: string] User identifier (id).
 */
/**
 * apiDatasetDatasetsList Request
 * @typedef {object} apiDatasetDatasetsListReq
 * @property {apiDatasetDatasetsListParams} params
 */
/**
 * apiDatasetDatasetsList Response
 * @typedef {object} apiDatasetDatasetsListResp
 * @property {apiDatasetDatasetsListRespPayload} payload
 */
/**
 * apiDatasetDatasetsList respPayload
 * @typedef {object} apiDatasetDatasetsListRespPayload
 * @property {Array<apiDatasetDatasetsListRespPayloadDatasetsElement>} datasets - List of datasets available to the user.
 */
/**
 * Dataset represents an Infinity6 dataset container and permissions.
 * @typedef {object} apiDatasetDatasetsListRespPayloadDatasetsElement
 * @property {Grant} grants - [Go: grants.Grant] Compact grant bitmask held by the user on this dataset.
 * @property {string} id - [Go: string] Unique identifier of the dataset.
 * @property {string} name - [Go: string] Human-readable name of the dataset.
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
 * @property {string} domain - [Go: domain.Domain] Business domain the solution runs on for the store, such as fashion.
 * @property {string} solution - [Go: solution.Solution] Solution product of the store, such as relevance.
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
 * apiDatasetPaymentAutoRenewUpdate params
 * @typedef {object} apiDatasetPaymentAutoRenewUpdateParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} solution - [Go: solution.Solution] Solution domain.
 */
/**
 * apiDatasetPaymentAutoRenewUpdate Request
 * @typedef {object} apiDatasetPaymentAutoRenewUpdateReq
 * @property {apiDatasetPaymentAutoRenewUpdateParams} params
 * @property {apiDatasetPaymentAutoRenewUpdateReqPayload} payload
 */
/**
 * apiDatasetPaymentAutoRenewUpdate reqPayload
 * @typedef {object} apiDatasetPaymentAutoRenewUpdateReqPayload
 * @property {boolean} auto_renew - [Go: bool] Auto-renew preference flag.
 */
/**
 * apiDatasetPaymentAutoRenewUpdate Response
 * @typedef {object} apiDatasetPaymentAutoRenewUpdateResp
 */
/**
 * apiDatasetPaymentsList params
 * @typedef {object} apiDatasetPaymentsListParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetPaymentsList Request
 * @typedef {object} apiDatasetPaymentsListReq
 * @property {apiDatasetPaymentsListParams} params
 */
/**
 * apiDatasetPaymentsList Response
 * @typedef {object} apiDatasetPaymentsListResp
 * @property {apiDatasetPaymentsListRespPayload} payload
 */
/**
 * apiDatasetPaymentsList respPayload
 * @typedef {object} apiDatasetPaymentsListRespPayload
 * @property {Array<apiDatasetPaymentsListRespPayloadPaymentsElement>} payments - Payment invoice records.
 */
/**
 * @typedef {object} apiDatasetPaymentsListRespPayloadPaymentsElement
 * @property {number} amount_due - [Go: int64] Amount due, in the minor unit of the currency.
 * @property {number} amount_paid - [Go: int64] Amount paid, in the minor unit of the currency.
 * @property {dszTime} created - [Go: time.Time] When the invoice was created (UTC).
 * @property {string} currency - [Go: string] Three-letter ISO currency code, in lowercase.
 * @property {string} id - [Go: string] Stripe invoice identifier.
 * @property {string} invoice_pdf_url - [Go: string] URL to download the invoice PDF.
 * @property {Array<apiDatasetPaymentsListRespPayloadPaymentsElementLinesElement>} lines - Invoice line items.
 * @property {string} number - [Go: string] Invoice number, as shown on the invoice.
 * @property {dszTime} period_end - [Go: time.Time] End of the billing period (UTC).
 * @property {dszTime} period_start - [Go: time.Time] Start of the billing period (UTC).
 * @property {string} receipt_pdf_url - [Go: string] URL to download the receipt PDF.
 * @property {string} status - [Go: string] Stripe invoice status: draft, open, paid, uncollectible or void.
 */
/**
 * @typedef {object} apiDatasetPaymentsListRespPayloadPaymentsElementLinesElement
 * @property {number} amount - [Go: int64] Line amount, in the minor unit of the currency.
 * @property {string} description - [Go: string] Line description, as shown on the invoice.
 * @property {string} id - [Go: string] Stripe invoice line identifier.
 * @property {string} solution - [Go: solution.Solution] Solution product the line charges for.
 */
/**
 * apiDatasetPlansList params
 * @typedef {object} apiDatasetPlansListParams
 * @property {string} solution - [Go: solution.Solution] Solution product identifier.
 */
/**
 * apiDatasetPlansList Request
 * @typedef {object} apiDatasetPlansListReq
 * @property {apiDatasetPlansListParams} params
 */
/**
 * apiDatasetPlansList Response
 * @typedef {object} apiDatasetPlansListResp
 * @property {apiDatasetPlansListRespPayload} payload
 */
/**
 * apiDatasetPlansList respPayload
 * @typedef {object} apiDatasetPlansListRespPayload
 * @property {Array<apiDatasetPlansListRespPayloadPlansElement>} plans - Available subscription plans.
 */
/**
 * @typedef {object} apiDatasetPlansListRespPayloadPlansElement
 * @property {number} amount - [Go: int64] License price, in the minor unit of the currency. Kept for compatibility; equals lic_amount.
 * @property {string} currency - [Go: string] Three-letter ISO currency code, in lowercase.
 * @property {string} description - [Go: string] Description of the license price, from Stripe.
 * @property {string} frequency - [Go: string] Billing frequency, taken from the key.
 * @property {number} included_requests - [Go: int64] Requests included for free each period. Absent when not informed or unlimited.
 * @property {boolean} included_requests_unlimited - [Go: bool] Whether requests are free with no limit.
 * @property {string} key - [Go: string] Plan lookup key, in the form {solution}_{tier}_{frequency}_{name}.
 * @property {number} lic_amount - [Go: int64] License price, in the minor unit of the currency.
 * @property {string} name - [Go: string] Plan name, taken from the key.
 * @property {number} req_amount - [Go: int64] Request price, in the minor unit of the currency.
 * @property {string} req_amount_decimal - [Go: string] Price per request above the included requests, in cents with decimal places, as Stripe returns it. Empty when Stripe has no such value.
 * @property {string} tier - [Go: string] Plan tier, taken from the key.
 */
/**
 * apiDatasetResultLastBatchSummaryGet params
 * @typedef {object} apiDatasetResultLastBatchSummaryGetParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset.
 */
/**
 * apiDatasetResultLastBatchSummaryGet query
 * @typedef {object} apiDatasetResultLastBatchSummaryGetQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID to query.
 * @property {string} table - [Go: laketbnamez.TableName] Table of the batch in question.
 */
/**
 * apiDatasetResultLastBatchSummaryGet Request
 * @typedef {object} apiDatasetResultLastBatchSummaryGetReq
 * @property {apiDatasetResultLastBatchSummaryGetParams} params
 * @property {apiDatasetResultLastBatchSummaryGetQuery} query
 */
/**
 * apiDatasetResultLastBatchSummaryGet Response
 * @typedef {object} apiDatasetResultLastBatchSummaryGetResp
 * @property {apiDatasetResultLastBatchSummaryGetRespPayload} payload
 */
/**
 * apiDatasetResultLastBatchSummaryGet respPayload
 * @typedef {object} apiDatasetResultLastBatchSummaryGetRespPayload
 * @property {apiDatasetResultLastBatchSummaryGetRespPayloadData} data - Summary of the batch data loaded into the store datalake.
 */
/**
 * Summary of the batch data loaded into the store datalake.
 * @typedef {object} apiDatasetResultLastBatchSummaryGetRespPayloadData
 * @property {Array<apiDatasetResultLastBatchSummaryGetRespPayloadDataColumnSummariesElement>} column_summaries - Summaries of distinct and null counts per column.
 * @property {string} ingested_at - [Go: string] Batch ingestion date.
 * @property {number} row_count - [Go: int] Number of rows in the batch.
 * @property {string} store_id - [Go: string] Store identifier.
 */
/**
 * @typedef {object} apiDatasetResultLastBatchSummaryGetRespPayloadDataColumnSummariesElement
 * @property {string} column_name - [Go: string] Name of the column.
 * @property {number} distinct_count - [Go: int] Number of distinct values in the column.
 * @property {number} null_count - [Go: int] Number of null values in the column.
 */
/**
 * apiDatasetResultRelevanceFashionCatalogGet params
 * @typedef {object} apiDatasetResultRelevanceFashionCatalogGetParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset.
 */
/**
 * apiDatasetResultRelevanceFashionCatalogGet query
 * @typedef {object} apiDatasetResultRelevanceFashionCatalogGetQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID to query.
 */
/**
 * apiDatasetResultRelevanceFashionCatalogGet Request
 * @typedef {object} apiDatasetResultRelevanceFashionCatalogGetReq
 * @property {apiDatasetResultRelevanceFashionCatalogGetParams} params
 * @property {apiDatasetResultRelevanceFashionCatalogGetQuery} query
 */
/**
 * apiDatasetResultRelevanceFashionCatalogGet Response
 * @typedef {object} apiDatasetResultRelevanceFashionCatalogGetResp
 * @property {apiDatasetResultRelevanceFashionCatalogGetRespPayload} payload
 */
/**
 * apiDatasetResultRelevanceFashionCatalogGet respPayload
 * @typedef {object} apiDatasetResultRelevanceFashionCatalogGetRespPayload
 * @property {Array<apiDatasetResultRelevanceFashionCatalogGetRespPayloadDataElement>} data - Store simple catalog loaded from the datalake file.
 */
/**
 * @typedef {object} apiDatasetResultRelevanceFashionCatalogGetRespPayloadDataElement
 * @property {string} sku_ds - [Go: string] SKU description.
 * @property {string} sku_id - [Go: string] SKU identifier.
 * @property {string} store_id - [Go: storeid.StoreId] Store identifier.
 */
/**
 * apiDatasetSignedUrlCreate params
 * @typedef {object} apiDatasetSignedUrlCreateParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetSignedUrlCreate Request
 * @typedef {object} apiDatasetSignedUrlCreateReq
 * @property {apiDatasetSignedUrlCreateParams} params
 * @property {apiDatasetSignedUrlCreateReqPayload} payload
 */
/**
 * apiDatasetSignedUrlCreate reqPayload
 * @typedef {object} apiDatasetSignedUrlCreateReqPayload
 * @property {Array<apiDatasetSignedUrlCreateReqPayloadPathsElement>} paths - Paths to sign.
 */
/**
 * @typedef {object} apiDatasetSignedUrlCreateReqPayloadPathsElement
 * @property {string} method - [Go: fszsignmethod.SignMethod] HTTP method the URL is signed for: GET, PUT or DELETE.
 * @property {string} path - [Go: laketbpathz.Path] Lake table path to sign.
 */
/**
 * apiDatasetSignedUrlCreate Response
 * @typedef {object} apiDatasetSignedUrlCreateResp
 * @property {apiDatasetSignedUrlCreateRespPayload} payload
 */
/**
 * apiDatasetSignedUrlCreate respPayload
 * @typedef {object} apiDatasetSignedUrlCreateRespPayload
 * @property {Array<apiDatasetSignedUrlCreateRespPayloadUrlsElement>} urls - Signed URLs.
 */
/**
 * @typedef {object} apiDatasetSignedUrlCreateRespPayloadUrlsElement
 * @property {string} url - [Go: string] Pre-signed storage URL.
 */
/**
 * apiDatasetSolutionsList params
 * @typedef {object} apiDatasetSolutionsListParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetSolutionsList Request
 * @typedef {object} apiDatasetSolutionsListReq
 * @property {apiDatasetSolutionsListParams} params
 */
/**
 * apiDatasetSolutionsList Response
 * @typedef {object} apiDatasetSolutionsListResp
 * @property {apiDatasetSolutionsListRespPayload} payload
 */
/**
 * apiDatasetSolutionsList respPayload
 * @typedef {object} apiDatasetSolutionsListRespPayload
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {Array<apiDatasetSolutionsListRespPayloadSolutionsElement>} solutions - Active solutions enabled on the dataset.
 */
/**
 * [Go: solution.Solution]
 * @typedef {string} apiDatasetSolutionsListRespPayloadSolutionsElement
 */
/**
 * apiDatasetStoreCreate params
 * @typedef {object} apiDatasetStoreCreateParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetStoreCreate Request
 * @typedef {object} apiDatasetStoreCreateReq
 * @property {apiDatasetStoreCreateParams} params
 * @property {apiDatasetStoreCreateReqPayload} payload
 */
/**
 * apiDatasetStoreCreate reqPayload
 * @typedef {object} apiDatasetStoreCreateReqPayload
 * @property {apiDatasetStoreCreateReqPayloadStore} store - Store details.
 */
/**
 * Store details.
 * @typedef {object} apiDatasetStoreCreateReqPayloadStore
 * @property {string} id - [Go: storeid.StoreId] Unique identifier of the store.
 * @property {string} name - [Go: string] Human-readable name of the store.
 * @property {Array<apiDatasetStoreCreateReqPayloadStoreSolutionDomainsElement>} solution_domains - Solution domains associated with this store.
 */
/**
 * [Go: solutiondomain.SolutionDomain] Solution domain association.
 * @typedef {string} apiDatasetStoreCreateReqPayloadStoreSolutionDomainsElement
 */
/**
 * apiDatasetStoreCreate Response
 * @typedef {object} apiDatasetStoreCreateResp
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
 * apiDatasetStoreList params
 * @typedef {object} apiDatasetStoreListParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiDatasetStoreList Request
 * @typedef {object} apiDatasetStoreListReq
 * @property {apiDatasetStoreListParams} params
 */
/**
 * apiDatasetStoreList Response
 * @typedef {object} apiDatasetStoreListResp
 * @property {apiDatasetStoreListRespPayload} payload
 */
/**
 * apiDatasetStoreList respPayload
 * @typedef {object} apiDatasetStoreListRespPayload
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {Array<apiDatasetStoreListRespPayloadStoresElement>} stores - Stores configured for the dataset.
 */
/**
 * Store configuration object details.
 * @typedef {object} apiDatasetStoreListRespPayloadStoresElement
 * @property {string} id - [Go: storeid.StoreId] Unique identifier of the store.
 * @property {string} name - [Go: string] Human-readable name of the store.
 * @property {Array<apiDatasetStoreListRespPayloadStoresElementSolutionDomainsElement>} solution_domains - Solution domains associated with this store.
 */
/**
 * [Go: solutiondomain.SolutionDomain] Solution domain association.
 * @typedef {string} apiDatasetStoreListRespPayloadStoresElementSolutionDomainsElement
 */
/**
 * apiDatasetStripeCheckoutCreate Request
 * @typedef {object} apiDatasetStripeCheckoutCreateReq
 * @property {apiDatasetStripeCheckoutCreateReqPayload} payload
 */
/**
 * apiDatasetStripeCheckoutCreate reqPayload
 * @typedef {object} apiDatasetStripeCheckoutCreateReqPayload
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
 * apiDatasetStripeCheckoutCreate Response
 * @typedef {object} apiDatasetStripeCheckoutCreateResp
 * @property {apiDatasetStripeCheckoutCreateRespPayload} payload
 */
/**
 * apiDatasetStripeCheckoutCreate respPayload
 * @typedef {object} apiDatasetStripeCheckoutCreateRespPayload
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier created after payment.
 * @property {string} id - [Go: string] Checkout session ID.
 * @property {string} url - [Go: string] Checkout session URL.
 */
/**
 * apiDatasetSubscriptionGet params
 * @typedef {object} apiDatasetSubscriptionGetParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} solution - [Go: solution.Solution] Solution product.
 */
/**
 * apiDatasetSubscriptionGet Request
 * @typedef {object} apiDatasetSubscriptionGetReq
 * @property {apiDatasetSubscriptionGetParams} params
 */
/**
 * apiDatasetSubscriptionGet Response
 * @typedef {object} apiDatasetSubscriptionGetResp
 * @property {apiDatasetSubscriptionGetRespPayload} payload
 */
/**
 * apiDatasetSubscriptionGet respPayload
 * @typedef {object} apiDatasetSubscriptionGetRespPayload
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
 * apiDatasetSubscriptionPlanUpdate params
 * @typedef {object} apiDatasetSubscriptionPlanUpdateParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 * @property {string} solution - [Go: solution.Solution] Solution product.
 */
/**
 * apiDatasetSubscriptionPlanUpdate Request
 * @typedef {object} apiDatasetSubscriptionPlanUpdateReq
 * @property {apiDatasetSubscriptionPlanUpdateParams} params
 * @property {apiDatasetSubscriptionPlanUpdateReqPayload} payload
 */
/**
 * apiDatasetSubscriptionPlanUpdate reqPayload
 * @typedef {object} apiDatasetSubscriptionPlanUpdateReqPayload
 * @property {string} plan - [Go: string] Lookup key of new Stripe price.
 */
/**
 * apiDatasetSubscriptionPlanUpdate Response
 * @typedef {object} apiDatasetSubscriptionPlanUpdateResp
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
 * apiIngestLastBatchSummaryGet params
 * @typedef {object} apiIngestLastBatchSummaryGetParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
 */
/**
 * apiIngestLastBatchSummaryGet query
 * @typedef {object} apiIngestLastBatchSummaryGetQuery
 * @property {string} store_id - [Go: storeid.StoreId] Store ID associated with the ingestion.
 * @property {string} table - [Go: laketbnamez.TableName] Name of the table inside the dataset.
 */
/**
 * apiIngestLastBatchSummaryGet Request
 * @typedef {object} apiIngestLastBatchSummaryGetReq
 * @property {apiIngestLastBatchSummaryGetParams} params
 * @property {apiIngestLastBatchSummaryGetQuery} query
 */
/**
 * apiIngestLastBatchSummaryGet Response
 * @typedef {object} apiIngestLastBatchSummaryGetResp
 * @property {apiIngestLastBatchSummaryGetRespPayload} payload
 */
/**
 * apiIngestLastBatchSummaryGet respPayload
 * @typedef {object} apiIngestLastBatchSummaryGetRespPayload
 * @property {Array<apiIngestLastBatchSummaryGetRespPayloadColumnSummariesElement>} column_summaries - Summaries of distinct and null counts per column.
 * @property {string} ingested_at - [Go: string] Timestamp when the batch was successfully ingested.
 * @property {number} row_count - [Go: int] Total number of successfully ingested rows.
 * @property {string} store_id - [Go: storeid.StoreId] Store ID associated with the ingestion.
 */
/**
 * Summary of distinct and null counts for a single column.
 * @typedef {object} apiIngestLastBatchSummaryGetRespPayloadColumnSummariesElement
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
 * Catalog represents a product SKU entry in the Relevance Fashion catalog table.
 * @typedef {object} apiIngestStreamRelevanceFashionCatalogReqPayloadDataElement
 * @property {string} dataset - [Go: string] Dataset is the target dataset name populated during ingestion.
 * @property {string} id - [Go: string] ID is the unique identifier for the catalog record.
 * @property {boolean} inactive - [Go: bool] Inactive indicates whether the SKU is currently inactive or discontinued.
 * @property {string} ingested_at - [Go: string] IngestedAt is the timestamp when the record was ingested.
 * @property {string} product_id - [Go: string] ProductId is the identifier of the parent product.
 * @property {string} sku_ds - [Go: string] SkuDs is the description or display name of the SKU.
 * @property {string} sku_id - [Go: string] SkuId is the unique identifier for the specific SKU.
 * @property {string} store_id - [Go: string] StoreId is the identifier of the store owning this catalog item.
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
 * Event represents an interaction event in the Relevance Fashion domain. Validation rules: - ID, StoreId, SessionId, and CreatedAt are required. - Exactly one event payload (Click, AddToCart, RemoveFromCart, Search, Purchase, Recraw, Recshow) must be set. - DisplayId and UserId are optional. - Dataset and IngestedAt are read-only fields populated by the system during ingestion.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElement
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementAddToCart} add_to_cart - AddToCart is the payload for add-to-cart events.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementClick} click - Click is the payload for product click events.
 * @property {dszTime} created_at - [Go: time.Time] CreatedAt is the timestamp when the event occurred.
 * @property {string} dataset - [Go: string] Dataset is the target dataset name populated during ingestion.
 * @property {string} display_id - [Go: string] DisplayId is the optional showcase or display identifier where recommendations were presented.
 * @property {string} id - [Go: string] ID is the unique identifier for the event.
 * @property {string} ingested_at - [Go: string] IngestedAt is the timestamp when the event was ingested.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchase} purchase - Purchase is the payload for purchase or order completion events.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecraw} recraw - Recraw is the payload for raw recommendation model output events.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecshow} recshow - Recshow is the payload for recommendation display or impression events.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart} remove_from_cart - RemoveFromCart is the payload for remove-from-cart events.
 * @property {apiIngestStreamRelevanceFashionEventReqPayloadDataElementSearch} search - Search is the payload for search query events.
 * @property {string} session_id - [Go: string] SessionId is the user browsing session identifier.
 * @property {string} store_id - [Go: string] StoreId is the identifier of the store where the event occurred.
 * @property {string} user_id - [Go: string] UserId is the optional identifier of the user who performed the action.
 */
/**
 * AddToCart is the payload for add-to-cart events.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementAddToCart
 * @property {number} price - [Go: float64] Price is the SKU price at the time of adding to cart (must be non-negative).
 * @property {string} sku_id - [Go: string] SkuId is the SKU identifier added to the cart.
 */
/**
 * Click is the payload for product click events.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementClick
 * @property {number} price - [Go: float64] Price is the product/SKU price at the time of the click (must be non-negative).
 * @property {string} sku_id - [Go: string] SkuId is the SKU identifier that was clicked.
 */
/**
 * Purchase is the payload for purchase or order completion events.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchase
 * @property {string} order_id - [Go: string] OrderId is the unique identifier for the purchase order.
 * @property {Array<apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement>} skus - Skus is the list of purchased SKU items in the order.
 */
/**
 * PurchaseSku represents an individual SKU line item in a purchase.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementPurchaseSkusElement
 * @property {number} qtty - [Go: int64] Qtty is the quantity purchased (must be greater than 0).
 * @property {string} sku_id - [Go: string] SkuId is the purchased SKU identifier.
 * @property {number} unit_price - [Go: float64] UnitPrice is the unit price of the SKU (must be non-negative).
 */
/**
 * Recraw is the payload for raw recommendation model output events.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecraw
 * @property {string} model_id - [Go: string] ModelId is the identifier of the recommendation model.
 * @property {string} model_version - [Go: string] ModelVersion is the version string of the model.
 * @property {string} payload - [Go: string] Payload is the raw model recommendation output data.
 * @property {string} rec_id - [Go: string] RecId is the recommendation generation identifier.
 */
/**
 * Recshow is the payload for recommendation display or impression events.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementRecshow
 * @property {string} model_id - [Go: string] ModelId is the identifier of the recommendation model.
 * @property {string} model_version - [Go: string] ModelVersion is the version string of the model.
 * @property {string} payload - [Go: string] Payload is the recommendation display payload data.
 * @property {string} rec_id - [Go: string] RecId is the recommendation generation identifier.
 */
/**
 * RemoveFromCart is the payload for remove-from-cart events.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementRemoveFromCart
 * @property {number} price - [Go: float64] Price is the SKU price at the time of removal (must be non-negative).
 * @property {string} sku_id - [Go: string] SkuId is the SKU identifier removed from the cart.
 */
/**
 * Search is the payload for search query events.
 * @typedef {object} apiIngestStreamRelevanceFashionEventReqPayloadDataElementSearch
 * @property {string} text - [Go: string] Text is the search query text entered by the user.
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
 * apiIngestUrlGet params
 * @typedef {object} apiIngestUrlGetParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Name of the dataset that receives the uploaded files.
 */
/**
 * apiIngestUrlGet Request
 * @typedef {object} apiIngestUrlGetReq
 * @property {apiIngestUrlGetParams} params
 * @property {apiIngestUrlGetReqPayload} payload
 */
/**
 * apiIngestUrlGet reqPayload
 * @typedef {object} apiIngestUrlGetReqPayload
 * @property {number} amount - [Go: int] Number of presigned upload URLs to generate.
 * @property {Record<apiIngestUrlGetReqPayloadPartitionsKey, apiIngestUrlGetReqPayloadPartitionsValue>} partitions - Partition key/value pairs that select the table partition the files are ingested into.
 * @property {string} table - [Go: laketbnamez.TableName] Name of the table, inside the dataset, that receives the uploaded files.
 */
/**
 * [Go: string]
 * @typedef {string} apiIngestUrlGetReqPayloadPartitionsKey
 */
/**
 * [Go: string]
 * @typedef {string} apiIngestUrlGetReqPayloadPartitionsValue
 */
/**
 * apiIngestUrlGet Response
 * @typedef {object} apiIngestUrlGetResp
 * @property {apiIngestUrlGetRespPayload} payload
 */
/**
 * apiIngestUrlGet respPayload
 * @typedef {object} apiIngestUrlGetRespPayload
 * @property {string} ingest_id - [Go: string] Ingestion token that identifies this ingestion and ties the uploaded files together.
 * @property {Array<apiIngestUrlGetRespPayloadUploadsElement>} uploads - Presigned PUT URLs, one per requested file; upload each file to its URL.
 */
/**
 * [Go: string]
 * @typedef {string} apiIngestUrlGetRespPayloadUploadsElement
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
 * @property {apiPipeGetRespPayloadPipeline} pipeline - Pipeline and its states.
 */
/**
 * Pipeline and its states.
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
 * Pipeline and its states.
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
 * apiPipeRelevanceFashionBatchIngestStart params
 * @typedef {object} apiPipeRelevanceFashionBatchIngestStartParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiPipeRelevanceFashionBatchIngestStart Request
 * @typedef {object} apiPipeRelevanceFashionBatchIngestStartReq
 * @property {apiPipeRelevanceFashionBatchIngestStartParams} params
 * @property {apiPipeRelevanceFashionBatchIngestStartReqPayload} payload
 */
/**
 * apiPipeRelevanceFashionBatchIngestStart reqPayload
 * @typedef {object} apiPipeRelevanceFashionBatchIngestStartReqPayload
 * @property {string} ingest_id - [Go: string] Batch ingestion id.
 * @property {string} table - [Go: laketbnamez.TableName] Table that received the batch.
 */
/**
 * apiPipeRelevanceFashionBatchIngestStart Response
 * @typedef {object} apiPipeRelevanceFashionBatchIngestStartResp
 * @property {apiPipeRelevanceFashionBatchIngestStartRespPayload} payload
 */
/**
 * apiPipeRelevanceFashionBatchIngestStart respPayload
 * @typedef {object} apiPipeRelevanceFashionBatchIngestStartRespPayload
 * @property {string} id - [Go: string] Pipeline run identifier.
 */
/**
 * apiPipeRelevanceFashionMainStart params
 * @typedef {object} apiPipeRelevanceFashionMainStartParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiPipeRelevanceFashionMainStart Request
 * @typedef {object} apiPipeRelevanceFashionMainStartReq
 * @property {apiPipeRelevanceFashionMainStartParams} params
 */
/**
 * apiPipeRelevanceFashionMainStart Response
 * @typedef {object} apiPipeRelevanceFashionMainStartResp
 * @property {apiPipeRelevanceFashionMainStartRespPayload} payload
 */
/**
 * apiPipeRelevanceFashionMainStart respPayload
 * @typedef {object} apiPipeRelevanceFashionMainStartRespPayload
 * @property {string} id - [Go: string] Pipeline run identifier.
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
 * apiPipeSchedulerRelevanceFashionMainActivate params
 * @typedef {object} apiPipeSchedulerRelevanceFashionMainActivateParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiPipeSchedulerRelevanceFashionMainActivate Request
 * @typedef {object} apiPipeSchedulerRelevanceFashionMainActivateReq
 * @property {apiPipeSchedulerRelevanceFashionMainActivateParams} params
 */
/**
 * apiPipeSchedulerRelevanceFashionMainActivate Response
 * @typedef {object} apiPipeSchedulerRelevanceFashionMainActivateResp
 */
/**
 * apiPipeSchedulerRelevanceFashionMainDeactivate params
 * @typedef {object} apiPipeSchedulerRelevanceFashionMainDeactivateParams
 * @property {string} dataset - [Go: lakedsz.Dataset] Dataset identifier.
 */
/**
 * apiPipeSchedulerRelevanceFashionMainDeactivate Request
 * @typedef {object} apiPipeSchedulerRelevanceFashionMainDeactivateReq
 * @property {apiPipeSchedulerRelevanceFashionMainDeactivateParams} params
 */
/**
 * apiPipeSchedulerRelevanceFashionMainDeactivate Response
 * @typedef {object} apiPipeSchedulerRelevanceFashionMainDeactivateResp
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
 * apiTfModelMetadataGet params
 * @typedef {object} apiTfModelMetadataGetParams
 * @property {string} model_name - [Go: string] Model name.
 * @property {string} version - [Go: string] Model version.
 */
/**
 * apiTfModelMetadataGet Request
 * @typedef {object} apiTfModelMetadataGetReq
 * @property {apiTfModelMetadataGetParams} params
 */
/**
 * apiTfModelMetadataGet Response
 * @typedef {object} apiTfModelMetadataGetResp
 * @property {apiTfModelMetadataGetRespPayload} payload
 */
/**
 * apiTfModelMetadataGet respPayload
 * @typedef {object} apiTfModelMetadataGetRespPayload
 * @property {Array<apiTfModelMetadataGetRespPayloadInputsElement>} inputs - Model input tensors.
 * @property {Array<apiTfModelMetadataGetRespPayloadOutputsElement>} outputs - Model output tensors.
 */
/**
 * TensorDetail describes an input or output tensor of a model.
 * @typedef {object} apiTfModelMetadataGetRespPayloadInputsElement
 * @property {string} dtype - [Go: string] Tensor data type.
 * @property {number} index - [Go: int] Tensor index.
 * @property {string} name - [Go: string] Tensor name.
 * @property {Array<apiTfModelMetadataGetRespPayloadInputsElementShapeElement>} shape - Tensor dimensions.
 */
/**
 * [Go: int]
 * @typedef {number} apiTfModelMetadataGetRespPayloadInputsElementShapeElement
 */
/**
 * TensorDetail describes an input or output tensor of a model.
 * @typedef {object} apiTfModelMetadataGetRespPayloadOutputsElement
 * @property {string} dtype - [Go: string] Tensor data type.
 * @property {number} index - [Go: int] Tensor index.
 * @property {string} name - [Go: string] Tensor name.
 * @property {Array<apiTfModelMetadataGetRespPayloadOutputsElementShapeElement>} shape - Tensor dimensions.
 */
/**
 * [Go: int]
 * @typedef {number} apiTfModelMetadataGetRespPayloadOutputsElementShapeElement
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
 * apiUserAuthDeviceCodeCreate Request
 * @typedef {object} apiUserAuthDeviceCodeCreateReq
 * @property {apiUserAuthDeviceCodeCreateReqPayload} payload
 */
/**
 * apiUserAuthDeviceCodeCreate reqPayload
 * @typedef {object} apiUserAuthDeviceCodeCreateReqPayload
 * @property {string} app - [Go: string] CLI client identifier requesting device authorization.
 */
/**
 * apiUserAuthDeviceCodeCreate Response
 * @typedef {object} apiUserAuthDeviceCodeCreateResp
 * @property {apiUserAuthDeviceCodeCreateRespPayload} payload
 */
/**
 * apiUserAuthDeviceCodeCreate respPayload
 * @typedef {object} apiUserAuthDeviceCodeCreateRespPayload
 * @property {string} device_code - [Go: string] High-entropy internal device verification code for polling.
 * @property {number} expires_in_sec - [Go: int64] Lifetime of device and user codes in seconds.
 * @property {number} interval_sec - [Go: int] Minimum polling interval in seconds.
 * @property {string} user_code - [Go: string] Human-friendly verification code displayed to the user.
 * @property {string} verification_uri - [Go: string] Base browser verification URL.
 * @property {string} verification_uri_complete - [Go: string] Pre-filled browser verification URL including the user_code.
 */
/**
 * apiUserAuthDeviceTokenCreate Request
 * @typedef {object} apiUserAuthDeviceTokenCreateReq
 * @property {apiUserAuthDeviceTokenCreateReqPayload} payload
 */
/**
 * apiUserAuthDeviceTokenCreate reqPayload
 * @typedef {object} apiUserAuthDeviceTokenCreateReqPayload
 * @property {string} device_code - [Go: string] Secret device code returned by /auth/device/code.
 */
/**
 * apiUserAuthDeviceTokenCreate Response
 * @typedef {object} apiUserAuthDeviceTokenCreateResp
 * @property {apiUserAuthDeviceTokenCreateRespPayload} payload
 */
/**
 * apiUserAuthDeviceTokenCreate respPayload
 * @typedef {object} apiUserAuthDeviceTokenCreateRespPayload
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
 * apiUserAuthGoogleSignin Request
 * @typedef {object} apiUserAuthGoogleSigninReq
 * @property {apiUserAuthGoogleSigninReqPayload} payload
 */
/**
 * apiUserAuthGoogleSignin reqPayload
 * @typedef {object} apiUserAuthGoogleSigninReqPayload
 * @property {string} app - [Go: string] Optional client application identifier.
 * @property {string} code_challenge - [Go: string] PKCE code_challenge for authorization flow.
 * @property {string} id_token - [Go: string] Google OpenID Connect ID token credential string.
 */
/**
 * apiUserAuthGoogleSignin Response
 * @typedef {object} apiUserAuthGoogleSigninResp
 * @property {apiUserAuthGoogleSigninRespPayload} payload
 */
/**
 * apiUserAuthGoogleSignin respPayload
 * @typedef {object} apiUserAuthGoogleSigninRespPayload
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
 * apiUserAuthMeGet Request
 * @typedef {object} apiUserAuthMeGetReq
 * @property {apiUserAuthMeGetReqHeaders} headers
 */
/**
 * apiUserAuthMeGet reqHeaders
 * @typedef {object} apiUserAuthMeGetReqHeaders
 * @property {string} authorization - [Go: string] User Bearer JWT access token.
 */
/**
 * apiUserAuthMeGet Response
 * @typedef {object} apiUserAuthMeGetResp
 * @property {apiUserAuthMeGetRespPayload} payload
 */
/**
 * apiUserAuthMeGet respPayload
 * @typedef {object} apiUserAuthMeGetRespPayload
 * @property {number} created_at - [Go: int64] Account creation timestamp in epoch milliseconds.
 * @property {string} email_redacted - [Go: string] Redacted email address for display.
 * @property {Array<apiUserAuthMeGetRespPayloadProvidersElement>} providers - List of linked identity providers.
 * @property {string} user_id - [Go: string] User unique identifier.
 */
/**
 * [Go: string]
 * @typedef {string} apiUserAuthMeGetRespPayloadProvidersElement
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
 * apiUserConfSettingsGet Response
 * @typedef {object} apiUserConfSettingsGetResp
 * @property {apiUserConfSettingsGetRespPayload} payload
 */
/**
 * apiUserConfSettingsGet respPayload
 * @typedef {object} apiUserConfSettingsGetRespPayload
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
/**
 * sdkFuncTokensRegister input
 * @typedef {object} sdkFuncTokensRegisterInput
 * @property {string} dataset - [Go: string] Target dataset identifier override.
 * @property {boolean} offline - [Go: bool] Bypass network verification and register token locally.
 * @property {string} token - [Go: string] Raw token string or Ed25519 private key.
 */
/**
 * sdkFuncTokensRegister output
 * @typedef {object} sdkFuncTokensRegisterOutput
 * @property {string} dataset - [Go: string] Target dataset identifier if applicable.
 * @property {number} expires_at - [Go: int64] Expiration timestamp in epoch milliseconds (0 if non-expiring).
 * @property {string} target - [Go: string] Target identity (user ID or dataset).
 * @property {string} type - [Go: string] Identified token category (user_access, user_refresh, dataset_refresh, or dataset_bearer).
 * @property {string} user_id - [Go: string] Authenticated user identifier if applicable.
 */
/**
 * sdkFuncTokensRegister Request
 * @typedef {object} sdkFuncTokensRegisterReq
 * @property {sdkFuncTokensRegisterInput} input
 */
/**
 * sdkFuncTokensRegister Response
 * @typedef {object} sdkFuncTokensRegisterResp
 * @property {sdkFuncTokensRegisterOutput} output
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
