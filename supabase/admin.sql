-- Real Estate Marathon - additive admin schema
-- Run in Supabase SQL Editor after schema.sql.

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

do $$ begin
  create type admin_role as enum ('super_admin', 'admin', 'volunteer');
exception when duplicate_object then null;
end $$;

create table if not exists admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  full_name text not null,
  role admin_role not null default 'admin',
  password_salt text not null,
  password_hash text not null,
  totp_secret_enc text,
  is_active boolean not null default true,
  must_change_password boolean not null default true,
  failed_attempts int not null default 0,
  locked_until timestamptz,
  last_login_at timestamptz,
  created_at timestamptz not null default now()
);
alter table admin_users add column if not exists totp_confirmed boolean not null default false;
alter table admin_users add column if not exists totp_recovery_codes_hashes text[] not null default '{}'::text[];

create table if not exists admin_login_challenges (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references admin_users(id) on delete cascade,
  token_hash text not null unique,
  failed_attempts int not null default 0,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists admin_login_challenges_expiry_idx on admin_login_challenges(expires_at);

create or replace function record_admin_login_failure(p_admin_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_attempts int;
  v_locked_until timestamptz;
begin
  update admin_users
  set failed_attempts = failed_attempts + 1,
      locked_until = case
        when failed_attempts + 1 >= 5 then now() + interval '15 minutes'
        else null
      end
  where id = p_admin_id
  returning failed_attempts, locked_until into v_attempts, v_locked_until;
  if v_attempts is null then
    return null;
  end if;
  return jsonb_build_object('failedAttempts', v_attempts, 'lockedUntil', v_locked_until);
end $$;

revoke all on function record_admin_login_failure(uuid) from public, anon, authenticated;
grant execute on function record_admin_login_failure(uuid) to service_role;

create or replace function record_admin_login_challenge_failure(p_challenge_id uuid)
returns int language plpgsql security definer set search_path = public as $$
declare
  v_attempts int;
begin
  update admin_login_challenges
  set failed_attempts = failed_attempts + 1
  where id = p_challenge_id and expires_at > now()
  returning failed_attempts into v_attempts;
  if v_attempts is null then
    return null;
  end if;
  if v_attempts >= 5 then
    delete from admin_login_challenges where id = p_challenge_id;
  end if;
  return v_attempts;
end $$;

revoke all on function record_admin_login_challenge_failure(uuid) from public, anon, authenticated;
grant execute on function record_admin_login_challenge_failure(uuid) to service_role;

create table if not exists admin_sessions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references admin_users(id) on delete cascade,
  token_hash text not null unique,
  ip text,
  user_agent text,
  expires_at timestamptz not null,
  last_seen_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists admin_sessions_admin_idx on admin_sessions(admin_id);
create index if not exists admin_sessions_expiry_idx on admin_sessions(expires_at);

create or replace function protect_last_active_super_admin()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_remaining int;
begin
  if old.role = 'super_admin' and old.is_active
    and (tg_op = 'DELETE' or new.role <> 'super_admin' or not new.is_active) then
    perform pg_advisory_xact_lock(hashtext('admin-users-last-super-admin'));
    select count(*) into v_remaining
    from admin_users
    where role = 'super_admin' and is_active and id <> old.id;
    if v_remaining = 0 then
      raise exception using errcode = '23514', message = 'last_active_super_admin';
    end if;
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end $$;

drop trigger if exists admin_users_last_super_admin_guard on admin_users;
create trigger admin_users_last_super_admin_guard
before update of role, is_active on admin_users
for each row execute function protect_last_active_super_admin();
drop trigger if exists admin_users_last_super_admin_delete_guard on admin_users;
create trigger admin_users_last_super_admin_delete_guard
before delete on admin_users
for each row execute function protect_last_active_super_admin();

revoke all on function protect_last_active_super_admin() from public, anon, authenticated;

create or replace function consume_admin_recovery_code(p_admin_id uuid, p_code_hash text)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_admin_id uuid;
begin
  update admin_users
  set totp_recovery_codes_hashes = array_remove(totp_recovery_codes_hashes, p_code_hash)
  where id = p_admin_id and p_code_hash = any(totp_recovery_codes_hashes)
  returning id into v_admin_id;
  return v_admin_id is not null;
end $$;

revoke all on function consume_admin_recovery_code(uuid, text) from public, anon, authenticated;
grant execute on function consume_admin_recovery_code(uuid, text) to service_role;

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references admin_users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  before jsonb,
  after jsonb,
  reason text,
  ip text,
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_created_idx on audit_logs(created_at desc);
create index if not exists audit_logs_admin_idx on audit_logs(admin_id, created_at desc);

create or replace function prevent_audit_log_mutation()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  raise exception 'audit logs are append-only';
end $$;

drop trigger if exists audit_logs_append_only on audit_logs;
create trigger audit_logs_append_only
before update or delete on audit_logs
for each row execute function prevent_audit_log_mutation();

revoke all on function prevent_audit_log_mutation() from public, anon, authenticated;

create table if not exists event_settings (
  id int primary key default 1 check (id = 1),
  event_start timestamptz not null,
  registration_open_at timestamptz,
  registration_close_at timestamptz,
  registration_override text not null default 'auto' check (registration_override in ('auto','force_open','force_closed')),
  capacity jsonb not null default '{"3k":1000,"5k":1000,"10k":1000,"21k":500}'::jsonb,
  pricing jsonb not null default '{"baseFamilyPassPaise":9900,"includedFamilyMembers":5,"extraMemberPaise":9900,"processingFeePaise":0}'::jsonb,
  pending_hold_minutes int not null default 30,
  announcement text,
  announcement_active boolean not null default false,
  maintenance_mode boolean not null default false,
  updated_by uuid references admin_users(id),
  updated_at timestamptz not null default now()
);
alter table event_settings add column if not exists id_proof_retention_days int not null default 90
  check (id_proof_retention_days between 1 and 3650);

create table if not exists checkins (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references registrations(id) on delete cascade,
  family_member_id uuid references family_members(id) on delete cascade,
  bib_number int not null,
  kit_collected_at timestamptz,
  checked_in_at timestamptz,
  collected_by_name text,
  kit_collected_by_name text,
  checked_in_by_name text,
  admin_id uuid references admin_users(id),
  created_at timestamptz not null default now(),
  unique (registration_id, family_member_id)
);
alter table checkins add column if not exists registration_id uuid references registrations(id) on delete cascade;
alter table checkins add column if not exists family_member_id uuid references family_members(id) on delete cascade;
alter table checkins add column if not exists bib_number int;
alter table checkins add column if not exists kit_collected_at timestamptz;
alter table checkins add column if not exists checked_in_at timestamptz;
alter table checkins add column if not exists collected_by_name text;
alter table checkins add column if not exists kit_collected_by_name text;
alter table checkins add column if not exists checked_in_by_name text;
alter table checkins add column if not exists admin_id uuid references admin_users(id);
create unique index if not exists checkins_primary_runner_idx
  on checkins (registration_id) where family_member_id is null;
create unique index if not exists checkins_family_member_idx
  on checkins (registration_id, family_member_id) where family_member_id is not null;
create index if not exists family_members_bib_number_idx
  on family_members (bib_number) where bib_number is not null;
create index if not exists newsletter_subscribers_email_trgm_idx
  on newsletter_subscribers using gin (email gin_trgm_ops);
create index if not exists newsletter_subscribers_export_created_idx
  on newsletter_subscribers (created_at desc, id);

insert into event_settings (
  id, event_start, registration_open_at, registration_close_at
) values (
  1,
  coalesce(nullif(current_setting('app.event_start', true), '')::timestamptz, '2027-03-07T05:00:00+05:30'::timestamptz),
  null,
  null
) on conflict (id) do nothing;

alter table registrations add column if not exists cancelled_at timestamptz;
alter table registrations add column if not exists cancel_reason text;
alter table registrations add column if not exists cancelled_by uuid references admin_users(id);
alter table registrations add column if not exists internal_notes text;

create index if not exists registrations_status_category_created_idx
  on registrations(status, category, created_at desc);
create index if not exists registrations_bib_number_idx
  on registrations(bib_number);
create index if not exists registrations_full_name_trgm_idx
  on registrations using gin (full_name gin_trgm_ops);
create index if not exists registrations_email_lower_idx
  on registrations(lower(email));
create index if not exists registrations_mobile_search_idx
  on registrations(mobile);
create index if not exists registrations_export_created_idx
  on registrations (created_at, id);
create index if not exists registrations_export_bib_idx
  on registrations (bib_number, id) where bib_number is not null;
create index if not exists family_members_export_created_idx
  on family_members (created_at, id);
create index if not exists registrations_email_trgm_idx
  on registrations using gin (email gin_trgm_ops);
create index if not exists registrations_mobile_trgm_idx
  on registrations using gin (mobile gin_trgm_ops);
create index if not exists registrations_reference_trgm_idx
  on registrations using gin (reference gin_trgm_ops);
create index if not exists registrations_pending_capacity_idx
  on registrations (category, created_at)
  where status = 'pending_payment';
create index if not exists registrations_confirmed_capacity_idx
  on registrations (category)
  where status = 'confirmed';
create index if not exists family_members_category_registration_idx
  on family_members (category, registration_id);
create index if not exists registrations_id_proof_cleanup_idx
  on registrations (id) where id_proof_path is not null and id_proof_path <> '';

create or replace function admin_dashboard(p_now timestamptz default now())
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_confirmed bigint;
  v_revenue bigint;
  v_pending bigint;
  v_today bigint;
  v_pending_24h jsonb;
  v_category jsonb;
  v_tshirts jsonb;
  v_timeseries jsonb;
begin
  select count(*) into v_confirmed from registrations where status = 'confirmed';
  select coalesce(sum(amount_paise), 0) into v_revenue
  from payments where status = 'paid';
  select count(*) into v_pending
  from registrations where status = 'pending_payment';
  select count(*) into v_today
  from registrations
  where created_at >= date_trunc('day', p_now);

  select coalesce(jsonb_object_agg(category, category_count), '{}'::jsonb)
  into v_category
  from (
    select category, count(*)::int category_count
    from (
      select category
      from registrations
      where status = 'confirmed'
      union all
      select fm.category
      from family_members fm
      join registrations r on r.id = fm.registration_id
      where r.status = 'confirmed'
    ) confirmed_participants
    group by category
  ) c;

  select coalesce(jsonb_object_agg(tshirt_size, tshirt_count), '{}'::jsonb)
  into v_tshirts
  from (
    select tshirt_size, count(*)::int tshirt_count
    from registrations where tshirt_size is not null
    group by tshirt_size
  ) t;

  select coalesce(jsonb_agg(jsonb_build_object(
    'date', registration_day,
    'count', day_count
  ) order by registration_day), '[]'::jsonb)
  into v_timeseries
  from (
    select date_trunc('day', created_at)::date as registration_day, count(*)::int day_count
    from registrations
    where created_at >= p_now - interval '30 days'
    group by 1
  ) d;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', id,
    'reference', reference,
    'fullName', full_name,
    'category', category,
    'createdAt', created_at
  ) order by created_at), '[]'::jsonb)
  into v_pending_24h
  from (
    select id, reference, full_name, category, created_at
    from registrations
    where status = 'pending_payment'
      and created_at < p_now - interval '24 hours'
    order by created_at
    limit 25
  ) pending;

  return jsonb_build_object(
    'confirmed', v_confirmed,
    'revenuePaise', v_revenue,
    'pending', v_pending,
    'today', v_today,
    'categoryCounts', coalesce(v_category, '{}'::jsonb),
    'tshirtCounts', coalesce(v_tshirts, '{}'::jsonb),
    'registrationSeries', coalesce(v_timeseries, '[]'::jsonb),
    'pendingOlderThan24h', coalesce(v_pending_24h, '[]'::jsonb)
  );
