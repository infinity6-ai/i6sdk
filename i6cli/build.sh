#!/bin/bash -e

function cmd_bundle() {
    [ ! -d dist ] || rm -rf dist
    mkdir -p dist

    local _version="$(go run . version 2>/dev/null || echo "v0.0.0")"
    local _commit="$(git rev-parse --short HEAD 2>/dev/null || echo "unknown")"
    local _date="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"

    local _platforms=(
      "linux/amd64/i6-linux-amd64.tar.gz/i6"
      "linux/arm64/i6-linux-arm64.tar.gz/i6"
      "darwin/arm64/i6-darwin-arm64.tar.gz/i6"
      "darwin/amd64/i6-darwin-amd64.tar.gz/i6"
      "windows/amd64/i6-windows-amd64.zip/i6.exe"
    )

    echo "Building i6 CLI ($_version) for all platforms into 'dist' in parallel..."

    local _meta_dir="$(mktemp -d)"
    local _pids=()

    for entry in "${_platforms[@]}"; do
      (
        set -e
        IFS='/' read -r os arch archive bin <<< "$entry"
        local _target_key="${os}-${arch}"
        echo "==> [start] Compiling $os/$arch -> $archive"

        local _stage_dir="$(mktemp -d)"
        CGO_ENABLED=0 GOOS="$os" GOARCH="$arch" go build \
          -trimpath \
          -tags "netgo osusergo" \
          -ldflags="-s -w -extldflags '-static' -X github.com/infinity6-ai/i6sdk/versionz/version.customVersion=$_version" \
          -o "$_stage_dir/$bin" \
          .

        # Package archive
        local _archive_path="$PWD/dist/$archive"
        if [[ "$archive" == *.zip ]]; then
          (cd "$_stage_dir" && zip -q -9 "$_archive_path" "$bin")
        else
          (cd "$_stage_dir" && tar -czf "$_archive_path" "$bin")
        fi
        rm -rf "$_stage_dir"

        # Generate firewall-bypass base64.txt file
        local _b64_file="${archive}.base64.txt"
        base64 < "$_archive_path" > "dist/$_b64_file"

        # Compute checksum of archive
        local _archive_sha="$(sha256sum "$_archive_path" | awk '{print $1}')"

        cat <<EOF > "$_meta_dir/$_target_key.json"
    "$_target_key": {
      "archive": "$archive",
      "base64_file": "$_b64_file",
      "sha256": "$_archive_sha"
    }
EOF
        echo "==> [done] Finished $os/$arch -> $archive"
      ) &
      _pids+=($!)
    done

    # Wait for all parallel builds to complete and check exit codes
    local _failed=0
    for pid in "${_pids[@]}"; do
      if ! wait "$pid"; then
        _failed=1
      fi
    done

    if [ "$_failed" -ne 0 ]; then
      echo "Error: One or more platform cross-compilations failed!" >&2
      rm -rf "$_meta_dir"
      return 1
    fi

    # Assemble targets JSON in deterministic order
    local _targets_json=""
    for entry in "${_platforms[@]}"; do
      IFS='/' read -r os arch archive bin <<< "$entry"
      local _target_key="${os}-${arch}"
      local _target_entry="$(cat "$_meta_dir/$_target_key.json")"
      if [ -n "$_targets_json" ]; then
        _targets_json="${_targets_json},"
      fi
      _targets_json="${_targets_json}
${_target_entry}"
    done
    rm -rf "$_meta_dir"

    # Write version.json manifest
    cat <<EOF > "dist/version.json"
{
  "version": "$_version",
  "commit": "$_commit",
  "date": "$_date",
  "targets": {
$_targets_json
  }
}
EOF

    echo "==> Generating SHA256 checksums"
    (
      cd dist
      rm -f SHA256SUMS
      sha256sum i6-* > SHA256SUMS
    )

    echo "=================================================="
    echo "Cross-compilation successful. Artifacts in 'dist':"
    ls -lh dist
    echo "=================================================="
}

function cmd_release_prepare() {
    true
}

function cmd_run() {
    go run . "$@"
}

cd "$(dirname "$0")"; _cmd="${1?"cmd is required"}"; shift; "cmd_${_cmd}" "$@"
