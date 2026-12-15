"""Unit tests for the unified Sdk root container and configuration presets."""

import unittest

from i6sdkpy import (
    Sdk,
    SdkConfig,
    UrlConfig,
    default_config,
    sandbox_config,
    staging_config,
    InferRunOptions,
    DashQueryOptions,
    IngestUploadOptions,
)


class TestSdk(unittest.TestCase):
    def test_presets(self) -> None:
        def_cfg = default_config()
        self.assertIn("urls", def_cfg)
        self.assertEqual(def_cfg["urls"]["decsuite"], "https://decsuite.app.rs.infinity6.ai")
        self.assertEqual(def_cfg["urls"]["tfinfer"], "https://tfinfer.app.lb.infinity6.ai")
        self.assertEqual(def_cfg["urls"]["userz"], "https://userz.app.rs.infinity6.ai")

        sbx_cfg = sandbox_config()
        self.assertEqual(sbx_cfg["urls"]["decsuite"], "https://decsuite.sandbox.rs.infinity6.ai")

        stg_cfg = staging_config()
        self.assertEqual(stg_cfg["urls"]["tfinfer"], "https://tfinfer.staging.lb.infinity6.ai")

    def test_sdk_construction_and_functional_groups(self) -> None:
        sdk = Sdk(default_config())
        self.assertIsNotNone(sdk)

        # Internal runtime engines (private)
        self.assertIsNotNone(sdk._infer())
        self.assertIsNotNone(sdk._dash())
        self.assertIsNotNone(sdk._invoker())
        self.assertIsNotNone(sdk._fs())
        self.assertIsNotNone(sdk._downloader())

        # Public platform services
        self.assertIsNotNone(sdk.ingest())
        self.assertIsNotNone(sdk.tokens())
        self.assertIsNotNone(sdk.auth())

        # Raw APIs catalog
        self.assertIsNotNone(sdk.apis)
        self.assertIsNotNone(sdk.apis.user)
        self.assertIsNotNone(sdk.apis.dataset)
        self.assertIsNotNone(sdk.apis.ingest)
        self.assertIsNotNone(sdk.apis.pipe)
        self.assertIsNotNone(sdk.apis.tf)

        # Domain Workflows
        self.assertFalse(hasattr(sdk, "funcs"))
        self.assertIsNotNone(sdk.product)
        self.assertIsNotNone(sdk.product.relevance)
        self.assertTrue(callable(sdk.product.relevance.fashion_fbt_v1))
        self.assertTrue(callable(sdk.product.relevance.fashion_dash_funnel_v1))
        self.assertIsNotNone(sdk.relevance)
        self.assertTrue(callable(sdk.relevance.fashion_fbt_v1))
        self.assertTrue(callable(sdk.relevance.fashion_dash_funnel_v1))

    def test_sdk_typeddict_options(self) -> None:
        infer_opts: InferRunOptions = {
            "dataset": "fashion-dataset",
            "model_name": "relevance-fashion-fbt",
            "session_id": "session-1",
        }
        self.assertEqual(infer_opts["dataset"], "fashion-dataset")

        dash_opts: DashQueryOptions = {
            "dataset": "fashion-dataset",
            "dash_name": "product-relevance-fashion-dash-funnel",
            "table": "results.dash",
        }
        self.assertEqual(dash_opts["dash_name"], "product-relevance-fashion-dash-funnel")

        ingest_opts: IngestUploadOptions = {
            "dataset": "fashion-dataset",
            "table": "catalog",
            "streams": [],
        }
        self.assertEqual(ingest_opts["table"], "catalog")


if __name__ == "__main__":
    unittest.main()
