#!/usr/bin/env bash
# Linux local deterministic runner only. No provider credentials or egress.
# Run in a dedicated scratch sandbox; not an arbitrary-code filesystem jail.
set -euo pipefail
if [[ $# != 2 ]]; then echo 'usage: run-frontier-isolated.sh MANIFEST OUTPUT' >&2; exit 2; fi
cd "$(dirname "$0")/../.."
exec env -i PATH=/usr/bin:/usr/local/bin:/bin LANG=C.UTF-8 unshare --user --map-root-user --net -- node scripts/eval/run-frontier-local.js "$1" "$2"
