begin;
set local role service_role;
do $$ begin
 if not public.owner_frontier_claim_attested('attest-owner',repeat('1',32),'tenant-a',repeat('a',64),now()+interval '5 minutes') then raise exception 'claim failed'; end if;
 if public.owner_frontier_claim_attested('attest-owner',repeat('1',32),'tenant-b',repeat('b',64),now()+interval '5 minutes') then raise exception 'replay accepted'; end if;
 if public.owner_frontier_claim_attested('attest-owner',repeat('2',32),'tenant-a',repeat('a',64),now()-interval '1 minute') then raise exception 'expired claim accepted'; end if;
 if not exists(select 1 from public.owner_frontier_claims where owner_id='attest-owner' and approval_id=repeat('1',32) and tenant_id='tenant-a' and approval_digest=repeat('a',64)) then raise exception 'attestation mismatch'; end if;
end $$;
rollback;
