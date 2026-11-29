#!/bin/bash -e

[ "$I6DEV_DEBUG" != "true" ] || eval "$(i6dev meta debug i6sdk-build I6DEV_DEBUG)"

SAMPLE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CLI_DIR="$(cd "$SAMPLE_DIR/.." && pwd)"
REPO_ROOT="$(cd "$CLI_DIR/.." && pwd)"

# Ensure large sample files exist in gen/ (10 files x ~20MB = ~200MB)
function ensure_gen_files() {
  local count="${1:-10}"
  mkdir -p "$REPO_ROOT/gen"
  if [ ! -f "$REPO_ROOT/gen/ingestion_large_10.json" ]; then
    echo "Generating $count large NDJSON sample files in $REPO_ROOT/gen..."
    python3 "$REPO_ROOT/sdkpy/examples/ingestion_large.py" --generate-only --gen-dir "$REPO_ROOT/gen"
  fi
}

function cmd_ingestion_large() {
  local _store="${I6_CLI_STORE:-}"
  if [ -n "$1" ] && [[ "$1" != -* ]]; then
    _store="$1"
    shift
  fi
  if [ -z "$_store" ]; then
    echo "Error: store_id is required (no default value)." >&2
    echo "Usage: ./sample.sh ingestion_large <store_id> [options...]" >&2
    echo "   or: I6_CLI_STORE=<store_id> ./sample.sh ingestion_large [options...]" >&2
    exit 2
  fi

  ensure_gen_files 10
  local _profile="${I6_CLI_CONFIG_PROFILE:-sandbox}"
  local _dataset="${I6_CLI_DATASET:-dectest}"
  local _table="prcbidding-margin-catalog"

  echo "======================================================================"
  echo "Executing large multi-stream ingestion via i6 CLI"
  echo "  Profile   : $_profile"
  echo "  Dataset   : $_dataset"
  echo "  Table     : $_table"
  echo "  Partition : store_id=$_store"
  echo "  Files     : $REPO_ROOT/gen/ingestion_large_*.json (10 x ~20MB = ~200MB)"
  echo "======================================================================"

  go run "$CLI_DIR" \
    --profile "$_profile" \
    ingest upload \
    "$_table" \
    "$REPO_ROOT"/gen/ingestion_large_*.json \
    --dataset "$_dataset" \
    --partitions "store_id=$_store" \
    "$@"
}

function cmd_help() {
  echo "Usage: ./sample.sh <command> [options...]"
  echo ""
  echo "Available Commands:"
  echo "  ingestion_large <store_id>   Stream 10 large NDJSON files (~200MB) in parallel to lake inbox"
  echo "  summary [table] [--store-id S] View last batch lake validation summary"
  echo "  funcs_list                   List all registered universal SDK functions"
  echo "  funcs_describe [func_id]     Describe a universal SDK function and schemas"
  echo "  funcs_run [func_id] <store>  Execute a universal SDK function dynamically"
  echo "  apis_list                    List all registered platform RPC endpoints"
  echo "  apis_describe <api_id>       Inspect schemas for a platform RPC endpoint"
  echo "  apis_call <api_id> [options] Invoke any platform API with automatic token injection"
  echo "  dash_list                    List supported analytical named queries"
  echo "  dash_query [query] [store]   Run analytical query against cached SQLite dashboard"
  echo "  infer_metadata [model]       Fetch model tensor signatures and shapes"
  echo "  infer_run [model] [store]    Execute ML recommendation scoring pipeline"
  echo "  pipe_list                    List pipeline executions for dataset"
  echo "  pipe_get <pipeline_id>       Inspect detailed state history of a pipeline"
  echo "  pipe_start_batch [tbl] <id>  Trigger batch ingestion pipeline for table and ingest ID"
  echo "  status                       Display active authentication and profile status"
  echo "  check                        Perform diagnostic health audit on profile tokens"
  echo "  inspect                      Deep diagnostic inspection of stored tokens"
  echo "  dataset_list                 List accessible datasets"
  echo "  dataset_get                  Get dataset solutions metadata"
  echo "  store_list                   List connected stores for dataset"
  echo "  table_list [path]            List lake tables and files"
}

function cmd_funcs_list() {
  go run "$CLI_DIR" --profile "${I6_CLI_CONFIG_PROFILE:-sandbox}" funcs list "$@"
}

function cmd_funcs_describe() {
  local _func="${1:-product-relevance-fashion-fbt}"
  if [ -n "$1" ] && [[ "$1" != -* ]]; then
    _func="$1"
    shift
  fi
  go run "$CLI_DIR" --profile "${I6_CLI_CONFIG_PROFILE:-sandbox}" funcs describe "$_func" "$@"
}

function cmd_funcs_run() {
  local _func="product-relevance-fashion-fbt"
  local _store="${I6_CLI_STORE:-}"
  if [ -n "$1" ] && [[ "$1" != -* ]]; then
    _func="$1"
    shift
  fi
  if [ -n "$1" ] && [[ "$1" != -* ]]; then
    _store="$1"
    shift
  fi
  if [ -z "$_store" ]; then
    echo "Error: store_id is required (no default value)." >&2
    echo "Usage: ./sample.sh funcs_run [func_id] <store_id> [options...]" >&2
    echo "   or: I6_CLI_STORE=<store_id> ./sample.sh funcs_run [func_id] [options...]" >&2
    exit 2
  fi
  go run "$CLI_DIR" --profile "${I6_CLI_CONFIG_PROFILE:-sandbox}" funcs run "$_func" \
    --store-id "$_store" \
    --dataset "${I6_CLI_DATASET:-dectest}" \
    "$@"
}

