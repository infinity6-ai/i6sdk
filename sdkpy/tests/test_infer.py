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
            "event_api": "ingest_stream_relevance_fashion_event",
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
            client._infer().run({**base, "event_api": "non_existent_api"})

        with self.assertRaises(I6ValidationError):
            client._infer().run({**base, "partitions": "not-a-dict"})  # type: ignore

        with self.assertRaises(I6ValidationError):
            client._infer().run({**base, "params": None})

        with self.assertRaises(I6ValidationError):
            client._infer().run({**base, "limit": 0})

    def test_select_results_validation_errors(self) -> None:
        client = Sdk(SdkConfig())
        self.assertFalse(hasattr(client._infer(), "selectResults"))
        valid = {
            "dataset": "dectest",
            "model_name": "m1",
            "partitions": {"store_id": "1"},
            "event_api": "ingest_stream_relevance_fashion_event",
            "req": {},
            "results": {"results": []},
            "rec_id": "rec-1",
        }

        with self.assertRaises(I6ValidationError):
            client._infer().select_results({})

        with self.assertRaises(I6ValidationError):
            client._infer().select_results({**valid, "event_api": "invalid_api"})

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
            if "relevance-fashion-event" in url:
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
            "event_api": "ingest_stream_relevance_fashion_event",
            "req": req,
            "results": results,
            "rec_id": "rec-123",
        })

        self.assertEqual(selected["results"], results["results"])
        self.assertEqual(selected["rec_id"], "rec-123")
        self.assertEqual(len(events), 1)
        event = events[0]["data"][0]
        self.assertEqual(event["store_id"], "1")
        self.assertNotIn("version", event)
        self.assertNotIn("partitions", event)
        self.assertEqual(event["params"], {"session_id": "sess-abc", "user_id": "user-xyz"})
        self.assertIn("infer_post_select", event)
        post_select = event["infer_post_select"]
        self.assertEqual(post_select["model"]["id"], "relevance-fashion-fbt")
        self.assertEqual(post_select["model"]["version"], "v1")
        self.assertEqual(post_select["payload"], selected)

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

        self.assertEqual(selected["results"], results["results"])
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
        self.assertEqual(event["post_select"], selected)

    def test_select_results_generic_and_opt_out(self) -> None:
        events = []

        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            if "relevance-fashion-event" in url:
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
            "event_api": "ingest_stream_relevance_fashion_event",
            "req": {},
            "results": {},
            "rec_id": "rec-1",
            "session_id": "sess-1",
            "user_id": "user-1",
            "select_results": lambda req, res: generic_selected,
        })
        self.assertEqual(res, generic_selected)
        self.assertEqual(len(events), 1)
        self.assertEqual(events[0]["data"][0]["infer_post_select"]["payload"], generic_selected)

        # Opt-out telemetry with event_api: "none"
        events.clear()
        client._infer().select_results({
            "dataset": "dectest",
            "model_name": "m1",
            "partitions": {"store_id": "1"},
            "event_api": "none",
            "req": {},
            "results": {},
            "rec_id": "rec-1",
            "session_id": "sess-1",
            "user_id": "user-1",
        })
        self.assertEqual(len(events), 0)

    def test_run_dispatches_infer_pre_select_event(self) -> None:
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
            cur.execute(
                "INSERT INTO namedqueries (name, query) VALUES ('relevance-fashion-fbt-output', 'SELECT json_object(\"results\", json_array(json_object(\"sku_id\", \"sku-100\", \"rating\", 0.95))) as ret WHERE ?1 IS NOT NULL AND ?2 > 0')"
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
                elif "relevance-fashion-event" in url:
                    payload = json.loads(body.decode("utf-8") if isinstance(body, (bytes, bytearray)) else body)
                    events.append(payload)
                    return 200, {"content-type": "application/json"}, "{}"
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
                "event_api": "ingest_stream_relevance_fashion_event",
                "params": {"cart": []},
            })

            self.assertIn("rec_id", results)
            rec_id = results["rec_id"]
            self.assertEqual(len(events), 1)
            event = events[0]["data"][0]
            self.assertEqual(event["store_id"], "1")
            self.assertNotIn("version", event)
            self.assertNotIn("partitions", event)
            self.assertEqual(event["params"], {"cart": []})
            self.assertIn("infer_pre_select", event)
            pre_select = event["infer_pre_select"]
            self.assertEqual(pre_select["model"]["id"], "relevance-fashion-fbt")
            self.assertEqual(pre_select["model"]["version"], "v1")
            self.assertEqual(pre_select["payload"]["rec_id"], rec_id)


if __name__ == "__main__":
    unittest.main()
