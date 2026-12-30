"""Unit tests for config module."""

import os
import unittest
from unittest import mock

import i6sdkpy


class TestConfig(unittest.TestCase):
    def test_presets(self) -> None:
        self.assertEqual(i6sdkpy.PROD_SERV_URLS["decsuite"], "https://decsuite.app.rs.infinity6.ai")
        self.assertEqual(i6sdkpy.PROD_SERV_URLS["tfinfer"], "https://tfinfer.app.lb.infinity6.ai")
        self.assertEqual(i6sdkpy.PROD_SERV_URLS["userz"], "https://userz.app.rs.infinity6.ai")

        self.assertEqual(i6sdkpy.STAGING_SERV_URLS["decsuite"], "https://decsuite.staging.rs.infinity6.ai")
        self.assertEqual(i6sdkpy.SANDBOX_SERV_URLS["decsuite"], "https://decsuite.sandbox.rs.infinity6.ai")
        self.assertEqual(i6sdkpy.SANDBOX_SERV_URLS["tfinfer"], "https://tfinfer.sandbox.lb.infinity6.ai")
        self.assertEqual(i6sdkpy.SANDBOX_SERV_URLS["userz"], "https://userz.sandbox.rs.infinity6.ai")

    def test_default_config(self) -> None:
        cfg = i6sdkpy.DEFAULT_CONFIG
        self.assertEqual(cfg.serv_urls, i6sdkpy.PROD_SERV_URLS)
        self.assertEqual(cfg.app, "default")
        self.assertEqual(cfg.timeout, 30.0)

    def test_load_from_env_defaults_to_prod(self) -> None:
        cleared = {k: v for k, v in os.environ.items() if k not in ("I6_SDK_DECSUITE_URL", "I6_SDK_TFINFER_URL", "I6_SDK_USERZ_URL")}
        with mock.patch.dict(os.environ, cleared, clear=True):
            cfg = i6sdkpy.load_config_from_env()
            self.assertEqual(cfg.serv_urls, i6sdkpy.PROD_SERV_URLS)
            client = i6sdkpy.create_client()
            self.assertEqual(client.config().serv_urls, i6sdkpy.PROD_SERV_URLS)

    def test_load_from_env(self) -> None:
        env_vars = {
            "I6_SDK_DECSUITE_URL": "https://decsuite.test.i6.ai",
            "I6_SDK_TFINFER_URL": "https://tfinfer.test.i6.ai",
            "I6_SDK_USERZ_URL": "https://userz.test.i6.ai",
            "I6_SDK_CACHE_DIR": "/tmp/custom-cache",
        }
        with mock.patch.dict(os.environ, env_vars, clear=False):
            cfg = i6sdkpy.load_config_from_env()
            self.assertEqual(cfg.serv_urls.get("decsuite"), "https://decsuite.test.i6.ai")
            self.assertEqual(cfg.serv_urls.get("tfinfer"), "https://tfinfer.test.i6.ai")
            self.assertEqual(cfg.serv_urls.get("userz"), "https://userz.test.i6.ai")
            self.assertEqual(cfg.cache_dir, "/tmp/custom-cache")
            self.assertEqual(cfg.app, "default")
            self.assertEqual(cfg.timeout, 30.0)

    def test_create_client_factory(self) -> None:
        client = i6sdkpy.create_client(
            serv_urls={"decsuite": "https://custom.i6.ai"},
            app="my-app",
            timeout=45.5,
            cache_dir="/tmp/custom-cache",
        )
        self.assertEqual(client.config().app, "my-app")
        self.assertEqual(client.config().timeout, 45.5)
        self.assertEqual(client.config().cache_dir, "/tmp/custom-cache")
        self.assertEqual(str(client._fs().base_dir), "/tmp/custom-cache/sdkpy/fs")
        self.assertEqual(client.config().serv_urls.get("decsuite"), "https://custom.i6.ai")

    def test_set_config(self) -> None:
        client = i6sdkpy.create_client()
        client.set_config({"app": "updated-app"})
        self.assertEqual(client.config().app, "updated-app")
        self.assertFalse(hasattr(client, "setConfig"))

    def test_is_platform_url(self) -> None:
        cfg = i6sdkpy.SdkConfig(serv_urls={"decsuite": "https://decsuite.app.rs.infinity6.ai", "userz": "https://userz.app.rs.infinity6.ai"})
        self.assertTrue(i6sdkpy.is_platform_url("https://decsuite.app.rs.infinity6.ai/api/statecache/dataset/d1/statecache/c1/sqlite", cfg))
        self.assertTrue(i6sdkpy.is_platform_url("https://userz.app.rs.infinity6.ai/api/userz/auth/me", cfg))
        self.assertTrue(i6sdkpy.is_platform_url("/api/userz/auth/me", cfg))
        self.assertFalse(i6sdkpy.is_platform_url("https://storage.googleapis.com/bucket/file.bin?X-Goog-Signature=abc", cfg))
        self.assertFalse(i6sdkpy.is_platform_url("https://s3.amazonaws.com/bucket/file.bin?X-Amz-Signature=xyz", cfg))
        self.assertFalse(i6sdkpy.is_platform_url("https://my-cdn.com/file.bin", cfg))


if __name__ == "__main__":
    unittest.main()
