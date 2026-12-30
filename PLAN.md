# Unified Global Transport & Fetcher Architecture Plan (`PLAN.md`)

This document defines the architectural specification, technical rationale, and phased implementation steps for unifying the **Global Fetcher / HTTP Transport** pipeline across all SDKs (**Go**, **Python**, and **Web**).

---

## 1. Executive Summary & Problem Statement

### The Vision: One Outbound Pipeline
In all Infinity6 SDKs, network requests fall into three categories:
1. **Platform REST APIs:** JSON calls to `userz`, `decsuite`, `tfinfer`.
2. **Platform Asset Streams:** Direct binary downloads from platform microservices, such as SQLite state cache snapshots (`/api/statecache/dataset/.../sqlite`).
3. **External Cloud Storage Blobs:** Large binary transfers using presigned URLs directly to/from AWS S3 or Google Cloud Storage (e.g. `dash` SQLite tables, ML model weights, lake `ingest` parallel stream PUTs).

Callers should configure transport **once** at client initialization (e.g., custom proxy, TLS credentials, serverless fetch adapter, or in-memory mock for tests). Every outbound byte—APIs, statecache downloads, model downloads, and cloud storage uploads—must flow through that configured transport.

### Current Gaps Across SDKs

| SDK | Current State | The Disconnection / Issue |
| :--- | :--- | :--- |
| **`sdkgo`** | `client.WithHttpClient(c)` and `WithHttpOptions(opts)` configure `httpzclient`. | `client.go` hardcodes `dl, dlErr = downloader.NewDownloader(fs, nil)`. The configured HTTP client is discarded in `downloader`, falling back to `http.DefaultClient`. Furthermore, `downloader` uses raw `*http.Client` rather than `*httpzclient.Client`, breaking middleware filters. |
| **`sdkpy`** | `SdkConfig(fetcher=...)` defines a custom fetcher protocol. | `Downloader` does not hold `fetcher` by default. Only `statecache` manually extracted `fetcher`; `dash` and `infer` bypassed it and used raw `urllib`. |
| **`sdkweb`** | `SdkConfig.fetcher` documents proxy and pre-sign interception. | `downloader` is an isolated module. `dash.js` and `infer.js` call `downloadFile` without passing `fetcher`, bypassing the global configuration. |

---

## 2. Core Architectural Decisions

### Decision 1: Downloader Must Own the Transport Instance
Instead of passing `fetcher` / `httpClient` as an optional parameter on every call to `update()`, `Downloader` must be instantiated with the client's configured transport:
- **Go (`sdkgo`):** `downloader.NewDownloader(fs, httpzClient)` receives an `*httpzclient.Client`. This aligns `downloader` with all other `sdkgo` services (`decsuiteClient`, `tfinferClient`, `userzClient`, `ingest.Client`), allowing request filters/middleware to intercept downloads.
- **Python (`sdkpy`):** `Downloader(fs, fetcher=self._config.fetcher)` stores `self._fetcher` on initialization.
- **Web (`sdkweb`):** `downloader` uses `opts.fetcher ?? this._services.config()?.fetcher ?? fetch`.

### Decision 2: `sdkspecz.SdkConfig` (Data) vs. `client.Option` (Runtime Transport)
- **`sdkspecz.SdkConfig`:** Must remain a serializable schema (JSON/YAML) representing endpoint URLs, cache directories, and static tokens across languages. It cannot contain non-serializable Go struct pointers or channels like `*httpzclient.Client`.
- **`sdkgo/client.Option`:** Go runtime transport options (`client.WithHttpzClient`, `client.WithHttpClient`, `client.WithHttpOptions`) supply runtime transport instances and filters idiomatically at `client.New(...)` initialization time.

### Decision 3: Smart Header Injection (The GCS/S3 Presigned Conflict Rule)
Cloud storage providers (AWS S3 and Google Cloud Storage) return `HTTP 400 Bad Request` or `InvalidArgument` if a request has **both** query-string signature parameters (`X-Goog-Signature`, `X-Amz-Signature`) and an `Authorization: Bearer <token>` header.

**The Rule:**
- **Platform Microservice Endpoints** (`decsuite`, `userz`, `tfinfer`, `/api/statecache/...`):
  Inject authentication headers (`Authorization: Bearer <token>` or `X-I6-Signature`).
- **Cloud Storage Presigned URLs** (`storage.googleapis.com`, `s3.amazonaws.com`, or URLs containing `Signature` / `X-Amz-` / `X-Goog-`):
  **Never** inject `Authorization` headers. Allow the presigned query parameters to handle authentication.

---

## 3. Phased Implementation Steps

### Phase 1: Go SDK (`sdkgo`)

#### Step 1.1: Refactor `Downloader` to use `*httpzclient.Client`
- **File:** `sdkgo/downloader/downloader.go`
- **Action:**
  - Update `Downloader` struct to hold `client *httpzclient.Client` instead of raw `httpClient *http.Client`.
  - Update `NewDownloader(fs *Fs, client *httpzclient.Client) (*Downloader, error)`. If `client == nil`, default to `httpzclient.New(context.Background(), httpzclient.Options{})`.
  - Refactor `fetchAndUpdate` to issue requests via `d.client.Do(ctx, req)` using `httpzrequest.New(http.MethodGet, rawUrl)`.
  - This immediately unlocks `httpzclient.Filter` (middleware) capabilities for all file and SQLite bundle downloads.

