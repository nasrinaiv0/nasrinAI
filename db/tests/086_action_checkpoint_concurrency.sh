#!/usr/bin/env bash
# Run only against the disposable database created by db/tests/run.sh.
set -euo pipefail
: "${NASRINAI_TEST_DB:?scratch database required}"
case "$NASRINAI_TEST_DB" in nasrinai_test_*) ;; *) echo "not a scratch database" >&2; exit 1;; esac
psql_cmd=(psql -X -qAt -v ON_ERROR_STOP=1 -d "$NASRINAI_TEST_DB")
tenant=00000000-0000-0000-0000-000000000001
conv=$("${psql_cmd[@]}" -c "insert into public.conversations(tenant_id,owner_type,owner_id) values ('$tenant','user','checkpoint-concurrency-fixture') returning id")
action=$("${psql_cmd[@]}" -c "select gen_random_uuid()")
out=$(mktemp -d)
trap '"${psql_cmd[@]}" -c "delete from public.conversations where id = '\''$conv'\''" >/dev/null; rm -rf "$out"' EXIT
pids=()
for i in $(seq 1 12); do
  "${psql_cmd[@]}" -c "select public.claim_action_checkpoint('$action','$conv','$tenant','user','checkpoint-concurrency-fixture',now()+interval '10 minutes',false)" >"$out/$i" &
  pids+=("$!")
done
for pid in "${pids[@]}"; do wait "$pid"; done
test "$(grep -hxc claimed "$out"/* | awk '{n+=$1} END {print n}')" = 1
test "$(grep -hxc running "$out"/* | awk '{n+=$1} END {print n}')" = 11
echo 'action checkpoint concurrency: 1 claim, 11 duplicate refusals'
