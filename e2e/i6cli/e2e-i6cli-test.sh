#!/bin/bash -e

function cmd_infer_test() {
  # SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  # REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"

  [ ! -z "$I6_CLI_CONFIG_PROFILE" ]

  local _store_id="${_store_id:-1}"
  local _part_version="${_part_version:-v1}"

  echo "Running fashion-fbt call (profile: $I6_CLI_CONFIG_PROFILE, _store_id: $_store_id, _part_version: $_part_version)..."

  go run "./i6cli" product relevance fashion-fbt call \
    --format jsonc \
    --partitions "store_id=${_store_id}&version=${_part_version}" \
    --params-json '{"skus": [{"sku_id": "748"}]}'
}

function cmd_dash_test() {
  [ ! -z "$I6_CLI_CONFIG_PROFILE" ]

  local _store_id="${_store_id:-1}"
  local _query="${1:-all}"
  if [ $# -ge 1 ]; then shift; fi

  local queries=(
    "funnel"
    "attached-revenue"
    "coverage"
    "display-metrics-status"
    "impacted-metrics-by-showcase-category"
    "impacted-metrics-by-sku"
    "list-showcase-categories"
  )

  if [ "$_query" != "all" ]; then
    queries=("$_query")
  fi

  for q in "${queries[@]}"; do
    echo "Running fashion-dash-$q call (profile: $I6_CLI_CONFIG_PROFILE, _store_id: $_store_id)..."
    local params_arg=()
    if [ "$q" != "list-showcase-categories" ]; then
      params_arg=(--params-json '{"min_year_month":"2026-01","max_year_month":"2026-12"}')
    fi

    go run "./i6cli" product relevance "fashion-dash-$q" call \
      --format json \
      --partitions "store_id=${_store_id}" \
      "${params_arg[@]}" \
      "$@"
  done
}


cd "$(dirname "$0")/../.."; _cmd="${1?"cmd is required"}"; shift; "cmd_${_cmd}" "$@"
