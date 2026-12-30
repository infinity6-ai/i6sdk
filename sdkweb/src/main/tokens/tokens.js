/**
 * @fileoverview Token management client for i6 SDK.
 * Manages storage, retrieval, exchange, and silent renewal of authentication (user) and authorization (dataset) tokens.
 */

import { extractDatasetFromUrl } from "../invoker/invoker.js";
import { signRequest } from "../internal/reqsign/reqsign.js";

/**
 * @typedef {import("../services/services.js").Services} Services
 */

/**
 * User token credentials returned by the POST /api/userz/auth/exchange
 * and POST /api/userz/refresh-user endpoints, stored in localStorage under 'i6_user_user_token'.
 * @typedef {Object} UserToken
 * @property {string} user_access_token - Signed EdDSA user access token JWT.
 * @property {string} user_refresh_token - Opaque user refresh token used for session extension.
 * @property {string} user_id - Authenticated user unique identifier UUID.
 * @property {number} expires_at - Access token expiration timestamp in epoch milliseconds.
 * @property {number} [refresh_token_expires_at] - Refresh token expiration timestamp in epoch milliseconds.
 */

/**
 * Result returned by redeemCheckout containing user token credentials and the target dataset ID.
 * @typedef {UserToken & { dataset: string }} CheckoutRedeemResult
 */

/**
 * Dataset access token credentials returned by POST /api/userz/dataset/access-token
 * and cached in localStorage under 'i6_dataset_access_tokens'.
 *
 * ### Permissions and Bitmasks (`grants`):
 * The `grants` field is a compact `uint8` bitmask matching Go's `grants.Grant` package:
 * - `Grants.System` = 1 (0x01) - Platform orchestration
 * - `Grants.Admin`  = 2 (0x02) - Dataset administration, solutions, credentials
 * - `Grants.Write`  = 4 (0x04) - Ingestion, mutations, pipelines
 * - `Grants.Read`   = 8 (0x08) - Queries, inspection, exports
 * - `Grants.All`    = 15 (0x0F) - All grants combined
 *
 * #### Usage in API Requests:
 * In JSON payloads sent to or received from the API, grants are simply numbers.
 * Combine multiple permissions using native bitwise OR (`|`) or `bitmapz.join()`:
 * ```js
 * import { I6Sdk, Grants, bitmapz } from 'i6sdk';
 *
 * // Requesting Read + Write:
 * const myGrants = Grants.Read | Grants.Write; // 12
 * ```
 *
 * #### Inspecting Grants in Client Applications:
 * Use the SDK's `bitmapz` helper functions to inspect or decompose granted permissions:
 * ```js
 * // Check if a specific permission is granted:
 * if (bitmapz.containsAll(token.grants, Grants.Admin)) {
 *   // User is an admin
 * }
 *
 * // Decompose into an array of individual active bits:
 * const activeBits = bitmapz.split(token.grants); // e.g. [4, 8]
 * ```
 *
 * @typedef {Object} DatasetToken
 * @property {string} access_token - Binary packed and signed dataset access token string.
 * @property {string} dataset - Target dataset ID.
 * @property {string} [solution] - Solution domain restriction.
 * @property {number} grants - Compact uint8 grant bitmask held over dataset.
 * @property {number} expires_at - Access token expiration timestamp in epoch milliseconds.
 * @property {Record<string, string>} [labels] - Contextual metadata labels.
 */

const USER_TOKEN_KEY = "i6_user_user_token";
const DATASET_TOKENS_KEY = "i6_dataset_access_tokens";

/**
 * All permission grants bitmask (0x0F): GrantSystem(1) | GrantAdmin(2) | GrantWrite(4) | GrantRead(8).
 * Sent to server to request all permissions the user actually holds on the target dataset.
 */
const ALL_GRANTS = 15;

// Expiry follows userz (i6userz authz): a user JWT is expired only when it carries an exp in the
// past, so a JWT without exp never expires; a dataset access token always carries its exp inside
// the token. When a stored token has no expires_at, these read it from the token itself.

