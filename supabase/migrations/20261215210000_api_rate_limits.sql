-- Shared rate-limit counters for comment posts and quote reads.
-- Do not apply this file from an unattended agent against production.
-- Until it is applied, the app keeps the in-memory limiter. The shared path
-- runs only when SUPABASE_SERVICE_ROLE_KEY is set, and falls back if this
-- function is missing.

create table if not exists public.api_rate_limits (
  bucket text not null,
  subject text not null,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (bucket, subject, window_start)
);

alter table public.api_rate_limits enable row level security;

revoke all on table public.api_rate_limits from public, anon, authenticated;

create or replace function public.consume_rate_limit(
  p_bucket text,
  p_subject text,
  p_limit integer
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_window timestamptz;
  v_hits integer;
begin
  if p_bucket is null or length(trim(p_bucket)) = 0 or p_limit is null or p_limit < 1 then
    return false;
  end if;

  -- Fixed 60-second window shared by every instance. One row per subject per minute.
  v_window := to_timestamp(floor(extract(epoch from clock_timestamp()) / 60) * 60);

  insert into public.api_rate_limits as row (bucket, subject, window_start, hits)
  values (left(trim(p_bucket), 40), left(coalesce(p_subject, ''), 200), v_window, 1)
  on conflict (bucket, subject, window_start)
  do update set hits = row.hits + 1
  returning hits into v_hits;

  return v_hits <= p_limit;
end;
$$;

revoke all on function public.consume_rate_limit(text, text, integer) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, text, integer) to service_role;
