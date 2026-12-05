-- Server-only, metadata-only confirmed action checkpoints. A claim is permanent
-- for the signed token's lifetime, independent of fixed rate-counter windows.
create table if not exists public.action_checkpoints (
  id uuid primary key,
  conversation_id uuid not null,
  tenant_id uuid not null,
  state text not null check (state in ('running','cancelled','succeeded','rejected','uncertain')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (conversation_id, tenant_id) references public.conversations(id, tenant_id) on delete cascade
);
create index if not exists action_checkpoints_expiry_idx on public.action_checkpoints(expires_at);
create index if not exists action_checkpoints_conversation_idx on public.action_checkpoints(conversation_id, tenant_id);
alter table public.action_checkpoints enable row level security;
revoke all on public.action_checkpoints from public, anon, authenticated;
grant select, insert, update, delete on public.action_checkpoints to service_role;

create or replace function public.claim_action_checkpoint(
  p_id uuid, p_conversation uuid, p_tenant uuid, p_owner_type text,
  p_owner_id text, p_expires_at timestamptz, p_cancel boolean
) returns text
language plpgsql set search_path = '' as $$
declare v_state text;
begin
  if p_expires_at is null or p_expires_at <= now() or p_expires_at > now() + interval '11 minutes' or p_cancel is null then
    return 'expired';
  end if;
  if not exists (select 1 from public.conversations c where c.id = p_conversation
    and c.tenant_id = p_tenant and c.owner_type = p_owner_type and c.owner_id = p_owner_id
    and (c.expires_at is null or c.expires_at > now())) then
    return 'not_found';
  end if;
  insert into public.action_checkpoints (id, conversation_id, tenant_id, state, expires_at)
  values (p_id, p_conversation, p_tenant, case when p_cancel then 'cancelled' else 'running' end, p_expires_at)
  on conflict (id) do nothing;
  if found then return 'claimed'; end if;
  select a.state into v_state from public.action_checkpoints a
    where a.id = p_id and a.conversation_id = p_conversation and a.tenant_id = p_tenant;
  return coalesce(v_state, 'not_found');
end;
$$;

create or replace function public.finish_action_checkpoint(
  p_id uuid, p_conversation uuid, p_tenant uuid, p_owner_type text,
  p_owner_id text, p_state text
) returns boolean
language plpgsql set search_path = '' as $$
begin
  if p_state is null or p_state not in ('succeeded','rejected','uncertain') then return false; end if;
  update public.action_checkpoints a set state = p_state, updated_at = now()
    where a.id = p_id and a.conversation_id = p_conversation and a.tenant_id = p_tenant and a.state = 'running'
    and exists (select 1 from public.conversations c where c.id = a.conversation_id and c.tenant_id = a.tenant_id
      and c.owner_type = p_owner_type and c.owner_id = p_owner_id);
  return found;
end;
$$;

revoke execute on function public.claim_action_checkpoint(uuid,uuid,uuid,text,text,timestamptz,boolean),
  public.finish_action_checkpoint(uuid,uuid,uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.claim_action_checkpoint(uuid,uuid,uuid,text,text,timestamptz,boolean),
  public.finish_action_checkpoint(uuid,uuid,uuid,text,text,text) to service_role;

-- Existing maintenance path; keep the original conversation/counter cleanup.
-- Retain metadata for at most one day after expiry, until the next purge.
create or replace function public.purge_expired()
returns void language sql set search_path = '' as $$
  delete from public.conversations where expires_at is not null and expires_at < now();
  delete from public.rate_counters where window_start < now() - interval '2 days';
  delete from public.action_checkpoints where expires_at < now() - interval '1 day';
$$;
