-- Server-only workflow foundation. Plan claims never grant tool authorization.
-- The existing signed-confirmation path remains the sole authority for writes.
create table if not exists public.workflow_plans (
  id uuid primary key,
  conversation_id uuid not null,
  tenant_id uuid not null,
  user_message_id uuid not null references public.messages(id) on delete cascade,
  version integer not null check (version between 1 and 100),
  action_ids uuid[] not null check (cardinality(action_ids) between 1 and 32),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  foreign key (conversation_id,tenant_id) references public.conversations(id,tenant_id) on delete cascade,
  unique (conversation_id,user_message_id,version)
);
create table if not exists public.workflow_steps (
  workflow_id uuid not null references public.workflow_plans(id) on delete cascade,
  ordinal integer not null check (ordinal between 1 and 32),
  action_id uuid not null,
  state text not null default 'pending' check (state in ('pending','running','succeeded','rejected','uncertain','cancelled')),
  updated_at timestamptz not null default now(),
  primary key (workflow_id,ordinal),
  unique (workflow_id,action_id)
);
create index if not exists workflow_plans_expiry_idx on public.workflow_plans(expires_at);
create index if not exists workflow_plans_message_idx on public.workflow_plans(user_message_id);
alter table public.workflow_plans enable row level security;
alter table public.workflow_steps enable row level security;
revoke all on public.workflow_plans,public.workflow_steps from public,anon,authenticated;
grant select,insert,update,delete on public.workflow_plans,public.workflow_steps to service_role;

create or replace function public.create_workflow_plan(
 p_id uuid,p_conversation uuid,p_tenant uuid,p_owner text,p_message uuid,p_version integer,p_actions uuid[]
) returns text language plpgsql set search_path='' as $$
declare v_expiry timestamptz; v_prior public.workflow_plans%rowtype;
begin
 if p_id is null or p_version is null or p_version not between 1 and 100
    or p_actions is null or cardinality(p_actions) not between 1 and 32
    or array_ndims(p_actions)<>1 or array_position(p_actions,null) is not null
    or (select count(distinct x) from unnest(p_actions) x)<>cardinality(p_actions) then return 'invalid'; end if;
 -- Lock the owner conversation to serialize plan creation and message deletion.
 perform 1 from public.conversations c where c.id=p_conversation and c.tenant_id=p_tenant
   and c.owner_type='user' and c.owner_id=p_owner
   and (c.expires_at is null or c.expires_at>now()) for update;
 if not found then return 'not_found'; end if;
 select m.created_at+interval '24 hours' into v_expiry from public.messages m
   where m.id=p_message and m.conversation_id=p_conversation and m.tenant_id=p_tenant and m.role='user' for key share;
 if not found then return 'not_found'; end if;
 if v_expiry<=now() then return 'expired'; end if;
 insert into public.workflow_plans(id,conversation_id,tenant_id,user_message_id,version,action_ids,expires_at)
 values(p_id,p_conversation,p_tenant,p_message,p_version,p_actions,v_expiry)
 on conflict do nothing;
 if found then
   insert into public.workflow_steps(workflow_id,ordinal,action_id)
     select p_id,n::integer,a from unnest(p_actions) with ordinality as s(a,n);
   return 'created';
 end if;
 select * into v_prior from public.workflow_plans w where w.id=p_id and w.conversation_id=p_conversation and w.tenant_id=p_tenant;
 if found and v_prior.user_message_id=p_message and v_prior.version=p_version and v_prior.action_ids=p_actions then return 'existing'; end if;
 return 'conflict';
end; $$;