end $$;

revoke all on function admin_dashboard(timestamptz) from public, anon, authenticated;
grant execute on function admin_dashboard(timestamptz) to service_role;

create or replace function admin_confirmed_category_counts()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(category, total), '{}'::jsonb)
  from (
    select category, count(*)::int as total
    from (
      select r.category
      from registrations r
      where r.status = 'confirmed'
      union all
      select fm.category
      from family_members fm
      join registrations r on r.id = fm.registration_id
      where r.status = 'confirmed'
    ) confirmed
    group by category
  ) counts;
$$;

revoke all on function admin_confirmed_category_counts() from public, anon, authenticated;
grant execute on function admin_confirmed_category_counts() to service_role;

create or replace function public_category_capacity(p_now timestamptz default now())
returns jsonb language sql stable security definer set search_path = public as $$
  with settings as (
  select coalesce(
    (select pending_hold_minutes from event_settings where id = 1),
    30
  ) as hold_minutes
  ),
  active_entries as (
    select r.category
    from registrations r
    cross join settings s
    where r.status = 'confirmed'
       or (r.status = 'pending_payment'
           and r.created_at >= p_now - make_interval(mins => s.hold_minutes))
    union all
    select fm.category
    from family_members fm
    join registrations r on r.id = fm.registration_id
    cross join settings s
    where r.status = 'confirmed'
       or (r.status = 'pending_payment'
           and r.created_at >= p_now - make_interval(mins => s.hold_minutes))
  )
  select coalesce(jsonb_object_agg(category, total), '{}'::jsonb)
  from (
    select category, count(*)::int as total
    from active_entries
    group by category
  ) counts;
