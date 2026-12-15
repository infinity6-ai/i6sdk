# Inference Performance & Optimization Report

This document records the root cause analysis, resolution, and future optimization opportunities for inference pipeline execution across the Infinity6 SDKs (`sdkgo`, `sdkpy`, and `sdkweb`).

---

## 1. Initial Problem & Reproduction

### Command
```bash
I6_CLI_CONFIG_PROFILE=sandbox go run ./i6cli infer run \
  --partitions store_id=1 relevance-fashion-fbt \
  --version v1 \
  --format json
```

### Initial Profiling
* **Total Wall-Clock Time**: ~8.3s (`go run`) / ~6.0s (compiled binary)
* **User CPU Time**: ~5.35s – 5.96s (pure compute inside the Go process)
* **System CPU Time**: ~0.03s – 0.3s
* **Remote Network / Prediction Latency**: ~1.5s – 1.8s

The CPU was completely saturated for over 5 seconds locally, despite the remote ML model prediction taking only ~1.5 seconds.

---

## 2. Root Cause Analysis

Inference execution follows a four-step pipeline:
1. **Model Cache Resolution & Download**: Resolves or downloads the model SQLite bundle.
2. **Step 1 Input Query**: Extracts input features from the database (`${modelName}-input`).
3. **Step 2 Prediction**: Calls the TensorFlow inference endpoint (`/api/tfz/model/predict`).
4. **Step 3 Output Query**: Hydrates and ranks candidate recommendation items (`${modelName}-output`).

### The Bottleneck: Unindexed Nested-Loop Join in Step 3
The output query joins candidate tensor predictions against `encoded_catalog`:
```sql
WITH valid_catalog AS (
    SELECT ec.sig_idx AS idx, ec.sku_id
    FROM encoded_catalog AS ec
),
parsed_input AS (
    SELECT key AS idx, value AS rating
    FROM json_each(?1, '$.signature_probs.values')
),
matches_grouped AS (
    SELECT pi.idx, pi.rating, json_group_array(json_object('sku_id', vc.sku_id)) AS skus
    FROM parsed_input AS pi
    INNER JOIN valid_catalog AS vc ON pi.idx = vc.idx
    GROUP BY pi.idx
    ORDER BY pi.rating DESC
    LIMIT ?2
)
...
```
* `encoded_catalog` contains **11,070 rows**.
* `parsed_input` contains hundreds of candidate index scores.
* **No index existed on `encoded_catalog.sig_idx`**.
* In pure-Go SQLite (`modernc.org/sqlite`), SQLite executed a full table scan across 11,070 rows for every single candidate score in nested loops.

### The Missing `bootstrap` Execution
The model SQLite bundle contains a named query called `bootstrap`:
```sql
CREATE INDEX IF NOT EXISTS idx_ec_sig_idx ON encoded_catalog(sig_idx);
```
* `sdkweb` had an ad-hoc call inside `sqlitez.open()`, rebuilding the index in WASM memory on every connection open.
* `sdkgo` and `sdkpy` never executed this query, leaving the table completely unindexed on disk.

---

## 3. Solution Implemented: Pre-Release Bootstrap During Download

Rather than executing `bootstrap` dynamically during query time (which causes write lock contention, concurrency hazards, and fails in `sdkpy`'s read-only `mode=ro` connections), indexing was integrated into the **download lifecycle before version release**.

### Architecture
1. **Generic `beforeRelease` Hook in `Fs` and `Downloader`**:
   - `Fs.Release` and `Downloader.Update` in `sdkgo`, `sdkpy`, and `sdkweb` accept an optional `beforeRelease` callback.
   - Core file store and downloader packages remain 100% generic and agnostic of SQLite.
2. **Pre-Release Invariant**:
   - Downloaded assets are streamed into temporary storage (`blob.bin.tmp` / OPFS file handle).
   - `beforeRelease` executes while the asset is still unreleased.
   - If the callback succeeds, `version.txt` is updated, making the asset visible to readers with indexes already baked into the file.
   - If the callback fails, the unreleased version directory is immediately discarded via `fs.discard()`, preventing corrupted or unindexed files from ever being served.
3. **Domain Ownership in `dash` and `infer`**:
   - Analytical and inference services (`dash` and `infer`) explicitly supply the SQLite bootstrap callback (`BootstrapSqlite` / `bootstrap_sqlite`).

### Benchmarks After Fix
| Metric | Before Fix | After Fix | Improvement |
| :--- | :--- | :--- | :--- |
| **Output Query CPU Time** | ~5.35s | **0.029s** | **~184x speedup** |
| **Cached CLI Infer Total Time** | ~8.30s | **0.96s** | **~8.6x speedup** |
| **SQLite Query Plan** | `SCAN ec` | `SEARCH ec USING INDEX idx_ec_sig_idx` | Constant-time B-Tree lookups |

---

## 4. Additional Optimization Opportunities Identified in `sdkweb`

A comparative architectural review revealed additional performance optimizations established in `sdkweb` that can be adopted by `sdkgo` and `sdkpy`:

### 1. Stale-While-Revalidate (Non-Blocking Background Refresh)
* **`sdkweb` behavior**: When an asset's `minPreloadTime` TTL expires (e.g., after 300s), `sdkweb` immediately serves the cached version to the user (0ms latency penalty) and kicks off revalidation/download in the background.
* **`sdkgo` / `sdkpy` opportunity**: Both currently execute a blocking synchronous network check once `minPreloadTime` expires. Implementing stale-while-revalidate eliminates network stalls on cached queries.

### 2. Singleflight / In-Flight Request Deduplication
* **`sdkweb` behavior**: Maintains active download and preload promise maps (`this.downloads` and `this._preloads`). Concurrent requests for the same model join the in-flight promise rather than starting duplicate downloads.
* **`sdkgo` / `sdkpy` opportunity**: In `sdkgo`, concurrent callers serialize behind `d.mu.Lock()`. Using `golang.org/x/sync/singleflight` in Go (and in-flight futures in Python) eliminates duplicate downloads and contention under concurrent traffic.

### 3. Asynchronous Fire-and-Forget Telemetry Dispatch
* **`sdkweb` behavior**: Recommendation telemetry (`infer_pre_select` and `infer_post_select`) is dispatched asynchronously in the background (`.then(..., ...)` without `await`). The user receives recommendation results immediately.
* **`sdkgo` / `sdkpy` opportunity**: `sdkgo` (`dispatchTelemetry`) and `sdkpy` (`_send_rec_event`) block synchronously on data lake event streaming before returning results. Dispatching in the background would save 100ms–500ms per inference invocation.

### 4. Automatic Version Pruning (`cleanFile` on release)
* **`sdkweb` & `sdkpy` behavior**: On every successful version release, `cleanFile()` scans the asset directory and removes older `v<timestamp>` directories.
* **`sdkgo` opportunity**: `sdkgo/downloader/fs.go` currently never cleans old versions, allowing cache folders (`~/.config/i6/<profile>/cache/...`) to grow indefinitely as models update. Adding version pruning to `sdkgo/downloader/fs.go` prevents disk leakage.
