-- Append-only, server-only benchmark evidence and one-use approval claims.
begin;
create table if not exists public.owner_frontier_claims (
  owner_id text not null check (owner_id ~ '^[A-Za-z0-9_-]{1,80}$'),
  approval_id text not null check (approval_id ~ '^[a-f0-9]{32}$'),
  created_at timestamptz not null default now(),
  primary key (owner_id, approval_id)
);
create table if not exists public.owner_frontier_evidence (
  owner_id text not null check (owner_id ~ '^[A-Za-z0-9_-]{1,80}$'),
  bundle_id text not null check (bundle_id ~ '^[a-f0-9]{32}$'),
  evidence_json text not null check (octet_length(evidence_json) between 1 and 18000),
  created_at timestamptz not null default now(),
  primary key (owner_id, bundle_id)
);
create index if not exists owner_frontier_evidence_history_idx on public.owner_frontier_evidence(owner_id,created_at desc,bundle_id desc);
alter table public.owner_frontier_claims enable row level security;
alter table public.owner_frontier_evidence enable row level security;
drop policy if exists server_only_deny_browser on public.owner_frontier_claims;
create policy server_only_deny_browser on public.owner_frontier_claims for all to anon,authenticated using(false) with check(false);
drop policy if exists server_only_deny_browser on public.owner_frontier_evidence;
create policy server_only_deny_browser on public.owner_frontier_evidence for all to anon,authenticated using(false) with check(false);
revoke all on public.owner_frontier_claims,public.owner_frontier_evidence from public,anon,authenticated,service_role;
grant select,insert on public.owner_frontier_claims,public.owner_frontier_evidence to service_role;
commit;
