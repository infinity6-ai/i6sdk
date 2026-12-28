"""Unit tests for internal eventz Emitter."""

import json
import unittest
from typing import Any, Dict, Tuple

from i6sdkpy import Sdk, SdkConfig
from i6sdkpy.internal.eventz import Emitter


class TestEventz(unittest.TestCase):
    def test_emit_table_event(self) -> None:
        events = []

        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            if "stream" in url:
                payload = json.loads(body.decode("utf-8") if isinstance(body, (bytes, bytearray)) else body)
                events.append({"url": url, "payload": payload, "headers": headers})
                return 200, {"content-type": "application/json"}, "{}"
            return 404, {}, ""

        client = Sdk(SdkConfig(
            serv_urls={"decsuite": "https://api.i6.test"},
            fetcher=mock_fetcher,
        ))

        emitter = Emitter(client)

        record = {
            "id": "evt-1",
            "rec_id": "rec-1",
            "dataset": "dectest",
            "store_id": "s1",
            "model_id": "relevance-fashion-fbt",
            "model_version": "v1",
            "pre_select": {"results": []},
            "post_select": {"selected": [1, 2]},
        }

        emitter.emit_table_event("relevance-fashion-infer-event-fbt", record)

        self.assertEqual(len(events), 1)
        self.assertIn("/api/ingest/dataset/dectest/stream/relevance-fashion-infer-event-fbt", events[0]["url"])
        self.assertEqual(events[0]["payload"]["data"][0]["rec_id"], "rec-1")
        self.assertEqual(events[0]["payload"]["data"][0]["store_id"], "s1")
        self.assertEqual(events[0]["payload"]["data"][0]["model_id"], "relevance-fashion-fbt")

    def test_emit_table_event_none_or_empty_is_noop(self) -> None:
        client = Sdk(SdkConfig(serv_urls={"decsuite": "https://api.i6.test"}))
        emitter = Emitter(client)
        # Should not raise or make calls
        emitter.emit_table_event("none", {"dataset": "dectest"})
        emitter.emit_table_event("", {"dataset": "dectest"})
        emitter.emit_table_event("table", {})  # no dataset

    def test_emit_table_event_rejected_logs_debug_and_does_not_fail(self) -> None:
        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            return 400, {"content-type": "application/json"}, '{"error": "bad request"}'

        client = Sdk(SdkConfig(
            serv_urls={"decsuite": "https://api.i6.test"},
            fetcher=mock_fetcher,
        ))
        emitter = Emitter(client)

        record = {"dataset": "dectest", "rec_id": "rec-1"}
        with self.assertLogs("i6sdkpy.eventz", level="DEBUG") as log_ctx:
            emitter.emit_table_event("my-event-table", record)

        self.assertTrue(any("telemetry event rejected: table=my-event-table status=400" in msg for msg in log_ctx.output))

    def test_emit_table_event_failure_logs_debug_and_does_not_fail(self) -> None:
        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            raise ConnectionResetError("connection dropped")

        client = Sdk(SdkConfig(
            serv_urls={"decsuite": "https://api.i6.test"},
            fetcher=mock_fetcher,
        ))
        emitter = Emitter(client)

        record = {"dataset": "dectest", "rec_id": "rec-1"}
        with self.assertLogs("i6sdkpy.eventz", level="DEBUG") as log_ctx:
            emitter.emit_table_event("my-event-table", record)

        self.assertTrue(any("telemetry event failed: table=my-event-table" in msg for msg in log_ctx.output))


if __name__ == "__main__":
    unittest.main()
