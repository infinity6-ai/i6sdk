#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DIST_DIR="${1:-$SCRIPT_DIR/dist}"

mkdir -p "$DIST_DIR"
cd "$SCRIPT_DIR"

CLI_VERSION="$(go run . version 2>/dev/null || echo "v0.0.0")"
COMMIT_SHA="$(git rev-parse --short HEAD 2>/dev/null || echo "unknown")"
BUILD_DATE="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"

PLATFORMS=(
  "linux/amd64/i6-linux-amd64.tar.gz/i6"
  "linux/arm64/i6-linux-arm64.tar.gz/i6"
  "darwin/arm64/i6-darwin-arm64.tar.gz/i6"
  "darwin/amd64/i6-darwin-amd64.tar.gz/i6"
  "windows/amd64/i6-windows-amd64.zip/i6.exe"
)

echo "Building i6 CLI ($CLI_VERSION) for all platforms into '$DIST_DIR'..."

TARGETS_JSON=""

for entry in "${PLATFORMS[@]}"; do
  IFS='/' read -r os arch archive bin <<< "$entry"
  target_key="${os}-${arch}"
  echo "==> Compiling $os/$arch -> $archive"

  STAGE_DIR="$(mktemp -d)"
  CGO_ENABLED=0 GOOS="$os" GOARCH="$arch" go build \
    -trimpath \
    -ldflags="-s -w" \
    -o "$STAGE_DIR/$bin" \
    .

  # Package archive
  ARCHIVE_PATH="$DIST_DIR/$archive"
  if [[ "$archive" == *.zip ]]; then
    (cd "$STAGE_DIR" && zip -q -9 "$ARCHIVE_PATH" "$bin")
  else
    (cd "$STAGE_DIR" && tar -czf "$ARCHIVE_PATH" "$bin")
  fi
  rm -rf "$STAGE_DIR"

  # Generate firewall-bypass base64.txt file
  B64_FILE="${archive}.base64.txt"
  base64 < "$ARCHIVE_PATH" > "$DIST_DIR/$B64_FILE"

  # Compute checksum of archive
  ARCHIVE_SHA="$(sha256sum "$ARCHIVE_PATH" | awk '{print $1}')"

  TARGET_ENTRY=$(cat <<EOF
    "$target_key": {
      "archive": "$archive",
      "base64_file": "$B64_FILE",
      "sha256": "$ARCHIVE_SHA"
    }
EOF
)
  if [ -n "$TARGETS_JSON" ]; then
    TARGETS_JSON="${TARGETS_JSON},"
  fi
  TARGETS_JSON="${TARGETS_JSON}
${TARGET_ENTRY}"
done

# Write version.json manifest
cat <<EOF > "$DIST_DIR/version.json"
{
  "version": "$CLI_VERSION",
  "commit": "$COMMIT_SHA",
  "date": "$BUILD_DATE",
  "targets": {
$TARGETS_JSON
  }
}
EOF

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
cat "$DIST_DIR/version.json"
