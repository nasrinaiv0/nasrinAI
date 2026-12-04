#!/usr/bin/env bash
set -euo pipefail
: "${NASRINAI_TEST_DB:?scratch database required}"
case "$NASRINAI_TEST_DB" in nasrinai_test_*) ;; *) exit 1;; esac
sql=(psql -X -qAt -v ON_ERROR_STOP=1 -d "$NASRINAI_TEST_DB")
t=00000000-0000-0000-0000-000000000001
c=$("${sql[@]}" -c "insert into public.conversations(tenant_id,owner_type,owner_id) values('$t','user','workflow-concurrency-fixture') returning id")
m=$("${sql[@]}" -c "insert into public.messages(conversation_id,tenant_id,role,content) values('$c','$t','user','fictional task') returning id")
w=$("${sql[@]}" -c 'select gen_random_uuid()')
a=$("${sql[@]}" -c 'select gen_random_uuid()')
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
test "$("${sql[@]}" -c "select public.create_workflow_plan('$w','$c','$t','workflow-concurrency-fixture','$m',1,array['$a'::uuid])")" = created
pids=()
for i in $(seq 1 12); do
 "${sql[@]}" -c "select public.workflow_step('$w','$t','workflow-concurrency-fixture',1,'claim')" >"$out/$i" &
 pids+=("$!")
done
for p in "${pids[@]}"; do wait "$p"; done
test "$(grep -hxc claimed "$out"/* | awk '{n+=$1} END {print n}')" = 1
test "$(grep -hxc running "$out"/* | awk '{n+=$1} END {print n}')" = 11
"${sql[@]}" -c "delete from public.conversations where id='$c'" >/dev/null
echo 'workflow concurrency: 1 claim, 11 duplicate refusals'
