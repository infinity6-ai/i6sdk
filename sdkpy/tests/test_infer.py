"""Unit tests for Infer client schema and telemetry events."""

import json
import unittest
from typing import Any, Dict, List, Tuple

from i6sdkpy import Sdk, SdkConfig
from i6sdkpy.exceptions import I6ValidationError


class TestInfer(unittest.TestCase):
    def test_sqlite_url_matches_server_schema(self) -> None:
        calls = []

        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            calls.append({"url": url, "method": method, "headers": headers, "body": body})
            if (
                "/api/model/dataset/dectest/signed-get/relevance-fashion-fbt" in url
                or "/api/ds/dataset/dectest/model-signed-get/relevance-fashion-fbt" in url
            ):
                # Backend returns urls list
                return 200, {"content-type": "application/json"}, json.dumps({
                    "urls": [
                        {"name": "sqlite.bin", "url": "https://storage.test/sqlite.bin"}
                    ]
                })
            return 404, {}, ""

        client = Sdk(SdkConfig(
            serv_urls={"decsuite": "https://api.i6.test"},
            fetcher=mock_fetcher,
        ))

        sqlite_url = client._infer()._sqlite_url({
            "dataset": "dectest",
            "model_name": "relevance-fashion-fbt",
            "partitions": {"store_id": "1", "version": "v1"},
        })

        self.assertEqual(sqlite_url, "https://storage.test/sqlite.bin")
        self.assertEqual(len(calls), 1)
        # Verify request sent POST body with model_version and model_partitions
        sent_body = json.loads(calls[0]["body"].decode("utf-8") if isinstance(calls[0]["body"], (bytes, bytearray)) else calls[0]["body"])
        self.assertEqual(sent_body.get("model_version"), "v1")
        self.assertEqual(sent_body.get("model_partitions"), {"store_id": "1", "version": "v1"})

    def test_run_requires_params_and_partitions(self) -> None:
        client = Sdk(SdkConfig())
        opts = {
            "dataset": "dectest",
            "model_name": "relevance-fashion-fbt",
        }
        with self.assertRaises(I6ValidationError):
            client._infer().run(opts)

    def test_run_validation_options(self) -> None:
        client = Sdk(SdkConfig())
        base = {
            "dataset": "dectest",
            "model_name": "relevance-fashion-fbt",
            "partitions": {"store_id": "1", "version": "v1"},
            "params": {},
        }
        with self.assertRaises(I6ValidationError):
            client._infer().run({})

        for key in ["dataset", "model_name"]:
            invalid = dict(base)
            invalid[key] = ""
            with self.assertRaises(I6ValidationError):
                client._infer().run(invalid)

        with self.assertRaises(I6ValidationError):
            client._infer().run({**base, "partitions": "not-a-dict"})  # type: ignore

        with self.assertRaises(I6ValidationError):
            client._infer().run({**base, "params": None})

    def test_select_results_validation_errors(self) -> None:
        client = Sdk(SdkConfig())
        self.assertFalse(hasattr(client._infer(), "selectResults"))
        valid = {
            "dataset": "dectest",
            "model_name": "m1",
            "partitions": {"store_id": "1"},
            "event_table": "relevance-fashion-infer-event-fbt",
            "req": {},
            "results": {"results": []},
            "rec_id": "rec-1",
        }

        with self.assertRaises(I6ValidationError):
            client._infer().select_results({})

        with self.assertRaises(I6ValidationError):
            client._infer().select_results({**valid, "rec_id": ""})

        with self.assertRaises(TypeError):
            client._infer().select_results({**valid, "select_results": "not-callable"})

        with self.assertRaises(TypeError):
            client._infer().select_results({**valid, "select_results": lambda r, res: None})

    def test_select_results_emits_infer_post_select_event(self) -> None:
        events = []

        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            if "stream" in url:
                payload = json.loads(body.decode("utf-8") if isinstance(body, (bytes, bytearray)) else body)
                events.append(payload)
                return 200, {"content-type": "application/json"}, "{}"
            return 404, {}, ""

        client = Sdk(SdkConfig(
            serv_urls={"decsuite": "https://api.i6.test"},
            fetcher=mock_fetcher,
        ))

        req = {"input": {"dataset": "dectest", "params": {"skus": [{"sku_id": "cart-1"}]}}}
        results = {
            "results": [
                {"skus": [{"sku_id": "cart-1"}, {"sku_id": "rec-1"}], "rating": 0.9},
                {"skus": [{"sku_id": "rec-2"}], "rating": 0.8},
            ]
        }

        selected = client._infer().select_results({
            "dataset": "dectest",
            "model_name": "relevance-fashion-fbt",
            "partitions": {"store_id": "1", "version": "v1"},
            "params": {"session_id": "sess-abc", "user_id": "user-xyz"},
            "event_table": "relevance-fashion-infer-event-fbt",
            "req": req,
            "results": results,
            "rec_id": "rec-123",
        })

        self.assertEqual(selected["pre_select"], results)
        self.assertEqual(selected["post_select"]["results"], results["results"])
        self.assertEqual(selected["rec_id"], "rec-123")
        self.assertEqual(len(events), 1)
        event = events[0]["data"][0]
        self.assertEqual(event["store_id"], "1")
        self.assertEqual(event["model_id"], "relevance-fashion-fbt")
        self.assertEqual(event["model_version"], "v1")
        self.assertEqual(event["pre_select"], results)
        self.assertEqual(event["post_select"], selected["post_select"])
        self.assertIn("created_at", event)
        self.assertIn("finished_at", event)
        self.assertNotIn("error", event)
        self.assertIn("created_at", event["pre_select"])
        self.assertIn("created_at", event["post_select"])

    def test_select_results_emits_table_event(self) -> None:
        events = []
        urls = []

        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            urls.append(url)
            if "/stream/relevance-fashion-infer-event-fbt" in url:
                payload = json.loads(body.decode("utf-8") if isinstance(body, (bytes, bytearray)) else body)
                events.append(payload)
                return 200, {"content-type": "application/json"}, "{}"
            return 404, {}, ""

        client = Sdk(SdkConfig(
            serv_urls={"decsuite": "https://api.i6.test"},
            fetcher=mock_fetcher,
        ))

        req = {
            "input": {"dataset": "dectest"},
            "partitions": {"store_id": "1", "version": "v1"},
            "params": {"skus": [{"sku_id": "cart-1"}], "session_id": "sess-abc", "user_id": "user-xyz"},
        }
        results = {
            "results": [
                {"skus": [{"sku_id": "cart-1"}, {"sku_id": "rec-1"}], "rating": 0.9},
                {"skus": [{"sku_id": "rec-2"}], "rating": 0.8},
            ]
        }

        selected = client._infer().select_results({
            "dataset": "dectest",
            "model_name": "relevance-fashion-fbt",
            "partitions": {"store_id": "1", "version": "v1"},
            "params": req["params"],
            "event_table": "relevance-fashion-infer-event-fbt",
            "req": req,
            "results": results,
            "rec_id": "rec-123",
        })

        self.assertEqual(selected["pre_select"], results)
        self.assertEqual(selected["post_select"]["results"], results["results"])
        self.assertEqual(selected["rec_id"], "rec-123")
        self.assertEqual(len(events), 1)
        self.assertIn("/api/ingest/dataset/dectest/stream/relevance-fashion-infer-event-fbt", urls[0])
        event = events[0]["data"][0]
        self.assertEqual(event["dataset"], "dectest")
        self.assertEqual(event["store_id"], "1")
        self.assertEqual(event["model_id"], "relevance-fashion-fbt")
        self.assertEqual(event["model_version"], "v1")
        self.assertEqual(event["partitions"], {"store_id": "1", "version": "v1"})
        self.assertEqual(event["params"], req["params"])
        self.assertEqual(event["pre_select"], results)
        self.assertEqual(event["post_select"], selected["post_select"])
        self.assertIn("created_at", event)
        self.assertIn("finished_at", event)
        self.assertNotIn("error", event)
        self.assertIn("created_at", event["pre_select"])
        self.assertIn("created_at", event["post_select"])

    def test_select_results_generic_and_opt_out(self) -> None:
        events = []

        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            if "stream" in url:
                payload = json.loads(body.decode("utf-8") if isinstance(body, (bytes, bytearray)) else body)
                events.append(payload)
                return 200, {"content-type": "application/json"}, "{}"
            return 404, {}, ""

        client = Sdk(SdkConfig(
            serv_urls={"decsuite": "https://api.i6.test"},
            fetcher=mock_fetcher,
        ))

        # Generic payload without sku_id
        generic_selected = {"items": [{"id": 42, "score": 0.99}]}
        res = client._infer().select_results({
            "dataset": "dectest",
            "model_name": "m1",
            "partitions": {"store_id": "1"},
            "event_table": "relevance-fashion-infer-event-fbt",
            "req": {},
            "results": {},
            "rec_id": "rec-1",
            "session_id": "sess-1",
            "user_id": "user-1",
            "select_results": lambda req, res: generic_selected,
        })
        self.assertEqual(res["post_select"]["items"], generic_selected["items"])
        self.assertEqual(res["rec_id"], "rec-1")
        self.assertIn("created_at", res["pre_select"])
        self.assertIn("created_at", res["post_select"])
        self.assertEqual(len(events), 1)
        self.assertEqual(events[0]["data"][0]["post_select"]["items"], generic_selected["items"])

        # Opt-out telemetry with event_table: "none"
        events.clear()
        client._infer().select_results({
            "dataset": "dectest",
            "model_name": "m1",
            "partitions": {"store_id": "1"},
            "event_table": "none",
            "req": {},
            "results": {},
            "rec_id": "rec-1",
            "session_id": "sess-1",
            "user_id": "user-1",
        })
        self.assertEqual(len(events), 0)

        # Optional event_table omitted: no events sent
        events.clear()
        client._infer().select_results({
            "dataset": "dectest",
            "model_name": "m1",
            "partitions": {"store_id": "1"},
            "req": {},
            "results": {},
            "rec_id": "rec-1",
            "session_id": "sess-1",
            "user_id": "user-1",
        })
        self.assertEqual(len(events), 0)

    def test_run_returns_results_with_rec_id(self) -> None:
        import sqlite3
        import tempfile
        from pathlib import Path

        with tempfile.TemporaryDirectory() as tmpdir:
            db_path = Path(tmpdir) / "test_model.sqlite"
            conn = sqlite3.connect(str(db_path))
            cur = conn.cursor()
            cur.execute("CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT)")
            cur.execute(
                "INSERT INTO namedqueries (name, query) VALUES ('relevance-fashion-fbt-input', 'SELECT json_object(\"inputs\", ?1) as ret')"
            )
            cur.execute(
                "INSERT INTO namedqueries (name, query) VALUES ('relevance-fashion-fbt-output', 'SELECT json_object(\"results\", json_array(json_object(\"sku_id\", \"sku-100\", \"rating\", 0.95))) as ret WHERE ?1 IS NOT NULL AND ?2 IS NOT NULL')"
            )
            conn.commit()
            conn.close()

            def mock_fetcher(
                url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
            ) -> Tuple[int, Dict[str, str], str]:
                if "predict" in url:
                    return 200, {"content-type": "application/json"}, json.dumps({
                        "outputs": json.dumps({"raw": 123})
                    })
                return 404, {}, ""

            client = Sdk(SdkConfig(
                serv_urls={"decsuite": "https://api.i6.test", "tfinfer": "https://api.i6.test"},
                fetcher=mock_fetcher,
            ))

            # Monkey-patch update to return our local SQLite db directly
            client._infer().update = lambda opts: db_path  # type: ignore

            results = client._infer().run({
                "dataset": "dectest",
                "model_name": "relevance-fashion-fbt",
                "partitions": {"store_id": "1", "version": "v1"},
                "session_id": "sess-test",
                "user_id": "user-test",
                "params": {"cart": []},
            })

            self.assertIn("rec_id", results)
            self.assertIn("created_at", results)
            self.assertEqual(len(results["results"]), 1)
            self.assertEqual(results["results"][0]["sku_id"], "sku-100")

    def test_select_results_emits_error_telemetry_on_callback_failure(self) -> None:
        events = []

        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            if "/stream/relevance-fashion-infer-event-fbt" in url:
                payload = json.loads(body.decode("utf-8") if isinstance(body, (bytes, bytearray)) else body)
                events.append(payload)
                return 200, {"content-type": "application/json"}, "{}"
            return 404, {}, ""

        client = Sdk(SdkConfig(
            serv_urls={"decsuite": "https://api.i6.test"},
            fetcher=mock_fetcher,
        ))

        def failing_callback(req: Any, results: Any) -> Any:
            raise ValueError("custom filtering failed")

        with self.assertRaises(ValueError):
            client._infer().select_results({
                "dataset": "dectest",
                "model_name": "relevance-fashion-fbt",
                "partitions": {"store_id": "1", "version": "v1"},
                "params": {"cart": []},
                "event_table": "relevance-fashion-infer-event-fbt",
                "req": {},
                "results": {"results": [{"sku_id": "sku-1"}]},
                "rec_id": "rec-err",
                "select_results": failing_callback,
            })

        self.assertEqual(len(events), 1)
        event = events[0]["data"][0]
        self.assertIn("error", event)
        self.assertEqual(event["error"], {"message": "custom filtering failed"})
        self.assertIn("created_at", event)
        self.assertIn("finished_at", event)
        self.assertIn("created_at", event["pre_select"])
        self.assertIsNone(event["post_select"])

    def test_run_emits_error_telemetry_on_predict_failure(self) -> None:
        import sqlite3
        import tempfile
        from pathlib import Path

        events = []

        with tempfile.TemporaryDirectory() as tmpdir:
            db_path = Path(tmpdir) / "test_model.sqlite"
            conn = sqlite3.connect(str(db_path))
            cur = conn.cursor()
            cur.execute("CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT)")
            cur.execute(
                "INSERT INTO namedqueries (name, query) VALUES ('relevance-fashion-fbt-input', 'SELECT json_object(\"inputs\", ?1) as ret')"
            )
            conn.commit()
            conn.close()

            def mock_fetcher(
                url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
            ) -> Tuple[int, Dict[str, str], str]:
                if "/stream/relevance-fashion-infer-event-fbt" in url:
                    payload = json.loads(body.decode("utf-8") if isinstance(body, (bytes, bytearray)) else body)
                    events.append(payload)
                    return 200, {"content-type": "application/json"}, "{}"
                if "predict" in url:
                    return 500, {"content-type": "application/json"}, "predict failure"
                return 404, {}, ""

            client = Sdk(SdkConfig(
                serv_urls={"decsuite": "https://api.i6.test", "tfinfer": "https://api.i6.test"},
                fetcher=mock_fetcher,
            ))

            client._infer().update = lambda opts: db_path  # type: ignore

            with self.assertRaises(Exception):
                client._infer().run({
                    "dataset": "dectest",
                    "model_name": "relevance-fashion-fbt",
                    "partitions": {"store_id": "1", "version": "v1"},
                    "params": {"cart": []},
                    "event_table": "relevance-fashion-infer-event-fbt",
                })

            self.assertEqual(len(events), 1)
            event = events[0]["data"][0]
            self.assertIn("error", event)
            self.assertIn("Model prediction API failed", event["error"]["message"])
            self.assertIn("created_at", event)
            self.assertIn("finished_at", event)
            self.assertIsNone(event["pre_select"])
            self.assertIsNone(event["post_select"])

    def test_infer_statecache_lifecycle(self) -> None:
        import sqlite3
        import tempfile
        from pathlib import Path
        from i6sdkpy.internal.sqlitez import sqlitez

        captured_updates = []

        with tempfile.TemporaryDirectory() as tmpdir:
            model_db_path = Path(tmpdir) / "test_model_cache.sqlite"
            conn = sqlite3.connect(str(model_db_path))
            cur = conn.cursor()
            cur.execute("CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT)")
            cur.executemany(
                "INSERT INTO namedqueries (name, query) VALUES (?, ?)",
                [
                    ("relevance-fashion-fbt-cache-read", 'SELECT \'[{"name":"unavailable-skus"}]\' as ret'),
                    ("relevance-fashion-fbt-input", 'SELECT json_object("inputs", ?1) as ret'),
                    ("relevance-fashion-fbt-output", 'SELECT json_object("candidates", json_array(json_object("sku_id", "sku-1"))) as ret WHERE NOT EXISTS (SELECT 1 FROM statecache_unavailable_skus WHERE id = "sku-1")'),
                    # deletes reads the TEMP table hydrate made: it only works on the inference's connection
                    ("relevance-fashion-fbt-cache-write", 'SELECT json_object("updates", json_array(json_object("name", "unavailable-skus", "puts", json_array(json_object("id", "sku-out")), "deletes", json((SELECT json_group_array(id) FROM statecache_unavailable_skus))))) as ret'),
                ],
            )
            conn.commit()
            conn.close()

            cache_db_path = Path(tmpdir) / "cache.sqlite"
            c_conn = sqlite3.connect(str(cache_db_path))
            c_cur = c_conn.cursor()
            c_cur.execute("CREATE TABLE statecache (id TEXT PRIMARY KEY, expires INTEGER, updated INTEGER, data TEXT)")
            c_cur.execute("INSERT INTO statecache VALUES ('sku-blocked', NULL, 12345, '{}')")
            c_conn.commit()
            c_conn.close()

            def mock_fetcher(
                url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
            ) -> Tuple[int, Dict[str, str], str]:
                if "predict" in url:
                    return 200, {"content-type": "application/json"}, json.dumps({"outputs": json.dumps({"score": 0.9})})
                if "/api/statecache/" in url:
                    payload = json.loads(body.decode("utf-8") if isinstance(body, (bytes, bytearray)) else body)
                    captured_updates.append((url, payload))
                    return 200, {"content-type": "application/json"}, json.dumps({"etag": "updated-etag"})
                return 404, {}, ""

            client = Sdk(SdkConfig(
                serv_urls={"decsuite": "https://api.i6.test", "tfinfer": "https://api.i6.test"},
                fetcher=mock_fetcher,
            ))

            client._infer().update = lambda opts: model_db_path  # type: ignore
            client.statecache.open = lambda opts: sqlitez.open(cache_db_path)  # type: ignore

            # Run inference
            res = client._infer().run({
                "dataset": "dectest",
                "model_name": "relevance-fashion-fbt",
                "partitions": {"store_id": "1", "version": "v1"},
                "params": {"cart": []},
            })

            self.assertIn("candidates", res)
            self.assertEqual(res["candidates"][0]["sku_id"], "sku-1")

            # Run select_results
            client._infer().select_results({
                "dataset": "dectest",
                "model_name": "relevance-fashion-fbt",
                "partitions": {"store_id": "1", "version": "v1"},
                "params": {"cart": []},
                "event_table": "relevance-fashion-infer-event-fbt",
                "req": {},
                "results": res,
                "rec_id": res["rec_id"],
                "select_results": lambda req, r: {"selected_sku_ids": ["sku-1"]},
            })

            # Verify update was called
            self.assertEqual(len(captured_updates), 1)
            url, payload = captured_updates[0]
            self.assertIn("/api/statecache/dataset/dectest/statecache/unavailable-skus", url)
            self.assertEqual(payload["puts"], [{"id": "sku-out"}])
            self.assertEqual(payload["deletes"], ["sku-blocked"])
            # run's connection was used and closed by select_results
            self.assertEqual(client._infer()._conns, {})

    def test_run_gracefully_degrades_when_statecache_download_fails(self) -> None:
        import sqlite3
        import tempfile
        from pathlib import Path

        with tempfile.TemporaryDirectory() as tmpdir:
            db_path = Path(tmpdir) / "test_model_fail.sqlite"
            conn = sqlite3.connect(str(db_path))
            cur = conn.cursor()
            cur.execute("CREATE TABLE namedqueries (name TEXT PRIMARY KEY, query TEXT)")
            cur.execute(
                "INSERT INTO namedqueries (name, query) VALUES (?, ?)",
                ('test-fail-cache-read', 'SELECT \'[{"name":"unavailable-skus"}]\' as ret WHERE ?1 IS NOT NULL')
            )
            cur.execute(
                "INSERT INTO namedqueries (name, query) VALUES (?, ?)",
                ('test-fail-input', 'SELECT json_object("inputs", ?1) as ret WHERE ?1 IS NOT NULL')
            )
            cur.execute(
                "INSERT INTO namedqueries (name, query) VALUES (?, ?)",
                ('test-fail-output', 'SELECT json_object("candidates", json_array(json_object("sku_id", "sku-py-ok"))) as ret WHERE ?1 IS NOT NULL AND ?2 IS NOT NULL AND NOT EXISTS (SELECT 1 FROM statecache_unavailable_skus WHERE id = "sku-py-ok")')
            )
            conn.commit()
            conn.close()

            def mock_fetcher(
                url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
            ) -> Tuple[int, Dict[str, str], str]:
                if "predict" in url:
                    return 200, {"content-type": "application/json"}, json.dumps({"outputs": json.dumps({"ok": 1})})
                return 404, {}, ""

            client = Sdk(SdkConfig(
                serv_urls={"decsuite": "https://api.i6.test", "tfinfer": "https://api.i6.test"},
                fetcher=mock_fetcher,
            ))
            client._infer().update = lambda opts: db_path  # type: ignore

            # Simulate failing statecache download
            def failing_open(opts: Any) -> Any:
                raise RuntimeError("HTTP 401 Unauthorized: token missing")

            client.statecache.open = failing_open  # type: ignore

            # Should NOT fail with "no such table: statecache_unavailable_skus"
            res = client._infer().run({
                "dataset": "dectest",
                "model_name": "test-fail",
                "partitions": {"store_id": "1", "version": "v1"},
                "params": {"cart": []},
            })

            self.assertIn("candidates", res)
            self.assertEqual(res["candidates"][0]["sku_id"], "sku-py-ok")


if __name__ == "__main__":
    unittest.main()
