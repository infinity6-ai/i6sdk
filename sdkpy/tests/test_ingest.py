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
        self.assertEqual(res["urls"][0], "https://storage.test/upload/1")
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
        self.assertEqual(res["urls"][0], "https://storage.test/p1")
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
        self.assertIn("Transfer-Encoding", headers)
        self.assertEqual(headers["Transfer-Encoding"], "chunked")
        self.assertNotIn("Content-Length", headers)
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

    def test_upload_streaming_gzip_over_real_http(self) -> None:
        import http.server

        received_put: Dict[str, Any] = {}
        progress_events: List[Dict[str, Any]] = []

        class FullServerHandler(http.server.BaseHTTPRequestHandler):
            def do_POST(self) -> None:
                if "get-url" in self.path:
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.end_headers()
                    resp = {
                        "ingest_id": "ing-http-real",
                        "uploads": [f"http://127.0.0.1:{self.server.server_port}/storage/put-target"],
                    }
                    self.wfile.write(json.dumps(resp).encode("utf-8"))

            def do_PUT(self) -> None:
                received_put["te"] = self.headers.get("Transfer-Encoding")
                received_put["cl"] = self.headers.get("Content-Length")
                received_put["ct"] = self.headers.get("Content-Type")
                received_put["ce"] = self.headers.get("Content-Encoding")
                chunks = []
                while True:
                    line = self.rfile.readline().strip()
                    if not line:
                        break
                    chunk_len = int(line, 16)
                    if chunk_len == 0:
                        self.rfile.readline()
                        break
                    data = self.rfile.read(chunk_len)
                    self.rfile.readline()
                    chunks.append(data)
                received_put["body"] = b"".join(chunks)
                self.send_response(200)
                self.end_headers()

            def log_message(self, format: str, *args: Any) -> None:
                pass

        server = http.server.HTTPServer(("127.0.0.1", 0), FullServerHandler)
        port = server.server_port
        t = threading.Thread(target=server.serve_forever)
        t.daemon = True
        t.start()

        try:
            client = Sdk(SdkConfig(serv_urls={"decsuite": f"http://127.0.0.1:{port}"}))
            raw_payload = b'{"event": "stream", "id": 100}\n' * 50
            res = client.ingest().upload(
                dataset="testds",
                table="testtb",
                partitions={"p": "1"},
                streams=[io.BytesIO(raw_payload)],
                format=Format.JSONL,
                on_progress=progress_events.append,
            )
            self.assertEqual(res["ingest_id"], "ing-http-real")
            self.assertEqual(res["count"], 1)

            self.assertEqual(received_put.get("te"), "chunked")
            self.assertIsNone(received_put.get("cl"))
            self.assertIsNone(received_put.get("ct"))
            self.assertIsNone(received_put.get("ce"))

            decompressed = gzip.decompress(received_put["body"])
            self.assertEqual(decompressed, raw_payload)

            self.assertTrue(len(progress_events) >= 1)
            last = progress_events[-1]
            self.assertEqual(last["loaded"], len(raw_payload))
            self.assertEqual(last["total"], len(raw_payload))
            self.assertEqual(last["percent"], 100.0)
            self.assertEqual(last["completed_streams"], 1)
        finally:
            server.shutdown()
            server.server_close()

    def test_upload_fixed_length_over_real_http_when_not_gzipped(self) -> None:
        import http.server

        received_put: Dict[str, Any] = {}

        class FixedServerHandler(http.server.BaseHTTPRequestHandler):
            def do_POST(self) -> None:
                if "get-url" in self.path:
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.end_headers()
                    resp = {
                        "ingest_id": "ing-fixed",
                        "uploads": [f"http://127.0.0.1:{self.server.server_port}/storage/put-fixed"],
                    }
                    self.wfile.write(json.dumps(resp).encode("utf-8"))

            def do_PUT(self) -> None:
                received_put["te"] = self.headers.get("Transfer-Encoding")
                cl_header = self.headers.get("Content-Length")
                received_put["cl"] = cl_header
                cl = int(cl_header) if cl_header else 0
                received_put["body"] = self.rfile.read(cl)
                self.send_response(200)
                self.end_headers()

            def log_message(self, format: str, *args: Any) -> None:
                pass

        server = http.server.HTTPServer(("127.0.0.1", 0), FixedServerHandler)
        port = server.server_port
        t = threading.Thread(target=server.serve_forever)
        t.daemon = True
        t.start()

        try:
            client = Sdk(SdkConfig(serv_urls={"decsuite": f"http://127.0.0.1:{port}"}))
            payload = b"pre-compressed or raw data without in-flight gzip"
            res = client.ingest().upload(
                dataset="testds",
                table="testtb",
                partitions={"p": "1"},
                streams=[payload],
                format=Format.JSONL_GZIP,
            )
            self.assertEqual(res["ingest_id"], "ing-fixed")
            self.assertIsNone(received_put.get("te"))
            self.assertEqual(received_put.get("cl"), str(len(payload)))
            self.assertEqual(received_put.get("body"), payload)
        finally:
            server.shutdown()
            server.server_close()

    def test_upload_chunked_over_real_http_when_unseekable(self) -> None:
        import http.server

        received_put: Dict[str, Any] = {}

        class UnseekableServerHandler(http.server.BaseHTTPRequestHandler):
            def do_POST(self) -> None:
                if "get-url" in self.path:
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json")
                    self.end_headers()
                    resp = {
                        "ingest_id": "ing-unseekable",
                        "uploads": [f"http://127.0.0.1:{self.server.server_port}/storage/put-unseekable"],
                    }
                    self.wfile.write(json.dumps(resp).encode("utf-8"))

            def do_PUT(self) -> None:
                received_put["te"] = self.headers.get("Transfer-Encoding")
                received_put["cl"] = self.headers.get("Content-Length")
                chunks = []
                while True:
                    line = self.rfile.readline().strip()
                    if not line:
                        break
                    chunk_len = int(line, 16)
                    if chunk_len == 0:
                        self.rfile.readline()
                        break
                    data = self.rfile.read(chunk_len)
                    self.rfile.readline()
                    chunks.append(data)
                received_put["body"] = b"".join(chunks)
                self.send_response(200)
                self.end_headers()

            def log_message(self, format: str, *args: Any) -> None:
                pass

        server = http.server.HTTPServer(("127.0.0.1", 0), UnseekableServerHandler)
        port = server.server_port
        t = threading.Thread(target=server.serve_forever)
        t.daemon = True
        t.start()

        class UnseekableStream:
            def __init__(self, data: bytes) -> None:
                self._io = io.BytesIO(data)

            def read(self, n: int = -1) -> bytes:
                return self._io.read(n)

        try:
            client = Sdk(SdkConfig(serv_urls={"decsuite": f"http://127.0.0.1:{port}"}))
            raw_data = b"unseekable stream bytes"
            res = client.ingest().upload(
                dataset="testds",
                table="testtb",
                partitions={"p": "1"},
                streams=[UnseekableStream(raw_data)],  # type: ignore[list-item]
                format=Format.JSONL_GZIP,
            )
            self.assertEqual(res["ingest_id"], "ing-unseekable")
            self.assertEqual(received_put.get("te"), "chunked")
            self.assertIsNone(received_put.get("cl"))
            self.assertEqual(received_put.get("body"), raw_data)
        finally:
            server.shutdown()
            server.server_close()

    def test_gzip_stream_reader_incremental_reads(self) -> None:
        from i6sdkpy.ingest.ingest import _GzipStreamReader

        # Empty stream
        reader_empty = _GzipStreamReader(io.BytesIO(b""))
        empty_compressed = reader_empty.read()
        self.assertEqual(gzip.decompress(empty_compressed), b"")

        # Small incremental chunks
        original = b"abcdefghijklmnopqrstuvwxyz0123456789\n" * 100
        reader = _GzipStreamReader(io.BytesIO(original), chunk_size=32)
        pieces = []
        while True:
            piece = reader.read(17)
            if not piece:
                break
            pieces.append(piece)

        compressed = b"".join(pieces)
        self.assertEqual(gzip.decompress(compressed), original)
        self.assertFalse(reader.seekable())


if __name__ == "__main__":
    unittest.main()
