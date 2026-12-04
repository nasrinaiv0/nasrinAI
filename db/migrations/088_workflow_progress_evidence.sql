-- Read-only projection of durable action evidence after interrupted observation.
-- Keep existing workflow claims, ordering, permissions and retention unchanged.
create or replace function public.get_workflow_plan(p_id uuid,p_tenant uuid,p_owner text)
returns jsonb language sql stable security invoker set search_path='' as $$
 with candidates as (
   select w.id,w.version,w.expires_at,s.ordinal,s.state,
     case when w.expires_at>now() and s.state in ('pending','running')
          then coalesce(a.state,s.state) else s.state end as candidate
   from public.workflow_plans w
   join public.conversations c on c.id=w.conversation_id and c.tenant_id=w.tenant_id
   join public.workflow_steps s on s.workflow_id=w.id
   left join public.action_checkpoints a
     on a.id=s.action_id and a.conversation_id=w.conversation_id and a.tenant_id=w.tenant_id
   where w.id=p_id and w.tenant_id=p_tenant and c.owner_type='user' and c.owner_id=p_owner
     and (c.expires_at is null or c.expires_at>now())
 ), ordered as (
   select *, coalesce(bool_and(candidate='succeeded') over (
     order by ordinal rows between unbounded preceding and 1 preceding),true) as predecessors_verified
   from candidates
 ), evidence as (
   select id,version,expires_at,ordinal,
     case when predecessors_verified then candidate else state end as state
   from ordered
 )
 select jsonb_build_object('id',id,'version',version,'expires_at',expires_at,
   'status',case when expires_at<=now() then 'expired'
    when bool_and(state='succeeded') then 'succeeded'
    when bool_or(state in ('rejected','uncertain','cancelled')) then 'blocked'
    when bool_or(state='running') then 'running' else 'pending' end,
   'steps',jsonb_agg(jsonb_build_object('ordinal',ordinal,'state',state) order by ordinal))
 from evidence group by id,version,expires_at
$$;
revoke execute on function public.get_workflow_plan(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.get_workflow_plan(uuid,uuid,text) to service_role;
