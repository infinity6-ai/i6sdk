"""Unit tests for the Statecache client in sdkpy."""

from __future__ import annotations

import http.server
import sqlite3
import tempfile
import threading
import unittest
from pathlib import Path

from i6sdkpy import create_client
from i6sdkpy.exceptions import I6ValidationError
from i6sdkpy.internal.downloader import Downloader
from i6sdkpy.internal.fs import Fs
from i6sdkpy.statecache.statecache import Statecache


class TestStatecache(unittest.TestCase):
    """Tests for the Statecache client."""

    def test_validation(self) -> None:
        sdk = create_client()
        sc = sdk.statecache

        with self.assertRaises(I6ValidationError):
            sc.path({"name": "test", "store_id": "1"})

        with self.assertRaises(I6ValidationError):
            sc.path({"dataset": "orders", "store_id": "1"})

        with self.assertRaises(I6ValidationError):
            sc.path({"dataset": "orders", "name": "test"})

    def test_download_and_open_sqlite(self) -> None:
        with tempfile.TemporaryDirectory() as tmpdir:
            # Create a test sqlite file
            db_file = Path(tmpdir) / "source.db"
            conn = sqlite3.connect(str(db_file))
            conn.execute("CREATE TABLE cache_data (id INTEGER PRIMARY KEY, val TEXT);")
            conn.execute("INSERT INTO cache_data (val) VALUES ('py_val_123');")
            conn.commit()
            conn.close()
            sqlite_data = db_file.read_bytes()

            received_auth: list[str] = []
            received_path: list[str] = []

            class Handler(http.server.BaseHTTPRequestHandler):
                def do_GET(self) -> None:
                    received_auth.append(self.headers.get("Authorization", ""))
                    received_path.append(self.path)
                    self.send_response(200)
                    self.send_header("ETag", '"etag-sc-py-1"')
                    self.send_header("Content-Length", str(len(sqlite_data)))
                    self.end_headers()
                    self.wfile.write(sqlite_data)

                def log_message(self, format: str, *args: object) -> None:
                    pass

            httpd = http.server.HTTPServer(("127.0.0.1", 0), Handler)
            port = httpd.server_port
            server_thread = threading.Thread(target=httpd.handle_request, daemon=True)
            server_thread.start()

            cache_root = Path(tmpdir) / "cache"
            sdk = create_client(
                serv_urls={"decsuite": f"http://127.0.0.1:{port}"},
                cache_dir=cache_root,
            )
            # Inject a dataset token into the token manager
            sdk.tokens().set_dataset_token("orders", {
                "dataset": "orders",
                "access_token": "dataset-tok-xyz",
                "expires_at": 9999999999999,
                "grants": 0,
            })

            try:
                db = sdk.statecache.open({"dataset": "orders", "name": "obj1", "store_id": "99"})
                try:
                    rows = db.query("SELECT val FROM cache_data WHERE id = 1;")
                    self.assertEqual(len(rows), 1)
                    self.assertEqual(rows[0]["val"], "py_val_123")
                finally:
                    db.close()

                self.assertEqual(received_auth, ["Bearer dataset-tok-xyz"])
                self.assertEqual(received_path, ["/api/statecache/dataset/orders/statecache/obj1/sqlite?store_id=99"])
            finally:
                httpd.server_close()

    def test_lowlevel_statecache(self) -> None:
        sdk = create_client()
        self.assertIs(sdk.statecache, sdk._statecache())
        self.assertIs(sdk.lowlevel.statecache, sdk._statecache())


if __name__ == "__main__":
    unittest.main()
