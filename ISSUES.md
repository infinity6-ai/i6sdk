# Known Issues & Architectural Backlog

## `sdkpy`: Memory-Bounded Streaming Compression for Ingest Uploads

### Status
Resolved (Implemented via Option A: Chunked HTTP Streaming with `_GzipStreamReader` and `http.client`)

### Context & Current Behavior
- **`sdkgo` Implementation**:
  When uploading plain JSONL data (`FormatJsonl`), `sdkgo` handles in-flight gzip compression using an `io.Pipe()` and a concurrent `gzip.Writer`. Data is read, compressed, and streamed chunk-by-chunk to storage in constant $O(1)$ memory (~32 KB I/O buffer). Because `Content-Length` is omitted, Go's HTTP client automatically streams the request using HTTP chunked transfer encoding (`Transfer-Encoding: chunked`).

- **`sdkpy` Implementation**:
  In `sdkpy` (`i6sdkpy/ingest/ingest.py`), `upload()` currently compresses `Format.JSONL` streams in memory:
  ```python
  raw_content = norm.stream_obj.read()
  compressed_data = gzip.compress(raw_content)
  return _NormalizedStream(
      stream_obj=io.BytesIO(compressed_data),
      size=len(compressed_data),
  )
  ```

### Problem & Impact
- For multi-gigabyte files or memory-constrained environments (e.g., small containers, serverless functions, or concurrent batch workers), loading the entire uncompressed stream and holding the compressed bytes in RAM can cause high memory spikes or Out-Of-Memory (OOM) failures.
- Python's standard `urllib.request` module does not support chunked transfer encoding (`Transfer-Encoding: chunked`) out of the box and expects an explicit `Content-Length` header on HTTP PUT requests.

### Proposed Solutions

1. **Option A: Chunked HTTP Streaming (True $O(1)$ RAM)**
   - Use Python's low-level `http.client.HTTPConnection` (or a generator-supported transport like `urllib3` / `requests`) to stream chunks directly over HTTP PUT using chunked transfer encoding.
   - A generator reads fixed-size chunks from the source stream, feeds them through `zlib.compressobj(wbits=31)` (standard gzip container), and yields compressed chunks on the wire.
   - Eliminates all in-memory buffering and mirrors `sdkgo`'s `io.Pipe()` behavior.

2. **Option B: Spooled Disk Buffering (`tempfile.SpooledTemporaryFile`)**
   - For streams exceeding a defined memory threshold (e.g. 10 MB or 50 MB), spill compressed data to a temporary file on disk.
   - Preserves `urllib.request` and explicit `Content-Length` without loading multi-gigabyte payloads into physical memory.
