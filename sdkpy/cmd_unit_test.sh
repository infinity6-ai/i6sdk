#!/bin/bash -e

[ -d src/i6sdkpy/sdkapis ] || go run . generate
PYTHONPATH=src python -m unittest discover -s tests
