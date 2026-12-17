"""CLI entry point for sdkpy E2E tests."""

from __future__ import annotations

import argparse
import os
import sys

try:
    from .dash_test import run_dash_test
    from .infer_test import run_infer_test
except (ImportError, ValueError):
    from dash_test import run_dash_test
    from infer_test import run_infer_test


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="sdkpy E2E Test Runner")
    subparsers = parser.add_subparsers(dest="command", help="E2E test command to run")

    infer_parser = subparsers.add_parser("infer_test", help="Run relevance fashion-fbt inference test")
    infer_parser.add_argument(
        "--profile",
        "-p",
        default=os.environ.get("I6_CLI_CONFIG_PROFILE", "sandbox"),
        help="CLI profile to use for credentials and endpoints (default: $I6_CLI_CONFIG_PROFILE or 'sandbox')",
    )
    infer_parser.add_argument(
        "--dataset",
        "-d",
        default="dectest",
        help="Target dataset name (default: 'dectest')",
    )
    infer_parser.add_argument(
        "--store-id",
        default="1",
        help="Partition store_id value (default: '1')",
    )
    infer_parser.add_argument(
        "--version",
        default="v1",
        help="Partition version value (default: 'v1')",
    )
    infer_parser.add_argument(
        "--params-json",
        default='{"skus": [{"sku_id": "748"}]}',
        help="JSON string for inference parameters",
    )
    infer_parser.add_argument(
        "--format",
        choices=["compact", "pretty", "raw"],
        default="compact",
        help="Output display format",
    )

    dash_parser = subparsers.add_parser("dash_test", help="Run relevance fashion-dash-funnel query test")
    dash_parser.add_argument(
        "--profile",
        "-p",
        default=os.environ.get("I6_CLI_CONFIG_PROFILE", "sandbox"),
        help="CLI profile to use for credentials and endpoints (default: $I6_CLI_CONFIG_PROFILE or 'sandbox')",
    )
    dash_parser.add_argument(
        "--dataset",
        "-d",
        default="dectest",
        help="Target dataset name (default: 'dectest')",
    )
    dash_parser.add_argument(
        "--store-id",
        default="1",
        help="Partition store_id value (default: '1')",
    )
    dash_parser.add_argument(
        "--query",
        "-q",
        default="all",
        help="Specific dash query name to run, or 'all' to run all 7 (default: 'all')",
    )
    dash_parser.add_argument(
        "--params-json",
        default='{"min_year_month": "2026-01", "max_year_month": "2026-12"}',
        help="JSON string for dash query parameters",
    )
    dash_parser.add_argument(
        "--format",
        choices=["compact", "pretty", "raw"],
        default="compact",
        help="Output display format",
    )

    return parser


def main() -> None:
    parser = build_parser()

    # If no arguments or command given, default to infer_test help or execution
    args_list = sys.argv[1:]
    if not args_list:
        args_list = ["infer_test"]
    elif args_list[0] not in ("infer_test", "dash_test", "-h", "--help"):
        # If first arg is not a command, prepend infer_test
        args_list = ["infer_test"] + args_list

    args = parser.parse_args(args_list)

    if args.command == "infer_test":
        run_infer_test(
            profile=args.profile,
            dataset=args.dataset,
            store_id=args.store_id,
            version=args.version,
            params=args.params_json,
            format_output=args.format,
        )
    elif args.command == "dash_test":
        run_dash_test(
            profile=args.profile,
            dataset=args.dataset,
            store_id=args.store_id,
            query=args.query,
            params=args.params_json,
            format_output=args.format,
        )
    else:
        parser.print_help()


if __name__ == "__main__":
    main()
