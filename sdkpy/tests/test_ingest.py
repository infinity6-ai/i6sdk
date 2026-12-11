"""Unit tests for Ingest client streaming, schema, and cancellation."""

import gzip
import io
import json
import threading
import unittest
from typing import Any, Dict, List, Tuple

from i6sdkpy import Format, Sdk, SdkConfig
from i6sdkpy.exceptions import I6ValidationError


class TestIngest(unittest.TestCase):
    def test_get_url_matches_backend_schema(self) -> None:
        calls = []

        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            calls.append({"url": url, "method": method, "headers": headers, "body": body})
            if "/api/ingest/dataset/dectest/get-url" in url:
                return 200, {"content-type": "application/json"}, json.dumps({
                    "ingest_id": "ing-123",
                    "uploads": ["https://storage.test/upload/1"],
                })
            return 404, {}, ""

        client = Sdk(SdkConfig(
            serv_urls={"decsuite": "https://api.i6.test"},
            fetcher=mock_fetcher,
        ))

        res = client.ingest().get_url(
            dataset="dectest",
            table="inbox_users",
            partitions={"date": "2026-11-24"},
            format=Format.JSONL_GZIP,
        )

        self.assertEqual(res["ingest_id"], "ing-123")
        self.assertEqual(res["url"], "https://storage.test/upload/1")
        self.assertEqual(len(calls), 1)

        body_dict = json.loads(calls[0]["body"].decode("utf-8") if isinstance(calls[0]["body"], (bytes, bytearray)) else calls[0]["body"])
        self.assertEqual(body_dict.get("table"), "inbox_users")
        self.assertEqual(body_dict.get("partitions"), {"date": "2026-11-24"})
        self.assertEqual(body_dict.get("amount"), 1)
        self.assertEqual(body_dict.get("format"), "jsonlgz")

    def test_upload_binary_io_stream(self) -> None:
        calls = []

        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            calls.append({"url": url, "method": method, "headers": headers, "body": body})
            if "/api/ingest/dataset/dectest/get-url" in url:
                return 200, {"content-type": "application/json"}, json.dumps({
                    "ingest_id": "ing-stream",
                    "uploads": ["https://storage.test/upload/stream"],
                })
            elif "storage.test/upload/stream" in url:
                return 200, {}, ""
            return 404, {}, ""

        client = Sdk(SdkConfig(
            serv_urls={"decsuite": "https://api.i6.test"},
            fetcher=mock_fetcher,
        ))

        stream = io.BytesIO(b"binary data payload for streaming")
        res = client.ingest().upload(
            dataset="dectest",
            table="inbox_users",
            partitions={"date": "2026-11-24"},
            streams=[stream],
            format=Format.JSONL_GZIP,
        )

        self.assertEqual(res["ingest_id"], "ing-stream")

    def test_upload_progress_callback(self) -> None:
        progress_events = []

        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            if "get-url" in url:
                return 200, {"content-type": "application/json"}, json.dumps({
                    "ingest_id": "ing-prog",
                    "uploads": ["https://storage.test/upload/prog"],
                })
            return 200, {}, ""

        client = Sdk(SdkConfig(
            serv_urls={"decsuite": "https://api.i6.test"},
            fetcher=mock_fetcher,
        ))

        payload = b"A" * 1000
        res = client.ingest().upload(
            dataset="dectest",
            table="inbox_users",
            partitions={"date": "2026-11-24"},
            streams=[payload],
            format=Format.JSONL_GZIP,
            on_progress=progress_events.append,
        )

        self.assertEqual(res["ingest_id"], "ing-prog")
        self.assertTrue(len(progress_events) >= 1)
        last = progress_events[-1]
        self.assertEqual(last["loaded"], 1000)
        self.assertEqual(last["total"], 1000)
        self.assertEqual(last["percent"], 100.0)

    def test_upload_cancellation_pre_abort(self) -> None:
        cancel = threading.Event()
        cancel.set()

        client = Sdk(SdkConfig())
        with self.assertRaises(I6ValidationError):
            client.ingest().upload(
                dataset="dectest",
                table="inbox_users",
                partitions={"date": "2026-11-24"},
                streams=[b"data"],
                format=Format.JSONL_GZIP,
                cancel_event=cancel,
            )

    def test_upload_cancellation_mid_stream(self) -> None:
        cancel = threading.Event()

        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            if "get-url" in url:
                return 200, {"content-type": "application/json"}, json.dumps({
                    "ingest_id": "ing-cancel",
                    "uploads": ["https://storage.test/upload/cancel"],
                })
            return 200, {}, ""

        client = Sdk(SdkConfig(
            serv_urls={"decsuite": "https://api.i6.test"},
            fetcher=mock_fetcher,
        ))

        def on_prog(p: Any) -> None:
            # Set abort when first chunk is processed
            cancel.set()

        with self.assertRaises(I6ValidationError):
            client.ingest().upload(
                dataset="dectest",
                table="inbox_users",
                partitions={"date": "2026-11-24"},
                streams=[b"X" * 100000],
                format=Format.JSONL_GZIP,
                on_progress=on_prog,
                cancel_event=cancel,
            )

    def test_upload_file_stream_and_reject_string_path(self) -> None:
        import tempfile
        from pathlib import Path

        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            if "get-url" in url:
                return 200, {"content-type": "application/json"}, json.dumps({
                    "ingest_id": "ing-file",
                    "uploads": ["https://storage.test/upload/file"],
                })
            return 200, {}, ""

        client = Sdk(SdkConfig(
            serv_urls={"decsuite": "https://api.i6.test"},
            fetcher=mock_fetcher,
        ))

        with tempfile.TemporaryDirectory() as tmpdir:
            file_path = str(Path(tmpdir) / "test_data.csv")
            with open(file_path, "w") as f:
                f.write("id,name\n1,alice\n")

            # Passing raw string path directly should be rejected with I6ValidationError
            with self.assertRaises(I6ValidationError):
                client.ingest().upload(
                    dataset="dectest",
                    table="inbox_users",
                    partitions={"date": "2026-11-24"},
                    streams=[file_path],
                    format=Format.JSONL_GZIP,
                )

            # Passing opened BinaryIO stream should succeed
            with open(file_path, "rb") as f:
                res = client.ingest().upload(
                    dataset="dectest",
                    table="inbox_users",
                    partitions={"date": "2026-11-24"},
                    streams=[f],
                    format=Format.JSONL_GZIP,
                )
                self.assertEqual(res["ingest_id"], "ing-file")

    def test_get_url_with_amount(self) -> None:
        calls = []

        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            calls.append({"url": url, "body": body})
            return 200, {"content-type": "application/json"}, json.dumps({
                "ingest_id": "ing-multi",
                "uploads": ["https://storage.test/p1", "https://storage.test/p2", "https://storage.test/p3"],
            })

        client = Sdk(SdkConfig(
            serv_urls={"decsuite": "https://api.i6.test"},
            fetcher=mock_fetcher,
        ))

        res = client.ingest().get_url(
            dataset="dectest",
            table="inbox_users",
            partitions={"date": "2026-11-24"},
            amount=3,
            format=Format.JSONL_GZIP,
        )

        self.assertEqual(res["ingest_id"], "ing-multi")
        self.assertEqual(len(res["urls"]), 3)
        self.assertEqual(res["url"], "https://storage.test/p1")
        body_dict = json.loads(calls[0]["body"])
        self.assertEqual(body_dict.get("amount"), 3)
        self.assertEqual(body_dict.get("format"), "jsonlgz")
        self.assertFalse(hasattr(client.ingest(), "getUrl"))

    def test_upload_multiple_streams_concurrent(self) -> None:
        calls = []
        progress_events = []
        lock = threading.Lock()

        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            with lock:
                calls.append({"url": url, "method": method, "headers": headers, "body": body})
            if "get-url" in url:
                return 200, {"content-type": "application/json"}, json.dumps({
                    "ingest_id": "ing-batch",
                    "uploads": [
                        "https://storage.test/shard1",
                        "https://storage.test/shard2",
                        "https://storage.test/shard3",
                    ],
                })
            return 200, {}, ""

        client = Sdk(SdkConfig(
            serv_urls={"decsuite": "https://api.i6.test"},
            fetcher=mock_fetcher,
        ))

        streams = [
            io.BytesIO(b"shard-1-data"),
            (io.BytesIO(b"shard-2-data"), 12),
            b"shard-3-data",
        ]

        res = client.ingest().upload(
            dataset="dectest",
            table="inbox_users",
            partitions={"date": "2026-11-24"},
            streams=streams,
            format=Format.JSONL_GZIP,
            on_progress=progress_events.append,
        )

        self.assertEqual(res["ingest_id"], "ing-batch")
        self.assertEqual(res["count"], 3)
        # 1 get_url call + 3 PUT uploads = 4 calls
        self.assertEqual(len(calls), 4)
        put_urls = {c["url"] for c in calls if c["method"] == "PUT"}
        self.assertEqual(put_urls, {
            "https://storage.test/shard1",
            "https://storage.test/shard2",
            "https://storage.test/shard3",
        })
        self.assertTrue(len(progress_events) >= 3)
        last_event = progress_events[-1]
        self.assertEqual(last_event["percent"], 100.0)
        self.assertEqual(last_event["completed_streams"], 3)
        self.assertEqual(last_event["total_streams"], 3)

    def test_upload_no_content_type_header(self) -> None:
        calls = []

        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            calls.append({"url": url, "method": method, "headers": headers})
            if "get-url" in url:
                return 200, {"content-type": "application/json"}, json.dumps({
                    "ingest_id": "ing-no-ct",
                    "uploads": ["https://storage.test/upload/no-ct"],
                })
            return 200, {}, ""

        client = Sdk(SdkConfig(
            serv_urls={"decsuite": "https://api.i6.test"},
            fetcher=mock_fetcher,
        ))

        client.ingest().upload(
            dataset="dectest",
            table="inbox_users",
            partitions={"date": "2026-11-24"},
            streams=[b"payload_bytes"],
            format=Format.JSONL_GZIP,
        )

        put_calls = [c for c in calls if c["method"] == "PUT"]
        self.assertEqual(len(put_calls), 1)
        headers = put_calls[0]["headers"]
        self.assertIn("Content-Length", headers)
        self.assertEqual(headers["Content-Length"], str(len(b"payload_bytes")))
        self.assertNotIn("Content-Type", headers)
        self.assertNotIn("content-type", headers)

    def test_format_enum_and_validation(self) -> None:
        self.assertTrue(Format.JSONL.must_gzip)
        self.assertFalse(Format.JSONL_GZIP.must_gzip)
        self.assertEqual(Format.check("jsonl"), Format.JSONL)
        self.assertEqual(Format.check("jsonlgz"), Format.JSONL_GZIP)
        self.assertEqual(Format.check(Format.JSONL), Format.JSONL)
        self.assertEqual(Format.check(Format.JSONL_GZIP), Format.JSONL_GZIP)
        with self.assertRaises(I6ValidationError):
            Format.check("")
        with self.assertRaises(I6ValidationError):
            Format.check("invalid")
        with self.assertRaises(I6ValidationError):
            Format.check("jsonl.gz")

    def test_upload_in_flight_gzip_compression_format_jsonl(self) -> None:
        calls = []

        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            calls.append({"url": url, "method": method, "headers": headers, "body": body})
            if "get-url" in url:
                return 200, {"content-type": "application/json"}, json.dumps({
                    "ingest_id": "ing-gzip-test",
                    "uploads": ["https://storage.test/upload/gzip"],
                })
            return 200, {}, ""

        client = Sdk(SdkConfig(
            serv_urls={"decsuite": "https://api.i6.test"},
            fetcher=mock_fetcher,
        ))

        raw_jsonl = b'{"event": "click", "user_id": 42}\n{"event": "view", "user_id": 42}\n'
        res = client.ingest().upload(
            dataset="dectest",
            table="inbox_users",
            partitions={"date": "2026-11-24"},
            streams=[io.BytesIO(raw_jsonl)],
            format=Format.JSONL,
        )

        self.assertEqual(res["ingest_id"], "ing-gzip-test")

        # Verify get-url payload received format="jsonlgz"
        get_url_calls = [c for c in calls if "get-url" in c["url"]]
        self.assertEqual(len(get_url_calls), 1)
        get_url_body = json.loads(get_url_calls[0]["body"])
        self.assertEqual(get_url_body.get("format"), "jsonlgz")

        # Verify PUT request received gzipped payload
        put_calls = [c for c in calls if c["method"] == "PUT"]
        self.assertEqual(len(put_calls), 1)
        put_body = put_calls[0]["body"]
        decompressed = gzip.decompress(put_body)
        self.assertEqual(decompressed, raw_jsonl)

        headers = put_calls[0]["headers"]
        self.assertIn("Content-Length", headers)
        self.assertEqual(headers["Content-Length"], str(len(put_body)))
        self.assertNotIn("Content-Type", headers)
        self.assertNotIn("Content-Encoding", headers)

    def test_upload_validation_errors(self) -> None:
        client = Sdk(SdkConfig())

        # Missing format
        with self.assertRaises(I6ValidationError):
            client.ingest().upload(dataset="d", table="t", partitions={}, streams=[b"data"])

        # Invalid format
        with self.assertRaises(I6ValidationError):
            client.ingest().upload(dataset="d", table="t", partitions={}, streams=[b"data"], format="invalid")

        # Missing dataset
        with self.assertRaises(I6ValidationError):
            client.ingest().upload(dataset="", table="t", partitions={}, streams=[b"data"], format=Format.JSONL)

        # Missing table
        with self.assertRaises(I6ValidationError):
            client.ingest().upload(dataset="d", table="", partitions={}, streams=[b"data"], format=Format.JSONL)

        # Empty streams
        with self.assertRaises(I6ValidationError):
            client.ingest().upload(dataset="d", table="t", partitions={}, streams=[], format=Format.JSONL)

        # None streams
        with self.assertRaises(I6ValidationError):
            client.ingest().upload(dataset="d", table="t", partitions={}, streams=None, format=Format.JSONL)  # type: ignore[arg-type]


if __name__ == "__main__":
    unittest.main()
