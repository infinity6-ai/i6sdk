"""Unit tests for internal downloader and sqlite bootstrap."""

import http.server
import sqlite3
import tempfile
import threading
from pathlib import Path
import unittest

from i6sdkpy.internal.downloader import Downloader
from i6sdkpy.internal.fs import Fs
from i6sdkpy.internal.sqlitez import Sqlitez, bootstrap_sqlite


class TestDownloader(unittest.TestCase):
    def test_downloader_sqlite_bootstrap(self) -> None:
        with tempfile.TemporaryDirectory() as tmpdir:
            source_db = Path(tmpdir) / "source.db"
            conn = sqlite3.connect(str(source_db))
            cur = conn.cursor()
            cur.execute("CREATE TABLE products (sku TEXT PRIMARY KEY, title TEXT)")
            cur.execute("INSERT INTO products VALUES ('sku-1', 'Shirt'), ('sku-2', 'Pants')")
            cur.execute("CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT)")
            cur.execute(
                "INSERT INTO namedqueries VALUES ('bootstrap', 'CREATE INDEX idx_products_title ON products(title);')"
            )
            conn.commit()
            conn.close()

            with open(source_db, "rb") as f:
                db_bytes = f.read()

            class SimpleHandler(http.server.BaseHTTPRequestHandler):
                def do_GET(self) -> None:
                    self.send_response(200)
                    self.send_header("ETag", '"etag-sqlite-test"')
                    self.send_header("Content-Length", str(len(db_bytes)))
                    self.end_headers()
                    self.wfile.write(db_bytes)

                def log_message(self, format: str, *args: object) -> None:
                    pass

            httpd = http.server.HTTPServer(("127.0.0.1", 0), SimpleHandler)
            port = httpd.server_port
            server_thread = threading.Thread(target=httpd.handle_request, daemon=True)
            server_thread.start()

            cache_root = Path(tmpdir) / "cache"
            dl = Downloader(Fs(cache_root))
            try:
                downloaded = dl.update(
                    "products-model",
                    f"http://127.0.0.1:{port}/source.db",
                    before_release=bootstrap_sqlite,
                )
            finally:
                httpd.server_close()

            self.assertTrue(downloaded.is_file())

            # Verify in read-only mode (matching inference usage) that index exists
            with Sqlitez.open(downloaded) as client_conn:
                rows = client_conn.query("SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'idx_products_title'")
                self.assertEqual(len(rows), 1)
                self.assertEqual(rows[0]["name"], "idx_products_title")

    def test_downloader_failing_before_release_discards_version(self) -> None:
        with tempfile.TemporaryDirectory() as tmpdir:
            class SimpleHandler(http.server.BaseHTTPRequestHandler):
                def do_GET(self) -> None:
                    self.send_response(200)
                    self.send_header("ETag", '"etag-fail-test"')
                    self.send_header("Content-Length", "4")
                    self.end_headers()
                    self.wfile.write(b"test")

                def log_message(self, format: str, *args: object) -> None:
                    pass

            httpd = http.server.HTTPServer(("127.0.0.1", 0), SimpleHandler)
            port = httpd.server_port
            server_thread = threading.Thread(target=httpd.handle_request, daemon=True)
            server_thread.start()

            def broken_hook(path: Path) -> None:
                raise ValueError("broken hook failure")

            cache_root = Path(tmpdir) / "cache"
            fs = Fs(cache_root)
            dl = Downloader(fs)
            try:
                with self.assertRaises(RuntimeError):
                    dl.update("fail-asset", f"http://127.0.0.1:{port}/fail", before_release=broken_hook)
            finally:
                httpd.server_close()

            # Ensure version was never released
            self.assertIsNone(fs.get("fail-asset"))

    def test_downloader_custom_headers(self) -> None:
        with tempfile.TemporaryDirectory() as tmpdir:
            received_headers: dict = {}

            class HeaderHandler(http.server.BaseHTTPRequestHandler):
                def do_GET(self) -> None:
                    received_headers["authorization"] = self.headers.get("Authorization")
                    self.send_response(200)
                    self.send_header("ETag", '"etag-header-test"')
                    self.send_header("Content-Length", "4")
                    self.end_headers()
                    self.wfile.write(b"data")

                def log_message(self, format: str, *args: object) -> None:
                    pass

            httpd = http.server.HTTPServer(("127.0.0.1", 0), HeaderHandler)
            port = httpd.server_port
            server_thread = threading.Thread(target=httpd.handle_request, daemon=True)
            server_thread.start()

            cache_root = Path(tmpdir) / "cache"
            fs = Fs(cache_root)
            dl = Downloader(fs)
            try:
                p = dl.update(
                    "header-asset",
                    f"http://127.0.0.1:{port}/header",
                    headers={"Authorization": "Bearer py-secret-token"},
                )
                self.assertTrue(p.exists())
                self.assertEqual(received_headers.get("authorization"), "Bearer py-secret-token")
            finally:
                httpd.server_close()

    def test_downloader_uses_default_fetcher(self) -> None:
        calls = []

        def mock_fetcher(url: str, method: str, headers: dict, body: bytes | None, timeout: float):
            calls.append((url, method, headers))
            return 200, {"ETag": '"mock-etag-1"'}, b"custom-fetcher-data"

        with tempfile.TemporaryDirectory() as tmpdir:
            fs = Fs(Path(tmpdir) / "cache")
            dl = Downloader(fs, fetcher=mock_fetcher)
            p = dl.update("fetcher-asset", "https://mock.storage/asset.bin")
            self.assertTrue(p.exists())
            self.assertEqual(p.read_bytes(), b"custom-fetcher-data")
            self.assertEqual(len(calls), 1)
            self.assertEqual(calls[0][0], "https://mock.storage/asset.bin")
            self.assertEqual(calls[0][1], "GET")

    def test_downloader_per_call_fetcher_override(self) -> None:
        default_calls = []
        override_calls = []

        def default_fetcher(url: str, method: str, headers: dict, body: bytes | None, timeout: float):
            default_calls.append(url)
            return 200, {"ETag": '"def-etag"'}, b"default-data"

        def override_fetcher(url: str, method: str, headers: dict, body: bytes | None, timeout: float):
            override_calls.append(url)
            return 200, {"ETag": '"ovr-etag"'}, b"override-data"

        with tempfile.TemporaryDirectory() as tmpdir:
            fs = Fs(Path(tmpdir) / "cache")
            dl = Downloader(fs, fetcher=default_fetcher)
            p = dl.update("override-asset", "https://mock.storage/asset.bin", fetcher=override_fetcher)
            self.assertTrue(p.exists())
            self.assertEqual(p.read_bytes(), b"override-data")
            self.assertEqual(len(default_calls), 0)
            self.assertEqual(len(override_calls), 1)


if __name__ == "__main__":
    unittest.main()
