#!/bin/bash -e

function cmd_run() {
    go run . "$@"
}

function cmd_release_prepare() {
    true
}

cd "$(dirname "$0")"; _cmd="${1?"cmd is required"}"; shift; "cmd_${_cmd}" "$@"
