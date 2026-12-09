#!/bin/bash -e

cd "$(dirname "$0")"
exec ./build.sh comp "$@"
