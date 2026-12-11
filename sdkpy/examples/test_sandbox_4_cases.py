"""Integration test for sdkpy ingest uploads in Sandbox across all 4 matrix cases:
1. Format.JSONL_GZIP + Known Size (pre-gzipped, fixed Content-Length)
2. Format.JSONL_GZIP + Unknown Size (pre-gzipped, chunked transfer)
3. Format.JSONL + Known Size (in-flight streaming gzip, chunked transfer, progress 0-100%)
4. Format.JSONL + Unknown Size (in-flight streaming gzip, chunked transfer, indeterminate progress)
"""

import gzip
import io
import os
import subprocess
import sys
import time
from typing import Any, Dict, List

# Ensure local sdkpy is importable
repo_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(repo_root, "src"))

from i6sdkpy import SANDBOX_SERV_URLS, Format, create_client


class UnseekableStream:
    """A stream that only implements read() and has no seek() or tell()."""

    def __init__(self, data: bytes) -> None:
        self._io = io.BytesIO(data)

    def read(self, n: int = -1) -> bytes:
        return self._io.read(n)


def main() -> None:
    dataset = "dectest"
    table_name = "relevance-fashion-catalog"
    partitions = {"store_id": "1"}

    print(f"Initializing SDK client for sandbox dataset '{dataset}'...")
    sandbox_storage = os.path.expanduser("~/.config/i6/sandbox/tokens.db")
    client = create_client(serv_urls=SANDBOX_SERV_URLS, storage=sandbox_storage)

    test_cases = [
        {
            "name": "Case 1: Format.JSONL_GZIP + Known Size (Fixed Content-Length)",
            "format": Format.JSONL_GZIP,
            "stream_builder": lambda raw: io.BytesIO(gzip.compress(raw)),
            "make_raw": lambda: (
                f'{{"case": "1_jsonlgz_known", "ts": "{time.time_ns()}", "desc": "Fixed length pre-gzipped"}}\n'
                f'{{"record": 2, "active": true, "score": 98.6}}\n'
            ).encode("utf-8"),
        },
        {
            "name": "Case 2: Format.JSONL_GZIP + Unknown Size (Chunked Transfer)",
            "format": Format.JSONL_GZIP,
            "stream_builder": lambda raw: UnseekableStream(gzip.compress(raw)),
            "make_raw": lambda: (
                f'{{"case": "2_jsonlgz_unknown", "ts": "{time.time_ns()}", "desc": "Chunked transfer pre-gzipped"}}\n'
                f'{{"record": 2, "active": true, "score": 75.3}}\n'
            ).encode("utf-8"),
        },
        {
            "name": "Case 3: Format.JSONL + Known Size (In-Flight Gzip + Chunked Transfer)",
            "format": Format.JSONL,
            "stream_builder": lambda raw: io.BytesIO(raw),
            "make_raw": lambda: (
                f'{{"case": "3_jsonl_known", "ts": "{time.time_ns()}", "desc": "In-flight streaming gzip known uncompressed size"}}\n'
                f'{{"record": 2, "active": true, "score": 88.9}}\n'
            ).encode("utf-8"),
        },
        {
            "name": "Case 4: Format.JSONL + Unknown Size (In-Flight Gzip + Chunked Transfer)",
            "format": Format.JSONL,
            "stream_builder": lambda raw: UnseekableStream(raw),
            "make_raw": lambda: (
                f'{{"case": "4_jsonl_unknown", "ts": "{time.time_ns()}", "desc": "In-flight streaming gzip unseekable stream"}}\n'
                f'{{"record": 2, "active": true, "score": 92.1}}\n'
            ).encode("utf-8"),
        },
    ]

    results = []

    for idx, tc in enumerate(test_cases, 1):
        print("\n" + "=" * 70)
        print(f"RUNNING {tc['name']}")
        print("=" * 70)
        raw_payload = tc["make_raw"]()
        stream = tc["stream_builder"](raw_payload)
        fmt: Format = tc["format"]

        progress_events: List[Dict[str, Any]] = []

        def on_prog(p: Dict[str, Any]) -> None:
            progress_events.append(p)
            print(
                f"  [Progress] loaded={p.get('loaded')}, total={p.get('total')}, "
                f"percent={p.get('percent'):.1f}%, completed={p.get('completed_streams')}/{p.get('total_streams')}"
            )

        t0 = time.time()
        res = client.ingest().upload(
            dataset=dataset,
            table=table_name,
            partitions=partitions,
            streams=[stream],
            format=fmt,
            on_progress=on_prog,
            timeout=60.0,
        )
        elapsed = time.time() - t0

        ingest_id = res["ingest_id"]
        print(f"  -> Upload succeeded in {elapsed:.2f}s with Ingest ID: {ingest_id}")
        print(f"  -> Progress events recorded: {len(progress_events)}")
        if progress_events:
            last = progress_events[-1]
            print(f"  -> Final progress event: loaded={last.get('loaded')}, total={last.get('total')}, percent={last.get('percent'):.1f}%")

        # Directly locate and verify the specific object in GCS
        target_gcs_obj = (
            f"gs://i6-box-sandbox-tmp-88f4/lake/dataset/{dataset}/database/inbox/"
            f"table/{table_name}/ingested_at={ingest_id}/store_id=1/part-00000000.json.gz"
        )
        print(f"  -> Verifying GCS object: {target_gcs_obj}")

        # Ensure object exists
        subprocess.check_call(f"gsutil ls {target_gcs_obj}", shell=True)

        # Download and decompress
        gcs_bytes = subprocess.check_output(f"gsutil cat {target_gcs_obj}", shell=True)
        decompressed = gzip.decompress(gcs_bytes)
        assert decompressed == raw_payload, (
            f"Content mismatch!\nExpected:\n{raw_payload.decode('utf-8')}\nGot:\n{decompressed.decode('utf-8')}"
        )
        print(f"  -> Verification PASSED: decompressed payload matches expected data bit-for-bit ({len(decompressed)} bytes)!")
        results.append((tc["name"], True, ingest_id))

    print("\n" + "=" * 70)
    print("ALL 4 SANDBOX SCENARIOS COMPLETED AND VERIFIED IN GCS:")
    print("=" * 70)
    for name, ok, i_id in results:
        status = "PASSED" if ok else "FAILED"
        print(f"  [✓] {status}: {name}")
        print(f"      Ingest ID: {i_id}")
    print("=" * 70)


if __name__ == "__main__":
    main()
