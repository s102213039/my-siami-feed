-- 刪除 7 天前的 x_posts。可重複執行。只讓 service_role 呼叫。

create or replace function public.purge_old_x_posts(retention interval default interval '7 days')
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
  removed integer;
begin
  delete from public.x_posts
  where coalesce(created_at, fetched_at) < now() - retention;

  get diagnostics removed = row_count;
  return removed;
end;
$$;

revoke all on function public.purge_old_x_posts(interval) from public, anon, authenticated;
grant execute on function public.purge_old_x_posts(interval) to service_role;

comment on function public.purge_old_x_posts(interval) is
  '刪除 created_at（若為空則看 fetched_at）早於保留區間的 x_posts，預設 7 天。';
