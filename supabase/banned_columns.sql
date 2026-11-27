-- Banned List as a table: nick, guild, nation, case and status.
-- Run once in Supabase, after banned.sql: SQL Editor > New query > paste everything > Run.
-- Rows already in the list are kept.

begin;

-- A list of fixed choices, so Table Editor offers a dropdown.
create type public.ban_status as enum ('Permanent', '30 Days');

alter table public.banned_users
  add column guild       text not null default '',
  add column nation      text not null default '',
  add column case_detail text not null default '',  -- shown as "Case"
  add column status      public.ban_status not null default 'Permanent';
-- A new row has to say which status it is.
alter table public.banned_users alter column status drop default;

-- Fill the examples.
update public.banned_users set
  guild       = 'DummyGuild' || (id % 5 + 1),
  nation      = 'DummyNation' || (id % 3 + 1),
  case_detail = 'Example: ' || (array['BOT', 'RMT', 'Bug abuse', 'Toxic chat'])[id % 4 + 1],
  status      = (case when id % 3 = 0 then 'Permanent' else '30 Days' end)::public.ban_status
where nick like 'Dummy%';

commit;
