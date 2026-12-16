"""Unit tests for internal eventz Emitter."""

import json
import unittest
from typing import Any, Dict, Tuple

from i6sdkpy import Sdk, SdkConfig
from i6sdkpy.internal.eventz import Emitter


class TestEventz(unittest.TestCase):
    def test_emit_pre_and_post_select(self) -> None:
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

        emitter = Emitter(client)

        # Emit pre-select with generic partitions and params
        emitter.emit_pre_select(
            event_api="ingest_stream_relevance_fashion_event",
            dataset="dectest",
            model_id="relevance-fashion-fbt",
            model_version="v1",
            partitions={"store_id": "s1", "version": "v1"},
            params={"session_id": "sess-1", "user_id": "usr-1"},
            payload={"rec_id": "r1", "results": []},
        )

        self.assertEqual(len(events), 1)
        pre_event = events[0]["data"][0]
        self.assertEqual(pre_event["store_id"], "s1")
        self.assertEqual(pre_event["version"], "v1")
        self.assertNotIn("partitions", pre_event)
        self.assertEqual(pre_event["params"], {"session_id": "sess-1", "user_id": "usr-1"})
        self.assertIn("infer_pre_select", pre_event)
        self.assertEqual(pre_event["infer_pre_select"]["model"]["id"], "relevance-fashion-fbt")
        self.assertEqual(pre_event["infer_pre_select"]["payload"]["rec_id"], "r1")

        # Emit post-select with generic partitions and params
        emitter.emit_post_select(
            event_api="ingest_stream_relevance_fashion_event",
            dataset="dectest",
            model_id="relevance-fashion-fbt",
            model_version="v1",
            partitions={"store_id": "s1", "version": "v1"},
            params={"session_id": "sess-1", "user_id": "usr-1"},
            payload={"rec_id": "r1", "selected": [1, 2]},
        )

        self.assertEqual(len(events), 2)
        post_event = events[1]["data"][0]
        self.assertEqual(post_event["store_id"], "s1")
        self.assertEqual(post_event["version"], "v1")
        self.assertNotIn("partitions", post_event)
        self.assertEqual(post_event["params"], {"session_id": "sess-1", "user_id": "usr-1"})
        self.assertIn("infer_post_select", post_event)
        self.assertEqual(post_event["infer_post_select"]["payload"]["selected"], [1, 2])

    def test_emit_none_or_empty_is_noop(self) -> None:
        client = Sdk(SdkConfig(serv_urls={"decsuite": "https://api.i6.test"}))
        emitter = Emitter(client)
        # Should not raise
        emitter.emit_pre_select("none", "dectest", "m", "v1", None, None, {})
        emitter.emit_pre_select("", "dectest", "m", "v1", None, None, {})


if __name__ == "__main__":
    unittest.main()