function cmd_infer_metadata() {
  local _model="${1:-relevance-fashion-fbt}"
  if [ -n "$1" ] && [[ "$1" != -* ]]; then
    _model="$1"
    shift
  fi
  go run "$CLI_DIR" --profile "${I6_CLI_CONFIG_PROFILE:-sandbox}" infer metadata "$_model" "$@"
}

function cmd_infer_run() {
  local _model="relevance-fashion-fbt"
  local _store="${I6_CLI_STORE:-}"
  if [ -n "$1" ] && [[ "$1" != -* ]]; then
    _model="$1"
    shift
  fi
  if [ -n "$1" ] && [[ "$1" != -* ]]; then
    _store="$1"
    shift
  fi
  if [ -z "$_store" ]; then
    echo "Error: store_id is required (no default value)." >&2
    echo "Usage: ./sample.sh infer_run [model] <store_id> [options...]" >&2
    echo "   or: I6_CLI_STORE=<store_id> ./sample.sh infer_run [model] [options...]" >&2
    exit 2
  fi
  go run "$CLI_DIR" --profile "${I6_CLI_CONFIG_PROFILE:-sandbox}" infer run "$_model" \
    --store-id "$_store" \
    --dataset "${I6_CLI_DATASET:-dectest}" \
    "$@"
}

function cmd_apis_list() {
  go run "$CLI_DIR" --profile "${I6_CLI_CONFIG_PROFILE:-sandbox}" apis list "$@"
}

function cmd_apis_describe() {
  local _api="${1?"api_id is required"}"
  shift
  go run "$CLI_DIR" --profile "${I6_CLI_CONFIG_PROFILE:-sandbox}" apis describe "$_api" "$@"
}

function cmd_apis_call() {
  local _api="${1?"api_id is required"}"
  shift
  go run "$CLI_DIR" --profile "${I6_CLI_CONFIG_PROFILE:-sandbox}" apis call "$_api" \
    --dataset "${I6_CLI_DATASET:-dectest}" \
    "$@"
}

function cmd_dash_list() {
  go run "$CLI_DIR" --profile "${I6_CLI_CONFIG_PROFILE:-sandbox}" dash list "$@"
}

function cmd_dash_query() {
  local _query="coverage"
  if [ -n "$1" ] && [[ "$1" != -* ]]; then
    _query="$1"
    shift
  fi
  local _store="1"
  if [ -n "$1" ] && [[ "$1" != -* ]]; then
    _store="$1"
    shift
  fi
  go run "$CLI_DIR" --profile "${I6_CLI_CONFIG_PROFILE:-sandbox}" dash query "$_query" \
    --store-id "$_store" \
    --dataset "${I6_CLI_DATASET:-dectest}" \
    "$@"
}

function cmd_pipe_list() {
  go run "$CLI_DIR" --profile "${I6_CLI_CONFIG_PROFILE:-sandbox}" pipe list --dataset "${I6_CLI_DATASET:-dectest}" "$@"
}

function cmd_pipe_get() {
  local _id="${1?"pipeline_id is required"}"
  shift
  go run "$CLI_DIR" --profile "${I6_CLI_CONFIG_PROFILE:-sandbox}" pipe get "$_id" --dataset "${I6_CLI_DATASET:-dectest}" "$@"
}

function cmd_pipe_start_batch() {
  local _table="relevance-fashion-catalog"
  if [ -n "$2" ]; then
    _table="$1"
    shift
  fi
  local _ingest_id="${1?"ingest_id is required"}"
  shift || true
  go run "$CLI_DIR" --profile "${I6_CLI_CONFIG_PROFILE:-sandbox}" pipe start batch-ingest \
    --table "$_table" \
    --ingest-id "$_ingest_id" \
    --dataset "${I6_CLI_DATASET:-dectest}" \
    "$@"
}

function cmd_summary() {
  local _table="relevance-fashion-catalog"
  if [ -n "$1" ] && [[ "$1" != -* ]]; then
    _table="$1"
    shift
  fi
  go run "$CLI_DIR" --profile "${I6_CLI_CONFIG_PROFILE:-sandbox}" ingest summary "$_table" --dataset "${I6_CLI_DATASET:-dectest}" "$@"
}

function cmd_status() {
  go run "$CLI_DIR" --profile "${I6_CLI_CONFIG_PROFILE:-sandbox}" auth status "$@"
}

function cmd_check() {
  go run "$CLI_DIR" --profile "${I6_CLI_CONFIG_PROFILE:-sandbox}" tokens check "$@"
}

function cmd_inspect() {
  go run "$CLI_DIR" --profile "${I6_CLI_CONFIG_PROFILE:-sandbox}" tokens inspect "$@"
}

function cmd_dataset_list() {
  go run "$CLI_DIR" --profile "${I6_CLI_CONFIG_PROFILE:-sandbox}" dataset list "$@"
}

function cmd_dataset_get() {
  go run "$CLI_DIR" --profile "${I6_CLI_CONFIG_PROFILE:-sandbox}" dataset get --dataset "${I6_CLI_DATASET:-dectest}" "$@"
}

function cmd_store_list() {
  go run "$CLI_DIR" --profile "${I6_CLI_CONFIG_PROFILE:-sandbox}" dataset store list --dataset "${I6_CLI_DATASET:-dectest}" "$@"
}

function cmd_table_list() {
  local _path="${1:-i6tb://results.relevance-fashion-catalog/}"; shift || true
  go run "$CLI_DIR" --profile "${I6_CLI_CONFIG_PROFILE:-sandbox}" dataset table list "$_path" --dataset "${I6_CLI_DATASET:-dectest}" "$@"
}

_cmd="${1:-help}"; shift || true
if [ -n "$_cmd" ] && declare -f "cmd_${_cmd}" > /dev/null; then
  "cmd_${_cmd}" "$@"
else
  cmd_help
  exit 1
fi
