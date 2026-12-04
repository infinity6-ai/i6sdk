#!/bin/bash -e

function cmd_npm_install() {
    npm install
}

function cmd_bundle() {
    [ ! -d dist ] || rm -rf dist
    go generate ./...
    cmd_npm_install

    # 1. Generate the standard .d.ts files into dist/types
    npx tsc

    # 2. Stitch them all into one giant file for IDEs & LLMs
    mkdir -p dist/bundle
    find dist/types -name "*.d.ts" -exec cat {} + > dist/bundle/i6sdkweb.d.ts

    # 3. Build the JavaScript bundles and modules
    npx esbuild src/main/index.js --bundle --sourcemap --outfile=dist/bundle/i6sdkweb.js
    npx esbuild src/main/index.js --bundle --minify --sourcemap --outfile=dist/bundle/i6sdkweb.min.js
    npx esbuild "src/main/**/*.js" --minify --outdir=dist/module-min
    npx esbuild "src/main/**/*.js" --outdir=dist/module
}

function cmd_release_prepare() {
    true
}

function cmd_release() {
    cmd_bundle
}

function cmd_test() {
    # 1. Run unit tests
    [ ! -f cmd_unit_test.sh ] || ./cmd_unit_test.sh all
    go test -run '^TestUnit.*$' ./... "$@"

    # 2. Run web browser tests with -v, count=1, timeout, and a retry
    local _timeout="60s"
    go test -v -count=1 -timeout="$_timeout" -run '^TestWeb.*$' ./... "$@" || \
        (echo "Retrying Web tests once due to browser disconnection..." && \
         go test -v -count=1 -timeout="$_timeout" -run '^TestWeb.*$' ./... "$@")
}

function cmd_test_visual() {
    BRWJSZ_DISABLE_HEADLESS=true go test -run '^TestWeb.*$' ./... "$@"
}

function cmd_run() {
    go run . "$@"
}

cd "$(dirname "$0")"; _cmd="${1?"cmd is required"}"; shift; "cmd_${_cmd}" "$@"
