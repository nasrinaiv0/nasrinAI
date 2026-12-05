begin;
do $$ begin
  if has_table_privilege('anon','public.owner_frontier_evidence','SELECT')
    or has_table_privilege('authenticated','public.owner_frontier_evidence','INSERT')
    or has_table_privilege('authenticated','public.owner_frontier_claims','SELECT')
    or has_table_privilege('service_role','public.owner_frontier_evidence','UPDATE')
    or has_table_privilege('service_role','public.owner_frontier_claims','DELETE')
    or has_table_privilege('service_role','public.owner_frontier_claims','INSERT')
  then raise exception 'frontier privilege violation'; end if;
end $$;
set local role service_role;
select public.owner_frontier_claim_attested('test-owner',repeat('a',32),'tenant',repeat('a',64),now()+interval '5 minutes');
select public.owner_frontier_claim_attested('test-owner',repeat('a',32),'tenant',repeat('a',64),now()+interval '5 minutes');
insert into public.owner_frontier_evidence(owner_id,bundle_id,evidence_json) values ('test-owner',repeat('b',32),'{}'),('other-owner',repeat('b',32),'{}');
do $$ begin
 if (select count(*) from public.owner_frontier_claims where owner_id='test-owner')<>1 then raise exception 'duplicate claim'; end if;
 if (select count(*) from public.owner_frontier_evidence where owner_id='test-owner')<>1 then raise exception 'owner filter'; end if;
end $$;
rollback;
