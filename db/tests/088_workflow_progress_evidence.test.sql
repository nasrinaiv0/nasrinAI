\set ON_ERROR_STOP on
begin;
do $test$
declare
 t constant uuid := '00000000-0000-0000-0000-000000000001';
 c uuid; m uuid; w uuid := gen_random_uuid(); a uuid := gen_random_uuid(); b uuid := gen_random_uuid();
 own constant text := 'workflow-evidence-fixture';
 p jsonb;
begin
 insert into public.conversations(tenant_id,owner_type,owner_id) values(t,'user',own) returning id into c;
 insert into public.messages(conversation_id,tenant_id,role,content) values(c,t,'user','fictional task') returning id into m;
 if public.create_workflow_plan(w,c,t,own,m,1,array[a,b]) <> 'created' then raise exception 'plan'; end if;
 if public.workflow_step(w,t,own,1,'claim') <> 'claimed' then raise exception 'claim'; end if;
 if public.get_workflow_plan(w,t,own)#>>'{steps,0,state}' <> 'running' then raise exception 'missing evidence must remain running'; end if;
 -- Simulate existing action evidence (e.g. an earlier signed card) out of order.
 perform public.claim_action_checkpoint(b,c,t,'user',own,now()+interval '10 minutes',false);
 perform public.finish_action_checkpoint(b,c,t,'user',own,'succeeded');
 if public.get_workflow_plan(w,t,own)#>>'{steps,1,state}' <> 'pending' then raise exception 'out-of-order evidence'; end if;
 perform public.claim_action_checkpoint(a,c,t,'user',own,now()+interval '10 minutes',false);
 perform public.finish_action_checkpoint(a,c,t,'user',own,'succeeded');
 -- Do not call observe: both action checkpoints are durable, plan rows stale.
 p := public.get_workflow_plan(w,t,own);
 if p->>'status' <> 'succeeded' or p#>>'{steps,0,state}' <> 'succeeded' or p#>>'{steps,1,state}' <> 'succeeded' then raise exception 'read must recover durable evidence'; end if;
 if public.list_workflow_plans(c,t,own)#>>'{0,status}' <> 'succeeded' then raise exception 'list must recover evidence'; end if;
 if (select state from public.workflow_steps where workflow_id=w and ordinal=1) <> 'running' then raise exception 'read mutated workflow'; end if;
 if public.get_workflow_plan(w,t,'foreign') is not null or public.get_workflow_plan(w,gen_random_uuid(),own) is not null then raise exception 'foreign read'; end if;
 if has_function_privilege('anon','public.get_workflow_plan(uuid,uuid,text)','EXECUTE') or has_function_privilege('authenticated','public.get_workflow_plan(uuid,uuid,text)','EXECUTE') then raise exception 'client grant'; end if;
end;
$test$;
rollback;
