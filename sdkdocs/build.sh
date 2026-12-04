#!/bin/bash -e

function cmd_codegen() {
    go generate ./...
}

function cmd_test_unit() {
    [ ! -f cmd_unit_test.sh ] || ./cmd_unit_test.sh all
    go test -run '^TestUnit.*$' ./... "$@"
}

function cmd_test_web() {
    local _timeout="60s"
    go test -v -count=1 -timeout="$_timeout" -run '^TestWeb.*$' ./... "$@" || \
        (echo "Retrying Web tests once due to browser disconnection..." && \
         go test -v -count=1 -timeout="$_timeout" -run '^TestWeb.*$' ./... "$@")
}

function cmd_test() {
    cmd_test_unit "$@"
    cmd_test_web "$@"
}

function cmd_test_visual() {
    BRWJSZ_DISABLE_HEADLESS=true go test -run '^TestWeb.*$' ./... "$@"
}

function cmd_run() {
    go run . "$@"
}

function cmd_release_prepare() {
    true
}

cd "$(dirname "$0")"; _cmd="${1?"cmd is required"}"; shift; "cmd_${_cmd}" "$@"
