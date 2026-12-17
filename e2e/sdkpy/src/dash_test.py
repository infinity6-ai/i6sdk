"""Dash E2E test runner for relevance fashion-dash workflows."""

from __future__ import annotations

import json
from typing import Any, Dict, Optional, Union

try:
    from .client import create_e2e_client
except (ImportError, ValueError):
    from client import create_e2e_client

DASH_QUERIES = [
    "funnel",
    "attached-revenue",
    "coverage",
    "display-metrics-status",
    "impacted-metrics-by-showcase-category",
    "impacted-metrics-by-sku",
    "list-showcase-categories",
]


def run_dash_test(
    profile: Optional[str] = None,
    dataset: str = "dectest",
    store_id: str = "1",
    query: str = "all",
    params: Optional[Union[Dict[str, Any], str]] = None,
    format_output: str = "compact",
) -> Any:
    """Executes analytical dashboard queries against live sandbox/target."""
    if params is None:
        params_obj = {"min_year_month": "2026-01", "max_year_month": "2026-12"}
    elif isinstance(params, str):
        params_obj = json.loads(params)
    else:
        params_obj = params

    client = create_e2e_client(profile=profile)
    rel = client.product.relevance

    dispatch = {
        "funnel": lambda req: rel.fashion_dash_funnel_v1(req=req),
        "attached-revenue": lambda req: rel.fashion_dash_attached_revenue_v1(req=req),
        "coverage": lambda req: rel.fashion_dash_coverage_v1(req=req),
        "display-metrics-status": lambda req: rel.fashion_dash_display_metrics_status_v1(req=req),
        "impacted-metrics-by-showcase-category": lambda req: rel.fashion_dash_impacted_metrics_by_showcase_category_v1(req=req),
        "impacted-metrics-by-sku": lambda req: rel.fashion_dash_impacted_metrics_by_sku_v1(req=req),
        "list-showcase-categories": lambda req: rel.fashion_dash_list_showcase_categories_v1(req=req),
    }

    targets = DASH_QUERIES if query == "all" else [query]
    combined_results: Dict[str, Any] = {}

    for q_name in targets:
        fn = dispatch.get(q_name)
        if not fn:
            raise ValueError(f"Unknown dash query {q_name!r}. Supported: {DASH_QUERIES + ['all']}")

        req: Dict[str, Any] = {
            "input": {
                "dataset": dataset,
            },
            "partitions": {
                "store_id": str(store_id),
            },
        }
        if q_name != "list-showcase-categories":
            req["input"]["params"] = params_obj

        res = fn(req)
        combined_results[q_name] = res

    final_output = combined_results if query == "all" else combined_results[query]

    if format_output == "pretty":
        print(json.dumps(final_output, indent=2))
    elif format_output == "raw":
        print(final_output)
    else:
        print(json.dumps(final_output))

    return final_output
