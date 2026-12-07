#!/bin/bash -e

[ -f src/main/sdkapis/index.js ] || go run . generate
