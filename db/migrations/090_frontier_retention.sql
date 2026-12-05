begin;
-- Service-only bounded evidence purge. Signed timestamps are checked by the
-- application; the database independently caps row residency by insertion time.
create or replace function public.owner_frontier_purge_expired()
returns bigint language plpgsql security definer set search_path = pg_catalog, public
as $$
declare removed bigint;
begin
  delete from public.owner_frontier_evidence
  where created_at < statement_timestamp() - interval '90 days';
  get diagnostics removed = row_count;
  return removed;
end;
$$;
revoke all on function public.owner_frontier_purge_expired() from public, anon, authenticated, service_role;
grant execute on function public.owner_frontier_purge_expired() to service_role;
-- Claims are intentionally retained as replay tombstones.
commit;
