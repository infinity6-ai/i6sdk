#!/bin/bash -e

[ -f src/main/sdkapis/sdkapis.js ] || go run . generate
