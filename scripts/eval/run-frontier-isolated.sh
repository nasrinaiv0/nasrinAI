#!/usr/bin/env bash
# Fail closed when Linux namespace support is unavailable.
set -euo pipefail
cd "$(dirname "$0")/../.."
exec python3 scripts/eval/frontier-isolation.py "$@"
