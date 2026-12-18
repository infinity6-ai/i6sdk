#!/bin/bash -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "=== Running i6cli tests ==="
"$SCRIPT_DIR/i6cli/e2e-i6cli-test.sh" infer_test
"$SCRIPT_DIR/i6cli/e2e-i6cli-test.sh" dash_test

echo "=== Running sdkpy tests ==="
"$SCRIPT_DIR/sdkpy/e2e-sdkpy-test.sh" infer_test
"$SCRIPT_DIR/sdkpy/e2e-sdkpy-test.sh" dash_test

echo "=== Running sdkweb tests ==="
"$SCRIPT_DIR/sdkweb/e2e-sdkweb-test.sh" infer_test
"$SCRIPT_DIR/sdkweb/e2e-sdkweb-test.sh" dash_test

echo "All e2e tests completed successfully."
