# Inference Architecture Issues & Runtime Technical Report

This document records the runtime issues, root causes, and architectural resolutions identified and verified during the v2 inference telemetry and client pipeline transition across Go, Python, and Web SDKs.

---

## 1. Executive Summary

The inference pipeline transitioned from a v1 polymorphic event log architecture (where models emitted split `infer_pre_select` and `infer_post_select` events to model-specific streaming APIs) to a unified v2 architecture:
* **Dedicated Lake Tables**: Every ML model has a dedicated lake table named `{model_id}-infer-event` (e.g. `relevance-fashion-infer-event-fbt`).
* **5-Node Pipeline Schema**: Standardized on `Input` (dataset), `Partitions` (lake partitions), `Params` (runtime inference payload), `PreSelect` (scored model candidates), and `PostSelect` (selected and enriched items).
* **Universal Single-Event Streaming**: Telemetry is emitted as a single, unified record via standard `POST /api/ingest/dataset/{dataset}/stream/{event_table}`.
* **Generic CLI & SDKs**: Removed model-specific hardcoded fields (`user_id`, `session_id`, `skus`, `version`, `limit`) from generic CLI and SDK layers.

During live sandbox verification with real credentials, several cross-platform runtime edge cases were uncovered and resolved.

---

## 2. Issues Discovered and Resolved

### 2.1 Python Host SQLite Version Incompatibility (`sqlitez.py`)
* **Symptom:** `sqlite3.OperationalError: near ">>": syntax error` followed by `sqlite3.OperationalError: RIGHT and FULL OUTER JOINs are not currently supported`.
* **Root Cause:**
  * Python's standard `sqlite3` module links against the host operating system's SQLite shared library (`libsqlite3.so`).
  * Modern Linux distributions (such as Ubuntu 22.04 LTS) ship SQLite `3.37.2`.
  * The SQLite JSON extraction operators (`->` and `->>`) were introduced in SQLite `3.38.0`.
  * SQLite `RIGHT JOIN` and `FULL OUTER JOIN` syntax was introduced in SQLite `3.39.0`.
  * The cached SQLite bundle feature generation queries (e.g. `{model_id}-input`) use `->>` to unpack JSON parameters and `RIGHT JOIN` to pad input SKUs.
* **Resolution:**
  Added a transparent backward-compatibility query rewrite in `sdkpy/src/i6sdkpy/internal/sqlitez.py`:
  ```python
  if sqlite3.sqlite_version_info < (3, 38):
      query = re.sub(r"(\b\w+(?:\.\w+)?\b)\s*->>\s*('[^']+')", r"json_extract(\1, \2)", query)
      query = re.sub(r"(\b\w+(?:\.\w+)?\b)\s*->\s*('[^']+')", r"json_extract(\1, \2)", query)
  if sqlite3.sqlite_version_info < (3, 39):
      query = re.sub(
          r"FROM\s+(\w+(?:\s+AS\s+\w+)?)\s+RIGHT\s+JOIN\s+(\w+(?:\s+AS\s+\w+)?)\s+ON\s+([^;\n]+)",
          r"FROM \2 LEFT JOIN \1 ON \3",
          query,
          flags=re.IGNORECASE,
      )
  ```
  This enables `sdkpy` to run inference models locally on any machine with SQLite 3.37+ without requiring external C extension recompilation.

---

### 2.2 Python Server Prediction Gzip Requirement (`invoker.py`)
* **Symptom:** `I6ApiError: Model prediction API failed: {"code":400,"name":"client must accept gzip","cause":"must accept gzip"}` (HTTP 400).
* **Root Cause:**
  The TensorFlow prediction server (`apitfz` / `tfinfer.sandbox.lb.infinity6.ai`) strictly enforces that clients send `Accept-Encoding: gzip` for tensor payloads to conserve network bandwidth. `sdkpy`'s `urllib` invoker was not passing this header or decompressing compressed responses.
* **Resolution:**
  Updated `sdkpy/src/i6sdkpy/invoker.py` to:
  1. Default request headers with `"Accept-Encoding": "gzip"`.
  2. Inspect response `content-encoding == "gzip"` and decompress using `gzip.decompress(...)`.

---

### 2.3 Brittle Dataset URL Path Parsing (`invoker.py` & `invoker.js`)
* **Symptom:** Requests to dataset APIs (like `POST /api/dataset/{dataset}/model/get`) returned `HTTP 403 Forbidden` because no dataset access token was attached to the request.
* **Root Cause:**
  Both `sdkpy` and `sdkweb` had hardcoded index logic assuming `parts[2] == "dataset"`:
  ```javascript
  // Buggy code:
  if (parts[2] !== 'dataset') return ret;
  const dataset = parts[3];
  ```
  For paths like `/api/ingest/dataset/{dataset}/stream/...`, `parts[2]` was `"dataset"`. However, for dataset-direct APIs like `/api/dataset/{dataset}/model/get`, `parts[1]` is `"dataset"` and `parts[2]` is the dataset name. Consequently, the token resolver silently returned without attaching the bearer token.