$$;

revoke all on function public_category_capacity(timestamptz) from public, anon, authenticated;
grant execute on function public_category_capacity(timestamptz) to service_role;

create or replace function admin_tshirt_counts()
returns jsonb language sql stable security definer set search_path = public as $$
  with participants as (
    select tshirt_size, category from registrations
    union all
    select tshirt_size, category from family_members
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'tshirtSize', tshirt_size,
    'category', category,
    'count', total
  ) order by tshirt_size, category), '[]'::jsonb)
  from (
    select tshirt_size, category, count(*)::int as total
    from participants
    group by tshirt_size, category
  ) counts;
$$;

revoke all on function admin_tshirt_counts() from public, anon, authenticated;
grant execute on function admin_tshirt_counts() to service_role;

create or replace function admin_bib_timing_page(p_after_bib int default null, p_after_id uuid default null, p_limit int default 500)
returns jsonb language sql stable security definer set search_path = public as $$
  with participants as (
    select
      r.bib_number,
      r.id as participant_id,
      r.reference,
      r.full_name,
      r.category,
      r.status,
      'runner'::text as participant_type
    from registrations r
    where r.bib_number is not null
    union all
    select
      fm.bib_number,
      fm.id as participant_id,
      r.reference,
      fm.full_name,
      fm.category,
      r.status,
      'family'::text as participant_type
    from family_members fm
    join registrations r on r.id = fm.registration_id
    where fm.bib_number is not null
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'bibNumber', page.bib_number,
    'id', page.participant_id,
    'reference', page.reference,
    'name', page.full_name,
    'category', page.category,
    'status', page.status,
    'participantType', page.participant_type
  ) order by page.bib_number, page.participant_id), '[]'::jsonb)
  from (
    select *
    from participants
    where p_after_bib is null
       or (bib_number, participant_id) > (p_after_bib, p_after_id)
    order by bib_number, participant_id
    limit greatest(1, least(coalesce(p_limit, 500), 500))
  ) page;
