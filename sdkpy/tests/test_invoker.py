"""Unit tests for HTTP invoker."""

import json
import unittest
from typing import Any, Dict, Tuple

from i6sdkpy import Sdk, SdkConfig
from i6sdkpy.exceptions import I6ApiError, I6ConnectionError
from i6sdkpy.invoker import Invoker, Resp, code_from_status, extract_dataset_from_url


class TestInvoker(unittest.TestCase):
    def test_code_from_status(self) -> None:
        self.assertEqual(code_from_status(401), "unauthenticated")
        self.assertEqual(code_from_status(403), "forbidden")
        self.assertEqual(code_from_status(404), "not_found")
        self.assertEqual(code_from_status(500), "unavailable")
        self.assertEqual(code_from_status(503), "unavailable")
        self.assertEqual(code_from_status(400), "bad_request")

    def test_resp_success(self) -> None:
        raw_json = json.dumps({"dataset": "my-ds", "status": "active"})
        resp = Resp(
            status=200,
            headers={"content-type": "application/json"},
            parser=lambda: json.loads(raw_json),
            text=raw_json,
        )
        self.assertTrue(resp.ok)
        self.assertIsNone(resp.error)
        data = resp.parse()
        self.assertEqual(data["dataset"], "my-ds")

    def test_resp_error(self) -> None:
        raw_error = json.dumps({"error": "Dataset not found"})
        resp = Resp(
            status=404,
            headers={"content-type": "application/json"},
            parser=lambda: (_ for _ in ()).throw(
                I6ApiError(message="Not Found", status=404, code="not_found", cause=raw_error)
            ),
            text=raw_error,
        )
        self.assertFalse(resp.ok)
        self.assertIsNotNone(resp.error)
        assert resp.error is not None
        self.assertEqual(resp.error.get("code"), "not_found")
        self.assertEqual(resp.error.get("status"), 404)

        with self.assertRaises(I6ApiError) as ctx:
            resp.parse()
        self.assertEqual(ctx.exception.status, 404)
        self.assertEqual(ctx.exception.code, "not_found")

    def test_custom_fetcher_hook(self) -> None:
        recorded_calls = []

        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            recorded_calls.append(
                {"url": url, "method": method, "headers": headers, "body": body}
            )
            return 200, {"content-type": "application/json"}, json.dumps({"count": 42})

        config = SdkConfig(
            serv_urls={"decsuite": "https://api.i6.test"},
            fetcher=mock_fetcher,
        )
        client = Sdk(config)
        client.tokens().set_user_token({"user_access_token": "secret-token"})
        resp = client._invoker().invoke_result(
            method="POST",
            path="api/test",
            query={"limit": 10},
            json={"filter": "all"},
        )
        self.assertTrue(resp.ok)
        self.assertEqual(resp.parse(), {"count": 42})

        self.assertEqual(len(recorded_calls), 1)
        call = recorded_calls[0]
        self.assertEqual(call["url"], "https://api.i6.test/api/test?limit=10")
        self.assertEqual(call["method"], "POST")
        self.assertEqual(call["headers"]["Authorization"], "Bearer secret-token")
        self.assertEqual(call["headers"]["Content-Type"], "application/json")

    def test_invoker_silent_renewal_when_token_expired(self) -> None:
        calls = []

        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            calls.append({"url": url, "method": method, "headers": headers})
            if "/api/userz/refresh-user" in url:
                return 200, {"content-type": "application/json"}, json.dumps({
                    "user_access_token": "renewed-user-token",
                    "user_refresh_token": "rotated-refresh",
                    "user_id": "u-1",
                    "expires_at": 9999999999999,
                })
            elif "/api/test" in url:
                return 200, {"content-type": "application/json"}, json.dumps({"ok": True})
            return 404, {}, ""

        config = SdkConfig(
            serv_urls={"decsuite": "https://api.i6.test"},
            fetcher=mock_fetcher,
        )
        client = Sdk(config)
        client.tokens().set_user_token({
            "user_access_token": "expired-token",
            "user_refresh_token": "valid-rf",
            "user_id": "u-1",
            "expires_at": 1000,
        })

        resp = client._invoker().invoke_result(
            method="GET",
            path="api/test",
            opts={"labels": {"token_types": "user"}},
        )
        self.assertTrue(resp.ok)
        self.assertEqual(len(calls), 2)
        # First call was refresh, second call was api/test with renewed bearer token
        self.assertIn("/api/userz/refresh-user", calls[0]["url"])
        self.assertIn("/api/test", calls[1]["url"])
        self.assertEqual(calls[1]["headers"]["Authorization"], "Bearer renewed-user-token")

    def test_extract_dataset_from_url(self) -> None:
        self.assertEqual(
            extract_dataset_from_url("https://example.com/api/ds/dataset/dectest/model-signed-get/m1"),
            "dectest",
        )
        self.assertEqual(
            extract_dataset_from_url("https://example.com/api/ingest/dataset/dectest/stream/tbl"),
            "dectest",
        )
        self.assertIsNone(extract_dataset_from_url("https://example.com/api/user/auth/me"))
        with self.assertRaises(ValueError):
            extract_dataset_from_url("https://example.com/api/ds/dataset/")

    def test_invoker_default_accept_encoding_gzip(self) -> None:
        recorded_headers = {}

        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            recorded_headers.update(headers)
            return 200, {"content-type": "application/json"}, json.dumps({"ok": True})

        config = SdkConfig(
            serv_urls={"decsuite": "https://api.i6.test"},
            fetcher=mock_fetcher,
        )
        client = Sdk(config)
        resp = client._invoker().invoke_result(method="GET", path="api/test")
        self.assertTrue(resp.ok)
        self.assertEqual(recorded_headers.get("Accept-Encoding"), "gzip")


if __name__ == "__main__":
    unittest.main()
