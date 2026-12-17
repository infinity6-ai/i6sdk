"""Dash E2E test runner for relevance fashion-dash-funnel workflow."""

from __future__ import annotations

import json
from typing import Any, Dict, Optional, Union

try:
    from .client import create_e2e_client
except (ImportError, ValueError):
    from client import create_e2e_client


def run_dash_test(
    profile: Optional[str] = None,
    dataset: str = "dectest",
    store_id: str = "1",
    params: Optional[Union[Dict[str, Any], str]] = None,
    format_output: str = "compact",
) -> Any:
    """Executes the fashion_dash_funnel_v1 dash workflow end-to-end against live sandbox/target."""
    if params is None:
        params_obj = {"min_year_month": "2026-01", "max_year_month": "2026-12"}
    elif isinstance(params, str):
        params_obj = json.loads(params)
    else:
        params_obj = params

    client = create_e2e_client(profile=profile)

    req = {
        "input": {
            "dataset": dataset,
            "params": params_obj,
        },
        "partitions": {
            "store_id": str(store_id),
        },
    }

    result = client.product.relevance.fashion_dash_funnel_v1(req=req)

    if format_output == "pretty":
        print(json.dumps(result, indent=2))
    elif format_output == "raw":
        print(result)
    else:
        print(json.dumps(result))

    return result