#### Step 1.2: Thread Configured `httpzclient.Client` in `client.go`
- **File:** `sdkgo/client/client.go` & `sdkgo/client/client_options.go`
- **Action:**
  - Add `WithHttpzClient(client *httpzclient.Client) Option` to allow passing a preconfigured `httpzclient.Client`.
  - In `client.go`, construct `dlClient := httpzclient.New(ctx, optState.httpOptions)` and pass it into `downloader.NewDownloader(fs, dlClient)`.
  - Ensure all HTTP settings configured via `WithHttpClient`, `WithHttpOptions`, or `WithHttpzClient` flow directly into `downloader`.

#### Step 1.3: Clean Up Statecache Download Routing
- **File:** `sdkgo/statecache/statecache.go`
- **Action:**
  - Continue injecting `Authorization: Bearer <token>` header for platform `/api/statecache/.../sqlite` endpoint requests.
  - Headers are cleanly forwarded through `downloader.Update`, which passes them through `httpzrequest.Headers`.

#### Step 1.4: Unit Tests for `sdkgo` Transport Wiring
- **File:** `sdkgo/downloader/downloader_unit_test.go` & `sdkgo/client/client_unit_test.go`
- **Action:**
  - Update `downloader_unit_test.go` for the new `*httpzclient.Client` signature.
  - Add explicit scenario sub-test `TestUnitClientDownloaderHttpzTransport` verifying that custom `httpzclient.Filter` and custom transports intercept `dash`, `infer`, and `statecache` downloads.

---

### Phase 2: Python SDK (`sdkpy`)

#### Step 2.1: Initialize `Downloader` with Default `Fetcher`
- **File:** `sdkpy/src/i6sdkpy/internal/downloader.py` & `sdkpy/src/i6sdkpy/services.py`
- **Action:**
  - Update `Downloader.__init__` to accept `fetcher: Optional[Fetcher] = None` and store `self._fetcher`.
  - In `Downloader._fetch_and_update`, fallback to `self._fetcher` if per-call `fetcher` is not provided.
  - In `services._downloader()`, pass `self._config.fetcher` when instantiating `Downloader`.

#### Step 2.2: Unify `dash` and `infer` Asset Downloads
- **File:** `sdkpy/src/i6sdkpy/dash/dash.py` & `sdkpy/src/i6sdkpy/infer/infer.py`
- **Action:**
  - Remove redundant per-call fetcher lookups; calling `self._downloader.update(...)` now automatically inherits the global `fetcher`.
  - Ensure `infer.py`'s model SQLite update and `dash.py`'s table SQLite update route through `self._downloader`.

#### Step 2.3: GCS/S3 Smart Interceptor Guidelines in `Fetcher`
- **File:** `sdkpy/src/i6sdkpy/config.py`
- **Action:**
  - Add docstring documentation and helper guidelines on how a custom `fetcher` should skip injecting `Authorization` headers when the target URL matches cloud storage signatures (`X-Goog-` or `X-Amz-`).

#### Step 2.4: Unit Tests for `sdkpy`
- **File:** `sdkpy/tests/test_infer.py`, `sdkpy/tests/test_dash.py`, `sdkpy/tests/test_statecache.py`
- **Action:**
  - Add unit tests verifying that initializing `Sdk(SdkConfig(fetcher=mock_fetcher))` intercepts all calls from `dash.query`, `infer.run`, and `statecache.open`.

---

### Phase 3: Web SDK (`sdkweb`)

#### Step 3.1: Pass Global Fetcher to Downloader Singleton
- **File:** `sdkweb/src/main/services/services.js` & `sdkweb/src/main/internal/downloader/downloader.js`
- **Action:**
  - Allow `Downloader` to reference a default fetcher function (or pass `this._config.fetcher` through `Services`).
  - In `_fetchAndUpdate`, default `fetchFn` to `opts.fetcher ?? this._config?.fetcher ?? fetch`.

#### Step 3.2: Connect `dash` and `infer` in `sdkweb`
- **File:** `sdkweb/src/main/internal/assets/assets.js`
- **Action:**
  - Update `downloadFile(...)` to pull `fetcher` from the active services config if not explicitly supplied.
  - Ensures `dash.js` and `infer.js` automatically use the global `fetcher`.

#### Step 3.3: Unit Tests for `sdkweb`
- **File:** `sdkweb/src/test/dash-test.js`, `sdkweb/src/test/apis-test.js`
- **Action:**
  - Verify that setting `fetcher` in `SdkConfig` intercepts all SQLite bundle downloads without requiring per-call service options.

---

### Phase 4: Verification & Monorepo Validation

#### Step 4.1: Cross-Component Build & Lint
```bash
./build.sh fmt
./build.sh lint
```

#### Step 4.2: Unit & Regression Test Suites
```bash
./build.sh comp sdkgo test
./build.sh comp sdkpy test
./build.sh comp sdkweb test
```

#### Step 4.3: End-to-End & Conformance Verification
```bash
./build.sh verify
```

---

## 4. Summary Matrix

| Capability | Before | After Plan Execution |
| :--- | :--- | :--- |
| **`sdkgo` Downloader Transport** | Raw `*http.Client` defaulting to `http.DefaultClient` | `*httpzclient.Client` inheriting `WithHttpOptions` / `WithHttpClient` / `WithHttpzClient` with filter support |
| **`sdkpy` Downloader Transport** | Raw `urllib` in `dash`/`infer` unless overridden | Always uses `SdkConfig.fetcher` |
| **`sdkweb` Downloader Transport** | Global `fetch` unless passed to `downloadFile` | Always uses `SdkConfig.fetcher` |
| **Auth Token Handling** | Ad-hoc header construction | Smart routing (bearer for platform, presigned for GCS/S3) |
| **Testing / Mocking** | Requires mocking multiple internal libraries | Single mock fetcher / `httpzclient.Filter` mocks all traffic |
