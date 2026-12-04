\set ON_ERROR_STOP on
begin;
do $test$
declare
  t constant uuid := '00000000-0000-0000-0000-000000000001';
  c uuid;
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  x timestamptz := now() + interval '10 minutes';
begin
  if has_table_privilege('anon','public.action_checkpoints','SELECT') or
     has_table_privilege('authenticated','public.action_checkpoints','INSERT') or
     has_function_privilege('anon','public.claim_action_checkpoint(uuid,uuid,uuid,text,text,timestamptz,boolean)','EXECUTE') or
     has_function_privilege('authenticated','public.finish_action_checkpoint(uuid,uuid,uuid,text,text,text)','EXECUTE') then
    raise exception 'browser role has checkpoint privileges';
  end if;
  if not (select relrowsecurity from pg_class where oid = 'public.action_checkpoints'::regclass) then
    raise exception 'checkpoint RLS disabled';
  end if;
  insert into public.conversations(tenant_id,owner_type,owner_id) values (t,'user','checkpoint-fixture') returning id into c;
  if public.claim_action_checkpoint(a,c,t,'user','foreign',x,false) <> 'not_found' then raise exception 'foreign owner claim'; end if;
  if public.claim_action_checkpoint(a,c,gen_random_uuid(),'user','checkpoint-fixture',x,false) <> 'not_found' then raise exception 'foreign tenant claim'; end if;
  if public.claim_action_checkpoint(a,c,t,'user','checkpoint-fixture',x,false) <> 'claimed' then raise exception 'first claim'; end if;
  if public.claim_action_checkpoint(a,c,t,'user','checkpoint-fixture',x,true) <> 'running' then raise exception 'duplicate claim'; end if;
  if public.finish_action_checkpoint(a,c,t,'user','foreign','succeeded') then raise exception 'foreign finish'; end if;
  if not public.finish_action_checkpoint(a,c,t,'user','checkpoint-fixture','uncertain') then raise exception 'finish failed'; end if;
  if public.finish_action_checkpoint(a,c,t,'user','checkpoint-fixture','succeeded') then raise exception 'terminal state overwritten'; end if;
  if public.claim_action_checkpoint(a,c,t,'user','checkpoint-fixture',x,false) <> 'uncertain' then raise exception 'uncertain replay'; end if;
  if public.claim_action_checkpoint(b,c,t,'user','checkpoint-fixture',x,true) <> 'claimed' then raise exception 'cancel claim'; end if;
  if public.claim_action_checkpoint(b,c,t,'user','checkpoint-fixture',x,false) <> 'cancelled' then raise exception 'cancel replay'; end if;
  if public.claim_action_checkpoint(gen_random_uuid(),c,t,'user','checkpoint-fixture',now()-interval '1 second',false) <> 'expired' then raise exception 'expired claim'; end if;
  update public.action_checkpoints set expires_at=now()-interval '25 hours' where id=b;
  perform public.purge_expired();
  if exists (select 1 from public.action_checkpoints where id=b) then raise exception 'retention purge failed'; end if;
  perform public.delete_user_data(t,'checkpoint-fixture');
  if exists (select 1 from public.action_checkpoints where id=a) then raise exception 'account erasure cascade failed'; end if;
end;
$test$;
rollback;
