-- Chat notices for everyone else in a room. Run after chat.sql and push.sql (again is safe).
-- A notice holds the words of its message, so it goes when the message does: taken back, the room closed, or the writer's account deleted.
alter table public.push_notices add column if not exists message bigint references public.messages (id) on delete cascade;
create index if not exists push_notices_message on public.push_notices (message);
delete from public.push_notices where kind = 'chat' and message is null; -- from before this rule: nothing would ever delete them
create or replace function public.chat_push_notice() returns trigger language plpgsql security definer set search_path = '' as $$
declare room_name text;
begin
  select name into room_name from public.rooms where id = new.room;
  insert into public.push_notices (person, kind, title, text, url, message)
  select m.person, 'chat', left(regexp_replace(room_name, '[[:cntrl:]]+', ' ', 'g'), 200), left(regexp_replace(new.name || ': ' || new.text, '[[:cntrl:]]+', ' ', 'g'), 300), '/#/rooms/' || new.room::text, new.id
  from public.members m where m.room = new.room and m.person <> new.person and not exists (
    select 1 from public.blocks b where (b.blocker = m.person and b.blocked = new.person) or (b.blocker = new.person and b.blocked = m.person)
  );
  return null;
end $$;
revoke all on function public.chat_push_notice() from public, anon, authenticated;
drop trigger if exists chat_push_notice on public.messages;
create trigger chat_push_notice after insert on public.messages for each row execute function public.chat_push_notice();
