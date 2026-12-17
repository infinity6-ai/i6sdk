#!/bin/bash -e

function cmd_infer_test() {
  # SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  # REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"

  [ ! -z "$I6_CLI_CONFIG_PROFILE" ]

  local _store_id="${_store_id:-1}"
  local _part_version="${_part_version:-v1}"

  echo "Running fashion-fbt call in sdkpy (profile: $I6_CLI_CONFIG_PROFILE, _store_id: $_store_id, _part_version: $_part_version)..."

  PYTHONPATH="sdkpy/src:." python3 -m e2e.sdkpy.src infer_test \
    --profile "$I6_CLI_CONFIG_PROFILE" \
    --store-id "$_store_id" \
    --version "$_part_version" \
    --params-json '{"skus": [{"sku_id": "748"}]}'
}

function cmd_dash_test() {
  [ ! -z "$I6_CLI_CONFIG_PROFILE" ]

  local _store_id="${_store_id:-1}"
  local _query="${1:-all}"
  if [ $# -ge 1 ]; then shift; fi

  echo "Running fashion-dash query in sdkpy (profile: $I6_CLI_CONFIG_PROFILE, _store_id: $_store_id, query: $_query)..."

  PYTHONPATH="sdkpy/src:." python3 -m e2e.sdkpy.src dash_test \
    --profile "$I6_CLI_CONFIG_PROFILE" \
    --store-id "$_store_id" \
    --query "$_query" \
    "$@"
}


cd "$(dirname "$0")/../.."; _cmd="${1?"cmd is required"}"; shift; "cmd_${_cmd}" "$@"
