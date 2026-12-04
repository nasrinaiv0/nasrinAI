\set ON_ERROR_STOP on
begin;
do $test$
declare
 t constant uuid := '00000000-0000-0000-0000-000000000001';
 c uuid; m uuid; w2 uuid := gen_random_uuid(); w uuid := gen_random_uuid(); a uuid := gen_random_uuid(); b uuid := gen_random_uuid();
 scope_owner constant text := 'workflow-fixture';
 p jsonb;
begin
 insert into public.conversations(tenant_id,owner_type,owner_id) values(t,'user',scope_owner) returning id into c;
 insert into public.messages(conversation_id,tenant_id,role,content) values(c,t,'user','fictional two-step task') returning id into m;
 if public.create_workflow_plan(w,c,t,scope_owner,m,1,array[a,b]) <> 'created' then raise exception 'create'; end if;
 if public.create_workflow_plan(w,c,t,scope_owner,m,1,array[a,b]) <> 'existing' then raise exception 'idempotent creation'; end if;
 if public.create_workflow_plan(w,c,t,scope_owner,m,1,array[b,a]) <> 'conflict' then raise exception 'immutable plan'; end if;
 if public.create_workflow_plan(gen_random_uuid(),c,t,'foreign',m,1,array[a,b]) <> 'not_found' then raise exception 'foreign create'; end if;
 if public.workflow_step(w,t,scope_owner,1,'observe') <> 'pending' then raise exception 'no evidence'; end if;
 if public.workflow_step(w,t,scope_owner,2,'claim') <> 'blocked' then raise exception 'dependency bypass'; end if;
 if public.workflow_step(w,t,'foreign',1,'claim') <> 'not_found' then raise exception 'foreign claim'; end if;
 if public.workflow_step(w,gen_random_uuid(),scope_owner,1,'claim') <> 'not_found' then raise exception 'foreign tenant'; end if;
 if public.workflow_step(w,t,scope_owner,1,'claim') <> 'claimed' then raise exception 'claim'; end if;
 if public.workflow_step(w,t,scope_owner,1,'claim') <> 'running' then raise exception 'duplicate claim'; end if;
 if public.workflow_step(w,t,scope_owner,1,'observe') <> 'running' then raise exception 'interrupted action must stay held'; end if;
 perform public.claim_action_checkpoint(a,c,t,'user',scope_owner,now()+interval '10 minutes',false);
 perform public.finish_action_checkpoint(a,c,t,'user',scope_owner,'succeeded');
 if public.workflow_step(w,t,scope_owner,1,'observe') <> 'succeeded' then raise exception 'evidence reconciliation'; end if;
 if public.workflow_step(w,t,scope_owner,2,'claim') <> 'claimed' then raise exception 'resume next step'; end if;
 perform public.claim_action_checkpoint(b,c,t,'user',scope_owner,now()+interval '10 minutes',false);
 perform public.finish_action_checkpoint(b,c,t,'user',scope_owner,'uncertain');
 if public.workflow_step(w,t,scope_owner,2,'observe') <> 'uncertain' then raise exception 'uncertain reconciliation'; end if;
 if public.workflow_step(w,t,scope_owner,2,'claim') <> 'uncertain' then raise exception 'unsafe replay'; end if;
 p := public.get_workflow_plan(w,t,scope_owner);
 if p->>'status' <> 'blocked' then raise exception 'false completion'; end if;
 if public.get_workflow_plan(w,t,'foreign') is not null then raise exception 'foreign read'; end if;
 if jsonb_array_length(public.list_workflow_plans(c,t,scope_owner)) <> 1 then raise exception 'owner list'; end if;
 if public.list_workflow_plans(c,t,'foreign') <> '[]'::jsonb then raise exception 'foreign list'; end if;
 if public.list_workflow_plans(c,gen_random_uuid(),scope_owner) <> '[]'::jsonb then raise exception 'foreign tenant list'; end if;
 if has_function_privilege('authenticated','public.list_workflow_plans(uuid,uuid,text)','EXECUTE') then raise exception 'client list grant'; end if;

 if has_table_privilege('authenticated','public.workflow_plans','SELECT') or has_function_privilege('anon','public.workflow_step(uuid,uuid,text,integer,text)','EXECUTE') then raise exception 'browser grants'; end if;
 if public.create_workflow_plan(w2,c,t,scope_owner,m,2,array[a]) <> 'created' then raise exception 'version 2'; end if;
 if public.workflow_step(w2,t,scope_owner,1,'observe') <> 'succeeded' then raise exception 'reuse verified evidence'; end if;
 if public.get_workflow_plan(w2,t,scope_owner)->>'status' <> 'succeeded' then raise exception 'verified completion'; end if;
 update public.workflow_plans set expires_at=now()-interval '25 hours' where id=w2;
 if public.workflow_step(w2,t,scope_owner,1,'claim') <> 'expired' then raise exception 'expiry'; end if;
 perform public.purge_expired();
 if exists(select 1 from public.workflow_plans where id=w2) then raise exception 'retention'; end if;
 perform public.delete_user_data(t,scope_owner);
 if exists(select 1 from public.workflow_plans where id=w) then raise exception 'erasure'; end if;
end;
$test$;
rollback;
