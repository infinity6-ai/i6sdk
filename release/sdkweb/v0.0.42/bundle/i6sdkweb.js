(() => {
  // src/main/invoker/invoker.js
  function codeFromStatus(status) {
    if (status === 401) return "unauthenticated";
    if (status === 403) return "forbidden";
    if (status === 404) return "not_found";
    if (status >= 500) return "unavailable";
    return "bad_request";
  }
  function apiErrorFromResponse(status, text) {
    return { status, code: codeFromStatus(status), message: text || `HTTP ${status}`, cause: text };
  }
  var Resp = class {
    #parser;
    #parsed = false;
    #value = null;
    #text = null;
    /**
     * @param {number} status - HTTP status code.
     * @param {Headers} headers - HTTP response headers.
     * @param {() => *} parser - Lazy parser function.
     * @param {string} [text] - Raw response body text.
     */
    constructor(status, headers, parser, text = "") {
      this.status = status;
      this.headers = headers;
      this.ok = this.status >= 200 && this.status < 300;
      this.#parser = parser;
      this.#text = text;
    }
    /**
     * Raw body text of the response.
     * @returns {string}
     */
    get text() {
      return this.#text;
    }
    /**
     * Structured error information when response is not ok.
     * @returns {{status: number, code: string, message: string, cause: *}|null}
     */
    get error() {
      if (!this.ok) {
        return apiErrorFromResponse(this.status, this.#text);
      }
      return null;
    }
    /**
     * Parses and returns the deserialized response value.
     * Throws an error if deserialization fails or if the response status is not ok.
     * @returns {T}
     */
    parse() {
      if (!this.#parsed) {
        this.#value = this.#parser();
        this.#parsed = true;
      }
      return this.#value;
    }
  };
  var Invoker = class {
    /**
     * Constructs an Invoker instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services) {
      this._services = services;
    }
    /**
     * @param {{tokenTypes: string, url: string}} opts
     * @return {{token:string, required: boolean}}
     */
    async resolveToken(opts) {
      let ret = { required: false, token: "" };
      if (!opts.tokenTypes) {
        return ret;
      }
      ret.required = true;
      const tokenTypes = opts.tokenTypes.split("|");
      for (const tokenType of tokenTypes) {
        if (!tokenType) continue;
        if (tokenType === "none") {
          return { required: false, token: "" };
        }
        if (tokenType === "user") {
          ret.token = await this._services.tokens().getValidAccessToken();
        } else if (tokenType === "dataset") {
          const url = new URL(opts.url);
          const parts = url.pathname.split("/");
          if (parts[0] === "") parts.shift();
          if (parts[2] !== "dataset") {
            return ret;
          }
          const dataset = parts[3];
          if (dataset) {
            ret.token = await this._services.tokens().getValidDatasetAccessToken(dataset);
          }
        }
        if (ret.token) {
          return ret;
        }
      }
      return ret;
    }
    /**
     * Sends an HTTP request using the Fetch API.
     *
     * @param {InvokeOptions} opts - Request options including path/URL, query params, and fetch options.
     * @returns {Promise<Response>} A promise that resolves to the fetch Response.
     */
    async invoke(opts) {
      opts.url = opts.url || `${this._services.config().servUrls?.["decsuite"]}/${opts.path}`;
      if (opts.query) {
        const search = new URLSearchParams();
        for (const [key, value] of Object.entries(opts.query)) {
          if (value === void 0 || value === null) {
            continue;
          }
          for (const item of Array.isArray(value) ? value : [value]) {
            const serializedValue = typeof item === "object" && item !== null ? JSON.stringify(item) : String(item);
            search.append(key, serializedValue);
          }
        }
        const queryString = search.toString();
        if (queryString) {
          opts.url = opts.url + (opts.url.includes("?") ? "&" : "?") + queryString;
        }
      }
      opts.headers = new Headers(opts.headers);
      const bearerToken = opts.opts?.bearerToken;
      if (!opts.headers.has("Authorization") && bearerToken) {
        opts.headers.set("Authorization", "Bearer " + bearerToken);
      }
      if (!opts.headers.has("Authorization") && opts.opts?.labels?.token_types) {
        const tk = await this.resolveToken({
          tokenTypes: opts.opts.labels.token_types,
          url: opts.url
        });
        if (tk.token) {
          opts.headers.set("Authorization", "Bearer " + tk.token);
        } else if (tk.required) {
          const types = opts.opts.labels.token_types.split("|");
          if (types.includes("user")) {
            return new Response(JSON.stringify({ error: "Unauthorized", message: "Unauthorized" }), { status: 401, statusText: "Unauthorized" });
          }
          return new Response(JSON.stringify({ error: "Forbidden", message: "Forbidden" }), { status: 403, statusText: "Forbidden" });
        }
      }
      if (opts.json) {
        opts.headers.set("Content-Type", "application/json");
        opts.body = JSON.stringify(opts.json);
      }
      opts.credentials = "include";
      if (opts.opts?.prepareRequest) {
        await opts.opts.prepareRequest(opts);
      }
      if (opts.opts?.fetcher) {
        return opts.opts.fetcher(opts.url, opts);
      }
      const config = this._services.config();
      const configFetcher = config.fetcher;
      if (configFetcher) {
        return configFetcher(opts.url, opts);
      }
      return fetch(opts.url, opts);
    }
    /**
     * Resolves with a `Resp` instance holding the HTTP status, headers, and lazy `parse()`.
     * Network errors bubble up directly as native exceptions.
     * @template T
     * @param {InvokeOptions} opts - Same as `invoke`.
     * @returns {Promise<Resp<T>>}
     */
    async invokeResult(opts) {
      const resp = await this.invoke(opts);
      const text = resp.status === 204 ? "" : await resp.text();
      const parser = () => {
        if (!resp.ok) {
          const apiErr = apiErrorFromResponse(resp.status, text);
          const err = new Error(apiErr.message);
          err.status = apiErr.status;
          err.code = apiErr.code;
          err.cause = apiErr.cause;
          throw err;
        }
        if (!text) {
          return null;
        }
        return JSON.parse(text);
      };
      return new Resp(resp.status, resp.headers, parser, text);
    }
  };

  // src/main/auth/auth.js
  var CODE_VERIFIER_KEY = "i6_auth_code_verifier";
  var AUTH_STATE_KEY = "i6_auth_state";
  var Auth = class {
    /**
     * Constructs an Auth client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services) {
      this._services = services;
    }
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
    _getUserzUrl() {
      const config = this._services.config();
      return config.servUrls?.["userz"] || config.userzUrl || config.servUrls?.["decsuite"] || "";
    }
    /**
     * Resolves the session storage adapter for transient auth data (e.g. PKCE code verifier).
     * Checks SDK configuration for a custom session storage adapter or factory function,
     * falling back to the browser's global `sessionStorage`.
     * @private
     * @returns {import("../index.js").I6Storage|null} The active session storage adapter or null if unavailable.
     */
    _getSessionStorage() {
      const config = this._services.config();
      const s = config.sessionStorage;
      if (typeof s === "function") {
        return s();
      }
      if (s) {
        return s;
      }
      return typeof sessionStorage !== "undefined" ? sessionStorage : null;
    }
    /**
     * Navigates the browser window to a target URL.
     * @private
     * @param {string} url - Target URL.
     * @returns {void}
     */
    _navigate(url) {
      if (typeof window !== "undefined") {
        window.location.href = url;
      }
    }
    /**
     * Redirects the browser location to a callback URL.
     * @private
     * @param {string} url - Target redirect URL.
     * @returns {void}
     */
    _redirect(url) {
      if (typeof location !== "undefined") {
        location = url;
      }
    }
    /**
     * Validates whether a redirect URL is safe to prevent open redirect vulnerabilities.
     * A URL is considered safe if:
     * 1. It is a relative path starting with '/' (but not '//' or '/\\').
     * 2. It is an absolute URL whose origin matches window.location.origin or configured callback URLs.
     * @private
     * @param {string} url - The URL to validate.
     * @returns {boolean} True if the redirect target is safe, false otherwise.
     */
    _isSafeRedirect(url) {
      if (!url || typeof url !== "string") {
        return false;
      }
      if (url.startsWith("/") && !url.startsWith("//") && !url.startsWith("/\\")) {
        return true;
      }
      if (typeof window !== "undefined" && window.location) {
        const parsed = new URL(url, window.location.origin);
        if (parsed.origin === window.location.origin) {
          return true;
        }
        const config = this._services.config();
        if (config.callbackUrl) {
          const cbOrigin = new URL(config.callbackUrl, window.location.origin).origin;
          if (parsed.origin === cbOrigin) return true;
        }
        if (config.userExchangeCallbackUrl) {
          const excOrigin = new URL(config.userExchangeCallbackUrl, window.location.origin).origin;
          if (parsed.origin === excOrigin) return true;
        }
      }
      return false;
    }
    /**
     * Generates a cryptographically random standard PKCE code verifier (RFC 7636 §4.1).
     * Uses unreserved URL characters (`[A-Z]`, `[a-z]`, `[0-9]`, `-`, `.`, `_`, `~`).
     * @private
     * @param {number} [length=64] - The length of the code verifier (between 43 and 128 characters).
     * @returns {string} The generated code verifier string.
     */
    _generateCodeVerifier(length = 64) {
      const charset = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";
      const array = new Uint8Array(length);
      if (typeof crypto !== "undefined" && crypto.getRandomValues) {
        crypto.getRandomValues(array);
      } else {
        for (let i = 0; i < length; i++) {
          array[i] = Math.floor(Math.random() * 256);
        }
      }
      let verifier = "";
      for (let i = 0; i < array.length; i++) {
        verifier += charset[array[i] % charset.length];
      }
      return verifier;
    }
    /**
     * Generates an RFC 7636 S256 PKCE code challenge from a code verifier.
     * Computes SHA-256 over the ASCII code verifier and base64url-encodes the digest without padding.
     * @private
     * @param {string} verifier - The plaintext code verifier.
     * @returns {Promise<string>} The base64url-encoded code challenge.
     * @throws {Error} If Web Crypto API (`crypto.subtle.digest`) is unavailable.
     */
    async _generateCodeChallenge(verifier) {
      if (typeof crypto !== "undefined" && crypto.subtle && crypto.subtle.digest) {
        const encoder = new TextEncoder();
        const data = encoder.encode(verifier);
        const digest = await crypto.subtle.digest("SHA-256", data);
        return this._base64UrlEncode(new Uint8Array(digest));
      }
      throw new Error("Web Crypto API required for PKCE code challenge");
    }
    /**
     * Encodes a byte array as an unpadded base64url string (RFC 4648 §5).
     * Replaces '+' with '-', '/' with '_', and strips trailing '=' padding.
     * @private
     * @param {Uint8Array|ArrayBuffer} bytes - The bytes to encode.
     * @returns {string} The base64url-encoded string.
     * @throws {Error} If no base64 encoder (`btoa` or Node.js `Buffer`) is available.
     */
    _base64UrlEncode(bytes) {
      const bytesArray = new Uint8Array(bytes);
      let binary = "";
      for (let i = 0; i < bytesArray.byteLength; i++) {
        binary += String.fromCharCode(bytesArray[i]);
      }
      let base64;
      if (typeof btoa !== "undefined") {
        base64 = btoa(binary);
      } else if (typeof Buffer !== "undefined") {
        base64 = Buffer.from(binary, "binary").toString("base64");
      } else {
        throw new Error("No base64 encoder found");
      }
      return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }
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
    async login(callbackUrl) {
      const config = this._services.config();
      if (!config.userExchangeCallbackUrl) {
        throw "config.userExchangeCallbackUrl is required";
      }
      this._services.tokens().clearTokens();
      const app = config.app || "default";
      const codeVerifier = this._generateCodeVerifier();
      const codeChallenge = await this._generateCodeChallenge(codeVerifier);
      const state = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : this._generateCodeVerifier(32);
      const storage = this._getSessionStorage();
      if (storage) {
        storage.setItem(CODE_VERIFIER_KEY, codeVerifier);
        storage.setItem(AUTH_STATE_KEY, state);
      }
      let cbUrl = config.userExchangeCallbackUrl;
      if (cbUrl.includes("?")) {
        cbUrl += "&";
      } else {
        cbUrl += "?";
      }
      cbUrl += "callback=" + encodeURIComponent(callbackUrl || (typeof window !== "undefined" ? window.location.href : ""));
      const userzUrl = this._getUserzUrl();
      const params = new URLSearchParams({
        app,
        redirect: cbUrl,
        code_challenge: codeChallenge,
        state
      });
      const loginUrl = `${userzUrl}/api/userz/auth?${params.toString()}`;
      this._navigate(loginUrl);
      return loginUrl;
    }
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
    async handleCallback() {
      if (typeof window === "undefined") return null;
      const params = new URLSearchParams(window.location.search);
      const checkoutCode = params.get("checkout_code");
      if (checkoutCode) {
        const data = await this._services.tokens().redeemCheckout(checkoutCode);
        const dataset = data?.dataset || "";
        let callback2 = params.get("callback");
        if (callback2) {
          if (dataset && callback2.includes("{{DATASET}}")) {
            callback2 = callback2.replaceAll("{{DATASET}}", dataset);
          }
          if (!this._isSafeRedirect(callback2)) {
            throw new Error("Untrusted callback URL: " + callback2);
          }
          this._redirect(callback2);
        }
        return dataset;
      }
      const code = params.get("code");
      if (!code) {
        return null;
      }
      const storage = this._getSessionStorage();
      const storedState = storage ? storage.getItem(AUTH_STATE_KEY) : null;
      if (storage) {
        storage.removeItem(AUTH_STATE_KEY);
      }
      const returnedState = params.get("state");
      if (!storedState || returnedState !== storedState) {
        throw new Error("State mismatch / CSRF attempt");
      }
      const codeVerifier = storage ? storage.getItem(CODE_VERIFIER_KEY) : null;
      if (storage) {
        storage.removeItem(CODE_VERIFIER_KEY);
      }
      if (!codeVerifier) {
        throw new Error("Missing PKCE code verifier in session storage");
      }
      await this._services.tokens().exchange(code, codeVerifier);
      let callback = params.get("callback");
      if (callback) {
        if (!this._isSafeRedirect(callback)) {
          throw new Error("Untrusted callback URL: " + callback);
        }
        this._redirect(callback);
      }
      return "";
    }
    /**
     * Retrieves the stored user token credentials from the Tokens service.
     *
     * @param {boolean} [refreshed] - Optional flag indicating whether to return
     *   a freshly refreshed token.
     * @returns {UserToken|null} The stored user token object, or null if no valid session exists.
     */
    getUserToken(refreshed) {
      return this._services.tokens().getUserToken(refreshed);
    }
    /**
     * Retrieves the active user access token JWT string for authorizing API requests.
     *
     * @returns {string|undefined} The signed EdDSA user access token JWT,
     *   or undefined if no user is authenticated.
     */
    getAccessToken() {
      return this._services.tokens().getAccessToken();
    }
    /**
     * Retrieves a guaranteed-valid user access token JWT string, silently refreshing if expired.
     *
     * @param {number} [skewSeconds=30] - Safety margin in seconds before expiration.
     * @returns {Promise<string|null>} The valid user access token JWT, or null if unauthenticated.
     */
    async getValidAccessToken(skewSeconds = 30) {
      return this._services.tokens().getValidAccessToken(skewSeconds);
    }
    /**
     * Refreshes the active user access token using the stored refresh token.
     *
     * @returns {Promise<UserToken|null>} The refreshed user token credentials, or null if failed.
     */
    async refresh() {
      return this._services.tokens().refresh();
    }
    /**
     * Clears all stored authentication tokens and credentials via the Tokens service,
     * and clears any pending PKCE code verifier and CSRF state in session storage.
     * @returns {void}
     */
    clearTokens() {
      const storage = this._getSessionStorage();
      if (storage) {
        storage.removeItem(CODE_VERIFIER_KEY);
        storage.removeItem(AUTH_STATE_KEY);
      }
      this._services.tokens().clearTokens();
    }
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
    async user() {
      const token = await this.getValidAccessToken();
      if (!token) {
        return null;
      }
      const userzUrl = this._getUserzUrl();
      const resp = await fetch(`${userzUrl}/api/userz/auth/me`, {
        headers: {
          "Authorization": "Bearer " + token
        }
      });
      if (!resp.ok) {
        const errText = await resp.text();
        throw new Error(`Error getting logged user (${resp.status}): ${errText}`);
      }
      return resp.json();
    }
    /**
     * Fetches the current user profile, automatically redirecting the browser to the login page
     * via {@link Auth#login} when the user is unauthenticated.
     *
     * @returns {Promise<AuthPayload|null>} The user profile data, or null when redirecting to login.
     */
    async requireUser() {
      const user = await this.user();
      if (!user) {
        await this.login();
        return null;
      }
      return user;
    }
    /**
     * Logs out the current user by revoking the session family server-side via `POST /api/userz/auth/logout`,
     * clearing stored credentials and session storage, and navigating to `backurl`.
     *
     * @param {string} [backurl] - The URL to return to after logging out.
     *   Defaults to `config.callbackUrl` or the current window URL (`window.location.href`).
     * @returns {Promise<void>}
     */
    async logout(backurl = typeof window !== "undefined" ? this._services.config().callbackUrl || window.location.href : "") {
      await this._services.tokens().logout();
      this.clearTokens();
      if (backurl) {
        this._navigate(backurl);
      }
    }
  };

  // src/main/tokens/tokens.js
  var USER_TOKEN_KEY = "i6_user_user_token";
  var DATASET_TOKENS_KEY = "i6_dataset_access_tokens";
  var Tokens = class {
    /**
     * Constructs a Tokens client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services) {
      this._services = services;
      this._refreshPromise = null;
      this._datasetTokenPromises = /* @__PURE__ */ new Map();
    }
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
    _getUserzUrl() {
      const config = this._services.config();
      return config.servUrls?.["userz"] || config.userzUrl || config.servUrls?.["decsuite"] || "";
    }
    /**
     * Resolves the storage adapter for token persistence.
     * Checks SDK configuration for a custom storage adapter or factory function,
     * falling back to the browser's global `localStorage`.
     * @private
     * @returns {import("../index.js").I6Storage|null} The active storage adapter or null if unavailable.
     */
    _getStorage() {
      const config = this._services.config();
      const s = config.storage;
      if (typeof s === "function") {
        return s();
      }
      if (s) {
        return s;
      }
      return typeof localStorage !== "undefined" ? localStorage : null;
    }
    /**
     * Checks whether the given user access token is expired or will expire within the given skew window.
     *
     * @param {UserToken|null} [token] - The token object to inspect. If omitted, inspects stored token.
     * @param {number} [skewSeconds=30] - Safety margin in seconds before actual expiration timestamp.
     * @returns {boolean} True if the access token is missing, expired, or expiring within skewSeconds.
     */
    isAccessTokenExpired(token = this.getUserToken(), skewSeconds = 30) {
      if (!token || !token.user_access_token || typeof token.expires_at !== "number") {
        return true;
      }
      return Date.now() >= token.expires_at - skewSeconds * 1e3;
    }
    /**
     * Checks whether the user refresh token is expired.
     *
     * @param {UserToken|null} [token] - The token object to inspect. If omitted, inspects stored token.
     * @returns {boolean} True if the refresh token is missing or its expiration timestamp has elapsed.
     */
    isRefreshTokenExpired(token = this.getUserToken()) {
      if (!token || !token.user_refresh_token) {
        return true;
      }
      if (typeof token.refresh_token_expires_at === "number") {
        return Date.now() >= token.refresh_token_expires_at;
      }
      return false;
    }
    /**
     * Retrieves the stored user token credentials from storage.
     *
     * @param {boolean} [refreshed] - Optional flag indicating whether to return
     *   a freshly refreshed token.
     * @returns {UserToken|null} The stored user token object containing access and
     *   refresh tokens, or null if no valid session exists in storage.
     */
    getUserToken(refreshed) {
      const storage = this._getStorage();
      if (!storage) return null;
      const s = storage.getItem(USER_TOKEN_KEY);
      if (!s) {
        return null;
      }
      return JSON.parse(s);
    }
    /**
     * Stores user token credentials in storage under `'i6_user_user_token'`.
     *
     * @param {UserToken} token - The user token credentials to store.
     * @returns {void}
     */
    setUserToken(token) {
      const storage = this._getStorage();
      if (!storage) return;
      storage.setItem(USER_TOKEN_KEY, JSON.stringify(token));
    }
    /**
     * Retrieves the current user access token directly from storage without expiration checks or refresh attempts.
     * Use {@link Tokens#getValidAccessToken} when fresh/valid credentials are required.
     *
     * @returns {string|undefined} The signed EdDSA user access token JWT,
     *   or undefined if no user is authenticated.
     */
    getAccessToken() {
      return this.getUserToken()?.user_access_token;
    }
    /**
     * Clears stored user token credentials from storage.
     * @returns {void}
     */
    clearUserToken() {
      const storage = this._getStorage();
      if (!storage) return;
      storage.removeItem(USER_TOKEN_KEY);
    }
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
    async exchange(code, codeVerifier) {
      const userzUrl = this._getUserzUrl();
      const exchangeUrl = `${userzUrl}/api/userz/auth/exchange`;
      const resp = await fetch(exchangeUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          code,
          code_verifier: codeVerifier
        })
      });
      if (!resp.ok) {
        const errText = await resp.text();
        throw new Error(`Token exchange failed (${resp.status}): ${errText}`);
      }
      const data = await resp.json();
      this.clearDatasetTokens();
      this.setUserToken(data);
      return data;
    }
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
    async redeemCheckout(checkoutCode) {
      const config = this._services.config();
      const baseUrl = config.servUrls?.["decsuite"] || config.decsuiteUrl || "";
      const redeemUrl = `${baseUrl}/api/decsuite/auth/checkoutredeem`;
      const resp = await fetch(redeemUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          checkout_code: checkoutCode
        })
      });
      if (!resp.ok) {
        const errText = await resp.text();
        throw new Error(`Checkout redeem failed (${resp.status}): ${errText}`);
      }
      const data = await resp.json();
      const dataset = data.dataset_id || "";
      delete data.dataset_id;
      this.clearDatasetTokens();
      this.setUserToken(data);
      const ret = {
        ...data,
        dataset
      };
      return ret;
    }
    /**
     * Refreshes the user access token using the stored user refresh token via `POST /api/userz/refresh-user`.
     * Enforces token family rotation by storing the newly rotated refresh token and fresh access token.
     * If session renewal is revoked or family reuse is detected, wipes the stored user session.
     * Concurrent refresh calls are deduplicated using an in-flight promise cache.
     *
     * @returns {Promise<UserToken|null>} The newly refreshed user token credentials or null if renewal failed.
     */
    async refresh() {
      if (this._refreshPromise) {
        return this._refreshPromise;
      }
      this._refreshPromise = (async () => {
        try {
          const token = this.getUserToken();
          if (!token || !token.user_refresh_token || this.isRefreshTokenExpired(token)) {
            this.clearTokens();
            return null;
          }
          const userzUrl = this._getUserzUrl();
          const refreshUrl = `${userzUrl}/api/userz/refresh-user`;
          const resp = await fetch(refreshUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              refresh_token: token.user_refresh_token
            })
          });
          if (!resp.ok) {
            if (resp.status === 401 || resp.status === 400) {
              this.clearTokens();
            }
            return null;
          }
          const data = await resp.json();
          this.setUserToken(data);
          return data;
        } finally {
          this._refreshPromise = null;
        }
      })();
      return this._refreshPromise;
    }
    /**
     * Revokes the active user session server-side via `POST /api/userz/auth/logout`.
     * Sends the stored `user_refresh_token` to revoke the entire session token family in userzsession.
     * Clears local tokens regardless of server response to guarantee client session cleanup.
     *
     * @returns {Promise<boolean>} True if revocation completed and tokens were cleared.
     */
    async logout() {
      const token = this.getUserToken();
      const refreshToken = token?.user_refresh_token;
      if (refreshToken) {
        const userzUrl = this._getUserzUrl();
        const logoutUrl = `${userzUrl}/api/userz/auth/logout`;
        await fetch(logoutUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            refresh_token: refreshToken
          })
        });
      }
      this.clearTokens();
      return true;
    }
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
    async getValidAccessToken(skewSeconds = 30) {
      const token = this.getUserToken();
      if (!token) {
        return null;
      }
      if (!this.isAccessTokenExpired(token, skewSeconds)) {
        return token.user_access_token;
      }
      const refreshed = await this.refresh();
      return refreshed?.user_access_token || null;
    }
    /**
     * Retrieves the full map of cached dataset access tokens from storage.
     *
     * @returns {Record<string, DatasetToken>} A dictionary of cached dataset tokens keyed by dataset ID.
     */
    getAllDatasetTokens() {
      const storage = this._getStorage();
      if (!storage) return {};
      const s = storage.getItem(DATASET_TOKENS_KEY);
      if (!s) return {};
      return JSON.parse(s) || {};
    }
    /**
     * Retrieves the cached dataset access token object for a specific dataset from storage.
     *
     * @param {string} dataset - Target dataset ID.
     * @returns {DatasetToken|null} The cached dataset token object, or null if not found.
     */
    getDatasetToken(dataset) {
      if (!dataset) return null;
      const all = this.getAllDatasetTokens();
      return all[dataset] || null;
    }
    /**
     * Stores a dataset access token credentials object in storage under the given dataset ID.
     *
     * @param {string} dataset - Target dataset ID.
     * @param {DatasetToken} token - The dataset access token credentials to cache.
     * @returns {void}
     */
    setDatasetToken(dataset, token) {
      if (!dataset) return;
      const storage = this._getStorage();
      if (!storage) return;
      const all = this.getAllDatasetTokens();
      all[dataset] = token;
      storage.setItem(DATASET_TOKENS_KEY, JSON.stringify(all));
    }
    /**
     * Clears all cached dataset access tokens from storage.
     * @returns {void}
     */
    clearDatasetTokens() {
      this._datasetTokenPromises.clear();
      const storage = this._getStorage();
      if (!storage) return;
      storage.removeItem(DATASET_TOKENS_KEY);
    }
    /**
     * Checks whether the given dataset access token is expired or will expire within the given skew window.
     *
     * @param {DatasetToken|null} [token] - The dataset token object to inspect.
     * @param {number} [skewSeconds=30] - Safety margin in seconds before expiration.
     * @returns {boolean} True if the token is missing, expired, or expiring within skewSeconds.
     */
    isDatasetTokenExpired(token, skewSeconds = 30) {
      if (!token || !token.access_token || typeof token.expires_at !== "number") {
        return true;
      }
      return Date.now() >= token.expires_at - skewSeconds * 1e3;
    }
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
    async getValidDatasetAccessToken(dataset, skewSeconds = 30) {
      if (!dataset) {
        return null;
      }
      const cached = this.getDatasetToken(dataset);
      if (cached && !this.isDatasetTokenExpired(cached, skewSeconds)) {
        return cached.access_token;
      }
      if (this._datasetTokenPromises.has(dataset)) {
        const inFlight = await this._datasetTokenPromises.get(dataset);
        return inFlight?.access_token || null;
      }
      const promise = (async () => {
        try {
          const userAccessToken = await this.getValidAccessToken(skewSeconds);
          if (!userAccessToken) {
            return null;
          }
          const userzUrl = this._getUserzUrl();
          const url = `${userzUrl}/api/userz/dataset-access-token/` + encodeURIComponent(dataset);
          const resp = await fetch(url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${userAccessToken}`
            },
            body: JSON.stringify({})
          });
          if (!resp.ok) {
            return null;
          }
          const data = await resp.json();
          this.setDatasetToken(dataset, data);
          return data;
        } finally {
          this._datasetTokenPromises.delete(dataset);
        }
      })();
      this._datasetTokenPromises.set(dataset, promise);
      const result = await promise;
      return result?.access_token || null;
    }
    /**
     * Clears all session credentials (both user and dataset tokens) from storage.
     * Effectively resets client authentication state.
     *
     * @returns {void}
     */
    clearTokens() {
      this.clearUserToken();
      this.clearDatasetTokens();
    }
  };

  // src/main/ingest/ingest.js
  var Ingest = class {
    /**
     * Constructs an Ingest client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services) {
      this._services = services;
    }
    /**
     * Asks ingestz for a signed upload URL (ingestz-get-url API) and uploads a single file to it.
     * @param {UploadParams} params - Upload parameters.
     * @returns {Promise<UploadResult>} Resolves with the ingest id on a successful upload.
     */
    async upload({ dataset, table, partitions, file, onProgress, signal, contentType, serviceOptions }) {
      if (!(file instanceof File)) {
        throw new TypeError("file must be a single File.");
      }
      signal?.throwIfAborted();
      const { ingestId, url } = await this.#getUrl({ dataset, table, partitions, serviceOptions });
      signal?.throwIfAborted();
      await this.#put(url, file, { onProgress, signal, contentType });
      return { ingestId };
    }
    /**
     * Gets one signed PUT URL from the ingestz-get-url API.
     * @private
     * @param {GetUrlParams} params - Parameters for requesting the upload URL.
     * @returns {Promise<{ingestId: string, url: string}>} The ingest id and the signed PUT URL.
     */
    async #getUrl({ dataset, table, partitions, serviceOptions }) {
      const apis = this._services.apis();
      const getUrlFn = typeof apis.ingest === "function" ? (req, o) => apis.ingest().getUrl(req, o) : (req, o) => apis.ingestzGetUrl(req, o);
      const resp = await getUrlFn({
        params: { dataset },
        payload: { table, partitions, amount: 1 }
      }, serviceOptions);
      if (!resp.ok) {
        throw new Error(`Get upload URL failed with status ${resp.status}: ${resp.error?.message ?? ""}`);
      }
      const data = resp.parse();
      const uploads = data?.uploads;
      if (!uploads?.[0]) {
        throw new Error("Get upload URL returned no upload URL.");
      }
      return { ingestId: data.ingest_id, url: uploads[0] };
    }
    /**
     * Uploads a file to a signed PUT URL using XMLHttpRequest (fetch has no upload progress).
     * @private
     * @param {string} signedPutUrl - The signed URL to PUT the file to.
     * @param {File} file - The file to upload.
     * @param {Pick<UploadParams, "onProgress"|"signal"|"contentType">} opts
     * @returns {Promise<void>} Resolves on a successful upload, rejects on network or HTTP error or abort.
     */
    #put(signedPutUrl, file, { onProgress, signal, contentType }) {
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const abort = () => xhr.abort();
        const abortError = () => signal?.reason ?? new DOMException("Upload aborted.", "AbortError");
        const done = (fn, arg) => {
          signal?.removeEventListener("abort", abort);
          fn(arg);
        };
        xhr.addEventListener("load", () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            done(resolve);
          } else {
            done(reject, new Error(`Upload failed with status ${xhr.status}: ${xhr.responseText}`));
          }
        });
        xhr.addEventListener("error", () => {
          done(reject, new TypeError("Network error occurred during upload."));
        });
        xhr.addEventListener("abort", () => {
          done(reject, abortError());
        });
        if (onProgress) {
          xhr.upload.addEventListener("progress", (e) => {
            const total = e.lengthComputable ? e.total : file.size;
            onProgress({
              loaded: e.loaded,
              total,
              percent: total > 0 ? e.loaded / total * 100 : 100
            });
          });
        }
        xhr.open("PUT", signedPutUrl, true);
        if (contentType) {
          xhr.setRequestHeader("Content-Type", contentType);
        }
        signal?.addEventListener("abort", abort, { once: true });
        xhr.send(file);
      });
    }
  };

  // src/main/sdkapis/sdkapis.js
  function defaultConfig() {
    return {
      urls: {
        decsuite: "https://decsuite.app.rs.infinity6.ai",
        tfinfer: "https://tfinfer.app.lb.infinity6.ai",
        userz: "https://userz.app.rs.infinity6.ai"
      }
    };
  }
  function sandboxConfig() {
    return {
      urls: {
        decsuite: "https://decsuite.sandbox.rs.infinity6.ai",
        tfinfer: "https://tfinfer.sandbox.lb.infinity6.ai",
        userz: "https://userz.sandbox.rs.infinity6.ai"
      }
    };
  }
  function stagingConfig() {
    return {
      urls: {
        decsuite: "https://decsuite.staging.rs.infinity6.ai",
        tfinfer: "https://tfinfer.staging.lb.infinity6.ai",
        userz: "https://userz.staging.rs.infinity6.ai"
      }
    };
  }
  function _wrapCallable(instance) {
    const fn = () => instance;
    Object.setPrototypeOf(fn, instance);
    return fn;
  }
  var DatasetApiSamples = class {
    /**
     * Sample request for createCustomerPortal
     * @returns {apiDatasetCreateCustomerPortalReq}
     */
    createCustomerPortal() {
      return { "params": { "dataset": "" }, "payload": { "locale": "", "return_url": "" } };
    }
    /**
     * Sample request for createStore
     * @returns {apiDatasetCreateStoreReq}
     */
    createStore() {
      return { "params": { "dataset": "" }, "payload": { "store": { "id": "", "name": "", "solution_domains": [""] } } };
    }
    /**
     * Sample request for datasetSolutions
     * @returns {apiDatasetDatasetSolutionsReq}
     */
    datasetSolutions() {
      return { "params": { "dataset": "" } };
    }
    /**
     * Sample request for domainGet
     * @returns {apiDatasetDomainGetReq}
     */
    domainGet() {
      return { "params": { "dataset": "" }, "query": { "store_id": "" } };
    }
    /**
     * Sample request for getSubscription
     * @returns {apiDatasetGetSubscriptionReq}
     */
    getSubscription() {
      return { "params": { "dataset": "", "solution": "" } };
    }
    /**
     * Sample request for listDatasets
     * @returns {apiDatasetListDatasetsReq}
     */
    listDatasets() {
      return { "params": { "userId": "" } };
    }
    /**
     * Sample request for listPayments
     * @returns {apiDatasetListPaymentsReq}
     */
    listPayments() {
      return { "params": { "dataset": "" } };
    }
    /**
     * Sample request for listPlans
     * @returns {apiDatasetListPlansReq}
     */
    listPlans() {
      return { "params": { "solution": "" } };
    }
    /**
     * Sample request for listStores
     * @returns {apiDatasetListStoresReq}
     */
    listStores() {
      return { "params": { "dataset": "" } };
    }
    /**
     * Sample request for modelGet
     * @returns {apiDatasetModelGetReq}
     */
    modelGet() {
      return { "params": { "dataset": "", "model_name": "" }, "payload": { "model_partitions": { "key": "" }, "model_version": "" } };
    }
    /**
     * Sample request for resultLastBatchSummary
     * @returns {apiDatasetResultLastBatchSummaryReq}
     */
    resultLastBatchSummary() {
      return { "params": { "dataset": "" }, "query": { "store_id": "", "table": "" } };
    }
    /**
     * Sample request for resultRelevanceFashionCatalog
     * @returns {apiDatasetResultRelevanceFashionCatalogReq}
     */
    resultRelevanceFashionCatalog() {
      return { "params": { "dataset": "" }, "query": { "store_id": "" } };
    }
    /**
     * Sample request for signedUrl
     * @returns {apiDatasetSignedUrlReq}
     */
    signedUrl() {
      return { "params": { "dataset": "" }, "payload": { "paths": [{ "method": "", "path": "" }] } };
    }
    /**
     * Sample request for storeDisplayCreate
     * @returns {apiDatasetStoreDisplayCreateReq}
     */
    storeDisplayCreate() {
      return { "params": { "dataset": "" }, "payload": { "display": { "id": "", "name": "" }, "store_id": "" } };
    }
    /**
     * Sample request for storeDisplayList
     * @returns {apiDatasetStoreDisplayListReq}
     */
    storeDisplayList() {
      return { "params": { "dataset": "" }, "query": { "store_id": "" } };
    }
    /**
     * Sample request for stripeCheckout
     * @returns {apiDatasetStripeCheckoutReq}
     */
    stripeCheckout() {
      return { "payload": { "campaign_state": "", "cancel_url": "", "dataset_name": "", "document": "", "payment_email": "", "payment_phone": "", "plan": "", "success_url": "", "user_exchange_callback_url": "" } };
    }
    /**
     * Sample request for tableGet
     * @returns {apiDatasetTableGetReq}
     */
    tableGet() {
      return { "params": { "dataset": "", "path": "" } };
    }
    /**
     * Sample request for tableList
     * @returns {apiDatasetTableListReq}
     */
    tableList() {
      return { "params": { "dataset": "" }, "query": { "from_cursor": "", "limit": 0, "path": "", "recursive": false, "sign_method": "", "stat": false } };
    }
    /**
     * Sample request for updatePaymentAutoRenew
     * @returns {apiDatasetUpdatePaymentAutoRenewReq}
     */
    updatePaymentAutoRenew() {
      return { "params": { "dataset": "", "solution": "" }, "payload": { "auto_renew": false } };
    }
    /**
     * Sample request for updateSubscriptionPlan
     * @returns {apiDatasetUpdateSubscriptionPlanReq}
     */
    updateSubscriptionPlan() {
      return { "params": { "dataset": "", "solution": "" }, "payload": { "plan": "" } };
    }
    /**
     * Sample request for sampleFraction
     * @returns {apiSampleFractionReq}
     */
    sampleFraction() {
      return { "headers": { "x_i6_trace_id": "" }, "params": { "denominator": 0, "numerator": 0 }, "payload": { "messages": [{ "message": "" }], "reason": "" }, "query": { "precision": 0, "smsg": { "message": "" } } };
    }
  };
  var DatasetApis = class {
    /**
     * Constructs a dataset client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services) {
      this._services = services;
      this.samples = _wrapCallable(new DatasetApiSamples());
    }
    /**
     * Create Customer Portal
     * 
     * Creates a customer portal session for managing subscription and billing.
     * 
     * @param {apiDatasetCreateCustomerPortalReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetCreateCustomerPortalResp>>}
     */
    async createCustomerPortal(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/portal`,
        json: req.payload,
        opts
      });
    }
    /**
     * Create Store
     * 
     * Registers a new store in a dataset.
     * 
     * @param {apiDatasetCreateStoreReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetCreateStoreResp>>}
     */
    async createStore(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/store/create`,
        json: req.payload,
        opts
      });
    }
    /**
     * List Active Dataset Solutions
     * 
     * Lists all active solution domains enabled for a dataset.
     * 
     * @param {apiDatasetDatasetSolutionsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetDatasetSolutionsResp>>}
     */
    async datasetSolutions(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/solutions`,
        opts
      });
    }
    /**
     * Get Store Solution Domain
     * 
     * Retrieves the solution domain for a store within a dataset.
     * 
     * @param {apiDatasetDomainGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetDomainGetResp>>}
     */
    async domainGet(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/store/solution-domain`,
        query: req.query,
        opts
      });
    }
    /**
     * Get Subscription
     * 
     * Gets the plan and status of the Stripe subscription for a dataset solution.
     * 
     * @param {apiDatasetGetSubscriptionReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetGetSubscriptionResp>>}
     */
    async getSubscription(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/solution/${encodeURIComponent(String(req.params.solution))}/subscription`,
        opts
      });
    }
    /**
     * List Datasets
     * 
     * Lists all datasets available to the user.
     * 
     * @param {apiDatasetListDatasetsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListDatasetsResp>>}
     */
    async listDatasets(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "user",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/user-id/${encodeURIComponent(String(req.params.userId))}/datasets`,
        opts
      });
    }
    /**
     * List Payments
     * 
     * Lists all Stripe payment records for a dataset.
     * 
     * @param {apiDatasetListPaymentsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListPaymentsResp>>}
     */
    async listPayments(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/payments`,
        opts
      });
    }
    /**
     * List Subscription Plans
     * 
     * Lists all available subscription pricing plans for a solution product.
     * 
     * @param {apiDatasetListPlansReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListPlansResp>>}
     */
    async listPlans(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "user",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/solution/${encodeURIComponent(String(req.params.solution))}/plans`,
        opts
      });
    }
    /**
     * List Stores
     * 
     * Lists all stores configured for a dataset.
     * 
     * @param {apiDatasetListStoresReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListStoresResp>>}
     */
    async listStores(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/store/list`,
        opts
      });
    }
    /**
     * Get Model Signed URLs
     * 
     * Generates presigned URLs for accessing model files in the specified dataset.
     * 
     * @param {apiDatasetModelGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetModelGetResp>>}
     */
    async modelGet(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/model-signed-get/${encodeURIComponent(String(req.params.model_name))}`,
        json: req.payload,
        opts
      });
    }
    /**
     * Load Last Batch Summary Result
     * 
     * Load a table file from the datalake as JSON and return it.
     * 
     * @param {apiDatasetResultLastBatchSummaryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetResultLastBatchSummaryResp>>}
     */
    async resultLastBatchSummary(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/results/last-batch-summary`,
        query: req.query,
        opts
      });
    }
    /**
     * Load Relevance Fashion Catalog Result
     * 
     * Load a table file from the datalake as JSON and return it.
     * 
     * @param {apiDatasetResultRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetResultRelevanceFashionCatalogResp>>}
     */
    async resultRelevanceFashionCatalog(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/results/relevance-fashion-catalog`,
        query: req.query,
        opts
      });
    }
    /**
     * Generate Signed URLs
     * 
     * Generates pre-signed storage URLs for dataset lake table paths.
     * 
     * @param {apiDatasetSignedUrlReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetSignedUrlResp>>}
     */
    async signedUrl(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/signed-url`,
        json: req.payload,
        opts
      });
    }
    /**
     * Create Store Display
     * 
     * Creates or updates a store display configuration.
     * 
     * @param {apiDatasetStoreDisplayCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayCreateResp>>}
     */
    async storeDisplayCreate(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/store/display/create`,
        json: req.payload,
        opts
      });
    }
    /**
     * List Store Displays
     * 
     * Lists displays configured for a store in a dataset.
     * 
     * @param {apiDatasetStoreDisplayListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayListResp>>}
     */
    async storeDisplayList(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/store/display/list`,
        query: req.query,
        opts
      });
    }
    /**
     * Create Stripe Checkout
     * 
     * Creates a Stripe checkout session for a subscription and returns its ID and URL.
     * 
     * @param {apiDatasetStripeCheckoutReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStripeCheckoutResp>>}
     */
    async stripeCheckout(req, opts) {
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/stripe/checkout`,
        json: req.payload,
        opts
      });
    }
    /**
     * Get Dataset Table File
     * 
     * Get table file by redirecting to its signed URL.
     * 
     * @param {apiDatasetTableGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetTableGetResp>>}
     */
    async tableGet(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/table-file/{path...}`,
        opts
      });
    }
    /**
     * List Dataset Tables
     * 
     * Lists files and tables in the specified dataset.
     * 
     * @param {apiDatasetTableListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetTableListResp>>}
     */
    async tableList(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/table-list`,
        query: req.query,
        opts
      });
    }
    /**
     * Update Payment Auto-Renew
     * 
     * Updates the auto-renewal status for a dataset subscription solution.
     * 
     * @param {apiDatasetUpdatePaymentAutoRenewReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetUpdatePaymentAutoRenewResp>>}
     */
    async updatePaymentAutoRenew(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/solution/${encodeURIComponent(String(req.params.solution))}/payment/autorenew`,
        json: req.payload,
        opts
      });
    }
    /**
     * Update Subscription Plan
     * 
     * Updates the plan (price) of the Stripe subscription for a dataset product/solution.
     * 
     * @param {apiDatasetUpdateSubscriptionPlanReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetUpdateSubscriptionPlanResp>>}
     */
    async updateSubscriptionPlan(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/solution/${encodeURIComponent(String(req.params.solution))}/subscription/plan`,
        json: req.payload,
        opts
      });
    }
    /**
     * Sample Fraction
     * 
     * Sample API that performs a fraction operation
     * 
     * @param {apiSampleFractionReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiSampleFractionResp>>}
     */
    async sampleFraction(req, opts) {
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/gox/routez/sample/fraction/${encodeURIComponent(String(req.params.numerator))}/${encodeURIComponent(String(req.params.denominator))}`,
        query: req.query,
        headers: req.headers,
        json: req.payload,
        opts
      });
    }
  };
  var IngestApiSamples = class {
    /**
     * Sample request for eventRelevanceFashionCatalog
     * @returns {apiIngestEventRelevanceFashionCatalogReq}
     */
    eventRelevanceFashionCatalog() {
      return { "params": { "dataset": "" }, "payload": { "id": "", "inactive": false, "product_id": "", "sku_ds": "", "sku_id": "", "store_id": "" } };
    }
    /**
     * Sample request for eventRelevanceFashionEvent
     * @returns {apiIngestEventRelevanceFashionEventReq}
     */
    eventRelevanceFashionEvent() {
      return { "params": { "dataset": "" }, "payload": { "add_to_cart": { "price": 0, "sku_id": "" }, "click": { "price": 0, "sku_id": "" }, "created_at": "", "display_id": "", "id": "", "purchase": { "order_id": "", "skus": [{ "qtty": 0, "sku_id": "", "unit_price": 0 }] }, "recraw": { "model_id": "", "model_version": "", "payload": "", "rec_id": "" }, "recshow": { "model_id": "", "model_version": "", "payload": "", "rec_id": "" }, "remove_from_cart": { "price": 0, "sku_id": "" }, "search": { "text": "" }, "session_id": "", "store_id": "", "user_id": "" } };
    }
    /**
     * Sample request for getUrl
     * @returns {apiIngestGetUrlReq}
     */
    getUrl() {
      return { "params": { "dataset": "" }, "payload": { "amount": 0, "partitions": { "key": "" }, "table": "" } };
    }
    /**
     * Sample request for lastBatchSummary
     * @returns {apiIngestLastBatchSummaryReq}
     */
    lastBatchSummary() {
      return { "params": { "dataset": "" }, "query": { "store_id": "", "table": "" } };
    }
    /**
     * Sample request for streamRelevanceFashionCatalog
     * @returns {apiIngestStreamRelevanceFashionCatalogReq}
     */
    streamRelevanceFashionCatalog() {
      return { "params": { "dataset": "" }, "payload": { "data": [{ "id": "", "inactive": false, "product_id": "", "sku_ds": "", "sku_id": "", "store_id": "" }] } };
    }
    /**
     * Sample request for streamRelevanceFashionEvent
     * @returns {apiIngestStreamRelevanceFashionEventReq}
     */
    streamRelevanceFashionEvent() {
      return { "params": { "dataset": "" }, "payload": { "data": [{ "add_to_cart": { "price": 0, "sku_id": "" }, "click": { "price": 0, "sku_id": "" }, "created_at": "", "display_id": "", "id": "", "purchase": { "order_id": "", "skus": [{ "qtty": 0, "sku_id": "", "unit_price": 0 }] }, "recraw": { "model_id": "", "model_version": "", "payload": "", "rec_id": "" }, "recshow": { "model_id": "", "model_version": "", "payload": "", "rec_id": "" }, "remove_from_cart": { "price": 0, "sku_id": "" }, "search": { "text": "" }, "session_id": "", "store_id": "", "user_id": "" }] } };
    }
  };
  var IngestApis = class {
    /**
     * Constructs a ingest client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services) {
      this._services = services;
      this.samples = _wrapCallable(new IngestApiSamples());
    }
    /**
     * Ingest Relevance Fashion Catalog Event
     * 
     * Ingests catalog item data into the dataset catalog table.
     * 
     * @param {apiIngestEventRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestEventRelevanceFashionCatalogResp>>}
     */
    async eventRelevanceFashionCatalog(req, opts) {
      opts = opts || {};
      opts.labels = {
        "sinkable": "true",
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String(req.params.dataset))}/event/relevance-fashion-catalog/text.txt`,
        json: req.payload,
        opts,
        sinkable: true
      });
    }
    /**
     * Ingest Relevance Fashion Event
     * 
     * Ingests telemetry event data into the dataset event table.
     * 
     * @param {apiIngestEventRelevanceFashionEventReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestEventRelevanceFashionEventResp>>}
     */
    async eventRelevanceFashionEvent(req, opts) {
      opts = opts || {};
      opts.labels = {
        "sinkable": "true",
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String(req.params.dataset))}/event/relevance-fashion-event/text.txt`,
        json: req.payload,
        opts,
        sinkable: true
      });
    }
    /**
     * Get Ingestion Upload URLs
     * 
     * Generates presigned PUT URLs and an ingestion token for uploading files into a target dataset table and partitions.
     * 
     * @param {apiIngestGetUrlReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestGetUrlResp>>}
     */
    async getUrl(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String(req.params.dataset))}/get-url`,
        json: req.payload,
        opts
      });
    }
    /**
     * Get Last Successful Ingestion Data Summary
     * 
     * Returns the date of ingestion, rows count and distinct and null columns count.
     * 
     * @param {apiIngestLastBatchSummaryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestLastBatchSummaryResp>>}
     */
    async lastBatchSummary(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String(req.params.dataset))}/last-batch`,
        query: req.query,
        opts
      });
    }
    /**
     * Ingest Relevance Fashion Catalog Stream
     * 
     * Ingests a batch of catalog items into the dataset catalog table.
     * 
     * @param {apiIngestStreamRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionCatalogResp>>}
     */
    async streamRelevanceFashionCatalog(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String(req.params.dataset))}/stream/relevance-fashion-catalog`,
        json: req.payload,
        opts
      });
    }
    /**
     * Ingest Relevance Fashion Event Stream
     * 
     * Ingests a batch of telemetry events into the dataset event table.
     * 
     * @param {apiIngestStreamRelevanceFashionEventReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionEventResp>>}
     */
    async streamRelevanceFashionEvent(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String(req.params.dataset))}/stream/relevance-fashion-event`,
        json: req.payload,
        opts
      });
    }
  };
  var PipeApiSamples = class {
    /**
     * Sample request for get
     * @returns {apiPipeGetReq}
     */
    get() {
      return { "params": { "dataset": "", "id": "" } };
    }
    /**
     * Sample request for list
     * @returns {apiPipeListReq}
     */
    list() {
      return { "params": { "dataset": "" }, "query": { "cursor": "", "limit": 0, "name": "", "solution_domain": "", "status": "" } };
    }
    /**
     * Sample request for schedulerActivateRelevanceFashionRelevanceFashionMain
     * @returns {apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq}
     */
    schedulerActivateRelevanceFashionRelevanceFashionMain() {
      return { "params": { "dataset": "" } };
    }
    /**
     * Sample request for schedulerDeactivateRelevanceFashionRelevanceFashionMain
     * @returns {apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq}
     */
    schedulerDeactivateRelevanceFashionRelevanceFashionMain() {
      return { "params": { "dataset": "" } };
    }
    /**
     * Sample request for schedulerList
     * @returns {apiPipeSchedulerListReq}
     */
    schedulerList() {
      return { "params": { "dataset": "" } };
    }
    /**
     * Sample request for startRelevanceFashionRelevanceFashionBatchIngest
     * @returns {apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq}
     */
    startRelevanceFashionRelevanceFashionBatchIngest() {
      return { "params": { "dataset": "" }, "payload": { "ingest_id": "", "table": "" } };
    }
    /**
     * Sample request for startRelevanceFashionRelevanceFashionMain
     * @returns {apiPipeStartRelevanceFashionRelevanceFashionMainReq}
     */
    startRelevanceFashionRelevanceFashionMain() {
      return { "params": { "dataset": "" } };
    }
  };
  var PipeApis = class {
    /**
     * Constructs a pipe client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services) {
      this._services = services;
      this.samples = _wrapCallable(new PipeApiSamples());
    }
    /**
     * Get Pipeline
     * 
     * Gets a pipeline of a dataset by its id.
     * 
     * @param {apiPipeGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeGetResp>>}
     */
    async get(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/id/${encodeURIComponent(String(req.params.id))}`,
        opts
      });
    }
    /**
     * List Pipelines
     * 
     * Lists the pipelines of a dataset, optionally filtered, with cursor pagination.
     * 
     * @param {apiPipeListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeListResp>>}
     */
    async list(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/list`,
        query: req.query,
        opts
      });
    }
    /**
     * Activate Relevance Fashion Main Pipeline Scheduler
     * 
     * Activates a scheduler for the relevance fashion main pipeline on a dataset.
     * 
     * @param {apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainResp>>}
     */
    async schedulerActivateRelevanceFashionRelevanceFashionMain(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/scheduler/activate/relevance-fashion/relevance-fashion-main`,
        opts
      });
    }
    /**
     * Deactivate Relevance Fashion Main Pipeline Scheduler
     * 
     * Deactivates a scheduler for the relevance fashion main pipeline on a dataset.
     * 
     * @param {apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp>>}
     */
    async schedulerDeactivateRelevanceFashionRelevanceFashionMain(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/scheduler/deactivate/relevance-fashion/relevance-fashion-main`,
        opts
      });
    }
    /**
     * List Pipeline Schedulers
     * 
     * Lists all pipeline schedulers configured for a dataset.
     * 
     * @param {apiPipeSchedulerListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerListResp>>}
     */
    async schedulerList(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/scheduler/list`,
        opts
      });
    }
    /**
     * Start Batch Ingestion Pipeline
     * 
     * Starts a batch ingestion pipeline on a dataset with the given params and returns its id.
     * 
     * @param {apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeStartRelevanceFashionRelevanceFashionBatchIngestResp>>}
     */
    async startRelevanceFashionRelevanceFashionBatchIngest(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/start/relevance_fashion/relevance-fashion-batch-ingest`,
        json: req.payload,
        opts
      });
    }
    /**
     * Start Main Pipeline
     * 
     * Starts the main relevance fashion pipeline on a dataset and returns its id.
     * 
     * @param {apiPipeStartRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeStartRelevanceFashionRelevanceFashionMainResp>>}
     */
    async startRelevanceFashionRelevanceFashionMain(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/start/relevance_fashion/relevance-fashion-main`,
        opts
      });
    }
  };
  var TfApiSamples = class {
    /**
     * Sample request for modelMetadata
     * @returns {apiTfModelMetadataReq}
     */
    modelMetadata() {
      return { "params": { "model_name": "", "version": "" } };
    }
    /**
     * Sample request for modelPredict
     * @returns {apiTfModelPredictReq}
     */
    modelPredict() {
      return { "params": { "dataset": "", "model_name": "", "version": "" }, "payload": { "inputs": "", "model_partitions": { "key": "" } } };
    }
  };
  var TfApis = class {
    /**
     * Constructs a tf client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services) {
      this._services = services;
      this.samples = _wrapCallable(new TfApiSamples());
    }
    /**
     * Get Model Metadata
     * 
     * Gets the input and output tensors of a model version.
     * 
     * @param {apiTfModelMetadataReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfModelMetadataResp>>}
     */
    async modelMetadata(req, opts) {
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/model/metadata/${encodeURIComponent(String(req.params.model_name))}/${encodeURIComponent(String(req.params.version))}`,
        opts
      });
    }
    /**
     * Model Predict
     * 
     * Runs a prediction of a dataset model version on the inference service (tfinfer), sending the model inputs and the model partitions and returning the model outputs.
     * 
     * @param {apiTfModelPredictReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfModelPredictResp>>}
     */
    async modelPredict(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "tfinfer",
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["tfinfer"] || ""}/api/model/dataset/${encodeURIComponent(String(req.params.dataset))}/${encodeURIComponent(String(req.params.model_name))}/${encodeURIComponent(String(req.params.version))}/predict`,
        json: req.payload,
        opts
      });
    }
  };
  var UserApiSamples = class {
    /**
     * Sample request for authDeviceCode
     * @returns {apiUserAuthDeviceCodeReq}
     */
    authDeviceCode() {
      return { "payload": { "app": "" } };
    }
    /**
     * Sample request for authDeviceToken
     * @returns {apiUserAuthDeviceTokenReq}
     */
    authDeviceToken() {
      return { "payload": { "device_code": "" } };
    }
    /**
     * Sample request for authExchange
     * @returns {apiUserAuthExchangeReq}
     */
    authExchange() {
      return { "payload": { "code": "", "code_verifier": "", "ext": "" } };
    }
    /**
     * Sample request for authGoogle
     * @returns {apiUserAuthGoogleReq}
     */
    authGoogle() {
      return { "payload": { "app": "", "code_challenge": "", "id_token": "" } };
    }
    /**
     * Sample request for authLogout
     * @returns {apiUserAuthLogoutReq}
     */
    authLogout() {
      return { "payload": { "refresh_token": "" } };
    }
    /**
     * Sample request for authMe
     * @returns {apiUserAuthMeReq}
     */
    authMe() {
      return { "headers": { "authorization": "" } };
    }
    /**
     * Sample request for authPasswordReset
     * @returns {apiUserAuthPasswordResetReq}
     */
    authPasswordReset() {
      return { "payload": { "email": "" } };
    }
    /**
     * Sample request for authPasswordSignin
     * @returns {apiUserAuthPasswordSigninReq}
     */
    authPasswordSignin() {
      return { "payload": { "app": "", "code_challenge": "", "email": "", "password": "" } };
    }
    /**
     * Sample request for authPasswordSignup
     * @returns {apiUserAuthPasswordSignupReq}
     */
    authPasswordSignup() {
      return { "payload": { "app": "", "code_challenge": "", "email": "", "password": "" } };
    }
    /**
     * Sample request for authRefresh
     * @returns {apiUserAuthRefreshReq}
     */
    authRefresh() {
      return { "payload": { "refresh_token": "" } };
    }
    /**
     * Sample request for confSettings
     * @returns {apiUserConfSettingsReq}
     */
    confSettings() {
      return {};
    }
    /**
     * Sample request for datasetTokenAccessAttenuate
     * @returns {apiUserDatasetTokenAccessAttenuateReq}
     */
    datasetTokenAccessAttenuate() {
      return { "headers": { "authorization": "" }, "payload": { "exp_seconds": 0, "newlabels": { "key": "" }, "subgrants": 0, "subsolution": "" } };
    }
    /**
     * Sample request for datasetTokenAccessCreate
     * @returns {apiUserDatasetTokenAccessCreateReq}
     */
    datasetTokenAccessCreate() {
      return { "headers": { "authorization": "" }, "params": { "dataset": "" }, "payload": { "client_pub_key": "", "exp_seconds": 0, "grants": 0, "labels": { "key": "" }, "solution": "" } };
    }
    /**
     * Sample request for datasetTokenRefresh
     * @returns {apiUserDatasetTokenRefreshReq}
     */
    datasetTokenRefresh() {
      return { "headers": { "x_i6_signature": "" }, "payload": { "dataset": "", "exp_seconds": 0, "newlabels": { "key": "" }, "subgrants": 0, "subsolution": "", "unbound": false } };
    }
    /**
     * Sample request for datasetTokenRefreshCreate
     * @returns {apiUserDatasetTokenRefreshCreateReq}
     */
    datasetTokenRefreshCreate() {
      return { "headers": { "authorization": "" }, "params": { "dataset": "" }, "payload": { "annotation": "", "exp_seconds": 0, "grants": 0, "labels": { "key": "" }, "solution": "" } };
    }
    /**
     * Sample request for datasetTokenRefreshDelete
     * @returns {apiUserDatasetTokenRefreshDeleteReq}
     */
    datasetTokenRefreshDelete() {
      return { "headers": { "authorization": "" }, "params": { "dataset": "", "jti": "" } };
    }
    /**
     * Sample request for datasetTokenRefreshList
     * @returns {apiUserDatasetTokenRefreshListReq}
     */
    datasetTokenRefreshList() {
      return { "headers": { "authorization": "" }, "params": { "dataset": "" } };
    }
    /**
     * Sample request for tokenCheck
     * @returns {apiUserTokenCheckReq}
     */
    tokenCheck() {
      return { "headers": { "authorization": "", "x_i6_signature": "" }, "payload": { "body": "", "method": "", "path": "", "query": "", "signature": "", "token": "" } };
    }
  };
  var UserApis = class {
    /**
     * Constructs a user client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services) {
      this._services = services;
      this.samples = _wrapCallable(new UserApiSamples());
    }
    /**
     * Device Authorization Code Initiation
     * 
     * Initiates an RFC 8628 device authorization flow for CLI and remote headless SSH sessions.
     * 
     * @param {apiUserAuthDeviceCodeReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceCodeResp>>}
     */
    async authDeviceCode(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/device/code`,
        json: req.payload,
        opts
      });
    }
    /**
     * Device Token Polling & Exchange
     * 
     * Polled by CLI clients to check status and exchange an authorized device code for active user tokens.
     * 
     * @param {apiUserAuthDeviceTokenReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceTokenResp>>}
     */
    async authDeviceToken(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/device/token`,
        json: req.payload,
        opts
      });
    }
    /**
     * OAuth 2.0 PKCE Code Exchange
     * 
     * Exchanges an authorization code and PKCE code_verifier for authenticated user tokens.
     * 
     * @param {apiUserAuthExchangeReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthExchangeResp>>}
     */
    async authExchange(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/exchange`,
        json: req.payload,
        opts
      });
    }
    /**
     * Google One-Tap / ID Token Sign-In
     * 
     * Authenticates a user via verified Google ID token / GIS One-Tap credentials.
     * 
     * @param {apiUserAuthGoogleReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthGoogleResp>>}
     */
    async authGoogle(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/google`,
        json: req.payload,
        opts
      });
    }
    /**
     * User Logout
     * 
     * Revokes an active human user refresh token and terminates session.
     * 
     * @param {apiUserAuthLogoutReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthLogoutResp>>}
     */
    async authLogout(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/logout`,
        json: req.payload,
        opts
      });
    }
    /**
     * Current User Profile
     * 
     * Retrieves current authenticated user identity profile metadata.
     * 
     * @param {apiUserAuthMeReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthMeResp>>}
     */
    async authMe(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/me`,
        headers: req.headers,
        opts
      });
    }
    /**
     * Password Reset Initiation
     * 
     * Initiates an out-of-band password reset email delivery.
     * 
     * @param {apiUserAuthPasswordResetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordResetResp>>}
     */
    async authPasswordReset(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/password/reset`,
        json: req.payload,
        opts
      });
    }
    /**
     * Email/Password Sign-In
     * 
     * Authenticates a user via email and password credentials.
     * 
     * @param {apiUserAuthPasswordSigninReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSigninResp>>}
     */
    async authPasswordSignin(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/signin/password`,
        json: req.payload,
        opts
      });
    }
    /**
     * Email/Password Registration
     * 
     * Registers a new user account with email and password credentials.
     * 
     * @param {apiUserAuthPasswordSignupReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSignupResp>>}
     */
    async authPasswordSignup(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/signup/password`,
        json: req.payload,
        opts
      });
    }
    /**
     * Human User Session Refresh
     * 
     * Exchanges a human user refresh token for fresh access and rotated refresh tokens.
     * 
     * @param {apiUserAuthRefreshReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthRefreshResp>>}
     */
    async authRefresh(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/refresh-user`,
        json: req.payload,
        opts
      });
    }
    /**
     * Public Settings Discovery
     * 
     * Retrieves public operational policies and token expiration parameters.
     * 
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserConfSettingsResp>>}
     */
    async confSettings(opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/conf/settings.json`,
        opts
      });
    }
    /**
     * Attenuate Dataset Access Token
     * 
     * Derives an in-flight attenuated child access token with dropped privileges from an active access token.
     * 
     * @param {apiUserDatasetTokenAccessAttenuateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessAttenuateResp>>}
     */
    async datasetTokenAccessAttenuate(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/attenuate`,
        headers: req.headers,
        json: req.payload,
        opts
      });
    }
    /**
     * Create Dataset Access Token
     * 
     * Mints a short-lived dataset access token for an authenticated user.
     * 
     * @param {apiUserDatasetTokenAccessCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessCreateResp>>}
     */
    async datasetTokenAccessCreate(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/dataset-access-token/${encodeURIComponent(String(req.params.dataset))}`,
        headers: req.headers,
        json: req.payload,
        opts
      });
    }
    /**
     * Refresh Dataset Access Token
     * 
     * Refreshes and attenuates a dataset access token using an Ed25519 signature assertion.
     * 
     * @param {apiUserDatasetTokenRefreshReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshResp>>}
     */
    async datasetTokenRefresh(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/refresh-dataset`,
        headers: req.headers,
        json: req.payload,
        opts
      });
    }
    /**
     * Provision Dataset Refresh Token
     * 
     * Provisions a long-lived machine dataset refresh token.
     * 
     * @param {apiUserDatasetTokenRefreshCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshCreateResp>>}
     */
    async datasetTokenRefreshCreate(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/dataset-refresh-token/${encodeURIComponent(String(req.params.dataset))}`,
        headers: req.headers,
        json: req.payload,
        opts
      });
    }
    /**
     * Revoke Dataset Refresh Token
     * 
     * Instantly revokes a machine dataset refresh token by JTI.
     * 
     * @param {apiUserDatasetTokenRefreshDeleteReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshDeleteResp>>}
     */
    async datasetTokenRefreshDelete(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "DELETE",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/dataset-refresh-token/${encodeURIComponent(String(req.params.dataset))}/jti/${encodeURIComponent(String(req.params.jti))}`,
        headers: req.headers,
        opts
      });
    }
    /**
     * List Dataset Refresh Tokens
     * 
     * Lists all active machine refresh tokens provisioned for a dataset.
     * 
     * @param {apiUserDatasetTokenRefreshListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshListResp>>}
     */
    async datasetTokenRefreshList(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/dataset-refresh-token/${encodeURIComponent(String(req.params.dataset))}`,
        headers: req.headers,
        opts
      });
    }
    /**
     * Universal Token & Signature Diagnostics
     * 
     * Auto-detects, validates, and diagnoses any credential supported by authz.Filter without state side-effects.
     * 
     * @param {apiUserTokenCheckReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserTokenCheckResp>>}
     */
    async tokenCheck(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/token/check`,
        headers: req.headers,
        json: req.payload,
        opts
      });
    }
  };
  var ApiSamples = class {
    constructor() {
      this.dataset = _wrapCallable(new DatasetApiSamples());
      this.ingest = _wrapCallable(new IngestApiSamples());
      this.pipe = _wrapCallable(new PipeApiSamples());
      this.tf = _wrapCallable(new TfApiSamples());
      this.user = _wrapCallable(new UserApiSamples());
    }
    /**
     * Sample request for datasetCreateCustomerPortal
     * @returns {apiDatasetCreateCustomerPortalReq}
     */
    datasetCreateCustomerPortal() {
      return { "params": { "dataset": "" }, "payload": { "locale": "", "return_url": "" } };
    }
    /**
     * Sample request for datasetCreateStore
     * @returns {apiDatasetCreateStoreReq}
     */
    datasetCreateStore() {
      return { "params": { "dataset": "" }, "payload": { "store": { "id": "", "name": "", "solution_domains": [""] } } };
    }
    /**
     * Sample request for datasetDatasetSolutions
     * @returns {apiDatasetDatasetSolutionsReq}
     */
    datasetDatasetSolutions() {
      return { "params": { "dataset": "" } };
    }
    /**
     * Sample request for datasetDomainGet
     * @returns {apiDatasetDomainGetReq}
     */
    datasetDomainGet() {
      return { "params": { "dataset": "" }, "query": { "store_id": "" } };
    }
    /**
     * Sample request for datasetGetSubscription
     * @returns {apiDatasetGetSubscriptionReq}
     */
    datasetGetSubscription() {
      return { "params": { "dataset": "", "solution": "" } };
    }
    /**
     * Sample request for datasetListDatasets
     * @returns {apiDatasetListDatasetsReq}
     */
    datasetListDatasets() {
      return { "params": { "userId": "" } };
    }
    /**
     * Sample request for datasetListPayments
     * @returns {apiDatasetListPaymentsReq}
     */
    datasetListPayments() {
      return { "params": { "dataset": "" } };
    }
    /**
     * Sample request for datasetListPlans
     * @returns {apiDatasetListPlansReq}
     */
    datasetListPlans() {
      return { "params": { "solution": "" } };
    }
    /**
     * Sample request for datasetListStores
     * @returns {apiDatasetListStoresReq}
     */
    datasetListStores() {
      return { "params": { "dataset": "" } };
    }
    /**
     * Sample request for datasetModelGet
     * @returns {apiDatasetModelGetReq}
     */
    datasetModelGet() {
      return { "params": { "dataset": "", "model_name": "" }, "payload": { "model_partitions": { "key": "" }, "model_version": "" } };
    }
    /**
     * Sample request for datasetResultLastBatchSummary
     * @returns {apiDatasetResultLastBatchSummaryReq}
     */
    datasetResultLastBatchSummary() {
      return { "params": { "dataset": "" }, "query": { "store_id": "", "table": "" } };
    }
    /**
     * Sample request for datasetResultRelevanceFashionCatalog
     * @returns {apiDatasetResultRelevanceFashionCatalogReq}
     */
    datasetResultRelevanceFashionCatalog() {
      return { "params": { "dataset": "" }, "query": { "store_id": "" } };
    }
    /**
     * Sample request for datasetSignedUrl
     * @returns {apiDatasetSignedUrlReq}
     */
    datasetSignedUrl() {
      return { "params": { "dataset": "" }, "payload": { "paths": [{ "method": "", "path": "" }] } };
    }
    /**
     * Sample request for datasetStoreDisplayCreate
     * @returns {apiDatasetStoreDisplayCreateReq}
     */
    datasetStoreDisplayCreate() {
      return { "params": { "dataset": "" }, "payload": { "display": { "id": "", "name": "" }, "store_id": "" } };
    }
    /**
     * Sample request for datasetStoreDisplayList
     * @returns {apiDatasetStoreDisplayListReq}
     */
    datasetStoreDisplayList() {
      return { "params": { "dataset": "" }, "query": { "store_id": "" } };
    }
    /**
     * Sample request for datasetStripeCheckout
     * @returns {apiDatasetStripeCheckoutReq}
     */
    datasetStripeCheckout() {
      return { "payload": { "campaign_state": "", "cancel_url": "", "dataset_name": "", "document": "", "payment_email": "", "payment_phone": "", "plan": "", "success_url": "", "user_exchange_callback_url": "" } };
    }
    /**
     * Sample request for datasetTableGet
     * @returns {apiDatasetTableGetReq}
     */
    datasetTableGet() {
      return { "params": { "dataset": "", "path": "" } };
    }
    /**
     * Sample request for datasetTableList
     * @returns {apiDatasetTableListReq}
     */
    datasetTableList() {
      return { "params": { "dataset": "" }, "query": { "from_cursor": "", "limit": 0, "path": "", "recursive": false, "sign_method": "", "stat": false } };
    }
    /**
     * Sample request for datasetUpdatePaymentAutoRenew
     * @returns {apiDatasetUpdatePaymentAutoRenewReq}
     */
    datasetUpdatePaymentAutoRenew() {
      return { "params": { "dataset": "", "solution": "" }, "payload": { "auto_renew": false } };
    }
    /**
     * Sample request for datasetUpdateSubscriptionPlan
     * @returns {apiDatasetUpdateSubscriptionPlanReq}
     */
    datasetUpdateSubscriptionPlan() {
      return { "params": { "dataset": "", "solution": "" }, "payload": { "plan": "" } };
    }
    /**
     * Sample request for ingestEventRelevanceFashionCatalog
     * @returns {apiIngestEventRelevanceFashionCatalogReq}
     */
    ingestEventRelevanceFashionCatalog() {
      return { "params": { "dataset": "" }, "payload": { "id": "", "inactive": false, "product_id": "", "sku_ds": "", "sku_id": "", "store_id": "" } };
    }
    /**
     * Sample request for ingestEventRelevanceFashionEvent
     * @returns {apiIngestEventRelevanceFashionEventReq}
     */
    ingestEventRelevanceFashionEvent() {
      return { "params": { "dataset": "" }, "payload": { "add_to_cart": { "price": 0, "sku_id": "" }, "click": { "price": 0, "sku_id": "" }, "created_at": "", "display_id": "", "id": "", "purchase": { "order_id": "", "skus": [{ "qtty": 0, "sku_id": "", "unit_price": 0 }] }, "recraw": { "model_id": "", "model_version": "", "payload": "", "rec_id": "" }, "recshow": { "model_id": "", "model_version": "", "payload": "", "rec_id": "" }, "remove_from_cart": { "price": 0, "sku_id": "" }, "search": { "text": "" }, "session_id": "", "store_id": "", "user_id": "" } };
    }
    /**
     * Sample request for ingestGetUrl
     * @returns {apiIngestGetUrlReq}
     */
    ingestGetUrl() {
      return { "params": { "dataset": "" }, "payload": { "amount": 0, "partitions": { "key": "" }, "table": "" } };
    }
    /**
     * Sample request for ingestLastBatchSummary
     * @returns {apiIngestLastBatchSummaryReq}
     */
    ingestLastBatchSummary() {
      return { "params": { "dataset": "" }, "query": { "store_id": "", "table": "" } };
    }
    /**
     * Sample request for ingestStreamRelevanceFashionCatalog
     * @returns {apiIngestStreamRelevanceFashionCatalogReq}
     */
    ingestStreamRelevanceFashionCatalog() {
      return { "params": { "dataset": "" }, "payload": { "data": [{ "id": "", "inactive": false, "product_id": "", "sku_ds": "", "sku_id": "", "store_id": "" }] } };
    }
    /**
     * Sample request for ingestStreamRelevanceFashionEvent
     * @returns {apiIngestStreamRelevanceFashionEventReq}
     */
    ingestStreamRelevanceFashionEvent() {
      return { "params": { "dataset": "" }, "payload": { "data": [{ "add_to_cart": { "price": 0, "sku_id": "" }, "click": { "price": 0, "sku_id": "" }, "created_at": "", "display_id": "", "id": "", "purchase": { "order_id": "", "skus": [{ "qtty": 0, "sku_id": "", "unit_price": 0 }] }, "recraw": { "model_id": "", "model_version": "", "payload": "", "rec_id": "" }, "recshow": { "model_id": "", "model_version": "", "payload": "", "rec_id": "" }, "remove_from_cart": { "price": 0, "sku_id": "" }, "search": { "text": "" }, "session_id": "", "store_id": "", "user_id": "" }] } };
    }
    /**
     * Sample request for pipeGet
     * @returns {apiPipeGetReq}
     */
    pipeGet() {
      return { "params": { "dataset": "", "id": "" } };
    }
    /**
     * Sample request for pipeList
     * @returns {apiPipeListReq}
     */
    pipeList() {
      return { "params": { "dataset": "" }, "query": { "cursor": "", "limit": 0, "name": "", "solution_domain": "", "status": "" } };
    }
    /**
     * Sample request for pipeSchedulerActivateRelevanceFashionRelevanceFashionMain
     * @returns {apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq}
     */
    pipeSchedulerActivateRelevanceFashionRelevanceFashionMain() {
      return { "params": { "dataset": "" } };
    }
    /**
     * Sample request for pipeSchedulerDeactivateRelevanceFashionRelevanceFashionMain
     * @returns {apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq}
     */
    pipeSchedulerDeactivateRelevanceFashionRelevanceFashionMain() {
      return { "params": { "dataset": "" } };
    }
    /**
     * Sample request for pipeSchedulerList
     * @returns {apiPipeSchedulerListReq}
     */
    pipeSchedulerList() {
      return { "params": { "dataset": "" } };
    }
    /**
     * Sample request for pipeStartRelevanceFashionRelevanceFashionBatchIngest
     * @returns {apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq}
     */
    pipeStartRelevanceFashionRelevanceFashionBatchIngest() {
      return { "params": { "dataset": "" }, "payload": { "ingest_id": "", "table": "" } };
    }
    /**
     * Sample request for pipeStartRelevanceFashionRelevanceFashionMain
     * @returns {apiPipeStartRelevanceFashionRelevanceFashionMainReq}
     */
    pipeStartRelevanceFashionRelevanceFashionMain() {
      return { "params": { "dataset": "" } };
    }
    /**
     * Sample request for tfModelMetadata
     * @returns {apiTfModelMetadataReq}
     */
    tfModelMetadata() {
      return { "params": { "model_name": "", "version": "" } };
    }
    /**
     * Sample request for tfModelPredict
     * @returns {apiTfModelPredictReq}
     */
    tfModelPredict() {
      return { "params": { "dataset": "", "model_name": "", "version": "" }, "payload": { "inputs": "", "model_partitions": { "key": "" } } };
    }
    /**
     * Sample request for userAuthDeviceCode
     * @returns {apiUserAuthDeviceCodeReq}
     */
    userAuthDeviceCode() {
      return { "payload": { "app": "" } };
    }
    /**
     * Sample request for userAuthDeviceToken
     * @returns {apiUserAuthDeviceTokenReq}
     */
    userAuthDeviceToken() {
      return { "payload": { "device_code": "" } };
    }
    /**
     * Sample request for userAuthExchange
     * @returns {apiUserAuthExchangeReq}
     */
    userAuthExchange() {
      return { "payload": { "code": "", "code_verifier": "", "ext": "" } };
    }
    /**
     * Sample request for userAuthGoogle
     * @returns {apiUserAuthGoogleReq}
     */
    userAuthGoogle() {
      return { "payload": { "app": "", "code_challenge": "", "id_token": "" } };
    }
    /**
     * Sample request for userAuthLogout
     * @returns {apiUserAuthLogoutReq}
     */
    userAuthLogout() {
      return { "payload": { "refresh_token": "" } };
    }
    /**
     * Sample request for userAuthMe
     * @returns {apiUserAuthMeReq}
     */
    userAuthMe() {
      return { "headers": { "authorization": "" } };
    }
    /**
     * Sample request for userAuthPasswordReset
     * @returns {apiUserAuthPasswordResetReq}
     */
    userAuthPasswordReset() {
      return { "payload": { "email": "" } };
    }
    /**
     * Sample request for userAuthPasswordSignin
     * @returns {apiUserAuthPasswordSigninReq}
     */
    userAuthPasswordSignin() {
      return { "payload": { "app": "", "code_challenge": "", "email": "", "password": "" } };
    }
    /**
     * Sample request for userAuthPasswordSignup
     * @returns {apiUserAuthPasswordSignupReq}
     */
    userAuthPasswordSignup() {
      return { "payload": { "app": "", "code_challenge": "", "email": "", "password": "" } };
    }
    /**
     * Sample request for userAuthRefresh
     * @returns {apiUserAuthRefreshReq}
     */
    userAuthRefresh() {
      return { "payload": { "refresh_token": "" } };
    }
    /**
     * Sample request for userConfSettings
     * @returns {apiUserConfSettingsReq}
     */
    userConfSettings() {
      return {};
    }
    /**
     * Sample request for userDatasetTokenAccessAttenuate
     * @returns {apiUserDatasetTokenAccessAttenuateReq}
     */
    userDatasetTokenAccessAttenuate() {
      return { "headers": { "authorization": "" }, "payload": { "exp_seconds": 0, "newlabels": { "key": "" }, "subgrants": 0, "subsolution": "" } };
    }
    /**
     * Sample request for userDatasetTokenAccessCreate
     * @returns {apiUserDatasetTokenAccessCreateReq}
     */
    userDatasetTokenAccessCreate() {
      return { "headers": { "authorization": "" }, "params": { "dataset": "" }, "payload": { "client_pub_key": "", "exp_seconds": 0, "grants": 0, "labels": { "key": "" }, "solution": "" } };
    }
    /**
     * Sample request for userDatasetTokenRefresh
     * @returns {apiUserDatasetTokenRefreshReq}
     */
    userDatasetTokenRefresh() {
      return { "headers": { "x_i6_signature": "" }, "payload": { "dataset": "", "exp_seconds": 0, "newlabels": { "key": "" }, "subgrants": 0, "subsolution": "", "unbound": false } };
    }
    /**
     * Sample request for userDatasetTokenRefreshCreate
     * @returns {apiUserDatasetTokenRefreshCreateReq}
     */
    userDatasetTokenRefreshCreate() {
      return { "headers": { "authorization": "" }, "params": { "dataset": "" }, "payload": { "annotation": "", "exp_seconds": 0, "grants": 0, "labels": { "key": "" }, "solution": "" } };
    }
    /**
     * Sample request for userDatasetTokenRefreshDelete
     * @returns {apiUserDatasetTokenRefreshDeleteReq}
     */
    userDatasetTokenRefreshDelete() {
      return { "headers": { "authorization": "" }, "params": { "dataset": "", "jti": "" } };
    }
    /**
     * Sample request for userDatasetTokenRefreshList
     * @returns {apiUserDatasetTokenRefreshListReq}
     */
    userDatasetTokenRefreshList() {
      return { "headers": { "authorization": "" }, "params": { "dataset": "" } };
    }
    /**
     * Sample request for userTokenCheck
     * @returns {apiUserTokenCheckReq}
     */
    userTokenCheck() {
      return { "headers": { "authorization": "", "x_i6_signature": "" }, "payload": { "body": "", "method": "", "path": "", "query": "", "signature": "", "token": "" } };
    }
    /**
     * Sample request for sampleFraction
     * @returns {apiSampleFractionReq}
     */
    sampleFraction() {
      return { "headers": { "x_i6_trace_id": "" }, "params": { "denominator": 0, "numerator": 0 }, "payload": { "messages": [{ "message": "" }], "reason": "" }, "query": { "precision": 0, "smsg": { "message": "" } } };
    }
  };
  var Apis = class {
    /**
     * Constructs an Apis client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services) {
      this._services = services;
      this.samples = _wrapCallable(new ApiSamples());
      this.dataset = _wrapCallable(new DatasetApis(services));
      this.ingest = _wrapCallable(new IngestApis(services));
      this.pipe = _wrapCallable(new PipeApis(services));
      this.tf = _wrapCallable(new TfApis(services));
      this.user = _wrapCallable(new UserApis(services));
    }
    /**
     * Create Customer Portal
     * 
     * Creates a customer portal session for managing subscription and billing.
     * 
     * @param {apiDatasetCreateCustomerPortalReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetCreateCustomerPortalResp>>}
     */
    async datasetCreateCustomerPortal(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/portal`,
        json: req.payload,
        opts
      });
    }
    /**
     * Create Store
     * 
     * Registers a new store in a dataset.
     * 
     * @param {apiDatasetCreateStoreReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetCreateStoreResp>>}
     */
    async datasetCreateStore(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/store/create`,
        json: req.payload,
        opts
      });
    }
    /**
     * List Active Dataset Solutions
     * 
     * Lists all active solution domains enabled for a dataset.
     * 
     * @param {apiDatasetDatasetSolutionsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetDatasetSolutionsResp>>}
     */
    async datasetDatasetSolutions(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/solutions`,
        opts
      });
    }
    /**
     * Get Store Solution Domain
     * 
     * Retrieves the solution domain for a store within a dataset.
     * 
     * @param {apiDatasetDomainGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetDomainGetResp>>}
     */
    async datasetDomainGet(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/store/solution-domain`,
        query: req.query,
        opts
      });
    }
    /**
     * Get Subscription
     * 
     * Gets the plan and status of the Stripe subscription for a dataset solution.
     * 
     * @param {apiDatasetGetSubscriptionReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetGetSubscriptionResp>>}
     */
    async datasetGetSubscription(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/solution/${encodeURIComponent(String(req.params.solution))}/subscription`,
        opts
      });
    }
    /**
     * List Datasets
     * 
     * Lists all datasets available to the user.
     * 
     * @param {apiDatasetListDatasetsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListDatasetsResp>>}
     */
    async datasetListDatasets(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "user",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/user-id/${encodeURIComponent(String(req.params.userId))}/datasets`,
        opts
      });
    }
    /**
     * List Payments
     * 
     * Lists all Stripe payment records for a dataset.
     * 
     * @param {apiDatasetListPaymentsReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListPaymentsResp>>}
     */
    async datasetListPayments(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/payments`,
        opts
      });
    }
    /**
     * List Subscription Plans
     * 
     * Lists all available subscription pricing plans for a solution product.
     * 
     * @param {apiDatasetListPlansReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListPlansResp>>}
     */
    async datasetListPlans(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "user",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/solution/${encodeURIComponent(String(req.params.solution))}/plans`,
        opts
      });
    }
    /**
     * List Stores
     * 
     * Lists all stores configured for a dataset.
     * 
     * @param {apiDatasetListStoresReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetListStoresResp>>}
     */
    async datasetListStores(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/store/list`,
        opts
      });
    }
    /**
     * Get Model Signed URLs
     * 
     * Generates presigned URLs for accessing model files in the specified dataset.
     * 
     * @param {apiDatasetModelGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetModelGetResp>>}
     */
    async datasetModelGet(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/model-signed-get/${encodeURIComponent(String(req.params.model_name))}`,
        json: req.payload,
        opts
      });
    }
    /**
     * Load Last Batch Summary Result
     * 
     * Load a table file from the datalake as JSON and return it.
     * 
     * @param {apiDatasetResultLastBatchSummaryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetResultLastBatchSummaryResp>>}
     */
    async datasetResultLastBatchSummary(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/results/last-batch-summary`,
        query: req.query,
        opts
      });
    }
    /**
     * Load Relevance Fashion Catalog Result
     * 
     * Load a table file from the datalake as JSON and return it.
     * 
     * @param {apiDatasetResultRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetResultRelevanceFashionCatalogResp>>}
     */
    async datasetResultRelevanceFashionCatalog(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/results/relevance-fashion-catalog`,
        query: req.query,
        opts
      });
    }
    /**
     * Generate Signed URLs
     * 
     * Generates pre-signed storage URLs for dataset lake table paths.
     * 
     * @param {apiDatasetSignedUrlReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetSignedUrlResp>>}
     */
    async datasetSignedUrl(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/signed-url`,
        json: req.payload,
        opts
      });
    }
    /**
     * Create Store Display
     * 
     * Creates or updates a store display configuration.
     * 
     * @param {apiDatasetStoreDisplayCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayCreateResp>>}
     */
    async datasetStoreDisplayCreate(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/store/display/create`,
        json: req.payload,
        opts
      });
    }
    /**
     * List Store Displays
     * 
     * Lists displays configured for a store in a dataset.
     * 
     * @param {apiDatasetStoreDisplayListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStoreDisplayListResp>>}
     */
    async datasetStoreDisplayList(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/store/display/list`,
        query: req.query,
        opts
      });
    }
    /**
     * Create Stripe Checkout
     * 
     * Creates a Stripe checkout session for a subscription and returns its ID and URL.
     * 
     * @param {apiDatasetStripeCheckoutReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetStripeCheckoutResp>>}
     */
    async datasetStripeCheckout(req, opts) {
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/stripe/checkout`,
        json: req.payload,
        opts
      });
    }
    /**
     * Get Dataset Table File
     * 
     * Get table file by redirecting to its signed URL.
     * 
     * @param {apiDatasetTableGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetTableGetResp>>}
     */
    async datasetTableGet(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/table-file/{path...}`,
        opts
      });
    }
    /**
     * List Dataset Tables
     * 
     * Lists files and tables in the specified dataset.
     * 
     * @param {apiDatasetTableListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetTableListResp>>}
     */
    async datasetTableList(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/table-list`,
        query: req.query,
        opts
      });
    }
    /**
     * Update Payment Auto-Renew
     * 
     * Updates the auto-renewal status for a dataset subscription solution.
     * 
     * @param {apiDatasetUpdatePaymentAutoRenewReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetUpdatePaymentAutoRenewResp>>}
     */
    async datasetUpdatePaymentAutoRenew(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/solution/${encodeURIComponent(String(req.params.solution))}/payment/autorenew`,
        json: req.payload,
        opts
      });
    }
    /**
     * Update Subscription Plan
     * 
     * Updates the plan (price) of the Stripe subscription for a dataset product/solution.
     * 
     * @param {apiDatasetUpdateSubscriptionPlanReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiDatasetUpdateSubscriptionPlanResp>>}
     */
    async datasetUpdateSubscriptionPlan(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ds/dataset/${encodeURIComponent(String(req.params.dataset))}/solution/${encodeURIComponent(String(req.params.solution))}/subscription/plan`,
        json: req.payload,
        opts
      });
    }
    /**
     * Ingest Relevance Fashion Catalog Event
     * 
     * Ingests catalog item data into the dataset catalog table.
     * 
     * @param {apiIngestEventRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestEventRelevanceFashionCatalogResp>>}
     */
    async ingestEventRelevanceFashionCatalog(req, opts) {
      opts = opts || {};
      opts.labels = {
        "sinkable": "true",
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String(req.params.dataset))}/event/relevance-fashion-catalog/text.txt`,
        json: req.payload,
        opts,
        sinkable: true
      });
    }
    /**
     * Ingest Relevance Fashion Event
     * 
     * Ingests telemetry event data into the dataset event table.
     * 
     * @param {apiIngestEventRelevanceFashionEventReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestEventRelevanceFashionEventResp>>}
     */
    async ingestEventRelevanceFashionEvent(req, opts) {
      opts = opts || {};
      opts.labels = {
        "sinkable": "true",
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String(req.params.dataset))}/event/relevance-fashion-event/text.txt`,
        json: req.payload,
        opts,
        sinkable: true
      });
    }
    /**
     * Get Ingestion Upload URLs
     * 
     * Generates presigned PUT URLs and an ingestion token for uploading files into a target dataset table and partitions.
     * 
     * @param {apiIngestGetUrlReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestGetUrlResp>>}
     */
    async ingestGetUrl(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String(req.params.dataset))}/get-url`,
        json: req.payload,
        opts
      });
    }
    /**
     * Get Last Successful Ingestion Data Summary
     * 
     * Returns the date of ingestion, rows count and distinct and null columns count.
     * 
     * @param {apiIngestLastBatchSummaryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestLastBatchSummaryResp>>}
     */
    async ingestLastBatchSummary(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String(req.params.dataset))}/last-batch`,
        query: req.query,
        opts
      });
    }
    /**
     * Ingest Relevance Fashion Catalog Stream
     * 
     * Ingests a batch of catalog items into the dataset catalog table.
     * 
     * @param {apiIngestStreamRelevanceFashionCatalogReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionCatalogResp>>}
     */
    async ingestStreamRelevanceFashionCatalog(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String(req.params.dataset))}/stream/relevance-fashion-catalog`,
        json: req.payload,
        opts
      });
    }
    /**
     * Ingest Relevance Fashion Event Stream
     * 
     * Ingests a batch of telemetry events into the dataset event table.
     * 
     * @param {apiIngestStreamRelevanceFashionEventReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiIngestStreamRelevanceFashionEventResp>>}
     */
    async ingestStreamRelevanceFashionEvent(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/ingest/dataset/${encodeURIComponent(String(req.params.dataset))}/stream/relevance-fashion-event`,
        json: req.payload,
        opts
      });
    }
    /**
     * Get Pipeline
     * 
     * Gets a pipeline of a dataset by its id.
     * 
     * @param {apiPipeGetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeGetResp>>}
     */
    async pipeGet(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/id/${encodeURIComponent(String(req.params.id))}`,
        opts
      });
    }
    /**
     * List Pipelines
     * 
     * Lists the pipelines of a dataset, optionally filtered, with cursor pagination.
     * 
     * @param {apiPipeListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeListResp>>}
     */
    async pipeList(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/list`,
        query: req.query,
        opts
      });
    }
    /**
     * Activate Relevance Fashion Main Pipeline Scheduler
     * 
     * Activates a scheduler for the relevance fashion main pipeline on a dataset.
     * 
     * @param {apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerActivateRelevanceFashionRelevanceFashionMainResp>>}
     */
    async pipeSchedulerActivateRelevanceFashionRelevanceFashionMain(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/scheduler/activate/relevance-fashion/relevance-fashion-main`,
        opts
      });
    }
    /**
     * Deactivate Relevance Fashion Main Pipeline Scheduler
     * 
     * Deactivates a scheduler for the relevance fashion main pipeline on a dataset.
     * 
     * @param {apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerDeactivateRelevanceFashionRelevanceFashionMainResp>>}
     */
    async pipeSchedulerDeactivateRelevanceFashionRelevanceFashionMain(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/scheduler/deactivate/relevance-fashion/relevance-fashion-main`,
        opts
      });
    }
    /**
     * List Pipeline Schedulers
     * 
     * Lists all pipeline schedulers configured for a dataset.
     * 
     * @param {apiPipeSchedulerListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeSchedulerListResp>>}
     */
    async pipeSchedulerList(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/scheduler/list`,
        opts
      });
    }
    /**
     * Start Batch Ingestion Pipeline
     * 
     * Starts a batch ingestion pipeline on a dataset with the given params and returns its id.
     * 
     * @param {apiPipeStartRelevanceFashionRelevanceFashionBatchIngestReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeStartRelevanceFashionRelevanceFashionBatchIngestResp>>}
     */
    async pipeStartRelevanceFashionRelevanceFashionBatchIngest(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/start/relevance_fashion/relevance-fashion-batch-ingest`,
        json: req.payload,
        opts
      });
    }
    /**
     * Start Main Pipeline
     * 
     * Starts the main relevance fashion pipeline on a dataset and returns its id.
     * 
     * @param {apiPipeStartRelevanceFashionRelevanceFashionMainReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiPipeStartRelevanceFashionRelevanceFashionMainResp>>}
     */
    async pipeStartRelevanceFashionRelevanceFashionMain(req, opts) {
      opts = opts || {};
      opts.labels = {
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/pipe/dataset/${encodeURIComponent(String(req.params.dataset))}/start/relevance_fashion/relevance-fashion-main`,
        opts
      });
    }
    /**
     * Get Model Metadata
     * 
     * Gets the input and output tensors of a model version.
     * 
     * @param {apiTfModelMetadataReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfModelMetadataResp>>}
     */
    async tfModelMetadata(req, opts) {
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/model/metadata/${encodeURIComponent(String(req.params.model_name))}/${encodeURIComponent(String(req.params.version))}`,
        opts
      });
    }
    /**
     * Model Predict
     * 
     * Runs a prediction of a dataset model version on the inference service (tfinfer), sending the model inputs and the model partitions and returning the model outputs.
     * 
     * @param {apiTfModelPredictReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiTfModelPredictResp>>}
     */
    async tfModelPredict(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "tfinfer",
        "token_types": "dataset",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["tfinfer"] || ""}/api/model/dataset/${encodeURIComponent(String(req.params.dataset))}/${encodeURIComponent(String(req.params.model_name))}/${encodeURIComponent(String(req.params.version))}/predict`,
        json: req.payload,
        opts
      });
    }
    /**
     * Device Authorization Code Initiation
     * 
     * Initiates an RFC 8628 device authorization flow for CLI and remote headless SSH sessions.
     * 
     * @param {apiUserAuthDeviceCodeReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceCodeResp>>}
     */
    async userAuthDeviceCode(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/device/code`,
        json: req.payload,
        opts
      });
    }
    /**
     * Device Token Polling & Exchange
     * 
     * Polled by CLI clients to check status and exchange an authorized device code for active user tokens.
     * 
     * @param {apiUserAuthDeviceTokenReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthDeviceTokenResp>>}
     */
    async userAuthDeviceToken(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/device/token`,
        json: req.payload,
        opts
      });
    }
    /**
     * OAuth 2.0 PKCE Code Exchange
     * 
     * Exchanges an authorization code and PKCE code_verifier for authenticated user tokens.
     * 
     * @param {apiUserAuthExchangeReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthExchangeResp>>}
     */
    async userAuthExchange(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/exchange`,
        json: req.payload,
        opts
      });
    }
    /**
     * Google One-Tap / ID Token Sign-In
     * 
     * Authenticates a user via verified Google ID token / GIS One-Tap credentials.
     * 
     * @param {apiUserAuthGoogleReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthGoogleResp>>}
     */
    async userAuthGoogle(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/google`,
        json: req.payload,
        opts
      });
    }
    /**
     * User Logout
     * 
     * Revokes an active human user refresh token and terminates session.
     * 
     * @param {apiUserAuthLogoutReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthLogoutResp>>}
     */
    async userAuthLogout(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/logout`,
        json: req.payload,
        opts
      });
    }
    /**
     * Current User Profile
     * 
     * Retrieves current authenticated user identity profile metadata.
     * 
     * @param {apiUserAuthMeReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthMeResp>>}
     */
    async userAuthMe(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/me`,
        headers: req.headers,
        opts
      });
    }
    /**
     * Password Reset Initiation
     * 
     * Initiates an out-of-band password reset email delivery.
     * 
     * @param {apiUserAuthPasswordResetReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordResetResp>>}
     */
    async userAuthPasswordReset(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/password/reset`,
        json: req.payload,
        opts
      });
    }
    /**
     * Email/Password Sign-In
     * 
     * Authenticates a user via email and password credentials.
     * 
     * @param {apiUserAuthPasswordSigninReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSigninResp>>}
     */
    async userAuthPasswordSignin(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/signin/password`,
        json: req.payload,
        opts
      });
    }
    /**
     * Email/Password Registration
     * 
     * Registers a new user account with email and password credentials.
     * 
     * @param {apiUserAuthPasswordSignupReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthPasswordSignupResp>>}
     */
    async userAuthPasswordSignup(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/auth/signup/password`,
        json: req.payload,
        opts
      });
    }
    /**
     * Human User Session Refresh
     * 
     * Exchanges a human user refresh token for fresh access and rotated refresh tokens.
     * 
     * @param {apiUserAuthRefreshReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserAuthRefreshResp>>}
     */
    async userAuthRefresh(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/refresh-user`,
        json: req.payload,
        opts
      });
    }
    /**
     * Public Settings Discovery
     * 
     * Retrieves public operational policies and token expiration parameters.
     * 
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserConfSettingsResp>>}
     */
    async userConfSettings(opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/conf/settings.json`,
        opts
      });
    }
    /**
     * Attenuate Dataset Access Token
     * 
     * Derives an in-flight attenuated child access token with dropped privileges from an active access token.
     * 
     * @param {apiUserDatasetTokenAccessAttenuateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessAttenuateResp>>}
     */
    async userDatasetTokenAccessAttenuate(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/attenuate`,
        headers: req.headers,
        json: req.payload,
        opts
      });
    }
    /**
     * Create Dataset Access Token
     * 
     * Mints a short-lived dataset access token for an authenticated user.
     * 
     * @param {apiUserDatasetTokenAccessCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenAccessCreateResp>>}
     */
    async userDatasetTokenAccessCreate(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/dataset-access-token/${encodeURIComponent(String(req.params.dataset))}`,
        headers: req.headers,
        json: req.payload,
        opts
      });
    }
    /**
     * Refresh Dataset Access Token
     * 
     * Refreshes and attenuates a dataset access token using an Ed25519 signature assertion.
     * 
     * @param {apiUserDatasetTokenRefreshReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshResp>>}
     */
    async userDatasetTokenRefresh(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/refresh-dataset`,
        headers: req.headers,
        json: req.payload,
        opts
      });
    }
    /**
     * Provision Dataset Refresh Token
     * 
     * Provisions a long-lived machine dataset refresh token.
     * 
     * @param {apiUserDatasetTokenRefreshCreateReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshCreateResp>>}
     */
    async userDatasetTokenRefreshCreate(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/dataset-refresh-token/${encodeURIComponent(String(req.params.dataset))}`,
        headers: req.headers,
        json: req.payload,
        opts
      });
    }
    /**
     * Revoke Dataset Refresh Token
     * 
     * Instantly revokes a machine dataset refresh token by JTI.
     * 
     * @param {apiUserDatasetTokenRefreshDeleteReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshDeleteResp>>}
     */
    async userDatasetTokenRefreshDelete(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "DELETE",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/dataset-refresh-token/${encodeURIComponent(String(req.params.dataset))}/jti/${encodeURIComponent(String(req.params.jti))}`,
        headers: req.headers,
        opts
      });
    }
    /**
     * List Dataset Refresh Tokens
     * 
     * Lists all active machine refresh tokens provisioned for a dataset.
     * 
     * @param {apiUserDatasetTokenRefreshListReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserDatasetTokenRefreshListResp>>}
     */
    async userDatasetTokenRefreshList(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "GET",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/dataset-refresh-token/${encodeURIComponent(String(req.params.dataset))}`,
        headers: req.headers,
        opts
      });
    }
    /**
     * Universal Token & Signature Diagnostics
     * 
     * Auto-detects, validates, and diagnoses any credential supported by authz.Filter without state side-effects.
     * 
     * @param {apiUserTokenCheckReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiUserTokenCheckResp>>}
     */
    async userTokenCheck(req, opts) {
      opts = opts || {};
      opts.labels = {
        "servname": "userz",
        ...opts.labels || {}
      };
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["userz"] || ""}/api/userz/token/check`,
        headers: req.headers,
        json: req.payload,
        opts
      });
    }
    /**
     * Sample Fraction
     * 
     * Sample API that performs a fraction operation
     * 
     * @param {apiSampleFractionReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<import("../invoker/invoker.js").Resp<apiSampleFractionResp>>}
     */
    async sampleFraction(req, opts) {
      return this._services.invoker().invokeResult({
        method: "POST",
        url: `${this._services.config().servUrls?.["decsuite"] || ""}/api/gox/routez/sample/fraction/${encodeURIComponent(String(req.params.numerator))}/${encodeURIComponent(String(req.params.denominator))}`,
        query: req.query,
        headers: req.headers,
        json: req.payload,
        opts
      });
    }
  };
  var AuthFuncSamples = class {
    /**
     * Sample request for meV1
     * @returns {sdkFuncAuthMeReq}
     */
    meV1() {
      return { "input": { "access_token": "" } };
    }
    /**
     * Sample request for signInV1
     * @returns {sdkFuncAuthSignInReq}
     */
    signInV1() {
      return { "input": { "app": "", "email": "", "password": "" } };
    }
    /**
     * Sample request for signOutV1
     * @returns {sdkFuncAuthSignOutReq}
     */
    signOutV1() {
      return { "input": { "refresh_token": "" } };
    }
    /**
     * Sample request for signUpV1
     * @returns {sdkFuncAuthSignUpReq}
     */
    signUpV1() {
      return { "input": { "app": "", "email": "", "password": "" } };
    }
  };
  var AuthFuncs = class {
    /**
     * Constructs a AuthFuncs client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services) {
      this._services = services;
      this.samples = _wrapCallable(new AuthFuncSamples());
    }
    /**
     * Auth Me
     * 
     * Retrieves authenticated user profile metadata and identity information.
     * 
     * @param {sdkFuncAuthMeReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthMeOutput>}
     */
    async meV1(req, opts) {
      const auth = this._services.auth();
      return await auth.me();
    }
    /**
     * Auth Sign In
     * 
     * Authenticates a user with email and password via PKCE and caches credentials.
     * 
     * @param {sdkFuncAuthSignInReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthSignInOutput>}
     */
    async signInV1(req, opts) {
      const auth = this._services.auth();
      return await auth.signIn(req?.input?.email || "", req?.input?.password || "");
    }
    /**
     * Auth Sign Out
     * 
     * Revokes active user session on the server and removes stored credentials.
     * 
     * @param {sdkFuncAuthSignOutReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthSignOutOutput>}
     */
    async signOutV1(req, opts) {
      const auth = this._services.auth();
      return await auth.signOut();
    }
    /**
     * Auth Sign Up
     * 
     * Registers a new user account with email and password credentials.
     * 
     * @param {sdkFuncAuthSignUpReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthSignUpOutput>}
     */
    async signUpV1(req, opts) {
      const auth = this._services.auth();
      return await auth.signUp(req?.input?.email || "", req?.input?.password || "");
    }
  };
  var DashFuncSamples = class {
    /**
     * Sample request for queryV1
     * @returns {sdkFuncDashQueryReq}
     */
    queryV1() {
      return { "input": { "dash_name": "", "dataset": "", "params": { "key": "" } }, "partitions": { "partitions": { "key": "" }, "store_id": "" } };
    }
  };
  var DashFuncs = class {
    /**
     * Constructs a DashFuncs client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services) {
      this._services = services;
      this.samples = _wrapCallable(new DashFuncSamples());
    }
    /**
     * Dash Query
     * 
     * Executes pre-aggregated analytical SQL queries against local SQLite dashboard bundles.
     * 
     * @param {sdkFuncDashQueryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncDashQueryOutput>}
     */
    async queryV1(req, opts) {
      const dash = this._services.dash();
      return await dash.query({
        dataset: req?.input?.dataset,
        dashName: req?.input?.dash_name || "dash-query",
        partitions: {
          version: "v1",
          ...req?.partitions || {}
        },
        serviceOptions: opts
      });
    }
  };
  var InferFuncSamples = class {
    /**
     * Sample request for metadataV1
     * @returns {sdkFuncInferMetadataReq}
     */
    metadataV1() {
      return { "input": { "dataset": "", "model_name": "" }, "partitions": { "version": "" } };
    }
    /**
     * Sample request for runV1
     * @returns {sdkFuncInferRunReq}
     */
    runV1() {
      return { "input": { "dataset": "", "limit": 0, "model_name": "", "params": { "key": "" }, "session_id": "", "user_id": "" }, "partitions": { "store_id": "", "version": "" } };
    }
  };
  var InferFuncs = class {
    /**
     * Constructs a InferFuncs client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services) {
      this._services = services;
      this.samples = _wrapCallable(new InferFuncSamples());
    }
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
    async metadataV1(req, selectResults, opts) {
      const infer = this._services.infer();
      return await infer.metadata(req?.input?.model_name, req?.partitions?.version || "v1");
    }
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
    async runV1(req, selectResults, opts) {
      const infer = this._services.infer();
      const partitions = {
        version: "v1",
        ...req?.partitions || {}
      };
      const results = await infer.run({
        dataset: req.input.dataset,
        modelName: req?.input?.model_name || "infer-run",
        params: req.input,
        partitions,
        sessionId: req.input?.session_id,
        userId: req.input?.user_id,
        eventApi: "IngestzEventRelevanceFashionEvent",
        serviceOptions: opts
      });
      return results;
    }
  };
  var IngestFuncSamples = class {
    /**
     * Sample request for uploadV1
     * @returns {sdkFuncIngestUploadReq}
     */
    uploadV1() {
      return { "input": { "dataset": "", "file": "", "records": [""], "table": "" }, "partitions": { "partitions": { "key": "" } } };
    }
  };
  var IngestFuncs = class {
    /**
     * Constructs a IngestFuncs client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services) {
      this._services = services;
      this.samples = _wrapCallable(new IngestFuncSamples());
    }
    /**
     * Ingest Upload
     * 
     * Streams records or NDJSON files into the platform data lake.
     * 
     * @param {sdkFuncIngestUploadReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncIngestUploadOutput>}
     */
    async uploadV1(req, opts) {
      const ingest = this._services.ingest();
      return await ingest.upload(req?.input || {});
    }
  };
  var RelevanceFuncSamples = class {
    /**
     * Sample request for fashionDashAttachedRevenueV1
     * @returns {sdkFuncRelevanceFashionDashAttachedRevenueReq}
     */
    fashionDashAttachedRevenueV1() {
      return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
    }
    /**
     * Sample request for fashionDashCoverageV1
     * @returns {sdkFuncRelevanceFashionDashCoverageReq}
     */
    fashionDashCoverageV1() {
      return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
    }
    /**
     * Sample request for fashionDashDisplayMetricsStatusV1
     * @returns {sdkFuncRelevanceFashionDashDisplayMetricsStatusReq}
     */
    fashionDashDisplayMetricsStatusV1() {
      return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
    }
    /**
     * Sample request for fashionDashFunnelV1
     * @returns {sdkFuncRelevanceFashionDashFunnelReq}
     */
    fashionDashFunnelV1() {
      return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
    }
    /**
     * Sample request for fashionDashImpactedMetricsByShowcaseCategoryV1
     * @returns {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq}
     */
    fashionDashImpactedMetricsByShowcaseCategoryV1() {
      return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
    }
    /**
     * Sample request for fashionDashImpactedMetricsBySkuV1
     * @returns {sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq}
     */
    fashionDashImpactedMetricsBySkuV1() {
      return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
    }
    /**
     * Sample request for fashionDashListShowcaseCategoriesV1
     * @returns {sdkFuncRelevanceFashionDashListShowcaseCategoriesReq}
     */
    fashionDashListShowcaseCategoriesV1() {
      return { "input": { "dataset": "" }, "partitions": { "store_id": "" } };
    }
    /**
     * Sample request for fashionFbtV1
     * @returns {sdkFuncRelevanceFashionFbtReq}
     */
    fashionFbtV1() {
      return { "input": { "dataset": "", "session_id": "", "skus": [{ "sku_id": "" }], "user_id": "" }, "partitions": { "store_id": "" } };
    }
  };
  var RelevanceFuncs = class {
    /**
     * Constructs a RelevanceFuncs client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services) {
      this._services = services;
      this.samples = _wrapCallable(new RelevanceFuncSamples());
    }
    /**
     * Get Attached Revenue
     * 
     * Gets the revenue attached to recommendations for a store and period.
     * 
     * @param {sdkFuncRelevanceFashionDashAttachedRevenueReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashAttachedRevenueOutput>}
     */
    async fashionDashAttachedRevenueV1(req, opts) {
      const dash = this._services.dash();
      return await dash.query({
        dataset: req?.input?.dataset,
        dashName: "relevance-fashion-dash-attached-revenue",
        table: "results.relevance-fashion-store-dash",
        partitions: {
          version: "v1",
          ...req?.partitions || {}
        },
        serviceOptions: opts
      });
    }
    /**
     * Get Coverage
     * 
     * Gets the recommendation coverage of the catalog for a store and period.
     * 
     * @param {sdkFuncRelevanceFashionDashCoverageReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashCoverageOutput>}
     */
    async fashionDashCoverageV1(req, opts) {
      const dash = this._services.dash();
      return await dash.query({
        dataset: req?.input?.dataset,
        dashName: "relevance-fashion-dash-coverage",
        table: "results.relevance-fashion-store-dash",
        partitions: {
          version: "v1",
          ...req?.partitions || {}
        },
        serviceOptions: opts
      });
    }
    /**
     * Get Display Metrics Status
     * 
     * Gets recommendation metrics, revenue, session counts, and uplift status by display for a store and period.
     * 
     * @param {sdkFuncRelevanceFashionDashDisplayMetricsStatusReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput>}
     */
    async fashionDashDisplayMetricsStatusV1(req, opts) {
      const dash = this._services.dash();
      return await dash.query({
        dataset: req?.input?.dataset,
        dashName: "relevance-fashion-dash-display-metrics-status",
        table: "results.relevance-fashion-store-dash",
        partitions: {
          version: "v1",
          ...req?.partitions || {}
        },
        serviceOptions: opts
      });
    }
    /**
     * Get Funnel
     * 
     * Gets the event counts of the recommendation funnel for a store and period.
     * 
     * @param {sdkFuncRelevanceFashionDashFunnelReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashFunnelOutput>}
     */
    async fashionDashFunnelV1(req, opts) {
      const dash = this._services.dash();
      return await dash.query({
        dataset: req?.input?.dataset,
        dashName: "relevance-fashion-dash-funnel",
        table: "results.relevance-fashion-store-dash",
        partitions: {
          version: "v1",
          ...req?.partitions || {}
        },
        serviceOptions: opts
      });
    }
    /**
     * Get Metrics by Category
     * 
     * Gets the metrics impacted by recommendations by showcase category for a store and period.
     * 
     * @param {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput>}
     */
    async fashionDashImpactedMetricsByShowcaseCategoryV1(req, opts) {
      const dash = this._services.dash();
      return await dash.query({
        dataset: req?.input?.dataset,
        dashName: "relevance-fashion-dash-impacted-metrics-by-showcase-category",
        table: "results.relevance-fashion-store-dash",
        partitions: {
          version: "v1",
          ...req?.partitions || {}
        },
        serviceOptions: opts
      });
    }
    /**
     * Get Metrics by SKU
     * 
     * Gets the metrics impacted by recommendations by SKU for a store and period.
     * 
     * @param {sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput>}
     */
    async fashionDashImpactedMetricsBySkuV1(req, opts) {
      const dash = this._services.dash();
      return await dash.query({
        dataset: req?.input?.dataset,
        dashName: "relevance-fashion-dash-impacted-metrics-by-sku",
        table: "results.relevance-fashion-store-dash",
        partitions: {
          version: "v1",
          ...req?.partitions || {}
        },
        serviceOptions: opts
      });
    }
    /**
     * List Showcase Categories
     * 
     * Lists the showcase categories of a store.
     * 
     * @param {sdkFuncRelevanceFashionDashListShowcaseCategoriesReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput>}
     */
    async fashionDashListShowcaseCategoriesV1(req, opts) {
      const dash = this._services.dash();
      return await dash.query({
        dataset: req?.input?.dataset,
        dashName: "relevance-fashion-dash-list-showcase-categories",
        table: "results.relevance-fashion-store-dash",
        partitions: {
          version: "v1",
          ...req?.partitions || {}
        },
        serviceOptions: opts
      });
    }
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
    async fashionFbtV1(req, selectResults, opts) {
      const infer = this._services.infer();
      const partitions = {
        version: "v1",
        ...req?.partitions || {}
      };
      const results = await infer.run({
        dataset: req.input.dataset,
        modelName: "relevance-fashion-fbt",
        params: req.input,
        partitions,
        sessionId: req.input?.session_id,
        userId: req.input?.user_id,
        eventApi: "IngestEventRelevanceFashionEvent",
        serviceOptions: opts
      });
      return await infer.selectResults({
        dataset: req.input.dataset,
        modelName: "relevance-fashion-fbt",
        partitions,
        req,
        results,
        recId: results.rec_id,
        sessionId: req.input?.session_id,
        userId: req.input?.user_id,
        eventApi: "IngestEventRelevanceFashionEvent",
        selectResults,
        serviceOptions: opts
      });
    }
  };
  var TokensFuncSamples = class {
    /**
     * Sample request for accessV1
     * @returns {sdkFuncTokensAccessReq}
     */
    accessV1() {
      return { "input": { "skew_seconds": 0 } };
    }
    /**
     * Sample request for ingestV1
     * @returns {sdkFuncTokensIngestReq}
     */
    ingestV1() {
      return { "input": { "dataset": "" } };
    }
  };
  var TokensFuncs = class {
    /**
     * Constructs a TokensFuncs client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services) {
      this._services = services;
      this.samples = _wrapCallable(new TokensFuncSamples());
    }
    /**
     * Tokens Access
     * 
     * Retrieves a guaranteed-valid user access token string, silently refreshing if expired.
     * 
     * @param {sdkFuncTokensAccessReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncTokensAccessOutput>}
     */
    async accessV1(req, opts) {
      const tokens = this._services.tokens();
      const token = await tokens.getValidAccessToken();
      return { access_token: token };
    }
    /**
     * Tokens Ingest
     * 
     * Retrieves and caches a signed ingest token for a target dataset.
     * 
     * @param {sdkFuncTokensIngestReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncTokensIngestOutput>}
     */
    async ingestV1(req, opts) {
      const tokens = this._services.tokens();
      const token = await tokens.getValidDatasetAccessToken(req?.input?.dataset || "");
      return { ingest_token: token, dataset: req?.input?.dataset || "" };
    }
  };
  var FuncSamples = class {
    constructor() {
      this.auth = _wrapCallable(new AuthFuncSamples());
      this.dash = _wrapCallable(new DashFuncSamples());
      this.infer = _wrapCallable(new InferFuncSamples());
      this.ingest = _wrapCallable(new IngestFuncSamples());
      this.relevance = _wrapCallable(new RelevanceFuncSamples());
      this.tokens = _wrapCallable(new TokensFuncSamples());
    }
    /**
     * Sample request for authMeV1
     * @returns {sdkFuncAuthMeReq}
     */
    authMeV1() {
      return { "input": { "access_token": "" } };
    }
    /**
     * Sample request for authSignInV1
     * @returns {sdkFuncAuthSignInReq}
     */
    authSignInV1() {
      return { "input": { "app": "", "email": "", "password": "" } };
    }
    /**
     * Sample request for authSignOutV1
     * @returns {sdkFuncAuthSignOutReq}
     */
    authSignOutV1() {
      return { "input": { "refresh_token": "" } };
    }
    /**
     * Sample request for authSignUpV1
     * @returns {sdkFuncAuthSignUpReq}
     */
    authSignUpV1() {
      return { "input": { "app": "", "email": "", "password": "" } };
    }
    /**
     * Sample request for dashQueryV1
     * @returns {sdkFuncDashQueryReq}
     */
    dashQueryV1() {
      return { "input": { "dash_name": "", "dataset": "", "params": { "key": "" } }, "partitions": { "partitions": { "key": "" }, "store_id": "" } };
    }
    /**
     * Sample request for inferMetadataV1
     * @returns {sdkFuncInferMetadataReq}
     */
    inferMetadataV1() {
      return { "input": { "dataset": "", "model_name": "" }, "partitions": { "version": "" } };
    }
    /**
     * Sample request for inferRunV1
     * @returns {sdkFuncInferRunReq}
     */
    inferRunV1() {
      return { "input": { "dataset": "", "limit": 0, "model_name": "", "params": { "key": "" }, "session_id": "", "user_id": "" }, "partitions": { "store_id": "", "version": "" } };
    }
    /**
     * Sample request for ingestUploadV1
     * @returns {sdkFuncIngestUploadReq}
     */
    ingestUploadV1() {
      return { "input": { "dataset": "", "file": "", "records": [""], "table": "" }, "partitions": { "partitions": { "key": "" } } };
    }
    /**
     * Sample request for relevanceFashionDashAttachedRevenueV1
     * @returns {sdkFuncRelevanceFashionDashAttachedRevenueReq}
     */
    relevanceFashionDashAttachedRevenueV1() {
      return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
    }
    /**
     * Sample request for relevanceFashionDashCoverageV1
     * @returns {sdkFuncRelevanceFashionDashCoverageReq}
     */
    relevanceFashionDashCoverageV1() {
      return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
    }
    /**
     * Sample request for relevanceFashionDashDisplayMetricsStatusV1
     * @returns {sdkFuncRelevanceFashionDashDisplayMetricsStatusReq}
     */
    relevanceFashionDashDisplayMetricsStatusV1() {
      return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
    }
    /**
     * Sample request for relevanceFashionDashFunnelV1
     * @returns {sdkFuncRelevanceFashionDashFunnelReq}
     */
    relevanceFashionDashFunnelV1() {
      return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
    }
    /**
     * Sample request for relevanceFashionDashImpactedMetricsByShowcaseCategoryV1
     * @returns {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq}
     */
    relevanceFashionDashImpactedMetricsByShowcaseCategoryV1() {
      return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
    }
    /**
     * Sample request for relevanceFashionDashImpactedMetricsBySkuV1
     * @returns {sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq}
     */
    relevanceFashionDashImpactedMetricsBySkuV1() {
      return { "input": { "dataset": "", "params": { "max_year_month": "", "min_year_month": "" } }, "partitions": { "store_id": "" } };
    }
    /**
     * Sample request for relevanceFashionDashListShowcaseCategoriesV1
     * @returns {sdkFuncRelevanceFashionDashListShowcaseCategoriesReq}
     */
    relevanceFashionDashListShowcaseCategoriesV1() {
      return { "input": { "dataset": "" }, "partitions": { "store_id": "" } };
    }
    /**
     * Sample request for relevanceFashionFbtV1
     * @returns {sdkFuncRelevanceFashionFbtReq}
     */
    relevanceFashionFbtV1() {
      return { "input": { "dataset": "", "session_id": "", "skus": [{ "sku_id": "" }], "user_id": "" }, "partitions": { "store_id": "" } };
    }
    /**
     * Sample request for tokensAccessV1
     * @returns {sdkFuncTokensAccessReq}
     */
    tokensAccessV1() {
      return { "input": { "skew_seconds": 0 } };
    }
    /**
     * Sample request for tokensIngestV1
     * @returns {sdkFuncTokensIngestReq}
     */
    tokensIngestV1() {
      return { "input": { "dataset": "" } };
    }
  };
  var SdkFuncs = class {
    /**
     * Constructs an SdkFuncs instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services) {
      this._services = services;
      this.samples = _wrapCallable(new FuncSamples());
      this.auth = _wrapCallable(new AuthFuncs(services));
      this.dash = _wrapCallable(new DashFuncs(services));
      this.infer = _wrapCallable(new InferFuncs(services));
      this.ingest = _wrapCallable(new IngestFuncs(services));
      this.relevance = _wrapCallable(new RelevanceFuncs(services));
      this.tokens = _wrapCallable(new TokensFuncs(services));
    }
    /**
     * Auth Me
     * 
     * Retrieves authenticated user profile metadata and identity information.
     * 
     * @param {sdkFuncAuthMeReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthMeOutput>}
     */
    async authMeV1(req, opts) {
      const auth = this._services.auth();
      return await auth.me();
    }
    /**
     * Auth Sign In
     * 
     * Authenticates a user with email and password via PKCE and caches credentials.
     * 
     * @param {sdkFuncAuthSignInReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthSignInOutput>}
     */
    async authSignInV1(req, opts) {
      const auth = this._services.auth();
      return await auth.signIn(req?.input?.email || "", req?.input?.password || "");
    }
    /**
     * Auth Sign Out
     * 
     * Revokes active user session on the server and removes stored credentials.
     * 
     * @param {sdkFuncAuthSignOutReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthSignOutOutput>}
     */
    async authSignOutV1(req, opts) {
      const auth = this._services.auth();
      return await auth.signOut();
    }
    /**
     * Auth Sign Up
     * 
     * Registers a new user account with email and password credentials.
     * 
     * @param {sdkFuncAuthSignUpReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncAuthSignUpOutput>}
     */
    async authSignUpV1(req, opts) {
      const auth = this._services.auth();
      return await auth.signUp(req?.input?.email || "", req?.input?.password || "");
    }
    /**
     * Dash Query
     * 
     * Executes pre-aggregated analytical SQL queries against local SQLite dashboard bundles.
     * 
     * @param {sdkFuncDashQueryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncDashQueryOutput>}
     */
    async dashQueryV1(req, opts) {
      const dash = this._services.dash();
      return await dash.query({
        dataset: req?.input?.dataset,
        dashName: req?.input?.dash_name || "dash-query",
        partitions: {
          version: "v1",
          ...req?.partitions || {}
        },
        serviceOptions: opts
      });
    }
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
    async inferMetadataV1(req, selectResults, opts) {
      const infer = this._services.infer();
      return await infer.metadata(req?.input?.model_name, req?.partitions?.version || "v1");
    }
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
    async inferRunV1(req, selectResults, opts) {
      const infer = this._services.infer();
      const partitions = {
        version: "v1",
        ...req?.partitions || {}
      };
      const results = await infer.run({
        dataset: req.input.dataset,
        modelName: req?.input?.model_name || "infer-run",
        params: req.input,
        partitions,
        sessionId: req.input?.session_id,
        userId: req.input?.user_id,
        eventApi: "IngestzEventRelevanceFashionEvent",
        serviceOptions: opts
      });
      return results;
    }
    /**
     * Ingest Upload
     * 
     * Streams records or NDJSON files into the platform data lake.
     * 
     * @param {sdkFuncIngestUploadReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncIngestUploadOutput>}
     */
    async ingestUploadV1(req, opts) {
      const ingest = this._services.ingest();
      return await ingest.upload(req?.input || {});
    }
    /**
     * Get Attached Revenue
     * 
     * Gets the revenue attached to recommendations for a store and period.
     * 
     * @param {sdkFuncRelevanceFashionDashAttachedRevenueReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashAttachedRevenueOutput>}
     */
    async relevanceFashionDashAttachedRevenueV1(req, opts) {
      const dash = this._services.dash();
      return await dash.query({
        dataset: req?.input?.dataset,
        dashName: "relevance-fashion-dash-attached-revenue",
        table: "results.relevance-fashion-store-dash",
        partitions: {
          version: "v1",
          ...req?.partitions || {}
        },
        serviceOptions: opts
      });
    }
    /**
     * Get Coverage
     * 
     * Gets the recommendation coverage of the catalog for a store and period.
     * 
     * @param {sdkFuncRelevanceFashionDashCoverageReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashCoverageOutput>}
     */
    async relevanceFashionDashCoverageV1(req, opts) {
      const dash = this._services.dash();
      return await dash.query({
        dataset: req?.input?.dataset,
        dashName: "relevance-fashion-dash-coverage",
        table: "results.relevance-fashion-store-dash",
        partitions: {
          version: "v1",
          ...req?.partitions || {}
        },
        serviceOptions: opts
      });
    }
    /**
     * Get Display Metrics Status
     * 
     * Gets recommendation metrics, revenue, session counts, and uplift status by display for a store and period.
     * 
     * @param {sdkFuncRelevanceFashionDashDisplayMetricsStatusReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashDisplayMetricsStatusOutput>}
     */
    async relevanceFashionDashDisplayMetricsStatusV1(req, opts) {
      const dash = this._services.dash();
      return await dash.query({
        dataset: req?.input?.dataset,
        dashName: "relevance-fashion-dash-display-metrics-status",
        table: "results.relevance-fashion-store-dash",
        partitions: {
          version: "v1",
          ...req?.partitions || {}
        },
        serviceOptions: opts
      });
    }
    /**
     * Get Funnel
     * 
     * Gets the event counts of the recommendation funnel for a store and period.
     * 
     * @param {sdkFuncRelevanceFashionDashFunnelReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashFunnelOutput>}
     */
    async relevanceFashionDashFunnelV1(req, opts) {
      const dash = this._services.dash();
      return await dash.query({
        dataset: req?.input?.dataset,
        dashName: "relevance-fashion-dash-funnel",
        table: "results.relevance-fashion-store-dash",
        partitions: {
          version: "v1",
          ...req?.partitions || {}
        },
        serviceOptions: opts
      });
    }
    /**
     * Get Metrics by Category
     * 
     * Gets the metrics impacted by recommendations by showcase category for a store and period.
     * 
     * @param {sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashImpactedMetricsByShowcaseCategoryOutput>}
     */
    async relevanceFashionDashImpactedMetricsByShowcaseCategoryV1(req, opts) {
      const dash = this._services.dash();
      return await dash.query({
        dataset: req?.input?.dataset,
        dashName: "relevance-fashion-dash-impacted-metrics-by-showcase-category",
        table: "results.relevance-fashion-store-dash",
        partitions: {
          version: "v1",
          ...req?.partitions || {}
        },
        serviceOptions: opts
      });
    }
    /**
     * Get Metrics by SKU
     * 
     * Gets the metrics impacted by recommendations by SKU for a store and period.
     * 
     * @param {sdkFuncRelevanceFashionDashImpactedMetricsBySkuReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashImpactedMetricsBySkuOutput>}
     */
    async relevanceFashionDashImpactedMetricsBySkuV1(req, opts) {
      const dash = this._services.dash();
      return await dash.query({
        dataset: req?.input?.dataset,
        dashName: "relevance-fashion-dash-impacted-metrics-by-sku",
        table: "results.relevance-fashion-store-dash",
        partitions: {
          version: "v1",
          ...req?.partitions || {}
        },
        serviceOptions: opts
      });
    }
    /**
     * List Showcase Categories
     * 
     * Lists the showcase categories of a store.
     * 
     * @param {sdkFuncRelevanceFashionDashListShowcaseCategoriesReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncRelevanceFashionDashListShowcaseCategoriesOutput>}
     */
    async relevanceFashionDashListShowcaseCategoriesV1(req, opts) {
      const dash = this._services.dash();
      return await dash.query({
        dataset: req?.input?.dataset,
        dashName: "relevance-fashion-dash-list-showcase-categories",
        table: "results.relevance-fashion-store-dash",
        partitions: {
          version: "v1",
          ...req?.partitions || {}
        },
        serviceOptions: opts
      });
    }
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
    async relevanceFashionFbtV1(req, selectResults, opts) {
      const infer = this._services.infer();
      const partitions = {
        version: "v1",
        ...req?.partitions || {}
      };
      const results = await infer.run({
        dataset: req.input.dataset,
        modelName: "relevance-fashion-fbt",
        params: req.input,
        partitions,
        sessionId: req.input?.session_id,
        userId: req.input?.user_id,
        eventApi: "IngestEventRelevanceFashionEvent",
        serviceOptions: opts
      });
      return await infer.selectResults({
        dataset: req.input.dataset,
        modelName: "relevance-fashion-fbt",
        partitions,
        req,
        results,
        recId: results.rec_id,
        sessionId: req.input?.session_id,
        userId: req.input?.user_id,
        eventApi: "IngestEventRelevanceFashionEvent",
        selectResults,
        serviceOptions: opts
      });
    }
    /**
     * Tokens Access
     * 
     * Retrieves a guaranteed-valid user access token string, silently refreshing if expired.
     * 
     * @param {sdkFuncTokensAccessReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncTokensAccessOutput>}
     */
    async tokensAccessV1(req, opts) {
      const tokens = this._services.tokens();
      const token = await tokens.getValidAccessToken();
      return { access_token: token };
    }
    /**
     * Tokens Ingest
     * 
     * Retrieves and caches a signed ingest token for a target dataset.
     * 
     * @param {sdkFuncTokensIngestReq} req
     * @param {ServiceOptions} [opts]
     * @returns {Promise<sdkFuncTokensIngestOutput>}
     */
    async tokensIngestV1(req, opts) {
      const tokens = this._services.tokens();
      const token = await tokens.getValidDatasetAccessToken(req?.input?.dataset || "");
      return { ingest_token: token, dataset: req?.input?.dataset || "" };
    }
  };

  // src/main/internal/debug/debug.js
  var debugLogger = (prefix) => (...args) => {
    if (globalThis.I6_SDK_DEBUG) console.log(`${prefix}:`, ...args);
  };

  // src/main/internal/fs/fs.js
  var debug = debugLogger("fs");
  var base = "i6/fs";
  var getDirIfExists = async (parent, name) => {
    try {
      return await parent.getDirectoryHandle(name);
    } catch (e) {
      if (e.name === "NotFoundError") return null;
      throw e;
    }
  };
  var getFileIfExists = async (parent, name) => {
    try {
      return await parent.getFileHandle(name);
    } catch (e) {
      if (e.name === "NotFoundError") return null;
      throw e;
    }
  };
  var readTextIfExists = async (dir, fileName) => {
    const fileHandle = await getFileIfExists(dir, fileName);
    if (!fileHandle) return null;
    return (await fileHandle.getFile()).text();
  };
  var removeEntryIfExists = async (dir, name, opts) => {
    try {
      await dir.removeEntry(name, opts);
      return true;
    } catch (e) {
      if (e.name === "NotFoundError") return false;
      throw e;
    }
  };
  var writeFile = async (dir, fileName, data) => {
    const writable = await (await dir.getFileHandle(fileName, { create: true })).createWritable();
    await writable.write(data);
    await writable.close();
  };
  var baseDir = async () => {
    let dir = await navigator.storage.getDirectory();
    for (const segment of base.split("/")) {
      dir = await dir.getDirectoryHandle(segment);
    }
    return dir;
  };
  var baseDirIfExists = async () => {
    let dir = await navigator.storage.getDirectory();
    for (const segment of base.split("/")) {
      dir = await getDirIfExists(dir, segment);
      if (!dir) return null;
    }
    return dir;
  };
  var FS = class {
    /**
     * Removes the versions older than version.txt, and the whole file if it is left empty.
     * Without version.txt no version is removed.
     * @param {Object} opts
     * @param {string} opts.name - required
     * @returns {Promise<void>}
     */
    async cleanFile(opts) {
      if (!opts || !opts.name) throw new TypeError("fs: opts.name is required");
      const parent = await baseDirIfExists();
      if (!parent) return;
      const dir = await getDirIfExists(parent, opts.name);
      if (!dir) return;
      const versionText = await readTextIfExists(dir, "version.txt");
      const released = versionText ? "v" + versionText : null;
      for await (const [entryName, entry] of dir.entries()) {
        if (released && entry.kind === "directory" && entryName < released) {
          await removeEntryIfExists(dir, entryName, { recursive: true });
        }
      }
      for await (const _ of dir.entries()) return;
      await removeEntryIfExists(parent, opts.name);
    }
    /**
     * Cleans all files, see cleanFile.
     * @returns {Promise<void>}
     */
    async clean() {
      const parent = await baseDirIfExists();
      if (!parent) return;
      const names = [];
      for await (const [entryName, entry] of parent.entries()) {
        if (entry.kind === "directory") names.push(entryName);
      }
      for (const name of names) {
        await this.cleanFile({ name });
      }
    }
    /**
     * Resolves a version of a file.
     * @param {Object} opts
     * @param {string} opts.name - required
     * @param {string} [opts.version] - defaults to the content of version.txt
     * @returns {Promise<FileRef|null>} a new full FileRef, or null if it does not exist.
     */
    async get(opts) {
      if (!opts || !opts.name) throw new TypeError("fs: opts.name is required");
      const baseHandle = await baseDirIfExists();
      if (!baseHandle) return null;
      const dir = await getDirIfExists(baseHandle, opts.name);
      if (!dir) return null;
      const releasedVersion = await readTextIfExists(dir, "version.txt");
      const version = opts.version || releasedVersion;
      if (!version) return null;
      const versionDir = await getDirIfExists(dir, "v" + version);
      if (!versionDir) return null;
      const etag = await readTextIfExists(versionDir, "etag.txt");
      const res = {
        name: opts.name,
        version,
        etag
      };
      if (!opts.version || opts.version === releasedVersion) {
        const checkedAt = await readTextIfExists(dir, "checkedat.txt");
        if (checkedAt) res.checkedAt = checkedAt;
      }
      return res;
    }
    /**
     * Creates a new version, unless the latest version already has this etag.
     * The new version is not released.
     * @param {Object} opts
     * @param {string} opts.name - required
     * @param {string} opts.etag - required
     * @returns {Promise<FileRef>} a new full FileRef.
     */
    async create(opts) {
      if (!opts || !opts.name) throw new TypeError("fs: opts.name is required");
      if (!opts.etag) throw new TypeError("fs: opts.etag is required");
      let dir = await navigator.storage.getDirectory();
      for (const segment of [...base.split("/"), opts.name]) {
        dir = await dir.getDirectoryHandle(segment, { create: true });
      }
      let latest = null;
      for await (const [entryName, entry] of dir.entries()) {
        if (entry.kind === "directory" && entryName.startsWith("v") && (!latest || entryName > latest)) latest = entryName;
      }
      if (latest) {
        const latestDir = await getDirIfExists(dir, latest);
        if (latestDir && await readTextIfExists(latestDir, "etag.txt") === opts.etag) {
          return { name: opts.name, version: latest.substring(1), etag: opts.etag };
        }
      }
      const version = (/* @__PURE__ */ new Date()).toISOString();
      const versionDir = await dir.getDirectoryHandle("v" + version, { create: true });
      await writeFile(versionDir, "etag.txt", opts.etag);
      return { name: opts.name, version, etag: opts.etag };
    }
    /**
     * Returns the bin file path, full (with base). Does not check that it exists, see get.
     * @param {Object} opts
     * @param {string} opts.name - required
     * @param {string} opts.version - required
     * @returns {Promise<string>} e.g. "i6/fs/{name}/v{version}/blob.bin"
     */
    async resolve(opts) {
      if (!opts || !opts.name) throw new TypeError("fs: opts.name is required");
      if (!opts.version) throw new TypeError("fs: opts.version is required");
      return `${base}/${opts.name}/v${opts.version}/blob.bin`;
    }
    /**
     * Reads the content (blob.bin) of a version.
     * @param {Object} opts
     * @param {string} opts.name - required
     * @param {string} opts.version - required
     * @returns {Promise<Uint8Array>} the bytes of the file.
     * @throws {DOMException} NotFoundError if the version or its blob does not exist.
     */
    async read(opts) {
      if (!opts || !opts.name) throw new TypeError("fs: opts.name is required");
      if (!opts.version) throw new TypeError("fs: opts.version is required");
      let dir = await navigator.storage.getDirectory();
      for (const segment of [...base.split("/"), opts.name, "v" + opts.version]) {
        dir = await dir.getDirectoryHandle(segment);
      }
      const file = await (await dir.getFileHandle("blob.bin")).getFile();
      return new Uint8Array(await file.arrayBuffer());
    }
    /**
     * Makes a version the current one (version.txt), sets checkedat.txt, then cleans older versions.
     * @param {Object} opts
     * @param {string} opts.name - required
     * @param {string} opts.version - required, must exist
     * @returns {Promise<FileRef>} a new full FileRef of the released version.
     */
    async release(opts) {
      if (!opts || !opts.name) throw new TypeError("fs: opts.name is required");
      if (!opts.version) throw new TypeError("fs: opts.version is required");
      const ref = await this.get(opts);
      if (!ref) throw new Error(`fs: version ${opts.version} of ${opts.name} does not exist`);
      const dir = await (await baseDir()).getDirectoryHandle(opts.name);
      await writeFile(dir, "version.txt", opts.version);
      const checkedAt = await this.touch(opts);
      await this.cleanFile(opts);
      debug(`released ${opts.name} v${opts.version}`, { etag: ref.etag, checkedAt });
      return { ...ref, checkedAt };
    }
    /**
     * Updates checkedat.txt to now (or opts.checkedAt), marking the file as recently checked.
     * @param {Object} opts
     * @param {string} opts.name - required
     * @param {string} [opts.checkedAt] - ISO timestamp, defaults to now
     * @returns {Promise<string>} the timestamp written.
     */
    async touch(opts) {
      if (!opts || !opts.name) throw new TypeError("fs: opts.name is required");
      const parent = await baseDirIfExists();
      if (!parent) throw new Error(`fs: file ${opts.name} does not exist`);
      const dir = await getDirIfExists(parent, opts.name);
      if (!dir) throw new Error(`fs: file ${opts.name} does not exist`);
      const checkedAt = opts.checkedAt || (/* @__PURE__ */ new Date()).toISOString();
      await writeFile(dir, "checkedat.txt", checkedAt);
      debug(`touched ${opts.name}`, checkedAt);
      return checkedAt;
    }
    /**
     * Removes a version that was never released (e.g. its download failed). Does nothing if it does not exist.
     * @param {Object} opts
     * @param {string} opts.name - required
     * @param {string} opts.version - required, must not be the released one
     * @returns {Promise<void>}
     */
    async discard(opts) {
      if (!opts || !opts.name) throw new TypeError("fs: opts.name is required");
      if (!opts.version) throw new TypeError("fs: opts.version is required");
      const baseHandle = await baseDirIfExists();
      if (!baseHandle) return;
      const dir = await getDirIfExists(baseHandle, opts.name);
      if (!dir) return;
      if (await readTextIfExists(dir, "version.txt") === opts.version) {
        throw new Error(`fs: version ${opts.version} of ${opts.name} is the released one`);
      }
      await removeEntryIfExists(dir, "v" + opts.version, { recursive: true });
      debug(`discarded unreleased version ${opts.name} v${opts.version}`);
    }
  };
  var fs = new FS();

  // src/main/internal/downloader/downloader.js
  var debug2 = debugLogger("downloader");
  function httpError(message, status) {
    return Object.assign(new Error(message), { status });
  }
  var Downloader = class {
    constructor() {
      this.downloads = /* @__PURE__ */ new Map();
    }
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
    async update(opts) {
      if (!opts || !opts.name) throw new TypeError("downloader: opts.name is required");
      if (!opts.url) throw new TypeError("downloader: opts.url is required");
      const current = await fs.get({ name: opts.name });
      if (opts.minPreloadTime === void 0) {
        debug2(`${opts.name}: checking for updates (blocking)`);
        return this._startDownload(opts);
      }
      const lastChecked = current ? new Date(current.checkedAt || current.version).getTime() : 0;
      const age = current ? (Date.now() - lastChecked) / 1e3 : Infinity;
      if (!current) {
        debug2(`${opts.name}: no cached file, downloading...`);
        return this._startDownload(opts);
      }
      if (age >= opts.minPreloadTime) {
        debug2(`${opts.name}: stale file (age: ${Math.round(age)}s >= minPreloadTime: ${opts.minPreloadTime}s), starting background update`);
        this._startDownload(opts);
      } else {
        debug2(`${opts.name}: fresh file (age: ${Math.round(age)}s < minPreloadTime: ${opts.minPreloadTime}s), using cached`, current);
      }
      return current;
    }
    /**
     * Starts an in-flight download or re-uses an existing one.
     * @param {Object} opts
     * @returns {Promise<FileRef>}
     * @private
     */
    _startDownload(opts) {
      if (this.downloads.has(opts.name)) {
        debug2(`${opts.name}: reusing in-flight download promise`);
        return this.downloads.get(opts.name);
      }
      const promise = this._fetchAndUpdate(opts).finally(() => {
        this.downloads.delete(opts.name);
      });
      promise.catch((err) => {
        debug2(`${opts.name}: background update failed`, err);
      });
      this.downloads.set(opts.name, promise);
      return promise;
    }
    /**
     * @param {Object} opts
     * @param {string} opts.name
     * @param {string} opts.url
     * @returns {Promise<FileRef>}
     * @private
     */
    async _fetchAndUpdate(opts) {
      const head = await fetch(opts.url, { method: "HEAD" });
      if (!head.ok) throw httpError(`downloader: HEAD ${opts.url} failed (${head.status})`, head.status);
      const etag = head.headers.get("etag");
      if (!etag) throw new Error("downloader: no etag in HEAD response");
      const current = await fs.get({ name: opts.name });
      if (current && current.etag === etag) {
        debug2(`${opts.name}: remote etag matches released version (${etag}), touching checkedat.txt`);
        const checkedAt = await fs.touch({ name: opts.name });
        return { ...current, checkedAt };
      }
      debug2(`${opts.name}: new etag detected (${etag}), downloading from ${opts.url}`);
      const ref = await fs.create({ name: opts.name, etag });
      let success = false;
      try {
        const response = await fetch(opts.url);
        if (!response.ok) throw httpError(`downloader: GET ${opts.url} failed (${response.status})`, response.status);
        let dir = await navigator.storage.getDirectory();
        for (const segment of (await fs.resolve(ref)).split("/")) {
          dir = segment === "blob.bin" ? await dir.getFileHandle(segment, { create: true }) : await dir.getDirectoryHandle(segment);
        }
        await response.body.pipeTo(await dir.createWritable());
        success = true;
      } finally {
        if (!success) {
          debug2(`${opts.name}: download failed or aborted, discarding unreleased version`, ref.version);
          await fs.discard(ref);
        }
      }
      const released = await fs.release(ref);
      debug2(`${opts.name}: released new version`, released);
      return released;
    }
  };
  var downloader = new Downloader();

  // src/main/internal/assets/assets.js
  var debug3 = debugLogger("assets");
  function partitionsKey(partitions) {
    return Object.entries(partitions).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key, value]) => encodeURIComponent(`${key}=${value}`)).join("-");
  }
  function isPartitions(partitions) {
    return !!partitions && typeof partitions === "object" && !Array.isArray(partitions) && Object.values(partitions).every((v) => typeof v === "string");
  }
  async function downloadFile(name, url, minPreloadTime) {
    const ref = await downloader.update({ name, url, minPreloadTime });
    debug3(`${name} is ready`, ref);
    return ref;
  }

  // src/main/internal/sqlitez/sqlitez.js
  var SQLJS_VERSION = "1.14.2";
  var SQLJS_WASM_URL = `https://cdn.jsdelivr.net/npm/sql.js@${SQLJS_VERSION}/dist/`;
  var SQLITE_HEADER = "SQLite format 3\0";
  var sqlJsPromise = null;
  function loadSqlJs() {
    if (sqlJsPromise) return sqlJsPromise;
    sqlJsPromise = (async () => {
      if (typeof window !== "undefined" && typeof window.initSqlJs === "function") {
        return window.initSqlJs({ locateFile: (file) => `${SQLJS_WASM_URL}${file}` });
      }
      await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = `${SQLJS_WASM_URL}sql-wasm.js`;
        script.onload = resolve;
        script.onerror = () => reject(new Error(`could not load ${script.src}`));
        document.head.appendChild(script);
      });
      return window.initSqlJs({ locateFile: (file) => `${SQLJS_WASM_URL}${file}` });
    })();
    return sqlJsPromise;
  }
  var SqliteConn = class {
    /**
     * @param {Object} db - The sql.js Database instance.
     */
    constructor(db) {
      this.db = db;
    }
    /**
     * Closes the connection and frees its memory. Calling it more than once does nothing.
     * After `close`, every other method throws.
     * @returns {Promise<void>}
     */
    async close() {
      if (!this.db) return;
      this.db.close();
      this.db = null;
    }
    /**
     * Runs a query and returns its rows.
     * @param {Object} opts
     * @param {string} opts.query - required, the SQL; use `?` for values.
     * @param {SqliteValue[]} [opts.params] - values bound, in order, to the `?` of the query (never concatenate them).
     * @returns {Promise<SqliteRow[]>} The rows (empty array when none), each one an object by column name.
     * @throws {TypeError} If opts.query is missing.
     */
    async query(opts) {
      if (!opts || !opts.query) throw new TypeError("sqlitez: opts.query is required");
      const db = this.#alive();
      let stmt;
      try {
        stmt = db.prepare(opts.query);
        if (opts.params) {
          stmt.bind(opts.params);
        }
        const rows = [];
        while (stmt.step()) {
          rows.push(stmt.getAsObject());
        }
        return rows;
      } finally {
        if (stmt) stmt.free();
      }
    }
    /**
     * Runs a statement that returns no data (INSERT, UPDATE, CREATE, ...). Only the memory copy changes.
     * @param {Object} opts
     * @param {string} opts.query - required, the SQL; use `?` for values.
     * @param {SqliteValue[]} [opts.params] - values bound, in order, to the `?` of the query.
     * @returns {Promise<void>}
     * @throws {TypeError} If opts.query is missing.
     */
    async update(opts) {
      if (!opts || !opts.query) throw new TypeError("sqlitez: opts.query is required");
      const db = this.#alive();
      db.run(opts.query, opts.params);
    }
    /**
     * Runs a query stored in the `namedqueries` table of the sqlite (columns `name` and `query`).
     * @param {Object} opts
     * @param {string} opts.name - required, the `name` of the stored query.
     * @param {boolean} opts.ignoreIfNotExist - do not fail if named query does not exist.
     * @param {SqliteValue[]} [opts.params] - values bound, in order, to the `?` of the stored query.
     * @returns {Promise<SqliteRow[]>} The rows of the stored query, like `query`.
     * @throws {TypeError} If opts.name is missing.
     */
    async namedQuery(opts) {
      if (!opts || !opts.name) throw new TypeError("sqlitez: opts.name is required");
      let found;
      try {
        found = await this.query({ query: "SELECT query FROM namedqueries WHERE name = ?", params: [opts.name] });
      } catch (e) {
        if (opts.ignoreIfNotExist) {
          return [];
        }
        throw e;
      }
      if (found.length === 0) {
        if (opts.ignoreIfNotExist) {
          return [];
        }
        throw new Error(`sqlitez: no named query "${opts.name}"`);
      }
      return this.query({ query: String(found[0].query), params: opts.params });
    }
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
    async namedJsonQuery(opts) {
      if (!opts || !opts.name) throw new TypeError("sqlitez: opts.name is required");
      const ret = await this.namedStringQuery(opts);
      if (ret === null) return null;
      return JSON.parse(ret);
    }
    /**
     * Like `namedJsonQuery` (same JSON params bound as `?1`, `?2`, ...), but the `ret` column is returned as is,
     * without JSON.parse. Use it when the stored query returns plain text (e.g. for models); use `namedJsonQuery` when it returns JSON (e.g. for dash).
     * @param {Object} opts
     * @param {string} opts.name - required, the `name` of the stored query (see `namedQuery`).
     * @param {Array<*>} [opts.params] - JSON-serializable values, bound in order as `?1`, `?2`, ... Default: none.
     * @returns {Promise<string|null>} The `ret` of the first row as a string, or null if there is no row or `ret` is null.
     * @throws {TypeError} If opts.name is missing or opts.params is not an array.
     */
    async namedStringQuery(opts) {
      if (!opts || !opts.name) throw new TypeError("sqlitez: opts.name is required");
      if (opts.params !== void 0 && !Array.isArray(opts.params)) throw new TypeError("sqlitez: opts.params must be an array");
      const rows = await this.namedQuery({ name: opts.name, params: (opts.params ?? []).map((value) => JSON.stringify(value ?? null)) });
      if (rows.length === 0) return null;
      if (!("ret" in rows[0])) {
        throw new Error(`sqlitez: named query "${opts.name}" returned no "ret" column`);
      }
      if (rows[0].ret === null) return null;
      return String(rows[0].ret);
    }
    /**
     * @returns {Object} The sql.js database.
     */
    #alive() {
      if (!this.db) throw new Error("sqlitez: the connection is closed");
      return this.db;
    }
  };
  var Sqlitez = class {
    /**
     * Opens a sqlite file of the browser file system into memory.
     * @param {Object} opts
     * @param {string} opts.path - required, OPFS path of the file (what `fs.resolve` returns for a downloaded file).
     * @returns {Promise<SqliteConn>} The connection. The caller must `close()` it.
     * @throws {TypeError} If opts.path is missing.
     */
    async open(opts) {
      if (!opts || !opts.path) throw new TypeError("sqlitez: opts.path is required");
      const segments = opts.path.split("/");
      const fileName = segments.pop();
      let dir = await navigator.storage.getDirectory();
      for (const segment of segments) dir = await dir.getDirectoryHandle(segment);
      const file = await (await dir.getFileHandle(fileName)).getFile();
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (new TextDecoder().decode(bytes.subarray(0, 16)) !== SQLITE_HEADER) {
        throw new Error(`sqlitez: ${opts.path} is not a sqlite file`);
      }
      const SQL = await loadSqlJs();
      const ret = new SqliteConn(new SQL.Database(bytes));
      await ret.namedQuery({ name: "bootstrap", ignoreIfNotExist: true });
      return ret;
    }
  };
  var sqlitez = new Sqlitez();

  // src/main/infer/infer.js
  var FILES = { sqlite: "sqlite.bin" };
  var DEFAULT_LIMIT = 20;
  var UPDATE_INTERVAL = 5 * 60;
  var debug4 = debugLogger("infer");
  var Infer = class {
    /**
     * Constructs an Infer client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services) {
      this._services = services;
      this._preloads = /* @__PURE__ */ new Map();
    }
    /**
     * Preloads or revalidates the model assets in the background.
     * Safe to call repeatedly as warmup; deduplicates in-flight calls and skips (noop) if checked within 5 minutes.
     * @param {InferUpdateOptions} opts - Preload options.
     * @returns {Promise<FileRef>} The cached sqlite file reference.
     */
    async update(opts) {
      validateUpdate(opts);
      const cacheName = `infer-${opts.modelName}-${partitionsKey(opts.partitions)}-sqlite`;
      if (this._preloads.has(cacheName)) {
        debug4("reusing in-flight preload", { cacheName });
        return this._preloads.get(cacheName);
      }
      const cached = await fs.get({ name: cacheName });
      if (cached) {
        const lastChecked = new Date(cached.checkedAt || cached.version).getTime();
        const age = (Date.now() - lastChecked) / 1e3;
        if (age < UPDATE_INTERVAL) {
          debug4(`skipping update for ${cacheName} (checked ${Math.round(age)}s ago < ${UPDATE_INTERVAL}s)`);
          return cached;
        }
      }
      const promise = (async () => {
        const urls = await this._assetUrls(opts);
        debug4("model files located for preload", { sqlite: withoutQuery(urls.sqlite) });
        return downloadFile(cacheName, urls.sqlite, UPDATE_INTERVAL);
      })().finally(() => {
        this._preloads.delete(cacheName);
      });
      promise.catch(() => {
      });
      this._preloads.set(cacheName, promise);
      return promise;
    }
    /**
     * Runs the model in the browser and returns its recommendation result.
     * @param {InferOptions} opts - Inference options.
     * @returns {Promise<*>} The results of the model.
     */
    async run(opts) {
      validate(opts);
      if (opts.eventApi !== "none" && typeof this._services.apis()[opts.eventApi] !== "function") {
        throw new TypeError(`infer: unknown eventApi "${opts.eventApi}"`);
      }
      const startedAt = performance.now();
      const elapsed = () => `[${((performance.now() - startedAt) / 1e3).toFixed(2)}s]`;
      const { modelName, params, sessionId, userId } = opts;
      const ids = { sessionId, userId };
      const queryName = (kind) => `model-${modelName}-${kind}`;
      const cacheName = `infer-${modelName}-${partitionsKey(opts.partitions)}-sqlite`;
      const cached = await fs.get({ name: cacheName });
      let sqliteRef;
      if (cached) {
        debug4(elapsed(), "1/4 using cached model file, revalidating in background", { version: cached.version });
        this.update(opts);
        sqliteRef = cached;
      } else {
        debug4(elapsed(), "1/4 no cached model file, waiting for download");
        sqliteRef = await this.update(opts);
      }
      const conn = await sqlitez.open({ path: await fs.resolve(sqliteRef) });
      try {
        const inputs = await conn.namedStringQuery({ name: queryName("input"), params: [params] });
        if (!inputs) throw new Error(`infer: ${queryName("input")} returned no model inputs`);
        debug4(elapsed(), "2/4 input query", queryName("input"), "| bound as ?1:", params, "| returned (model inputs):", preview(inputs));
        debug4(elapsed(), "3/4 calling the model on the server", { model_name: modelName, version: opts.partitions.version, model_partitions: opts.partitions });
        const modelStartedAt = performance.now();
        const outputs = await this.callModel(inputs, opts);
        const data = outputs.parse();
        debug4(elapsed(), "3/4 model answered", { sec: +((performance.now() - modelStartedAt) / 1e3).toFixed(2), ok: outputs?.ok, status: outputs?.status, error: outputs?.error, outputs: preview(data?.outputs) });
        let modelOutputsAndLimit = [JSON.parse(data.outputs), opts.limit ?? DEFAULT_LIMIT];
        debug4(elapsed(), "4/4 output query", queryName("output"), "| bound as ?1 (model outputs) and ?2 (limit):", preview(modelOutputsAndLimit));
        const result = await conn.namedJsonQuery({ name: queryName("output"), params: modelOutputsAndLimit });
        debug4(elapsed(), "output query returned (after namedJsonQuery)", result);
        const recId = crypto.randomUUID();
        const results = { ...result, rec_id: recId };
        this.#sendRecEvent(opts, ids, recId, "recraw", results).then(
          () => debug4(elapsed(), "recraw event sent", { rec_id: recId, results: results.results?.length }),
          (err) => debug4(elapsed(), "recraw event failed", err)
        );
        const totalSec = +((performance.now() - startedAt) / 1e3).toFixed(2);
        debug4(elapsed(), "run completed", { rec_id: recId, totalSec });
        return results;
      } finally {
        await conn.close();
      }
    }
    async callModel(inputs, opts) {
      const { dataset, modelName, partitions } = opts;
      const apis = this._services.apis();
      const predictFn = typeof apis.tf === "function" ? (req, o) => apis.tf().modelPredict(req, o) : (req, o) => apis.tfzModelPredict(req, o);
      return await predictFn({
        params: {
          dataset,
          model_name: modelName,
          version: partitions.version
        },
        payload: {
          model_partitions: partitions,
          inputs
        }
      }, opts.serviceOptions);
    }
    /**
     * Asks `selectResults` which of the results are shown and sends the selected payload as the `recshow` event.
     * @param {SelectResultsOptions} opts - Select options.
     * @returns {Promise<*>} What `selectResults` returned, as is.
     */
    async selectResults(opts) {
      const selectResults = opts?.selectResults ?? defaultSelectResults;
      if (typeof selectResults !== "function") {
        throw new TypeError("infer: opts.selectResults must be a function");
      }
      const { req, results, recId, sessionId, userId, eventApi } = opts ?? {};
      if (!recId) throw new TypeError("infer: opts.recId is required");
      if (!sessionId || !userId) {
        throw new TypeError("infer: opts needs sessionId and userId");
      }
      if (!eventApi) {
        throw new TypeError("infer: opts.eventApi is required");
      }
      if (eventApi !== "none" && typeof this._services.apis()[eventApi] !== "function") {
        throw new TypeError(`infer: unknown eventApi "${eventApi}"`);
      }
      const ids = { sessionId, userId };
      const selected = await selectResults(req, results);
      if (selected === void 0 || selected === null) {
        throw new TypeError("infer: selectResults must return a value");
      }
      debug4("selectResults picked", { rec_id: recId, selected });
      this.#sendRecEvent(opts, ids, recId, "recshow", selected).then(
        () => debug4("recshow event sent", { rec_id: recId }),
        (err) => debug4("recshow event failed", err)
      );
      return selected;
    }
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
    async #sendRecEvent(opts, ids, recId, kind, payload) {
      if (opts.eventApi === "none") return;
      const apiFn = this._services.apis()[opts.eventApi];
      if (typeof apiFn !== "function") {
        throw new TypeError(`infer: unknown eventApi "${opts.eventApi}"`);
      }
      const storeId = opts.partitions?.store_id ?? opts.storeId ?? "1";
      const modelVersion = opts.partitions?.version ?? opts.modelVersion ?? "";
      await apiFn({
        params: { dataset: opts.dataset },
        payload: {
          id: crypto.randomUUID(),
          store_id: storeId,
          session_id: ids.sessionId,
          user_id: ids.userId,
          created_at: (/* @__PURE__ */ new Date()).toISOString().split(".")[0] + "Z",
          [kind]: {
            rec_id: recId,
            model_id: opts.modelName,
            model_version: modelVersion,
            payload: JSON.stringify(payload)
          }
        }
      }, opts.serviceOptions);
    }
    /**
     * Finds where the model file is: the signed URLs of the model API, unless opts has them (tests).
     * @private
     * @param {InferOptions} opts - Inference options.
     * @returns {Promise<{sqlite: string}>} Download URLs of the files.
     */
    async _assetUrls(opts) {
      if (opts.sqliteUrl) return { sqlite: opts.sqliteUrl };
      const { modelName, partitions, dataset } = opts;
      const apis = this._services.apis();
      const modelGetFn = typeof apis.dataset === "function" ? (req, o) => apis.dataset().modelGet(req, o) : (req, o) => apis.dszModelGet(req, o);
      const resp = await modelGetFn({
        params: { dataset, model_name: modelName },
        payload: { model_version: opts.partitions.version, model_partitions: partitions }
      }, opts.serviceOptions);
      const data = resp.parse();
      const byName = Object.fromEntries((data?.urls ?? []).map((file) => [file.name, file.url]));
      const missing = Object.values(FILES).find((name) => !byName[name]);
      if (missing) {
        throw new Error(`infer: the model api gave no "${missing}" file: ${resp.error?.message ?? JSON.stringify(Object.keys(byName))}`);
      }
      return { sqlite: byName[FILES.sqlite] };
    }
  };
  function withoutQuery(url) {
    return typeof url === "string" ? url.split("?")[0] : url;
  }
  function preview(value, max = 600) {
    const text = typeof value === "string" ? value : JSON.stringify(value);
    if (typeof text !== "string" || text.length <= max) return text;
    return `${text.slice(0, max)}... (${text.length} chars in total)`;
  }
  function validateUpdate(opts) {
    for (const key of ["modelName", "dataset"]) {
      if (!opts || !opts[key]) throw new TypeError(`infer: opts.${key} is required`);
    }
    if (!isPartitions(opts.partitions)) {
      throw new TypeError("infer: opts.partitions must be an object of string values");
    }
  }
  function validate(opts) {
    for (const key of ["modelName", "dataset", "sessionId", "userId", "eventApi"]) {
      if (!opts || !opts[key]) throw new TypeError(`infer: opts.${key} is required`);
    }
    if (!isPartitions(opts.partitions)) {
      throw new TypeError("infer: opts.partitions must be an object of string values");
    }
    if (opts.params === void 0) throw new TypeError("infer: opts.params is required");
    if (opts.limit !== void 0 && !(Number.isInteger(opts.limit) && opts.limit > 0)) {
      throw new TypeError("infer: opts.limit must be a positive integer");
    }
  }
  async function defaultSelectResults(req, results) {
    if (!results) return {};
    if (Array.isArray(req?.input?.skus) && Array.isArray(results?.results)) {
      const taken = new Set(req.input.skus.map((sku) => typeof sku === "string" ? sku : sku?.sku_id).filter(Boolean));
      const shown = [];
      for (const result of results.results) {
        const skus = Array.isArray(result?.skus) ? result.skus : [];
        for (const item of skus) {
          const skuId = typeof item === "string" ? item : item?.sku_id;
          if (skuId && !taken.has(skuId)) {
            taken.add(skuId);
            shown.push({ sku_id: skuId, rating: result.rating });
            break;
          }
        }
      }
      if (shown.length > 0) {
        return { results: shown };
      }
    }
    return results;
  }

  // src/main/dash/dash.js
  var SQLITE_FILE = "sqlite.bin";
  var debug5 = debugLogger("dash");
  function partitionPath(partitions) {
    if (!partitions || typeof partitions !== "object") return "";
    const keys = Object.keys(partitions).sort();
    return keys.map((k) => `${k}=${partitions[k]}`).join("/");
  }
  var Dash = class {
    /**
     * Constructs a Dash client instance.
     * @param {Services} services - The services manager instance.
     */
    constructor(services) {
      this._services = services;
    }
    /**
     * Downloads the dash sqlite (cached by etag), runs the named query `dash-${dashName}` with `params` and returns its result.
     * @param {DashOptions} opts - Dash options.
     * @returns {Promise<*>} The `ret` of the named query.
     */
    async query(opts) {
      validate2(opts);
      const url = await this._sqliteUrl(opts);
      const ref = await downloadFile(`${opts.dashName}-${partitionsKey(opts.partitions)}-sqlite`, url);
      const conn = await sqlitez.open({ path: await fs.resolve(ref) });
      try {
        const name = `${opts.dashName}`;
        const result = await conn.namedJsonQuery({ name, params: opts.params === void 0 ? [] : [opts.params] });
        debug5(`${name} returned`, result);
        return result;
      } finally {
        await conn.close();
      }
    }
    /**
     * Finds where the dash sqlite is: the signed URL of the model API (like Infer), unless opts has `sqliteUrl` (tests).
     * @private
     * @param {DashOptions} opts - Dash options.
     * @returns {Promise<string>} Download URL of the sqlite.
     */
    async _sqliteUrl(opts) {
      if (opts.sqliteUrl) return opts.sqliteUrl;
      const { dashName, partitions, dataset } = opts;
      const table = opts.table || "results.relevance-fashion-store-dash";
      const apis = await this._services.apis();
      const partStr = partitionPath(partitions);
      const path = partStr ? `i6tb://${table}/${partStr}/sqlite.bin` : `i6tb://${table}/sqlite.bin`;
      const signedUrlFn = typeof apis.dataset === "function" ? (req, opts2) => apis.dataset().signedUrl(req, opts2) : (req, opts2) => apis.dszSignedUrl(req, opts2);
      const resp = await signedUrlFn({
        params: { dataset },
        payload: {
          paths: [
            { method: "GET", path }
          ]
        }
      }, opts.serviceOptions);
      if (!resp.ok) throw new Error(`dash: the api gave no "${SQLITE_FILE}" file: ${resp.error?.message ?? "empty answer"}`);
      const payload = resp.parse();
      const url = payload?.urls?.[0]?.url;
      if (!url) throw new Error(`dash: the api gave no "${SQLITE_FILE}" file: empty answer`);
      return url;
    }
  };
  function validate2(opts) {
    for (const key of ["dashName", "dataset"]) {
      if (!opts || !opts[key]) throw new TypeError(`dash: opts.${key} is required`);
    }
    if (!isPartitions(opts.partitions)) {
      throw new TypeError("dash: opts.partitions must be an object of string values");
    }
  }

  // src/main/services/services.js
  var Services = class {
    /**
     * Constructs a Services instance.
     * @param {SdkConfig} config - Configuration object for the SDK services.
     */
    constructor(config) {
      this._dispatcher = new EventTarget();
      this._config = config;
      const origApis = this.apis.bind(this);
      const apisFn = () => origApis();
      Object.defineProperty(apisFn, "samples", {
        get: () => origApis().samples
      });
      Object.defineProperty(apisFn, "dataset", {
        get: () => origApis().dataset
      });
      Object.defineProperty(apisFn, "ingest", {
        get: () => origApis().ingest
      });
      Object.defineProperty(apisFn, "pipe", {
        get: () => origApis().pipe
      });
      Object.defineProperty(apisFn, "tf", {
        get: () => origApis().tf
      });
      Object.defineProperty(apisFn, "user", {
        get: () => origApis().user
      });
      this.apis = apisFn;
      const origFuncs = this.funcs.bind(this);
      const funcsFn = () => origFuncs();
      Object.defineProperty(funcsFn, "samples", {
        get: () => origFuncs().samples
      });
      Object.defineProperty(funcsFn, "relevance", {
        get: () => origFuncs().relevance
      });
      this.funcs = funcsFn;
    }
    /**
     * Returns the SDK configuration.
     * @returns {SdkConfig} The configuration object.
     */
    config() {
      return this._config;
    }
    /**
     * Overwrites the given keys of the SDK configuration; the other keys are kept.
     * Clients read the config on every call, so the change is seen by every client of this container at once.
     * @param {Partial<SdkConfig>} config - The keys to overwrite.
     * @returns {void}
     */
    setConfig(config) {
      this._config = { ...this._config, ...config };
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
      const ret = new Invoker(this);
      if (ret.prepare) {
        ret.prepare();
      }
      return ret;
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
      const ret = new Ingest(this);
      if (ret.prepare) {
        ret.prepare();
      }
      return ret;
    }
    /**
     * Creates and returns an Infer service instance.
     * @returns {Infer} An instance of the Infer client.
     */
    infer() {
      const ret = new Infer(this);
      if (ret.prepare) {
        ret.prepare();
      }
      return ret;
    }
    /**
     * Creates and returns a Dash service instance.
     * @returns {Dash} An instance of the Dash client.
     */
    dash() {
      const ret = new Dash(this);
      if (ret.prepare) {
        ret.prepare();
      }
      return ret;
    }
    /**
     * Creates and returns an Apis service instance.
     * @returns {Apis} An instance of the generated Apis client.
     */
    apis() {
      const ret = new Apis(this);
      if (ret.prepare) {
        ret.prepare();
      }
      return ret;
    }
    /**
    * Creates and returns a Funcs service instance.
    * @returns {SdkFuncs} An instance of the generated SdkFuncs client.
    */
    funcs() {
      const ret = new SdkFuncs(this);
      if (ret.prepare) {
        ret.prepare();
      }
      return ret;
    }
  };

  // src/main/internal/bitmapz/bitmapz.js
  function join(...values) {
    let result = 0;
    for (const v of values) {
      result |= Number(v);
    }
    return result;
  }
  function containsAll(current, ...expected) {
    const all = join(...expected);
    const cur = Number(current);
    return (cur & all) === all;
  }
  function containsAny(current, ...expected) {
    const any = join(...expected);
    const cur = Number(current);
    return (cur & any) !== 0;
  }
  function split(current) {
    if (!current) return [];
    const result = [];
    let c = BigInt(current);
    while (c > 0n) {
      const bit = c & -c;
      result.push(Number(bit));
      c &= ~bit;
    }
    return result;
  }
  function set(current, enable, ...values) {
    const mask = join(...values);
    const cur = Number(current);
    return enable ? cur | mask : cur & ~mask;
  }
  function serialize(v) {
    const u = BigInt(v);
    if (u <= 0x0Fn) {
      return new Uint8Array([Number(u)]);
    }
    let temp = u;
    let bitLen = 0;
    while (temp > 0n) {
      bitLen++;
      temp >>= 1n;
    }
    const size = Math.floor((bitLen + 7) / 8);
    const buf = new Uint8Array(1 + size);
    buf[0] = size << 4;
    for (let i = 0; i < size; i++) {
      buf[1 + i] = Number(u >> BigInt(8 * i) & 0xFFn);
    }
    return buf;
  }
  function deserialize(data) {
    if (!data || data.length === 0) {
      throw new Error("bitmapz: data is empty");
    }
    const header = data[0];
    const size = header >> 4;
    if (size > 8) {
      throw new Error(`bitmapz: invalid size ${size}: bitmask size cannot exceed 8 bytes`);
    }
    if (size === 0) {
      if (data.length !== 1) {
        throw new Error(`bitmapz: invalid data length: expected 1 byte for 4-bit value, got ${data.length}`);
      }
      return header & 15;
    }
    if ((header & 15) !== 0) {
      throw new Error(`bitmapz: invalid header 0x${header.toString(16).padStart(2, "0")}: lower 4 bits must be 0 when size > 0`);
    }
    const expectedLen = 1 + size;
    if (data.length !== expectedLen) {
      throw new Error(`bitmapz: invalid data length: expected ${expectedLen} bytes for size ${size}, got ${data.length}`);
    }
    let val = 0n;
    for (let i = 0; i < size; i++) {
      val |= BigInt(data[1 + i]) << BigInt(8 * i);
    }
    if (val <= BigInt(Number.MAX_SAFE_INTEGER)) {
      return Number(val);
    }
    return val;
  }
  var bitmapz = Object.freeze({
    join,
    containsAll,
    containsAny,
    split,
    set,
    serialize,
    deserialize
  });

  // src/main/index.js
  var DEFAULT_CONFIG = {
    app: "default",
    servUrls: {
      "decsuite": "https://decsuite.app.rs.infinity6.ai",
      "tfinfer": "https://tfinfer.app.lb.infinity6.ai",
      "userz": "https://userz.app.rs.infinity6.ai"
    }
    // servUrls: {
    //   "decsuite": "http://localhost:9021",
    //   "tfinfer": "http://localhost:9022",
    //   "userz": "http://localhost:9023"
    // },
  };
  var Sdk = class {
    /**
     * Constructs an instance of the i6 SDK.
     * @param {SdkConfig} [config] - Configuration options for the SDK.
     */
    constructor(config) {
      let cfg = config || {};
      if (cfg.urls) {
        cfg = {
          ...cfg,
          servUrls: {
            decsuite: cfg.urls.decsuite || DEFAULT_CONFIG.servUrls.decsuite,
            tfinfer: cfg.urls.tfinfer || DEFAULT_CONFIG.servUrls.tfinfer,
            userz: cfg.urls.userz || DEFAULT_CONFIG.servUrls.userz,
            ...cfg.servUrls || {}
          },
          userzUrl: cfg.urls.userz || cfg.userzUrl
        };
      }
      this._service = new Services({
        ...DEFAULT_CONFIG,
        ...cfg
      });
      const apisFn = () => this._service.apis();
      Object.defineProperty(apisFn, "samples", {
        get: () => this._service.apis().samples
      });
      Object.defineProperty(apisFn, "dataset", {
        get: () => this._service.apis().dataset
      });
      Object.defineProperty(apisFn, "ingest", {
        get: () => this._service.apis().ingest
      });
      Object.defineProperty(apisFn, "pipe", {
        get: () => this._service.apis().pipe
      });
      Object.defineProperty(apisFn, "tf", {
        get: () => this._service.apis().tf
      });
      Object.defineProperty(apisFn, "user", {
        get: () => this._service.apis().user
      });
      this.apis = apisFn;
      const funcsFn = () => this._service.funcs();
      Object.defineProperty(funcsFn, "samples", {
        get: () => this._service.funcs().samples
      });
      Object.defineProperty(funcsFn, "relevance", {
        get: () => this._service.funcs().relevance
      });
      Object.defineProperty(funcsFn, "infer", {
        get: () => this._service.funcs().infer
      });
      Object.defineProperty(funcsFn, "dash", {
        get: () => this._service.funcs().dash
      });
      Object.defineProperty(funcsFn, "ingest", {
        get: () => this._service.funcs().ingest
      });
      Object.defineProperty(funcsFn, "tokens", {
        get: () => this._service.funcs().tokens
      });
      Object.defineProperty(funcsFn, "auth", {
        get: () => this._service.funcs().auth
      });
      this.funcs = funcsFn;
      Object.defineProperty(this, "relevance", {
        get: () => this._service.funcs().relevance
      });
    }
    /**
     * Returns a copy of the configuration the SDK is running with.
     * @returns {I6SdkConfig} The current configuration.
     */
    config() {
      return { ...this._service.config() };
    }
    /**
     * Overwrites the given keys of the configuration; the other keys are kept.
     * Can be called at any time, the next call of the SDK uses the new values.
     * @param {Partial<I6SdkConfig>} config - The keys to overwrite.
     * @returns {void}
     */
    setConfig(config) {
      this._service.setConfig(config);
    }
    /**
     * Returns an Ingest service instance.
     * @returns {import("./ingest/ingest.js").Ingest} An instance of the Ingest client.
     */
    ingest() {
      return this._service.ingest();
    }
    /**
     * Returns an Infer service instance, which runs an i6 model in the browser and returns the result.
     * @returns {import("./infer/infer.js").Infer} An instance of the Infer client.
     */
    infer() {
      return this._service.infer();
    }
    /**
     * Returns a Dash service instance, which queries an i6 dash in the browser and returns the result.
     * @returns {import("./dash/dash.js").Dash} An instance of the Dash client.
     */
    dash() {
      return this._service.dash();
    }
    /**
     * Returns an Auth service instance.
     * @returns {import("./auth/auth.js").Auth} An instance of the Auth client.
     */
    auth() {
      return this._service.auth();
    }
    /**
     * Returns a Tokens service instance.
     * @returns {import("./tokens/tokens.js").Tokens} An instance of the Tokens client.
     */
    tokens() {
      return this._service.tokens();
    }
    /**
     * Returns the Apis service instance, one typed method per i6 server API.
     * Each call resolves with `{status, ok, payload?, error?}` and does not throw on an HTTP error.
     * @returns {Apis} An instance of the generated Apis client.
     */
    apis() {
      return this._service.apis();
    }
    /**
     * Returns the Funcs service instance.
     * @returns {SdkFuncs} An instance of the SdkFuncs client.
     */
    funcs() {
      return this._service.funcs();
    }
    /**
     * Warms up/preloads model assets for a dataset in the background.
     * Safe to call on page load or during SDK initialization.
     * @param {WarmupDatasetOptions} opts - Warmup options.
     * @returns {Promise<Array<import("./internal/fs/fs.js").FileRef>>} References to the preloaded model files.
     */
    async warmupDataset(opts) {
      if (!opts || !opts.dataset) throw new TypeError("i6sdk: opts.dataset is required");
      if (!Array.isArray(opts.models)) throw new TypeError("i6sdk: opts.models must be an array");
      const serviceOptions = opts.serviceOptions;
      const infer = this.infer();
      return Promise.all(
        opts.models.map(
          (m) => infer.update({
            dataset: opts.dataset,
            modelName: m.modelName,
            partitions: m.partitions,
            sqliteUrl: m.sqliteUrl,
            serviceOptions: m.serviceOptions ?? serviceOptions
          })
        )
      );
    }
    /**
     * Registers an event listener on the SDK's internal event dispatcher (an EventTarget).
     * @param {string} evt - The event type or name to listen for.
     * @param {EventListenerOrEventListenerObject|Function} fn - The callback function or event listener object invoked when the event occurs.
     * @returns {void}
     */
    bind(evt, fn) {
      this._service.bind(evt, fn);
    }
  };
  var Grants = Object.freeze({
    System: 1,
    Admin: 2,
    Write: 4,
    Read: 8,
    All: 15
  });
  window.Sdk = Sdk;
  Sdk.Resp = Resp;
  Sdk.bitmapz = bitmapz;
  Sdk.Grants = Grants;
})();
//# sourceMappingURL=i6sdkweb.js.map