$$;

revoke all on function admin_bib_timing_page(int, uuid, int) from public, anon, authenticated;
grant execute on function admin_bib_timing_page(int, uuid, int) to service_role;

create or replace function expire_pending_registrations(p_cutoff timestamptz, p_limit int default 100)
returns table (id uuid, reference text, full_name text, email text)
language sql security definer set search_path = public as $$
  with candidates as (
    select r.id
    from registrations r
    where r.status = 'pending_payment'
      and r.created_at < p_cutoff
      and not exists (
        select 1
        from payments p
        where p.registration_id = r.id
          and p.status = 'paid'
      )
    order by r.created_at, r.id
    for update skip locked
    limit greatest(1, least(coalesce(p_limit, 100), 500))
  ),
  expired as (
    update registrations r
    set status = 'cancelled',
        cancelled_at = now(),
        cancel_reason = 'Payment hold expired',
        updated_at = now()
    from candidates c
    where r.id = c.id
      and r.status = 'pending_payment'
    returning r.id, r.reference, r.full_name, r.email
  )
  select expired.id, expired.reference, expired.full_name, expired.email from expired;
$$;

revoke all on function expire_pending_registrations(timestamptz, int) from public, anon, authenticated;
grant execute on function expire_pending_registrations(timestamptz, int) to service_role;

