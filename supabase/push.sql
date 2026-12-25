-- Messages while an app is closed. Run supabase/setup.sql first, then this file, then chat.sql for chat notices.
-- Devices hold a person's own registration tokens, never someone else's. The push Edge Function alone reads the list.
create table if not exists public.push_devices (
  id bigint generated always as identity primary key,
  person uuid not null references auth.users (id) on delete cascade,
  platform text not null check (platform in ('web', 'fcm', 'apns')),
  endpoint text not null unique check (length(endpoint) between 1 and 4096),
  p256dh text,
  auth text,
  chat boolean not null default true,
  bookings boolean not null default true,
  changed_at timestamptz not null default now(),
  unique (person, platform, endpoint),
  check (platform <> 'web' or (length(p256dh) > 0 and length(auth) > 0))
);
-- One physical registration belongs to one account, including on a shared browser.
-- Existing installations keep the newest row before adding the endpoint rule.
delete from public.push_devices older using public.push_devices newer
where older.endpoint = newer.endpoint and (older.changed_at, older.id) < (newer.changed_at, newer.id);
create unique index if not exists push_devices_endpoint_key on public.push_devices (endpoint);
alter table public.push_devices enable row level security;
revoke all on public.push_devices from anon, authenticated;
grant select, insert, update, delete on public.push_devices to authenticated;
grant usage, select on sequence public.push_devices_id_seq to authenticated;
drop policy if exists "own push devices" on public.push_devices;
create policy "own push devices" on public.push_devices for all to authenticated
  using (person = (select auth.uid())) with check (person = (select auth.uid()));

-- Moving a shared registration to another signed-in person must pass row security:
-- remove its old owner's row before the upsert's conflict check runs.
create or replace function public.claim_push_device() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.push_devices where endpoint = new.endpoint and person <> new.person;
  return new;
end $$;
revoke all on function public.claim_push_device() from public, anon, authenticated;
drop trigger if exists claim_push_device on public.push_devices;
create trigger claim_push_device before insert on public.push_devices for each row execute function public.claim_push_device();

create table if not exists public.push_notices (
  id uuid primary key default gen_random_uuid(),
  person uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('chat', 'booking')),
  title text not null check (length(trim(title)) between 1 and 200),
  text text not null check (length(trim(text)) between 1 and 4000),
  url text not null check (length(url) between 1 and 2000 and left(url, 1) = '/' and left(url, 2) <> '//'),
  made_at timestamptz not null default now()
);
alter table public.push_notices enable row level security;
revoke all on public.push_notices from anon, authenticated;
create index if not exists push_notices_person on public.push_notices (person, made_at desc);

-- The service role uses this for delivery; ordinary signed-in people cannot list device tokens.
create or replace view public.push_deliveries with (security_invoker = false) as
select n.id as notice_id, d.id::text as id, d.platform, d.endpoint, jsonb_strip_nulls(jsonb_build_object('p256dh', d.p256dh, 'auth', d.auth)) as keys
from public.push_devices d join public.push_notices n on n.person = d.person
where case n.kind when 'chat' then d.chat else d.bookings end;
revoke all on public.push_deliveries from anon, authenticated;

-- The function may read what to send, take out a device that is gone, and clear a sent notice. Newer projects grant nothing by themselves.
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant select, delete on public.push_deliveries, public.push_notices to service_role;
  end if;
end $$;

-- Expired registrations are removed through this view by the service role only.
create or replace function public.delete_push_device() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.push_devices where id = old.id::bigint;
  return old;
end $$;
revoke all on function public.delete_push_device() from public, anon, authenticated;
drop trigger if exists delete_push_device on public.push_deliveries;
create trigger delete_push_device instead of delete on public.push_deliveries for each row execute function public.delete_push_device();

-- Tell the Edge Function only after the notice is safely stored. Payload and secret are checked again there.
-- Where to call and its secret are kept in Supabase's Vault (ONLINE.md), or in the database settings where there is no Vault.
create or replace function public.push_setting(setting text) returns text language plpgsql security definer set search_path = '' as $$
declare found text;
begin
  if to_regclass('vault.decrypted_secrets') is not null then
    execute 'select decrypted_secret from vault.decrypted_secrets where name = $1 limit 1' into found using setting;
  end if;
  return coalesce(nullif(found, ''), nullif(current_setting('app.' || setting, true), ''));
end $$;
revoke all on function public.push_setting(text) from public, anon, authenticated;
create or replace function public.send_push_notice() returns trigger language plpgsql security definer set search_path = '' as $$
declare address text;
begin
  address := public.push_setting('push_webhook_url');
  if address is not null and to_regprocedure('net.http_post(text,jsonb,jsonb,jsonb,integer)') is not null then
    perform net.http_post(
      url := address,
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-webhook-secret', public.push_setting('push_webhook_secret')),
      body := jsonb_build_object('type', 'INSERT', 'record', to_jsonb(new) - 'person' - 'message'),
      timeout_milliseconds := 5000
    );
  end if;
  return null;
exception when others then
  raise warning 'push message not sent: %', sqlerrm; -- the chat message or booking itself still counts
  return null;
end $$;
revoke all on function public.send_push_notice() from public, anon, authenticated;
drop trigger if exists send_push_notice on public.push_notices;
create trigger send_push_notice after insert on public.push_notices for each row execute function public.send_push_notice();

-- The function deletes a notice once it is sent. One it never got is cleared here, by the first new notice after an hour.
create or replace function public.clear_push_notices() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.push_notices where made_at < now() - interval '1 hour';
  return null;
end $$;
revoke all on function public.clear_push_notices() from public, anon, authenticated;
drop trigger if exists clear_push_notices on public.push_notices;
create trigger clear_push_notices after insert on public.push_notices for each statement execute function public.clear_push_notices();

drop function if exists public.booking_push(text, timestamptz, text); -- the one that only knew UTC
create or replace function public.booking_push(person_name text, at timestamptz, link text default '/', zone text default 'UTC') returns void language plpgsql security definer set search_path = '' as $$
declare clock text;
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  begin
    clock := to_char(at at time zone zone, 'YYYY-MM-DD HH24:MI') || case when zone = 'UTC' then ' UTC' else '' end;
  exception when others then
    clock := to_char(at at time zone 'UTC', 'YYYY-MM-DD HH24:MI') || ' UTC'; -- a place this database doesn't know
  end;
  insert into public.push_notices (person, kind, title, text, url) values
    (auth.uid(), 'booking', 'New booking', left(trim(person_name), 120) || ' · ' || clock, link);
end $$;
revoke all on function public.booking_push(text, timestamptz, text, text) from public, anon, authenticated;
grant execute on function public.booking_push(text, timestamptz, text, text) to authenticated;
notify pgrst, 'reload schema';
