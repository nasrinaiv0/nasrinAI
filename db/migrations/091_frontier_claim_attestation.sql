begin;
alter table public.owner_frontier_claims add column if not exists tenant_id text;
alter table public.owner_frontier_claims add column if not exists approval_digest text;
alter table public.owner_frontier_claims add column if not exists expires_at timestamptz;
create or replace function public.owner_frontier_claim_attested(p_owner text,p_id text,p_tenant text,p_digest text,p_expires timestamptz)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
begin
 if p_owner is null or p_owner !~ '^[A-Za-z0-9_-]{1,80}$' or p_id is null or p_id !~ '^[a-f0-9]{32}$'
 or p_tenant is null or p_tenant !~ '^[A-Za-z0-9._:-]{1,180}$' or p_digest is null or p_digest !~ '^[a-f0-9]{64}$'
 or p_expires is null or p_expires<=clock_timestamp() or p_expires>clock_timestamp()+interval '15 minutes' then return false; end if;
 insert into public.owner_frontier_claims(owner_id,approval_id,tenant_id,approval_digest,expires_at)
 values(p_owner,p_id,p_tenant,p_digest,p_expires) on conflict do nothing;
 return found;
end; $$;
revoke all on function public.owner_frontier_claim_attested(text,text,text,text,timestamptz) from public,anon,authenticated,service_role;
revoke insert on public.owner_frontier_claims from service_role;
grant execute on function public.owner_frontier_claim_attested(text,text,text,text,timestamptz) to service_role;
commit;