create or replace function clear_expired_id_proof_paths(p_rows jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare
  v_updated int;
begin
  update registrations r
  set id_proof_path = ''
  from jsonb_to_recordset(coalesce(p_rows, '[]'::jsonb)) as item(id uuid, path text)
  where r.id = item.id
    and r.id_proof_path = item.path;
  get diagnostics v_updated = row_count;
  return v_updated;
end $$;

revoke all on function clear_expired_id_proof_paths(jsonb) from public, anon, authenticated;
grant execute on function clear_expired_id_proof_paths(jsonb) to service_role;

alter table payments add column if not exists refund_id text;
alter table payments add column if not exists refunded_at timestamptz;
alter table payments add column if not exists refund_amount_paise int;
alter table payments add column if not exists refund_reason text;
alter table payments add column if not exists reconciliation_checked_at timestamptz;

create or replace function admin_payment_status_counts()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(status, total), '{}'::jsonb)
  from (
    select status, count(*) as total
    from payments
    group by status
  ) counts;
$$;

revoke all on function admin_payment_status_counts() from public, anon, authenticated;
grant execute on function admin_payment_status_counts() to service_role;

alter table enquiries add column if not exists assigned_to uuid references admin_users(id);
alter table enquiries add column if not exists handled_by uuid references admin_users(id);
alter table enquiries add column if not exists internal_notes text;
alter table enquiries add column if not exists resolved_at timestamptz;
do $$ begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'enquiries_status_check'
      and conrelid = 'public.enquiries'::regclass
  ) then
    alter table public.enquiries add constraint enquiries_status_check
      check (status in ('new','in_progress','resolved','spam'));
  end if;
end $$;

create or replace function reserve_capacity(p_category text)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_capacity int;
  v_hold int;
  v_count int;
begin
  perform pg_advisory_xact_lock(hashtext(coalesce(p_category, '')));
  select pending_hold_minutes into v_hold
  from event_settings where id = 1;
  v_hold := coalesce(v_hold, 30);
  select coalesce((capacity->>p_category)::int, 0)
  into v_capacity
  from event_settings where id = 1;

  select count(*) into v_count
  from (
    select id
    from registrations
    where category = p_category
      and (
        status = 'confirmed'
        or (status = 'pending_payment' and created_at >= now() - make_interval(mins => v_hold))
      )
    union all
    select fm.id
    from family_members fm
    join registrations r on r.id = fm.registration_id
    where fm.category = p_category
      and (
        r.status = 'confirmed'
        or (r.status = 'pending_payment' and r.created_at >= now() - make_interval(mins => v_hold))
      )
  ) used;

  return v_count < v_capacity;
