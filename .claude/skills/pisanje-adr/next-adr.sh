#!/usr/bin/env bash
# Izpiše naslednjo prosto številko ADR (štirimestno), npr. 0010.
set -euo pipefail
dir="$(git rev-parse --show-toplevel)/docs/adr"
last=$(ls "$dir" | grep -oE '^[0-9]{4}' | sort -n | tail -1)
printf '%04d\n' $((10#${last:-0} + 1))