/** Token type in the low nibble of a dataset access token's byte 0. */
const DATASET_ACCESS_TOKEN_TYPE = 1;
/** Smallest dataset access token (version, exp, grants, solutions, dataset, key, labels, signature). */
const DATASET_ACCESS_TOKEN_MIN_LEN = 106;

/**
 * Decodes base64url text into bytes.
 * @param {string} data - Base64url text, with or without padding.
 * @returns {Uint8Array} The decoded bytes.
 */
function b64urlDecode(data) {
  const b64 = data.replace(/=+$/, "").replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4)), (c) => c.charCodeAt(0));
}

/**
 * Returns the exp claim of a JWT in epoch milliseconds.
 * @param {string} token - The token text.
 * @returns {number} The exp in epoch milliseconds, or 0 when it is not a JWT or has no exp.
 */
function jwtExpiresAtMs(token) {
  const parts = typeof token === "string" ? token.split(".") : [];
  if (parts.length !== 3) {
    return 0;
  }
  try {
    const claims = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[1])));
    const exp = Number(claims?.exp);
    if (!Number.isFinite(exp) || exp <= 0) {
      return 0;
    }
    return exp < 10_000_000_000 ? exp * 1000 : exp;
  } catch (_) {
    return 0;
  }
}

/**
 * Returns the expiration of a dataset access token in epoch milliseconds, read from the token:
 * base64url bytes, byte 0 type 1, bytes 1-4 big-endian uint32 unix seconds (i6userz
 * token/token_dataset.go). A dataset token in JWT form falls back to its exp claim.
 * @param {string} token - The dataset access token text.
 * @returns {number} The exp in epoch milliseconds, or 0 when it cannot be read.
 */
function datasetTokenExpiresAtMs(token) {
  const jwtExp = jwtExpiresAtMs(token);
  if (jwtExp > 0) {
    return jwtExp;
  }
  if (typeof token !== "string") {
    return 0;
  }
  let raw;
  try {
    raw = b64urlDecode(token);
  } catch (_) {
    return 0;
  }
  if (raw.length < DATASET_ACCESS_TOKEN_MIN_LEN || (raw[0] & 0x0f) !== DATASET_ACCESS_TOKEN_TYPE) {
    return 0;
  }
  const exp = new DataView(raw.buffer, raw.byteOffset, raw.byteLength).getUint32(1, false);
  return exp * 1000;
}

/**
 * Client for managing authentication tokens, local storage persistence, token exchanges,
 * automatic user session renewal, and dataset access token derivation.
 */
