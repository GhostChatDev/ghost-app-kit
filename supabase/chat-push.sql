-- Chat notices for everyone else in a room. Run after chat.sql and push.sql (again is safe).
create or replace function public.chat_push_notice() returns trigger language plpgsql security definer set search_path = '' as $$
declare room_name text;
begin
  select name into room_name from public.rooms where id = new.room;
  insert into public.push_notices (person, kind, title, text, url)
  select m.person, 'chat', left(regexp_replace(room_name, '[[:cntrl:]]+', ' ', 'g'), 200), left(regexp_replace(new.name || ': ' || new.text, '[[:cntrl:]]+', ' ', 'g'), 300), '/#/rooms/' || new.room::text
  from public.members m where m.room = new.room and m.person <> new.person and not exists (
    select 1 from public.blocks b where (b.blocker = m.person and b.blocked = new.person) or (b.blocker = new.person and b.blocked = m.person)
  );
  return null;
end $$;
revoke all on function public.chat_push_notice() from public, anon, authenticated;
drop trigger if exists chat_push_notice on public.messages;
create trigger chat_push_notice after insert on public.messages for each row execute function public.chat_push_notice();
