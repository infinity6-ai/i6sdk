"""Unit tests for generated APIs and SdkFuncs methods."""

import json
import unittest
from typing import Any, Dict, Tuple

from i6sdkpy import Sdk, SdkConfig


class TestApis(unittest.TestCase):
    def test_generated_apis_call(self) -> None:
        last_request = {}

        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            last_request["url"] = url
            last_request["method"] = method
            last_request["headers"] = headers
            last_request["body"] = body
            resp_body = {
                "payload": {
                    "datasets": [
                        {"id": "ds_fashion", "name": "Fashion Dataset"}
                    ]
                }
            }
            return 200, {"content-type": "application/json"}, json.dumps(resp_body)

        config = SdkConfig(
            serv_urls={"decsuite": "https://api.i6.test"},
            fetcher=mock_fetcher,
        )
        client = Sdk(config)
        client.tokens().set_user_token({"user_access_token": "bearer-token-xyz"})

        # Call generated method
        resp = client.apis().dataset_datasets_list(req={"params": {"userId": "user_42"}})
        self.assertTrue(resp.ok)
        data = resp.parse()
        payload = data.get("payload") or {}
        datasets = payload.get("datasets") or []
        self.assertEqual(len(datasets), 1)
        self.assertEqual(datasets[0].get("id"), "ds_fashion")

        self.assertEqual(last_request["method"], "GET")
        self.assertIn("/api/ds/user-id/user_42/datasets", last_request["url"])
        self.assertIn("bearer-token-xyz", last_request["headers"]["Authorization"])

    def test_generated_pipe_start_batch_ingest_envelope(self) -> None:
        last_request = {}

        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            last_request["url"] = url
            last_request["method"] = method
            last_request["body"] = body
            resp_body = {"payload": {"id": "run_batch_123"}}
            return 200, {"content-type": "application/json"}, json.dumps(resp_body)

        config = SdkConfig(
            serv_urls={"decsuite": "https://api.i6.test"},
            fetcher=mock_fetcher,
        )
        client = Sdk(config)

        resp = client.apis().relevance_fashion_pipe_batch_ingest_start(
            req={
                "params": {"dataset": "my-fashion-dataset"},
                "payload": {"ingest_id": "ingest_456", "table": "catalog"},
            }
        )
        self.assertTrue(resp.ok)
        self.assertEqual(resp.parse(), {"payload": {"id": "run_batch_123"}})
        self.assertIn("/api/pipe/dataset/my-fashion-dataset/start/relevance_fashion/relevance-fashion-batch-ingest", last_request["url"])
        self.assertEqual(last_request["method"], "POST")
        raw_body = last_request.get("body")
        parsed_body = json.loads(raw_body.decode("utf-8") if isinstance(raw_body, bytes) else raw_body)
        self.assertEqual(parsed_body, {"ingest_id": "ingest_456", "table": "catalog"})

    def test_generated_pipe_start_main_envelope(self) -> None:
        last_request = {}

        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            last_request["url"] = url
            last_request["method"] = method
            resp_body = {"payload": {"id": "run_main_789"}}
            return 200, {"content-type": "application/json"}, json.dumps(resp_body)

        config = SdkConfig(
            serv_urls={"decsuite": "https://api.i6.test"},
            fetcher=mock_fetcher,
        )
        client = Sdk(config)

        resp = client.apis().relevance_fashion_pipe_main_start(
            req={
                "params": {"dataset": "my-fashion-dataset"},
            }
        )
        self.assertTrue(resp.ok)
        self.assertEqual(resp.parse(), {"payload": {"id": "run_main_789"}})
        self.assertIn("/api/pipe/dataset/my-fashion-dataset/start/relevance_fashion/relevance-fashion-main", last_request["url"])
        self.assertEqual(last_request["method"], "POST")

    def test_generated_api_path_interpolation(self) -> None:
        last_request = {}

        def mock_fetcher(
            url: str, method: str, headers: Dict[str, str], body: Any, timeout: float
        ) -> Tuple[int, Dict[str, str], str]:
            last_request["url"] = url
            last_request["method"] = method
            return 200, {"content-type": "application/json"}, json.dumps({"status": "ok"})

        config = SdkConfig(
            serv_urls={"decsuite": "https://api.i6.test"},
            fetcher=mock_fetcher,
        )
        client = Sdk(config)
        client.tokens().set_user_token({"user_access_token": "token-123"})

        resp = client.apis().sample_fraction(
            req={
                "params": {"numerator": 10.0, "denominator": 2.0},
                "query": {"precision": 2},
            }
        )
        self.assertTrue(resp.ok)
        self.assertIn("/10.0/2.0", last_request["url"])
        self.assertIn("precision=2", last_request["url"])

        # Verify camelCase alias is removed
        self.assertFalse(hasattr(client.apis(), "sampleFraction"))

    def test_product_accessor(self) -> None:
        client = Sdk(SdkConfig())
        # client.product must return a Product container with relevance
        self.assertIsNotNone(client.product)
        self.assertIsNotNone(client.product.relevance)
        self.assertTrue(callable(client.product.relevance.fashion_fbt_v1))
        self.assertTrue(callable(client.product.relevance.fashion_dash_funnel_v1))

        # Root relevance alias, funcs, sdk_funcs, and sdkFuncs must NOT exist (One Operation, One Path)
        self.assertFalse(hasattr(client, "relevance"))
        self.assertFalse(hasattr(client, "funcs"))
        self.assertFalse(hasattr(client, "sdk_funcs"))
        self.assertFalse(hasattr(client, "sdkFuncs"))

    def test_apis_and_relevance_samples(self) -> None:
        client = Sdk(SdkConfig())

        # 1. Test client.apis.samples.<endpoint>()
        portal_sample = client.apis.samples.dataset_customer_portal_create()
        self.assertEqual(portal_sample, {"params": {"dataset": ""}, "payload": {"locale": "", "return_url": ""}})

        # 2. Test client.apis().samples.<endpoint>() callable compatibility
        self.assertEqual(client.apis().samples.dataset_customer_portal_create(), portal_sample)

        # 3. Test client.product.relevance.samples.<workflow>()
        fbt_sample = client.product.relevance.samples.fashion_fbt_v1()
        self.assertEqual(
            fbt_sample,
            {
                "input": {"dataset": ""},
                "partitions": {"store_id": "", "version": ""},
                "params": {
                    "display_id": "",
                    "max_results": 0,
                    "session_id": "",
                    "skus": [{"sku_id": ""}],
                    "user_id": "",
                },
            },
        )

        # 4. Test client.product.relevance.samples.<workflow>() callable compatibility
        self.assertEqual(client.product.relevance.samples().fashion_fbt_v1(), fbt_sample)

    def test_grouped_apis_and_relevance(self) -> None:
        client = Sdk(SdkConfig())

        # 1. Groups exist on client.apis
        self.assertIsNotNone(client.apis.user)
        self.assertIsNotNone(client.apis.dataset)
        self.assertIsNotNone(client.apis.ingest)
        self.assertIsNotNone(client.apis.pipe)
        self.assertIsNotNone(client.apis.relevance)
        self.assertIsNotNone(client.apis.statecache)
        self.assertIsNotNone(client.apis.tf)
        self.assertIsNotNone(client.apis.dummy)

        # 2. Dual syntax: callable client.apis().user() and property client.apis.user
        self.assertTrue(callable(client.apis.user))
        self.assertIs(client.apis().user(), client.apis.user)
        self.assertIs(client.apis().dataset(), client.apis.dataset)
        self.assertIs(client.apis().ingest(), client.apis.ingest)
        self.assertIs(client.apis().pipe(), client.apis.pipe)
        self.assertIs(client.apis().relevance(), client.apis.relevance)
        self.assertIs(client.apis().statecache(), client.apis.statecache)
        self.assertIs(client.apis().tf(), client.apis.tf)
        self.assertIs(client.apis().dummy(), client.apis.dummy)

        # 3. Clean method names on groups
        self.assertTrue(hasattr(client.apis.user, "auth_me_get"))
        self.assertTrue(hasattr(client.apis.dataset, "datasets_list"))
        self.assertTrue(hasattr(client.apis.ingest, "url_get"))
        self.assertTrue(hasattr(client.apis.pipe, "get"))
        self.assertTrue(hasattr(client.apis.relevance, "fashion_pipe_main_start"))
        self.assertTrue(hasattr(client.apis.statecache, "get"))
        self.assertTrue(hasattr(client.apis.tf, "model_predict"))
        self.assertTrue(hasattr(client.apis.dummy, "sample_fraction"))

        # 4. Product domain group (client.product.relevance)
        self.assertIsNotNone(client.product)
        self.assertIsNotNone(client.product.relevance)
        self.assertTrue(hasattr(client.product.relevance, "fashion_fbt_v1"))
        self.assertTrue(hasattr(client.product.relevance, "fashion_dash_attached_revenue_v1"))

    def test_grouped_samples(self) -> None:
        client = Sdk(SdkConfig())

        # 1. Group samples via property and method call
        user_sample = client.apis.user.samples.auth_me_get()
        self.assertIsInstance(user_sample, dict)
        self.assertEqual(client.apis().user().samples().auth_me_get(), user_sample)

        ds_sample = client.apis.dataset.samples.customer_portal_create()
        self.assertEqual(ds_sample, {"params": {"dataset": ""}, "payload": {"locale": "", "return_url": ""}})
        self.assertEqual(client.apis().dataset().samples().customer_portal_create(), ds_sample)

        sc_sample = client.apis.statecache.samples.get()
        self.assertIsInstance(sc_sample, dict)
        self.assertEqual(client.apis().statecache().samples().get(), sc_sample)

        # 2. Product samples via property and method call
        fbt_sample = client.product.relevance.samples.fashion_fbt_v1()
        self.assertEqual(
            fbt_sample,
            {
                "input": {"dataset": ""},
                "partitions": {"store_id": "", "version": ""},
                "params": {
                    "display_id": "",
                    "max_results": 0,
                    "session_id": "",
                    "skus": [{"sku_id": ""}],
                    "user_id": "",
                },
            },
        )
        self.assertEqual(client.product().relevance().samples().fashion_fbt_v1(), fbt_sample)
        self.assertEqual(client.product.samples.relevance.fashion_fbt_v1(), fbt_sample)

    def test_api_by_string_id(self) -> None:
        client = Sdk(SdkConfig())

        # 1. Kebab-case API spec ID
        api_fn = client.api("user-auth-me-get")
        self.assertTrue(callable(api_fn))

        # 2. Snake-case API spec ID
        api_fn2 = client.api("user_auth_me_get")
        self.assertTrue(callable(api_fn2))

        # 3. Dot-notation (e.g. 'user.auth_me_get')
        self.assertTrue(callable(client.api("user.auth_me_get")))

        # 4. Non-existent API raises LookupError
        with self.assertRaises(LookupError):
            client.api("non-existent-api")


if __name__ == "__main__":
    unittest.main()