end $$;

revoke all on function reserve_capacity(text) from public, anon, authenticated;

create or replace function registrations_capacity_trigger()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not reserve_capacity(NEW.category) then
    raise exception 'sold_out';
  end if;
  return NEW;
end $$;

drop trigger if exists registrations_capacity_check on registrations;
create trigger registrations_capacity_check
before insert on registrations
for each row execute function registrations_capacity_trigger();

create or replace function family_members_capacity_trigger()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not reserve_capacity(NEW.category) then
    raise exception 'sold_out';
  end if;
  return NEW;
end $$;

drop trigger if exists family_members_capacity_check on family_members;
create trigger family_members_capacity_check
before insert on family_members
for each row execute function family_members_capacity_trigger();

create or replace function create_registration_with_family(p_registration jsonb, p_family jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_registration registrations%rowtype;
  v_member jsonb;
  v_category text;
begin
  for v_category in
    select category
    from (
      select p_registration->>'category' as category
      union
      select member->>'category'
      from jsonb_array_elements(coalesce(p_family, '[]'::jsonb)) as family(member)
    ) requested_categories
    where category is not null
    order by category
  loop
    perform pg_advisory_xact_lock(hashtext(v_category));
  end loop;

  insert into registrations (
    profile_id, full_name, gender, date_of_birth, blood_group, nationality,
    category, tshirt_size, bib_name, mobile, alt_mobile, email, address_line1,
    society_name, pincode, city, state, emergency_name, emergency_mobile,
    emergency_relationship, photo_path, id_proof_path, community, medical,
    running, declarations, amount_paise
  ) values (
    nullif(p_registration->>'profile_id', '')::uuid,
    p_registration->>'full_name',
    p_registration->>'gender',
    (p_registration->>'date_of_birth')::date,
    p_registration->>'blood_group',
    p_registration->>'nationality',
    p_registration->>'category',
    p_registration->>'tshirt_size',
    nullif(p_registration->>'bib_name', ''),
    p_registration->>'mobile',
    nullif(p_registration->>'alt_mobile', ''),
    p_registration->>'email',
    p_registration->>'address_line1',
    nullif(p_registration->>'society_name', ''),
    p_registration->>'pincode',
    p_registration->>'city',
    p_registration->>'state',
    p_registration->>'emergency_name',
    p_registration->>'emergency_mobile',
    p_registration->>'emergency_relationship',
    p_registration->>'photo_path',
    p_registration->>'id_proof_path',
    p_registration->'community',
    p_registration->'medical',
    p_registration->'running',
    p_registration->'declarations',
    (p_registration->>'amount_paise')::int
  ) returning * into v_registration;

  for v_member in select value from jsonb_array_elements(coalesce(p_family, '[]'::jsonb))
  loop
    insert into family_members (
      registration_id, full_name, relationship, date_of_birth, gender,
      category, tshirt_size, bib_name, photo_path
    ) values (
      v_registration.id,
      v_member->>'full_name',
      v_member->>'relationship',
      (v_member->>'date_of_birth')::date,
      v_member->>'gender',
      v_member->>'category',
      v_member->>'tshirt_size',
      nullif(v_member->>'bib_name', ''),
      nullif(v_member->>'photo_path', '')
    );
  end loop;

  return jsonb_build_object(
    'id', v_registration.id,
    'reference', v_registration.reference,
    'access_token', v_registration.access_token,
    'amount_paise', v_registration.amount_paise
  );
end $$;

revoke all on function create_registration_with_family(jsonb, jsonb) from public, anon, authenticated;
grant execute on function create_registration_with_family(jsonb, jsonb) to service_role;

create or replace function finalize_manual_payment(p_registration_id uuid, p_reference text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_registration registrations%rowtype;
  v_payment payments%rowtype;
  v_bib int;
  v_now timestamptz := now();
begin
  select * into v_registration
  from registrations
  where id = p_registration_id
  for update;
  if not found then
    raise exception 'registration_not_found';
  end if;

  select * into v_payment
  from payments
  where registration_id = p_registration_id and status = 'paid'
  order by created_at desc, id desc
  limit 1
  for update;
  if found then
    if v_payment.provider = 'manual' and v_payment.provider_payment_id = p_reference then
      perform finalize_registration(p_registration_id);
      select bib_number into v_bib from registrations where id = p_registration_id;
      return jsonb_build_object(
        'registrationId', p_registration_id,
        'paymentId', v_payment.id,
        'bibNumber', v_bib,
        'alreadyRecorded', true
      );
    end if;
    raise exception 'payment_already_recorded';
  end if;

  if v_registration.status = 'confirmed' then
    raise exception 'registration_already_confirmed';
  end if;

  select * into v_payment
  from payments
  where registration_id = p_registration_id
    and status in ('created', 'failed')
  order by created_at desc, id desc
  limit 1
  for update;
  if found then
    update payments
    set status = 'paid',
        provider = 'manual',
        method = 'manual',
        provider_payment_id = p_reference,
        paid_at = v_now
    where id = v_payment.id
    returning * into v_payment;
  else
    insert into payments (
      registration_id, provider, provider_order_id, provider_payment_id,
      method, amount_paise, status, paid_at
    ) values (
      p_registration_id,
      'manual',
      'manual_' || p_registration_id::text || '_' || gen_random_uuid()::text,
      p_reference,
      'manual',
      v_registration.amount_paise,
      'paid',
      v_now
    ) returning * into v_payment;
  end if;

  perform finalize_registration(p_registration_id);
  select bib_number into v_bib from registrations where id = p_registration_id;
  return jsonb_build_object(
    'registrationId', p_registration_id,
    'paymentId', v_payment.id,
    'bibNumber', v_bib,
    'alreadyRecorded', false
  );
end $$;

revoke all on function finalize_manual_payment(uuid, text) from public, anon, authenticated;
grant execute on function finalize_manual_payment(uuid, text) to service_role;

create index if not exists payments_registration_status_idx on payments(registration_id, status);
create index if not exists payments_created_idx on payments(created_at desc);
create index if not exists payments_status_created_idx on payments(status, created_at desc);
create index if not exists payments_reconcile_due_idx
  on payments(provider, reconciliation_checked_at, created_at)
  where status = 'created';
create index if not exists checkins_registration_idx on checkins(registration_id);
create index if not exists enquiries_created_idx on enquiries(created_at desc);
create index if not exists enquiries_status_created_idx on enquiries(status, created_at desc);
create index if not exists enquiries_type_status_created_idx on enquiries(type, status, created_at desc);
create index if not exists enquiries_name_trgm_idx on enquiries using gin (name gin_trgm_ops);
create index if not exists enquiries_email_trgm_idx on enquiries using gin (email gin_trgm_ops);
create index if not exists enquiries_phone_trgm_idx on enquiries using gin (phone gin_trgm_ops);
create index if not exists enquiries_subject_trgm_idx on enquiries using gin (subject gin_trgm_ops);
create index if not exists enquiries_organisation_trgm_idx on enquiries using gin (organisation gin_trgm_ops);

alter table admin_users enable row level security;
alter table admin_sessions enable row level security;
alter table admin_login_challenges enable row level security;
alter table audit_logs enable row level security;
alter table event_settings enable row level security;
alter table checkins enable row level security;

revoke all on function finalize_registration(uuid) from public, anon, authenticated;
grant execute on function finalize_registration(uuid) to service_role;
grant execute on function reserve_capacity(text) to service_role;
revoke all on function registrations_capacity_trigger() from public, anon, authenticated;
revoke all on function family_members_capacity_trigger() from public, anon, authenticated;
