/**
 * @fileoverview Ed25519 request signing and canonicalization utilities matching sdkcorez/reqsign.
 */

import { encodeUrlSafe, decodeUrlSafeToBytes } from "../b64/b64.js";

// RFC 8410 PKCS#8 prefix for Ed25519 private keys: 30 2e 02 01 00 30 05 06 03 2b 65 70 04 22 04 20 (16 bytes)
const PKCS8_ED25519_PREFIX = new Uint8Array([
  0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04, 0x20
]);

/**
 * Imports an Ed25519 private key from Base64URL string (supports both 64-byte key and 32-byte seed, and JSON keypair).
 * @param {string} privKeyStr - Base64URL private key or JSON keypair string.
 * @returns {Promise<CryptoKey>}
 */
export async function importEd25519PrivateKey(privKeyStr) {
  let rawStr = privKeyStr;
  if (typeof privKeyStr === "string" && privKeyStr.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(privKeyStr);
      rawStr = parsed.priv_key || privKeyStr;
    } catch (_) {}
  }
  const raw = decodeUrlSafeToBytes(String(rawStr).trim());
  if (raw.length !== 32 && raw.length !== 64) {
    throw new Error(`Invalid Ed25519 private key length: expected 32 or 64 bytes, got ${raw.length}`);
  }

  const seed = raw.subarray(0, 32);
  const pkcs8 = new Uint8Array(PKCS8_ED25519_PREFIX.length + 32);
  pkcs8.set(PKCS8_ED25519_PREFIX, 0);
  pkcs8.set(seed, PKCS8_ED25519_PREFIX.length);

  return crypto.subtle.importKey(
    "pkcs8",
    pkcs8,
    { name: "Ed25519" },
    false,
    ["sign"]
  );
}

/**
 * Canonicalizes a query string or map by stripping i6sig and sorting keys lexicographically.
 * @param {string|URLSearchParams|Record<string, *>|null} query
 * @returns {string}
 */
export function canonicalizeQuery(query) {
  if (!query) return "";
  let entries = [];
  if (typeof query === "string") {
    const cleaned = query.startsWith("?") ? query.slice(1) : query;
    if (!cleaned) return "";
    const searchParams = new URLSearchParams(cleaned);
    entries = Array.from(searchParams.entries());
  } else if (query instanceof URLSearchParams) {
    entries = Array.from(query.entries());
  } else if (typeof query === "object") {
    entries = Object.entries(query).map(([k, v]) => [k, String(v)]);
  }

  const filtered = entries.filter(([k]) => k !== "i6sig");
  filtered.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  const out = new URLSearchParams();
  for (const [k, v] of filtered) {
    out.append(k, v);
  }
  return out.toString();
}

/**
 * Computes lowercase 64-char hex SHA-256 hash.
 * @param {string|Uint8Array|ArrayBuffer|null} data
 * @returns {Promise<string>}
 */
export async function sha256Hex(data) {
  const bytes = typeof data === "string"
    ? new TextEncoder().encode(data)
    : (data instanceof Uint8Array ? data : new Uint8Array(data || 0));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Constructs the canonical HTTP request byte stream for Ed25519 signing.
 * @param {string} method - HTTP method
 * @param {string} path - Request URL path
 * @param {string|URLSearchParams|Record<string, *>|null} query - Query string or object
 * @param {Uint8Array|string|null} bodyBytes - Request body
 * @param {string} accessToken - Access token string
 * @param {number} exp - Epoch seconds expiration
 * @param {string} nonceHex - 32-char hex nonce
 * @param {boolean} unsignedBody - Flag to omit body hash
 * @returns {Promise<string>}
 */
export async function buildCanonicalString(method, path, query, bodyBytes, accessToken, exp, nonceHex, unsignedBody) {
  if (/[\r\n]/.test(method) || /[\r\n]/.test(path) || (typeof query === "string" && /[\r\n]/.test(query))) {
    throw new Error("canonicalization_error: path, method, or query contains illegal newline characters");
  }

  const normMethod = (method || "").trim().toUpperCase();
  if (!normMethod) throw new Error("canonicalization_error: method cannot be empty");

  let normPath = (path || "").trim();
  if (!normPath) normPath = "/";
  else if (normPath.length > 1 && normPath.endsWith("/")) normPath = normPath.slice(0, -1);

  const canonicalQuery = canonicalizeQuery(query);

  let normBodyHash = "";
  if (!unsignedBody) {
    normBodyHash = await sha256Hex(bodyBytes || new Uint8Array(0));
  }

  let tokenHash = "";
  if (accessToken) {
    tokenHash = await sha256Hex(accessToken);
  }

  const expStr = String(exp);
  const normNonce = (nonceHex || "00000000000000000000000000000000").toLowerCase();

  return [normMethod, normPath, canonicalQuery, normBodyHash, tokenHash, expStr, normNonce].join("\n");
}

/**
 * Signs an HTTP request canonical string with an Ed25519 private key and returns the composite wire token.
 * Format: `<envelope_89B_base64url>.<accessToken>`
 * @param {string} privKeyStr - Base64URL Ed25519 private key
 * @param {string} method - HTTP method
 * @param {string} path - URL path
 * @param {string|URLSearchParams|Record<string, *>|null} query - Query string or object
 * @param {Uint8Array|string|null} bodyBytes - Body content
 * @param {string} accessToken - Bound access token
 * @param {number} exp - Expiration in epoch seconds
 * @param {Uint8Array} [nonceBytes] - 16-byte nonce
 * @param {boolean} [unsignedBody=false] - Unsigned body flag
 * @returns {Promise<{ signatureHeader: string, canonicalString: string, envelopeB64: string }>}
 */
export async function signRequest(privKeyStr, method, path, query, bodyBytes, accessToken, exp, nonceBytes, unsignedBody = false) {
  const key = await importEd25519PrivateKey(privKeyStr);
  const nonce = nonceBytes || new Uint8Array(16);
  const nonceHex = Array.from(nonce).map(b => b.toString(16).padStart(2, "0")).join("");

  const canonicalStr = await buildCanonicalString(
    method, path, query, bodyBytes, accessToken, exp, nonceHex, unsignedBody
  );

  const sigArrayBuffer = await crypto.subtle.sign("Ed25519", key, new TextEncoder().encode(canonicalStr));
  const sigBytes = new Uint8Array(sigArrayBuffer);

  // Fixed 89-byte envelope
  const buf = new Uint8Array(89);
  buf[0] = unsignedBody ? (2 | 0x80) : 2; // TypeSigEnvelope (2) | FlagUnsignedBody
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  view.setBigUint64(1, BigInt(exp), false); // BigEndian uint64
  buf.set(nonce, 9);
  buf.set(sigBytes, 25);

  const envB64 = encodeUrlSafe(buf);
  const signatureHeader = accessToken ? `${envB64}.${accessToken}` : envB64;

  return { signatureHeader, canonicalString: canonicalStr, envelopeB64: envB64 };
}
