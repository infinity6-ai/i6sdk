#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DIST_DIR="${1:-$SCRIPT_DIR/dist}"

mkdir -p "$DIST_DIR"
cd "$SCRIPT_DIR"

PLATFORMS=(
  "linux/amd64/i6-linux-amd64"
  "linux/arm64/i6-linux-arm64"
  "darwin/arm64/i6-darwin-arm64"
  "darwin/amd64/i6-darwin-amd64"
  "windows/amd64/i6-windows-amd64.exe"
)

echo "Building i6 CLI for all platforms into '$DIST_DIR'..."

for entry in "${PLATFORMS[@]}"; do
  IFS='/' read -r os arch bin <<< "$entry"
  echo "==> Compiling $os/$arch -> $bin"
  CGO_ENABLED=0 GOOS="$os" GOARCH="$arch" go build \
    -trimpath \
    -ldflags="-s -w" \
    -o "$DIST_DIR/$bin" \
    .
done

echo "==> Generating SHA256 checksums"
(
  cd "$DIST_DIR"
  rm -f SHA256SUMS
  sha256sum i6-* > SHA256SUMS
)

echo "=================================================="
echo "Cross-compilation successful. Artifacts in '$DIST_DIR':"
ls -lh "$DIST_DIR"
echo "=================================================="
cat "$DIST_DIR/SHA256SUMS"