class Tokens {
  /**
   * Constructs a Tokens client instance.
   * @param {Services} services - The services manager instance.
   */
  constructor(services) {
    /**
     * @private
     * @type {Services}
     */
    this._services = services;

    /**
     * In-flight user refresh promise to prevent duplicate refresh calls during concurrent operations.
     * @private
     * @type {Promise<UserToken|null>|null}
     */
    this._refreshPromise = null;

    /**
     * In-flight dataset token request promises by dataset ID to deduplicate concurrent requests.
     * @private
     * @type {Map<string, Promise<DatasetToken|null>>}
     */
    this._datasetTokenPromises = new Map();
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
   * Without expires_at it uses the JWT exp; a JWT without exp never expires (as in userz).
   * @returns {boolean} True if the access token is missing, expired, or expiring within skewSeconds.
   */
  isAccessTokenExpired(token = this.getUserToken(), skewSeconds = 30) {
    if (!token || !token.user_access_token) {
      return true;
    }
    const expiresAt = token.expires_at > 0 ? token.expires_at : jwtExpiresAtMs(token.user_access_token);
    if (!expiresAt) {
      return false; // no expiration known: the server decides
    }
    return Date.now() >= (expiresAt - skewSeconds * 1000);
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
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        code: code,
        code_verifier: codeVerifier,
      }),
    });
    if (!resp.ok) {
      const errText = await resp.text();
      throw new Error(`Token exchange failed (${resp.status}): ${errText}`);
    }
    const data = await resp.json();

    // Clear previous dataset tokens before writing a new user session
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
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        checkout_code: checkoutCode,
      }),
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
      dataset,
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
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            refresh_token: token.user_refresh_token,
          }),
        });

        if (!resp.ok) {
          // If unauthorized, token is revoked or family reuse was detected; wipe stored session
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
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          refresh_token: refreshToken,
        }),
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

    // Access token is expired or expiring soon; refresh session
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
   * Without expires_at it reads the exp inside the token (as userz does).
   * @returns {boolean} True if the token is missing, expired, or expiring within skewSeconds.
   */
  isDatasetTokenExpired(token, skewSeconds = 30) {
    if (!token || !token.access_token) {
      return true;
    }
    const expiresAt = token.expires_at > 0 ? token.expires_at : datasetTokenExpiresAtMs(token.access_token);
    if (!expiresAt) {
      return false; // no expiration known: the server decides
    }
    return Date.now() >= (expiresAt - skewSeconds * 1000);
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
            "Authorization": `Bearer ${userAccessToken}`,
          },
          body: JSON.stringify({}),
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

  /**
   * Retrieves the stored dataset refresh token (Ed25519 private key) for the dataset.
   * @param {string} dataset - Target dataset ID.
   * @returns {string|null} Base64URL private key or null.
   */
  getDatasetRefreshToken(dataset) {
    if (!dataset) return null;
    const storage = this._getStorage();
    return storage ? storage.getItem("i6_rf:" + dataset) : null;
  }

  /**
   * Stores a machine robot Ed25519 refresh key for a dataset.
   * @param {string} dataset - Target dataset ID.
   * @param {string|{priv_key?: string}} key - Private key string or object.
   * @returns {void}
   */
  setDatasetRefreshToken(dataset, key) {
    if (!dataset) return;
    const storage = this._getStorage();
    if (!storage) return;
    const raw = typeof key === "object" ? (key.priv_key || JSON.stringify(key)) : String(key);
    storage.setItem("i6_rf:" + dataset, raw);
  }

  /**
   * Removes the stored dataset refresh token for the dataset.
   * @param {string} dataset - Target dataset ID.
   * @returns {void}
   */
  removeDatasetRefreshToken(dataset) {
    if (!dataset) return;
    const storage = this._getStorage();
    if (!storage) return;
    storage.removeItem("i6_rf:" + dataset);
  }

  /**
   * Generates a pre-signed URL with ?i6sig=... using active dataset credentials.
   * By default, uses time-windowed mode (16 zero bytes nonce) and unsigned body,
   * allowing the resulting URL to be used for both GET and HEAD requests.
   * @param {string} method - HTTP method ("GET", "HEAD", etc.)
   * @param {string} pathOrUrl - Request path or URL
   * @param {string|URLSearchParams|Record<string, *>|null} [query=null] - Optional query parameters
   * @param {{ dataset?: string, ttlSeconds?: number }} [options={}] - Optional signing options
   * @returns {Promise<string>} Pre-signed URL string with ?i6sig=
   */
  async signUrl(method, pathOrUrl, query = null, options = {}) {
    const dummyBase = "https://i6.local";
    const parsed = new URL(pathOrUrl, dummyBase);
    const targetDs = options.dataset || extractDatasetFromUrl(parsed.pathname);
    if (!targetDs) {
      throw new Error(`Dataset identifier could not be inferred from path '${parsed.pathname}'; specify options.dataset explicitly`);
    }

    const accessToken = await this.getValidDatasetAccessToken(targetDs);
    if (!accessToken) {
      throw new Error(`No valid dataset access token found for dataset '${targetDs}'`);
    }

    const rfKey = this.getDatasetRefreshToken(targetDs);
    if (!rfKey) {
      throw new Error(`No refresh token (Ed25519 private key) found for dataset '${targetDs}' to sign requests`);
    }

    const searchParams = new URLSearchParams(parsed.search);
    if (query) {
      if (typeof query === "string") {
        new URLSearchParams(query.startsWith("?") ? query.slice(1) : query).forEach((v, k) => searchParams.append(k, v));
      } else if (query instanceof URLSearchParams) {
        query.forEach((v, k) => searchParams.append(k, v));
      } else if (typeof query === "object") {
        Object.entries(query).forEach(([k, v]) => searchParams.append(k, String(v)));
      }
    }

    const normMethod = (method || "GET").trim().toUpperCase();
    const ttlSeconds = options.ttlSeconds && options.ttlSeconds > 0 ? options.ttlSeconds : 300;
    const exp = Math.floor(Date.now() / 1000) + ttlSeconds;

    const { signatureHeader } = await signRequest(
      rfKey,
      normMethod,
      parsed.pathname,
      searchParams,
      null,
      accessToken,
      exp,
      new Uint8Array(16),
      true
    );

    searchParams.set("i6sig", signatureHeader);

    if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) {
      return `${parsed.origin}${parsed.pathname}?${searchParams.toString()}${parsed.hash}`;
    }
    return `${parsed.pathname}?${searchParams.toString()}${parsed.hash}`;
  }

  /**
   * Signs an HTTP request and returns headers map containing {'X-I6-Signature': '<signature>'}.
   * Enforces body SHA-256 validation by default for mutating requests (POST, PUT, DELETE).
   * @param {string} method - HTTP method ("POST", "PUT", "DELETE", etc.)
   * @param {string} pathOrUrl - Request path or URL
   * @param {Uint8Array|string|null} [bodyBytes=null] - Request body
   * @param {string|URLSearchParams|Record<string, *>|null} [query=null] - Query parameters
   * @param {{ dataset?: string, ttlSeconds?: number, unsignedBody?: boolean }} [options={}] - Options
   * @returns {Promise<Record<string, string>>} Headers map with X-I6-Signature
   */
  async signRequest(method, pathOrUrl, bodyBytes = null, query = null, options = {}) {
    const dummyBase = "https://i6.local";
    const parsed = new URL(pathOrUrl, dummyBase);
    const targetDs = options.dataset || extractDatasetFromUrl(parsed.pathname);
    if (!targetDs) {
      throw new Error(`Dataset identifier could not be inferred from path '${parsed.pathname}'; specify options.dataset explicitly`);
    }

    const accessToken = await this.getValidDatasetAccessToken(targetDs);
    if (!accessToken) {
      throw new Error(`No valid dataset access token found for dataset '${targetDs}'`);
    }

    const rfKey = this.getDatasetRefreshToken(targetDs);
    if (!rfKey) {
      throw new Error(`No refresh token (Ed25519 private key) found for dataset '${targetDs}' to sign requests`);
    }

    const searchParams = new URLSearchParams(parsed.search);
    if (query) {
      if (typeof query === "string") {
        new URLSearchParams(query.startsWith("?") ? query.slice(1) : query).forEach((v, k) => searchParams.append(k, v));
      } else if (query instanceof URLSearchParams) {
        query.forEach((v, k) => searchParams.append(k, v));
      } else if (typeof query === "object") {
        Object.entries(query).forEach(([k, v]) => searchParams.append(k, String(v)));
      }
    }

    const normMethod = (method || "").trim().toUpperCase();
    if (!normMethod) {
      throw new Error("Method cannot be empty");
    }

    const isUnsigned = typeof options.unsignedBody === "boolean"
      ? options.unsignedBody
      : (normMethod === "GET" || normMethod === "HEAD");

    const nonce = new Uint8Array(16);
    if (normMethod !== "GET" && normMethod !== "HEAD") {
      crypto.getRandomValues(nonce);
    }

    const ttlSeconds = options.ttlSeconds && options.ttlSeconds > 0 ? options.ttlSeconds : 300;
    const exp = Math.floor(Date.now() / 1000) + ttlSeconds;

    const { signatureHeader } = await signRequest(
      rfKey,
      normMethod,
      parsed.pathname,
      searchParams,
      bodyBytes,
      accessToken,
      exp,
      nonce,
      isUnsigned
    );

    return {
      "X-I6-Signature": signatureHeader,
    };
  }
}

export { Tokens, jwtExpiresAtMs, datasetTokenExpiresAtMs };
