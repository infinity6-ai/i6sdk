"""Inference E2E test runner for relevance fashion-fbt workflow."""

from __future__ import annotations

import json
from typing import Any, Dict, Optional, Union

try:
    from .client import create_e2e_client
except (ImportError, ValueError):
    from client import create_e2e_client


def run_infer_test(
    profile: Optional[str] = None,
    dataset: str = "dectest",
    store_id: str = "1",
    version: str = "v1",
    params: Optional[Union[Dict[str, Any], str]] = None,
    format_output: str = "json",
) -> Any:
    """Executes the fashion_fbt_v1 inference workflow end-to-end against live sandbox/target."""
    if params is None:
        params_obj = {"skus": [{"sku_id": "748"}]}
    elif isinstance(params, str):
        params_obj = json.loads(params)
    else:
        params_obj = params

    client = create_e2e_client(profile=profile)

    req = {
        "input": {
            "dataset": dataset,
        },
        "partitions": {
            "store_id": str(store_id),
            "version": str(version),
        },
        "params": params_obj,
    }

    print(
        f"Invoking client.product.relevance.fashion_fbt_v1 "
        f"(profile: {profile or 'default'}, dataset: {dataset}, store_id: {store_id}, version: {version})..."
    )
    result = client.product.relevance.fashion_fbt_v1(req=req)

    if format_output == "pretty":
        print(json.dumps(result, indent=2))
    elif format_output == "raw":
        print(result)
    else:
        print(json.dumps(result))

    return result
