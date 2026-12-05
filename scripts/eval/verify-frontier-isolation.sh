#!/usr/bin/env bash
# Opt-in Linux acceptance: unsupported namespaces must fail, never skip.
set -euo pipefail
cd "$(dirname "$0")/../.."
result="$(bash scripts/eval/run-frontier-isolated.sh --probe)"
python3 -c 'import json,sys; r=json.loads(sys.argv[1]); assert r=={"pid":1,"hostFileDenied":True,"hostProcDenied":True,"rootWriteDenied":True,"inputWriteDenied":True,"outputWritable":True,"hostTcpDenied":True,"shellAbsent":True},r; print("all eight isolation assertions passed")' "$result"
