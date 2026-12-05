begin;
insert into public.owner_frontier_evidence(owner_id,bundle_id,evidence_json,created_at)
values ('retention-test',repeat('1',32),'{}',now()-interval '91 days'),
       ('retention-test',repeat('2',32),'{}',now());
insert into public.owner_frontier_claims(owner_id,approval_id,created_at)
values ('retention-test',repeat('1',32),now()-interval '91 days');
do $$ begin
 if has_function_privilege('anon','public.owner_frontier_purge_expired()','EXECUTE') or has_function_privilege('authenticated','public.owner_frontier_purge_expired()','EXECUTE') then raise exception 'public purge privilege'; end if;
end $$;
set local role service_role;
select public.owner_frontier_purge_expired();
do $$ begin
 if (select count(*) from public.owner_frontier_evidence where owner_id='retention-test')<>1 then raise exception 'retention failure'; end if;
 if (select count(*) from public.owner_frontier_claims where owner_id='retention-test')<>1 then raise exception 'claim tombstone removed'; end if;
end $$;
rollback;
