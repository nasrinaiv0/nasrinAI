#!/usr/bin/env bash
# Invoked only against the scratch database created by db/tests/run.sh.
set -euo pipefail
DB="${NASRINAI_TEST_DB:?scratch database required}"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
sql="set role service_role; select public.owner_frontier_claim_attested('concurrent-frontier',repeat('a',32),'tenant',repeat('b',64),clock_timestamp()+interval '5 minutes');"
pids=()
for n in $(seq 1 32); do
  psql -qAt -v ON_ERROR_STOP=1 -d "$DB" -c "$sql" >"$tmp/$n" &
  pids+=("$!")
done
for pid in "${pids[@]}"; do wait "$pid"; done
test "$(cat "$tmp"/* | grep -cx t)" = 1
test "$(cat "$tmp"/* | grep -cx f)" = 31
echo 'frontier replay concurrency: one accepted, 31 rejected'