create or replace function public.workflow_step(
 p_id uuid,p_tenant uuid,p_owner text,p_ordinal integer,p_op text
) returns text language plpgsql set search_path='' as $$
declare w public.workflow_plans%rowtype; s public.workflow_steps%rowtype; v_evidence text;
begin
 if p_op is null or p_op not in ('claim','observe') then return 'invalid'; end if;
 -- Serialize all transitions of a plan, including competing step claims.
 select wp.* into w from public.workflow_plans wp join public.conversations c on c.id=wp.conversation_id and c.tenant_id=wp.tenant_id
 where wp.id=p_id and wp.tenant_id=p_tenant and c.owner_type='user' and c.owner_id=p_owner
 and (c.expires_at is null or c.expires_at>now()) for update of wp;
 if not found then return 'not_found'; end if;
 if w.expires_at<=now() then return 'expired'; end if;
 select * into s from public.workflow_steps where workflow_id=p_id and ordinal=p_ordinal;
 if not found then return 'not_found'; end if;
 if s.state in ('succeeded','rejected','uncertain','cancelled') then return s.state; end if;
 if exists(select 1 from public.workflow_steps where workflow_id=p_id and ordinal<p_ordinal and state<>'succeeded') then return 'blocked'; end if;
 select a.state into v_evidence from public.action_checkpoints a
 where a.id=s.action_id and a.conversation_id=w.conversation_id and a.tenant_id=w.tenant_id;
 if found then
   update public.workflow_steps set state=v_evidence,updated_at=now() where workflow_id=p_id and ordinal=p_ordinal;
   return v_evidence;
 end if;
 if p_op='claim' and s.state='pending' then
   update public.workflow_steps set state='running',updated_at=now() where workflow_id=p_id and ordinal=p_ordinal;
   return 'claimed';
 end if;
 -- Missing evidence never converts running into pending or succeeded.
 return s.state;
end; $$;

create or replace function public.get_workflow_plan(p_id uuid,p_tenant uuid,p_owner text)
returns jsonb language sql stable set search_path='' as $$
 select jsonb_build_object('id',w.id,'version',w.version,'expires_at',w.expires_at,
   'status',case when w.expires_at<=now() then 'expired'
    when bool_and(s.state='succeeded') then 'succeeded'
    when bool_or(s.state in ('rejected','uncertain','cancelled')) then 'blocked'
    when bool_or(s.state='running') then 'running' else 'pending' end,
   'steps',jsonb_agg(jsonb_build_object('ordinal',s.ordinal,'state',s.state) order by s.ordinal))
 from public.workflow_plans w join public.conversations c on c.id=w.conversation_id and c.tenant_id=w.tenant_id
 join public.workflow_steps s on s.workflow_id=w.id
 where w.id=p_id and w.tenant_id=p_tenant and c.owner_type='user' and c.owner_id=p_owner
 and (c.expires_at is null or c.expires_at>now())
 group by w.id
$$;

create or replace function public.list_workflow_plans(p_conversation uuid,p_tenant uuid,p_owner text)
returns jsonb language sql stable set search_path='' as $$
 select coalesce(jsonb_agg(public.get_workflow_plan(w.id,p_tenant,p_owner) order by w.created_at desc,w.version desc),'[]'::jsonb)
 from (select p.id,p.created_at,p.version from public.workflow_plans p
 join public.conversations c on c.id=p.conversation_id and c.tenant_id=p.tenant_id
 where p.conversation_id=p_conversation and p.tenant_id=p_tenant and c.owner_type='user' and c.owner_id=p_owner
 and p.expires_at>now() and (c.expires_at is null or c.expires_at>now())
 order by p.created_at desc,p.version desc limit 20) w
$$;
revoke execute on function public.list_workflow_plans(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.list_workflow_plans(uuid,uuid,text) to service_role;

revoke execute on function public.create_workflow_plan(uuid,uuid,uuid,text,uuid,integer,uuid[]),
 public.workflow_step(uuid,uuid,text,integer,text),public.get_workflow_plan(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.create_workflow_plan(uuid,uuid,uuid,text,uuid,integer,uuid[]),
 public.workflow_step(uuid,uuid,text,integer,text),public.get_workflow_plan(uuid,uuid,text) to service_role;

create or replace function public.purge_expired()
returns void language sql set search_path='' as $$
 delete from public.conversations where expires_at is not null and expires_at<now();
 delete from public.rate_counters where window_start<now()-interval '2 days';
 delete from public.action_checkpoints where expires_at<now()-interval '1 day';
 delete from public.workflow_plans where expires_at<now()-interval '1 day';
$$;