* **Resolution:**
  * **JavaScript (`sdkweb/src/main/invoker/invoker.js`)**:
    ```javascript
    const parts = url.pathname.split('/').filter(Boolean);
    const dsIdx = parts.indexOf('dataset');
    if (dsIdx !== -1 && parts[dsIdx + 1]) {
        ret.token = await this._services.tokens().getValidDatasetAccessToken(parts[dsIdx + 1]);
    }
    ```
  * **Python (`sdkpy/src/i6sdkpy/invoker.py`)**:
    ```python
    def extract_dataset_from_url(url_str: str) -> Optional[str]:
        parsed = urllib.parse.urlparse(url_str)
        parts = [p for p in parsed.path.split("/") if p]
        if "dataset" in parts:
            idx = parts.index("dataset")
            if idx + 1 < len(parts) and parts[idx + 1]:
                return parts[idx + 1]
        return None
    ```

---

### 2.4 Web SDK Preset Configuration Key Discrepancy (`services.js`)
* **Symptom:** Calling `new Sdk(sandboxConfig())` resulted in relative API URLs (e.g. `/api/ds/...`) rather than fully qualified endpoint URLs (`https://decsuite.sandbox.rs.infinity6.ai/api/...`).
* **Root Cause:**
  The generated preset configurations (`sandboxConfig()`, `stagingConfig()`, `defaultConfig()`) return `{ urls: { decsuite: ..., tfinfer: ..., userz: ... } }`. However, `invoker.js` and `modelGet.js` expected `config.servUrls`.
* **Resolution:**
  Updated `sdkweb/src/main/services/services.js` to normalize both keys:
  ```javascript
  this._config = {
      ...config,
      servUrls: config?.servUrls || config?.urls || {},
  };
  ```

---

### 2.5 Web SDK Static Token Expiration Check (`tokens.js`)
* **Symptom:** Manually setting a dataset token via `sdk.tokens().setDatasetToken("dectest", tokenString)` failed authorization.
* **Root Cause:**
  `isDatasetTokenExpired(token)` expected an object with `{ access_token, expires_at }`. When passed a static token string, `typeof token.expires_at !== "number"` evaluated to `true`, treating the token as perpetually expired.
* **Resolution:**
  Updated `sdkweb/src/main/tokens/tokens.js`:
  ```javascript
  isDatasetTokenExpired(token, skewSeconds = 30) {
      if (typeof token === "string" && token.length > 0) {
          return false;
      }
      if (!token || !token.access_token || typeof token.expires_at !== "number") {
          return true;
      }
      return Date.now() >= (token.expires_at - skewSeconds * 1000);
  }
  ```

---

### 2.6 Web SDK Cloud Storage Presigned URL Downloads (`downloader.js`)
* **Symptom:** `TypeError: Failed to fetch` during model bundle download in browser environments.
* **Root Cause:**
  Cloud storage signed URLs (GCS / S3) returned by model signed-URL endpoints are generated specifically for `GET`. `Downloader._fetchAndUpdate` was issuing an initial `HEAD` request to inspect the `ETag`. GCS rejects `HEAD` requests on `GET`-signed URLs with `403 SignatureDoesNotMatch`.
* **Resolution:**
  Updated `sdkweb/src/main/internal/downloader/downloader.js` to wrap `HEAD` in a `try/catch` block and fall back to `GET` with an `If-None-Match` header. If `HEAD` fails, `GET` downloads the body directly, extracts the `ETag` from the response, and streams the binary blob into the storage system.

---

### 2.7 Web SDK `eventApi` Truthiness Guard in v2 (`infer.js`)
* **Symptom:** `TypeError: infer: unknown eventApi "undefined"` when executing models using the new v2 `eventTable` contract.
* **Root Cause:**
  In `sdkweb/src/main/infer/infer.js`, the check `opts.eventApi !== "none"` was executed without verifying if `opts.eventApi` was truthy. In v2, `opts.eventApi` is `undefined`, so `apis[undefined]` triggered the unknown API exception.
* **Resolution:**
  Added explicit truthiness guards:
  ```javascript
  if (opts.eventApi && opts.eventApi !== "none" && typeof this._services.apis()[opts.eventApi] !== "function") {
      throw new TypeError(`infer: unknown eventApi "${opts.eventApi}"`);
  }
  ```

---

### 2.8 OpenDB Database Descriptor Leaks (`infer_client.go`)
* **Symptom:** Potential file descriptor leaks during repeated inference executions.
* **Root Cause:**
  `c.dbProvider.OpenDB(ctx, dataset, spec.ModelId, partitions)` opened a SQLite connection pool handle without an immediate `defer db.Close()`.
* **Resolution:**
  Added `defer db.Close()` immediately following error verification across all `OpenDB` call sites in `sdkgo/infer/infer_client.go`.

---

## 3. Verification Matrix

| Component | Test Method | Status | Notes |
|---|---|---|---|
| **`i6cli`** | Live Sandbox CLI | **PASS** | Verified end-to-end recommendation prediction and lake table telemetry ingestion using `--params-json`. |
| **`sdkpy`** | Live Sandbox Python | **PASS** | Verified end-to-end recommendation prediction and lake table telemetry ingestion using `SqliteTokenStorage`. |
| **`sdkweb`** | Live Headless Chrome | **PASS** | Verified WASM SQLite execution, remote `apitfz` scoring, and lake table telemetry streaming in browser. |
| **Monorepo** | `./build.sh -S '/^tidy:.*/' test-unit` | **PASS** | All 14 components compile, validate, and pass unit tests cleanly. |

---

## 4. Conclusion

The v2 inference telemetry and client pipeline is fully unified, resilient to host library differences (SQLite versions, signed URL restrictions, compression requirements), and consistently implemented across Go, Python, and Web SDKs.
