-- ---------------------------------------------------------------- distributed API rate limits
create table if not exists public.api_rate_limits (
  key text primary key check (length(key) <= 128),
  hits integer not null check (hits > 0),
  reset_at timestamptz not null
);

create index if not exists api_rate_limits_reset_idx
  on public.api_rate_limits (reset_at);

alter table public.api_rate_limits enable row level security;
revoke all on table public.api_rate_limits from public, anon, authenticated;
grant all on table public.api_rate_limits to service_role;

create or replace function public.consume_api_rate_limit(p_key text, p_window_ms integer)
returns integer
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_now timestamptz := clock_timestamp();
  v_count integer;
begin
  if p_key is null or length(p_key) > 128
    or p_window_ms is null or p_window_ms < 1 or p_window_ms > 86400000 then
    raise exception 'Invalid rate limit parameters' using errcode = '22023';
  end if;

  insert into public.api_rate_limits as current_limit (key, hits, reset_at)
  values (p_key, 1, v_now + (p_window_ms * interval '1 millisecond'))
  on conflict (key) do update
    set hits = case
          when current_limit.reset_at <= v_now then 1
          else current_limit.hits + 1
        end,
        reset_at = case
          when current_limit.reset_at <= v_now
            then v_now + (p_window_ms * interval '1 millisecond')
          else current_limit.reset_at
        end
  returning hits into v_count;

  delete from public.api_rate_limits as expired
  using (
    select key
    from public.api_rate_limits
    where reset_at < v_now - interval '1 day'
    order by reset_at
    limit 100
    for update skip locked
  ) as stale
  where expired.key = stale.key;

  return v_count;
end;
$function$;

revoke all on function public.consume_api_rate_limit(text, integer) from public, anon, authenticated;
grant execute on function public.consume_api_rate_limit(text, integer) to service_role;
