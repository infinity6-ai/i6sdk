"""Unit tests for SignURL and SignRequest in Python SDK."""

import base64
import time
import unittest
import urllib.parse
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ed25519

from i6sdkpy import Sdk, SdkConfig
from i6sdkpy.internal.reqsign import b64url_decode, build_canonical_string
from i6sdkpy.tokens import MemoryTokenStorage


class TestTokensSign(unittest.TestCase):
    def setUp(self) -> None:
        self.priv_key = ed25519.Ed25519PrivateKey.generate()
        self.pub_key = self.priv_key.public_key()

        raw_priv = self.priv_key.private_bytes(
            encoding=serialization.Encoding.Raw,
            format=serialization.PrivateFormat.Raw,
            encryption_algorithm=serialization.NoEncryption(),
        )
        self.priv_b64 = base64.urlsafe_b64encode(raw_priv).decode().rstrip("=")

        self.storage = MemoryTokenStorage()
        cfg = SdkConfig(storage=self.storage)
        self.sdk = Sdk(cfg)

        self.dataset = "orders"
        self.access_token = "mock-py-access-token-789"

        self.sdk.tokens().set_dataset_refresh_token(self.dataset, self.priv_b64)
        self.sdk.tokens().set_dataset_token(
            self.dataset,
            {
                "dataset": self.dataset,
                "access_token": self.access_token,
                "expires_at": int((time.time() + 3600) * 1000),
                "grants": 1,
            },
        )

    def test_sign_url_time_windowed_envelope(self) -> None:
        path = "/api/statecache/dataset/orders/statecache/skus/sqlite?store_id=42"
        signed_url = self.sdk.tokens().sign_url("GET", path)

        self.assertIn("i6sig=", signed_url)
        self.assertIn("store_id=42", signed_url)

        parsed = urllib.parse.urlparse(signed_url)
        query_dict = dict(urllib.parse.parse_qsl(parsed.query))
        sig_val = query_dict.get("i6sig", "")
        self.assertTrue(sig_val)

        # Composite format: <envelope_89B_b64url>.<access_token>
        parts = sig_val.split(".")
        self.assertEqual(len(parts), 2)
        env_b64, embedded_token = parts[0], parts[1]
        self.assertEqual(embedded_token, self.access_token)

        env_bytes = b64url_decode(env_b64)
        self.assertEqual(len(env_bytes), 89)

        # Type 2 + FlagUnsignedBody (0x80) = 0x82
        self.assertEqual(env_bytes[0], 2 | 0x80)

        exp = int.from_bytes(env_bytes[1:9], "big")
        self.assertGreater(exp, int(time.time()))

        nonce = env_bytes[9:25]
        self.assertEqual(nonce, bytes(16), "SignURL must use 16 zero bytes nonce")

        signature = env_bytes[25:89]

        canonical = build_canonical_string(
            method="GET",
            path="/api/statecache/dataset/orders/statecache/skus/sqlite",
            query="store_id=42",
            body_bytes=b"",
            access_token=self.access_token,
            exp=exp,
            nonce=nonce,
            unsigned_body=True,
        )

        # Cryptographic verification
        self.pub_key.verify(signature, canonical.encode("utf-8"))

    def test_sign_request_mutating_envelope(self) -> None:
        path = "/api/statecache/dataset/orders/statecache/skus?store_id=42"
        body = b'{"puts":[{"id":"row-1"}]}'

        headers = self.sdk.tokens().sign_request("POST", path, body_bytes=body)
        self.assertIn("X-I6-Signature", headers)

        sig_val = headers["X-I6-Signature"]
        parts = sig_val.split(".")
        self.assertEqual(len(parts), 2)
        env_b64, embedded_token = parts[0], parts[1]
        self.assertEqual(embedded_token, self.access_token)

        env_bytes = b64url_decode(env_b64)
        self.assertEqual(len(env_bytes), 89)

        # Type 2 (no unsigned body flag)
        self.assertEqual(env_bytes[0], 2)

        exp = int.from_bytes(env_bytes[1:9], "big")
        nonce = env_bytes[9:25]
        self.assertNotEqual(nonce, bytes(16), "POST request must generate random nonce")

        signature = env_bytes[25:89]

        canonical = build_canonical_string(
            method="POST",
            path="/api/statecache/dataset/orders/statecache/skus",
            query="store_id=42",
            body_bytes=body,
            access_token=self.access_token,
            exp=exp,
            nonce=nonce,
            unsigned_body=False,
        )

        self.pub_key.verify(signature, canonical.encode("utf-8"))

    def test_sdk_convenience_wrappers(self) -> None:
        path = "/api/statecache/dataset/orders/statecache/skus/sqlite?store_id=42"
        signed_url = self.sdk.sign_url("GET", path)
        self.assertIn("i6sig=", signed_url)

        headers = self.sdk.sign_request("POST", path, body_bytes=b"{}")
        self.assertIn("X-I6-Signature", headers)

    def test_missing_dataset_inference_raises(self) -> None:
        with self.assertRaises(ValueError):
            self.sdk.tokens().sign_url("GET", "/api/custom/path")


if __name__ == "__main__":
    unittest.main()
