-- Forum (Discussion): tables, rules and functions. Run once in the Supabase SQL Editor.
-- This file does not open signup. Nobody can write to the forum until accounts are switched on.
--
-- How access works: the forum tables are closed to the web (no grant, no policy). Pages read and write
-- only through the functions below, and every rule is checked inside them.

begin;

create schema forum_private;
revoke all on schema forum_private from public, anon, authenticated;

-- Only YouTube and TikTok videos, stored as their number, never as a free link.
create function forum_private.video_ok(site text, video text) returns boolean
language sql immutable set search_path = '' as $$
  select (site is null and video is null) or coalesce(
    (site = 'youtube' and video ~ '^[A-Za-z0-9_-]{11}$') or (site = 'tiktok' and video ~ '^[0-9]{15,25}$'), false)
$$;

-- ---------------------------------------------------------------- tables

create table public.forum_profiles (
  -- The account's id. No link to auth.users: the row stays when the account is removed.
  id uuid primary key,
  nick text,
  role text not null default 'member' check (role in ('member', 'moderator', 'admin')),
  created_at timestamptz not null default now(),
  agreed_at timestamptz not null default now(),
  banned_at timestamptz,
  deleted_at timestamptz,
  check (nick is not null or deleted_at is not null),
  check (nick is null or nick ~ '^[][A-Za-z0-9_.-]{3,20}$')
);
create unique index forum_profiles_nick on public.forum_profiles (lower(nick));

create table public.forum_categories (
  id bigint generated always as identity primary key,
  name text not null check (name = btrim(name) and char_length(name) between 2 and 24),
  position integer not null,
  staff_only boolean not null default false,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index forum_categories_name on public.forum_categories (lower(name));

create table public.forum_topics (
  id bigint generated always as identity primary key,
  category_id bigint not null references public.forum_categories,
  author_id uuid not null references public.forum_profiles,
  title text not null check (char_length(title) between 5 and 100),
  body text not null check (char_length(body) between 1 and 5000),
  video_site text,
  video_id text,
  pinned boolean not null default false,
  locked boolean not null default false,
  hidden boolean not null default false,
  pinned_comment_id bigint,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz,
  active_at timestamptz not null default now(),
  check (forum_private.video_ok(video_site, video_id))
);
create index forum_topics_category on public.forum_topics (category_id);
create index forum_topics_author on public.forum_topics (author_id, created_at);
create index forum_topics_order on public.forum_topics (pinned desc, active_at desc);

create table public.forum_comments (
  id bigint generated always as identity primary key,
  topic_id bigint not null references public.forum_topics on delete cascade,
  author_id uuid not null references public.forum_profiles,
  body text not null default '' check (char_length(body) <= 2000),
  -- A quote points at the original, so removed text does not live on inside a quote.
  quote_comment_id bigint references public.forum_comments on delete set null,
  quote_topic boolean not null default false,
  video_site text,
  video_id text,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz,
  check (forum_private.video_ok(video_site, video_id))
);
create index forum_comments_topic on public.forum_comments (topic_id, created_at);
create index forum_comments_author on public.forum_comments (author_id, created_at);

alter table public.forum_topics
  add foreign key (pinned_comment_id) references public.forum_comments on delete set null;

-- Rows are added by the upload function on the server only, after it has checked the picture.
create table public.forum_pictures (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.forum_profiles,
  topic_id bigint references public.forum_topics on delete cascade,
  comment_id bigint references public.forum_comments on delete cascade,
  path text not null unique check (path ~ '^[a-z0-9/_-]{1,120}\.webp$'),
  thumb_path text not null unique check (thumb_path ~ '^[a-z0-9/_-]{1,120}\.webp$'),
  bytes integer not null check (bytes between 1 and 409600),
  created_at timestamptz not null default now(),
  check (topic_id is null or comment_id is null)
);
create index forum_pictures_owner on public.forum_pictures (owner_id, created_at);
create index forum_pictures_topic on public.forum_pictures (topic_id);
create index forum_pictures_comment on public.forum_pictures (comment_id);

create table public.forum_reports (
  id bigint generated always as identity primary key,
  topic_id bigint not null references public.forum_topics on delete cascade,
  comment_id bigint references public.forum_comments on delete cascade,
  reporter_id uuid not null references public.forum_profiles,
  reason text not null check (char_length(reason) between 5 and 300),
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  closed_by uuid,
  outcome text check (outcome in ('hidden', 'dismissed'))
);
create unique index forum_reports_once on public.forum_reports (reporter_id, topic_id, coalesce(comment_id, 0))
  where closed_at is null;

-- The moderation log. No links to other tables, and no post text: it is kept for good.
create table public.forum_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid,
  actor_nick text not null,
  actor_role text,
  action text not null,
  target text not null,
  reason text not null default ''
);

do $$
declare t text;
begin
  foreach t in array array['forum_profiles', 'forum_categories', 'forum_topics', 'forum_comments',
                           'forum_pictures', 'forum_reports', 'forum_log'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind = 'S' and c.relname like 'forum\_%' loop
    execute format('revoke all on sequence public.%I from anon, authenticated', t);
  end loop;
end $$;

-- ---------------------------------------------------------------- the log cannot be changed

revoke insert, update, delete, truncate on public.forum_log from service_role;

create function forum_private.keep_log() returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception 'The moderation log cannot be changed or deleted.';
end $$;

create trigger forum_log_keep before update or delete on public.forum_log
  for each row execute function forum_private.keep_log();
create trigger forum_log_keep_all before truncate on public.forum_log
  for each statement execute function forum_private.keep_log();
alter table public.forum_log enable always trigger forum_log_keep;
alter table public.forum_log enable always trigger forum_log_keep_all;

-- Writes one line. A change made by an ordinary member is not a staff action and is skipped;
-- a change made in the Supabase dashboard is written down as "Database".
create function forum_private.write_log(p_action text, p_target text) returns void
language plpgsql security definer set search_path = '' as $$
declare actor public.forum_profiles;
begin
  select * into actor from public.forum_profiles where id = auth.uid();
  if actor.role = 'member' then return; end if;
  insert into public.forum_log (actor_id, actor_nick, actor_role, action, target, reason)
  values (actor.id, coalesce(actor.nick, 'Database'), actor.role, p_action, p_target,
          coalesce(current_setting('forum.reason', true), ''));
end $$;

create function forum_private.nick_of(p_id uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select nick from public.forum_profiles where id = p_id), 'Deleted user')
$$;

create function forum_private.log_category() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    perform forum_private.write_log('Added category', new.name);
  elsif tg_op = 'DELETE' then
    perform forum_private.write_log('Deleted category', old.name);
  else
    if new.name <> old.name then
      perform forum_private.write_log('Renamed category', old.name || ' to ' || new.name);
    end if;
    if new.staff_only <> old.staff_only then
      perform forum_private.write_log(case when new.staff_only then 'Set staff only' else 'Opened to members' end, new.name);
    end if;
    if new.hidden <> old.hidden then
      perform forum_private.write_log(case when new.hidden then 'Hid category' else 'Showed category' end, new.name);
    end if;
    -- Moving one category shifts its neighbour too; only the one that was moved is written down.
    if new.position <> old.position
       and coalesce(nullif(current_setting('forum.moved', true), ''), new.id::text) = new.id::text then
      perform forum_private.write_log('Reordered category', new.name);
    end if;
  end if;
  return null;
end $$;

create function forum_private.log_topic() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  target text := '"' || new.title || '"';
begin
  if new.pinned <> old.pinned then
    perform forum_private.write_log(case when new.pinned then 'Pinned topic' else 'Unpinned topic' end, target);
  end if;
  if new.locked <> old.locked then
    perform forum_private.write_log(case when new.locked then 'Locked topic' else 'Unlocked topic' end, target);
  end if;
  if new.hidden <> old.hidden then
    perform forum_private.write_log(case when new.hidden then 'Hid topic' else 'Restored topic' end,
      forum_private.nick_of(new.author_id) || ' in ' || target);
  end if;
  if new.category_id <> old.category_id then
    perform forum_private.write_log('Moved topic', target || ' from '
      || (select name from public.forum_categories where id = old.category_id) || ' to '
      || (select name from public.forum_categories where id = new.category_id));
  end if;
  if new.pinned_comment_id is distinct from old.pinned_comment_id then
    perform forum_private.write_log(case when new.pinned_comment_id is null then 'Unpinned comment' else 'Pinned comment' end,
      forum_private.nick_of((select author_id from public.forum_comments
                             where id = coalesce(new.pinned_comment_id, old.pinned_comment_id))) || ' in ' || target);
  end if;
  return null;
end $$;

create function forum_private.log_comment() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.hidden <> old.hidden then
    perform forum_private.write_log(case when new.hidden then 'Hid comment' else 'Restored comment' end,
      forum_private.nick_of(new.author_id) || ' in "'
      || (select title from public.forum_topics where id = new.topic_id) || '"');
  end if;
  return null;
end $$;

create function forum_private.log_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  target text := coalesce(new.nick, old.nick, 'Deleted user');
begin
  if new.role <> old.role then
    perform forum_private.write_log(case
      when new.role = 'admin' then 'Made admin'
      when old.role = 'admin' then 'Removed admin'
      when new.role = 'moderator' then 'Made moderator'
      else 'Removed moderator' end, target);
  end if;
  if (new.banned_at is null) <> (old.banned_at is null) then
    perform forum_private.write_log(case when new.banned_at is null then 'Unbanned' else 'Banned' end, target);
  end if;
  return null;
end $$;

create function forum_private.log_report() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Hiding the post writes its own line.
  if new.outcome = 'dismissed' and old.closed_at is null then
    perform forum_private.write_log('Dismissed report',
      '"' || (select title from public.forum_topics where id = new.topic_id) || '"');
  end if;
  return null;
end $$;

create function forum_private.keep_open_category() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.forum_categories where not hidden and not staff_only) then
    raise exception 'Members need at least one open category.';
  end if;
  return null;
end $$;

-- The first categories, added before the triggers so they are not logged.
insert into public.forum_categories (name, position, staff_only) values
  ('General', 1, false), ('Quest', 2, false), ('Collection', 3, false), ('Mobs', 4, false), ('Announcement', 5, true);

create trigger forum_categories_log after insert or update or delete on public.forum_categories
  for each row execute function forum_private.log_category();
create trigger forum_categories_open after update or delete on public.forum_categories
  for each statement execute function forum_private.keep_open_category();
create trigger forum_topics_log after update on public.forum_topics
  for each row execute function forum_private.log_topic();
create trigger forum_comments_log after update on public.forum_comments
  for each row execute function forum_private.log_comment();
create trigger forum_profiles_log after update on public.forum_profiles
  for each row execute function forum_private.log_profile();
create trigger forum_reports_log after update on public.forum_reports
  for each row execute function forum_private.log_report();

-- A removed account leaves its posts under "Deleted user".
create function forum_private.account_removed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.forum_profiles set nick = null, role = 'member', deleted_at = now() where id = old.id;
  return old;
end $$;

create trigger forum_account_removed after delete on auth.users
  for each row execute function forum_private.account_removed();

-- ---------------------------------------------------------------- who is asking

-- The signed-in member, or an error. The row is locked so two posts at once cannot pass a limit.
create function forum_private.member() returns public.forum_profiles
language plpgsql security definer set search_path = '' as $$
declare me public.forum_profiles;
begin
  if auth.uid() is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  select * into me from public.forum_profiles where id = auth.uid() and deleted_at is null for update;
  if not found then raise exception 'Choose your forum nick first.' using errcode = '42501'; end if;
  if me.banned_at is not null then raise exception 'This account is banned.' using errcode = '42501'; end if;
  return me;
end $$;

create function forum_private.staff() returns public.forum_profiles
language plpgsql security definer set search_path = '' as $$
declare me public.forum_profiles := forum_private.member();
begin
  if me.role not in ('moderator', 'admin') then
    raise exception 'Only moderators and the admin can do this.' using errcode = '42501';
  end if;
  return me;
end $$;

create function forum_private.admin() returns public.forum_profiles
language plpgsql security definer set search_path = '' as $$
declare me public.forum_profiles := forum_private.member();
begin
  if me.role <> 'admin' then raise exception 'Only the admin can do this.' using errcode = '42501'; end if;
  return me;
end $$;

create function forum_private.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.forum_profiles
                 where id = auth.uid() and role in ('moderator', 'admin') and banned_at is null and deleted_at is null)
$$;

-- Time between posts and the number per day. Staff are not limited.
create function forum_private.pace(me public.forum_profiles, kind text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  today bigint;
  latest timestamptz;
begin
  if me.role <> 'member' then return; end if;
  if kind = 'topic' then
    select count(*), max(created_at) into today, latest from public.forum_topics
      where author_id = me.id and created_at > now() - interval '1 day';
    if latest > now() - interval '60 seconds' then raise exception 'Wait a minute before your next topic.'; end if;
    if today >= 10 then raise exception 'You reached the limit of 10 topics a day.'; end if;
  elsif kind = 'comment' then
    select count(*), max(created_at) into today, latest from public.forum_comments
      where author_id = me.id and created_at > now() - interval '1 day';
    if latest > now() - interval '15 seconds' then raise exception 'Wait a few seconds before your next comment.'; end if;
    if today >= 100 then raise exception 'You reached the limit of 100 comments a day.'; end if;
  else
    select count(*) into today from public.forum_reports
      where reporter_id = me.id and created_at > now() - interval '1 day';
    if today >= 10 then raise exception 'You reached the limit of 10 reports a day.'; end if;
  end if;
end $$;

-- Line ends made equal, outer blank space removed.
create function forum_private.clean(t text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(replace(coalesce(t, ''), chr(13), ''), '^\s+|\s+$', '', 'g')
$$;

create function forum_private.one_line(t text) returns text
language sql immutable set search_path = '' as $$
  select btrim(regexp_replace(coalesce(t, ''), '\s+', ' ', 'g'))
$$;

create function forum_private.attach(p_owner uuid, p_pictures uuid[], p_limit integer, p_topic bigint, p_comment bigint)
returns void language plpgsql security definer set search_path = '' as $$
declare
  wanted integer := coalesce(cardinality(p_pictures), 0);
  done integer;
begin
  if wanted = 0 then return; end if;
  if wanted > p_limit then raise exception 'Too many pictures.'; end if;
  update public.forum_pictures set topic_id = p_topic, comment_id = p_comment
    where id = any (p_pictures) and owner_id = p_owner and topic_id is null and comment_id is null;
  get diagnostics done = row_count;
  if done <> wanted then raise exception 'A picture could not be attached.'; end if;
end $$;

create function forum_private.who(p_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('nick', coalesce(p.nick, 'Deleted user'), 'role', p.role)
         || case when forum_private.is_staff() then jsonb_build_object('id', p.id) else '{}'::jsonb end
  from public.forum_profiles p where p.id = p_id
$$;

create function forum_private.pictures(p_topic bigint, p_comment bigint) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('path', path, 'thumb', thumb_path) order by created_at, id), '[]'::jsonb)
  from public.forum_pictures where topic_id = p_topic or comment_id = p_comment
$$;

create function forum_private.video(site text, video text) returns jsonb
language sql immutable set search_path = '' as $$
  select case when site is not null then jsonb_build_object('site', site, 'id', video) end
$$;

-- ---------------------------------------------------------------- reading (anyone)

create function public.forum_categories_list() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'staff_only', c.staff_only, 'hidden', c.hidden,
    -- Staff get every topic, also removed ones, because those keep a category from being deleted.
    'topics', (select count(*) from public.forum_topics t where t.category_id = c.id
               and (forum_private.is_staff() or (t.deleted_at is null and not t.hidden))))
    order by c.position, c.id), '[]'::jsonb)
  from public.forum_categories c
$$;

create function public.forum_list(p_category bigint default null, p_search text default '',
                                  p_limit integer default 30, p_offset integer default 0) returns jsonb
language sql stable security definer set search_path = '' as $$
  with found as (
    select t.* from public.forum_topics t
    where t.deleted_at is null and (not t.hidden or forum_private.is_staff())
      and (p_category is null or t.category_id = p_category)
      -- Every word of the search must be in the title.
      and (select bool_and(strpos(lower(t.title), lower(word)) > 0)
           from regexp_split_to_table(btrim(left(coalesce(p_search, ''), 100)), '\s+') word)
  ), page as (
    select * from found order by pinned desc, active_at desc, id desc
    limit least(greatest(coalesce(p_limit, 30), 1), 100) offset greatest(coalesce(p_offset, 0), 0)
  )
  select jsonb_build_object(
    'total', (select count(*) from found),
    'topics', coalesce((select jsonb_agg(jsonb_build_object(
        'id', t.id, 'category_id', t.category_id, 'title', t.title, 'author', forum_private.who(t.author_id),
        'created_at', t.created_at, 'pinned', t.pinned, 'locked', t.locked, 'hidden', t.hidden,
        'comments', (select count(*) from public.forum_comments c
                     where c.topic_id = t.id and not c.hidden and c.deleted_at is null),
        'last', (select jsonb_build_object('author', forum_private.who(c.author_id), 'at', c.created_at)
                 from public.forum_comments c
                 where c.topic_id = t.id and not c.hidden and c.deleted_at is null
                 order by c.created_at desc, c.id desc limit 1))
      order by t.pinned desc, t.active_at desc, t.id desc) from page t), '[]'::jsonb))
$$;

create function public.forum_topic(p_id bigint) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', t.id, 'category_id', t.category_id, 'title', t.title, 'body', t.body,
    'author', forum_private.who(t.author_id), 'mine', t.author_id is not distinct from auth.uid(),
    'created_at', t.created_at, 'edited_at', t.edited_at, 'pinned', t.pinned, 'locked', t.locked, 'hidden', t.hidden,
    'pinned_comment_id', t.pinned_comment_id,
    'video', forum_private.video(t.video_site, t.video_id), 'pictures', forum_private.pictures(t.id, null),
    'comments', coalesce((select jsonb_agg(
      -- Others see only that a comment was hidden or removed, nothing of what it said.
      case
        when c.deleted_at is not null and not forum_private.is_staff() then jsonb_build_object('id', c.id, 'deleted', true)
        when c.hidden and not forum_private.is_staff() then jsonb_build_object('id', c.id, 'hidden', true)
        else jsonb_build_object(
          'id', c.id, 'author', forum_private.who(c.author_id), 'mine', c.author_id is not distinct from auth.uid(),
          'body', c.body, 'created_at', c.created_at, 'edited_at', c.edited_at,
          'hidden', c.hidden, 'deleted', c.deleted_at is not null,
          'video', forum_private.video(c.video_site, c.video_id), 'pictures', forum_private.pictures(null, c.id),
          'quote', case
            when c.quote_topic then jsonb_build_object('author', forum_private.who(t.author_id), 'body', left(t.body, 500))
            when c.quote_comment_id is not null then coalesce(
              (select jsonb_build_object('author', forum_private.who(q.author_id), 'body', left(q.body, 500))
               from public.forum_comments q where q.id = c.quote_comment_id
               and (forum_private.is_staff() or (not q.hidden and q.deleted_at is null))),
              jsonb_build_object('removed', true))
          end)
      end order by c.created_at, c.id)
      from public.forum_comments c where c.topic_id = t.id), '[]'::jsonb))
  from public.forum_topics t
  where t.id = p_id and t.deleted_at is null and (not t.hidden or forum_private.is_staff())
$$;

create function public.forum_nick_free(p_nick text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(p_nick ~ '^[][A-Za-z0-9_.-]{3,20}$', false)
    and lower(p_nick) not in ('admin', 'administrator', 'moderator', 'system', 'database')
    and not exists (select 1 from public.forum_profiles where lower(nick) = lower(p_nick))
$$;

-- ---------------------------------------------------------------- members

create function public.forum_me() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('nick', nick, 'role', role, 'banned', banned_at is not null)
  from public.forum_profiles where id = auth.uid() and deleted_at is null
$$;

-- First sign in, by email or Discord: choose a nick and agree to the rules.
create function public.forum_join(p_nick text, p_agree boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'Sign in first.' using errcode = '42501';
  end if;
  if p_agree is not true then raise exception 'Agree to the rules to continue.'; end if;
  if exists (select 1 from public.forum_profiles where id = auth.uid()) then
    raise exception 'This account already has a forum nick.';
  end if;
  if not public.forum_nick_free(p_nick) then
    raise exception 'That nick is already used or not allowed. Use 3 to 20 letters, numbers or [ ] _ . -';
  end if;
  insert into public.forum_profiles (id, nick) values (auth.uid(), p_nick);
exception when unique_violation then
  raise exception 'That nick is already used.';
end $$;

create function public.forum_create_topic(p_category bigint, p_title text, p_body text,
  p_video_site text default null, p_video_id text default null, p_pictures uuid[] default '{}') returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  me public.forum_profiles := forum_private.member();
  category public.forum_categories;
  v_title text := forum_private.one_line(p_title);
  v_body text := forum_private.clean(p_body);
  v_id bigint;
begin
  perform forum_private.pace(me, 'topic');
  select * into category from public.forum_categories where id = p_category for share;
  if not found or category.hidden or (category.staff_only and me.role = 'member') then
    raise exception 'You cannot start a topic in this category.';
  end if;
  if char_length(v_title) not between 5 and 100 then raise exception 'Write a title of 5 to 100 characters.'; end if;
  if char_length(v_body) not between 1 and 5000 then raise exception 'Write a message of up to 5,000 characters.'; end if;
  if not forum_private.video_ok(p_video_site, p_video_id) then raise exception 'That video link is not allowed.'; end if;
  insert into public.forum_topics (category_id, author_id, title, body, video_site, video_id)
    values (category.id, me.id, v_title, v_body, p_video_site, p_video_id) returning id into v_id;
  perform forum_private.attach(me.id, p_pictures, 3, v_id, null);
  return v_id;
end $$;

create function public.forum_create_comment(p_topic bigint, p_body text, p_quote_comment bigint default null,
  p_quote_topic boolean default false, p_video_site text default null, p_video_id text default null,
  p_pictures uuid[] default '{}') returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  me public.forum_profiles := forum_private.member();
  topic public.forum_topics;
  v_body text := forum_private.clean(p_body);
  v_id bigint;
begin
  perform forum_private.pace(me, 'comment');
  select * into topic from public.forum_topics where id = p_topic and deleted_at is null for update;
  if not found or topic.hidden then raise exception 'This topic is not open.'; end if;
  if topic.locked then raise exception 'This topic is locked.'; end if;
  if char_length(v_body) > 2000 then raise exception 'A comment can have up to 2,000 characters.'; end if;
  if not forum_private.video_ok(p_video_site, p_video_id) then raise exception 'That video link is not allowed.'; end if;
  if v_body = '' and p_video_id is null and coalesce(cardinality(p_pictures), 0) = 0 then
    raise exception 'Write a comment, or add a picture or a video.';
  end if;
  if p_quote_comment is not null and not exists (select 1 from public.forum_comments
      where id = p_quote_comment and topic_id = topic.id and not hidden and deleted_at is null) then
    raise exception 'The quoted comment is not there any more.';
  end if;
  insert into public.forum_comments (topic_id, author_id, body, quote_comment_id, quote_topic, video_site, video_id)
    values (topic.id, me.id, v_body, p_quote_comment, p_quote_comment is null and p_quote_topic is true,
            p_video_site, p_video_id) returning id into v_id;
  perform forum_private.attach(me.id, p_pictures, 1, null, v_id);
  update public.forum_topics set active_at = now() where id = topic.id;
  return v_id;
end $$;

create function public.forum_edit_topic(p_id bigint, p_title text, p_body text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me public.forum_profiles := forum_private.member();
  v_title text := forum_private.one_line(p_title);
  v_body text := forum_private.clean(p_body);
begin
  if char_length(v_title) not between 5 and 100 then raise exception 'Write a title of 5 to 100 characters.'; end if;
  if char_length(v_body) not between 1 and 5000 then raise exception 'Write a message of up to 5,000 characters.'; end if;
  update public.forum_topics set title = v_title, body = v_body, edited_at = now()
    where id = p_id and author_id = me.id and not hidden and not locked and deleted_at is null;
  if not found then raise exception 'You cannot edit this topic.'; end if;
end $$;

create function public.forum_edit_comment(p_id bigint, p_body text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me public.forum_profiles := forum_private.member();
  v_body text := forum_private.clean(p_body);
begin
  if char_length(v_body) > 2000 then raise exception 'A comment can have up to 2,000 characters.'; end if;
  update public.forum_comments c set body = v_body, edited_at = now()
    where c.id = p_id and c.author_id = me.id and not c.hidden and c.deleted_at is null
      and exists (select 1 from public.forum_topics t
                  where t.id = c.topic_id and not t.hidden and not t.locked and t.deleted_at is null)
      and (v_body <> '' or c.video_id is not null
           or exists (select 1 from public.forum_pictures p where p.comment_id = c.id));
  if not found then raise exception 'You cannot edit this comment.'; end if;
end $$;

-- Removing a post of your own hides it from everyone but staff.
create function public.forum_delete_comment(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare me public.forum_profiles := forum_private.member();
begin
  update public.forum_comments set deleted_at = now()
    where id = p_id and author_id = me.id and not hidden and deleted_at is null;
  if not found then raise exception 'You cannot delete this comment.'; end if;
  update public.forum_topics set pinned_comment_id = null where pinned_comment_id = p_id;
end $$;

create function public.forum_delete_topic(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare me public.forum_profiles := forum_private.member();
begin
  perform 1 from public.forum_topics
    where id = p_id and author_id = me.id and not hidden and not locked and deleted_at is null for update;
  if not found then raise exception 'You cannot delete this topic.'; end if;
  if exists (select 1 from public.forum_comments
             where topic_id = p_id and author_id <> me.id and deleted_at is null) then
    raise exception 'Others have replied. Ask a moderator to hide this topic.';
  end if;
  update public.forum_topics set deleted_at = now() where id = p_id;
end $$;

create function public.forum_report(p_topic bigint, p_comment bigint, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me public.forum_profiles := forum_private.member();
  v_reason text := forum_private.one_line(p_reason);
  v_author uuid;
begin
  perform forum_private.pace(me, 'report');
  if char_length(v_reason) not between 5 and 300 then raise exception 'Write a reason of 5 to 300 characters.'; end if;
  select case when p_comment is null then t.author_id else c.author_id end into v_author
    from public.forum_topics t
    left join public.forum_comments c on c.id = p_comment and c.topic_id = t.id and not c.hidden and c.deleted_at is null
    where t.id = p_topic and not t.hidden and t.deleted_at is null and (p_comment is null or c.id is not null);
  if not found then raise exception 'That post is not there any more.'; end if;
  if v_author = me.id then raise exception 'This is your own post.'; end if;
  insert into public.forum_reports (topic_id, comment_id, reporter_id, reason) values (p_topic, p_comment, me.id, v_reason);
exception when unique_violation then
  raise exception 'You already reported this post.';
end $$;

-- ---------------------------------------------------------------- moderators and admin

-- p_flag is 'pinned', 'locked' or 'hidden'.
create function public.forum_set_topic(p_id bigint, p_flag text, p_value boolean, p_reason text default '') returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform forum_private.staff();
  if p_flag is null or p_flag not in ('pinned', 'locked', 'hidden') or p_value is null then
    raise exception 'Unknown change.';
  end if;
  perform set_config('forum.reason', left(forum_private.one_line(p_reason), 300), true);
  update public.forum_topics set
    pinned = case when p_flag = 'pinned' then p_value else pinned end,
    locked = case when p_flag = 'locked' then p_value else locked end,
    hidden = case when p_flag = 'hidden' then p_value else hidden end
    where id = p_id and deleted_at is null;
  if not found then raise exception 'That topic is not there any more.'; end if;
end $$;

create function public.forum_hide_comment(p_id bigint, p_hidden boolean, p_reason text default '') returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform forum_private.staff();
  if p_hidden is null then raise exception 'Unknown change.'; end if;
  perform set_config('forum.reason', left(forum_private.one_line(p_reason), 300), true);
  update public.forum_comments set hidden = p_hidden where id = p_id;
  if not found then raise exception 'That comment is not there any more.'; end if;
  if p_hidden then
    update public.forum_topics set pinned_comment_id = null where pinned_comment_id = p_id;
  end if;
end $$;

-- One pinned comment in a topic. Give no comment to unpin.
create function public.forum_pin_comment(p_topic bigint, p_comment bigint default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform forum_private.staff();
  if p_comment is not null and not exists (select 1 from public.forum_comments
      where id = p_comment and topic_id = p_topic and not hidden and deleted_at is null) then
    raise exception 'That comment cannot be pinned.';
  end if;
  update public.forum_topics set pinned_comment_id = p_comment where id = p_topic and deleted_at is null;
  if not found then raise exception 'That topic is not there any more.'; end if;
end $$;

create function public.forum_close_report(p_id bigint, p_hide boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me public.forum_profiles := forum_private.staff();
  report public.forum_reports;
begin
  select * into report from public.forum_reports where id = p_id and closed_at is null for update;
  if not found then raise exception 'That report is already closed.'; end if;
  if p_hide then
    perform set_config('forum.reason', report.reason, true);
    if report.comment_id is null then
      update public.forum_topics set hidden = true where id = report.topic_id;
    else
      update public.forum_comments set hidden = true where id = report.comment_id;
      update public.forum_topics set pinned_comment_id = null where pinned_comment_id = report.comment_id;
    end if;
    -- Other reports of the same post are answered too.
    update public.forum_reports set closed_at = now(), closed_by = me.id, outcome = 'hidden'
      where closed_at is null and topic_id = report.topic_id and comment_id is not distinct from report.comment_id;
  else
    update public.forum_reports set closed_at = now(), closed_by = me.id, outcome = 'dismissed' where id = report.id;
  end if;
end $$;

-- A moderator can ban members. The admin can also ban moderators. Nobody can ban the admin.
create function public.forum_set_banned(p_member uuid, p_banned boolean, p_reason text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare
  me public.forum_profiles := forum_private.staff();
  other public.forum_profiles;
  v_reason text := left(forum_private.one_line(p_reason), 300);
begin
  if p_banned is null then raise exception 'Unknown change.'; end if;
  select * into other from public.forum_profiles where id = p_member and deleted_at is null for update;
  if not found then raise exception 'That account is not there any more.'; end if;
  if other.id = me.id or other.role = 'admin' or (me.role = 'moderator' and other.role <> 'member') then
    raise exception 'You cannot change this account.' using errcode = '42501';
  end if;
  if p_banned and char_length(v_reason) < 3 then raise exception 'Write the reason first.'; end if;
  perform set_config('forum.reason', v_reason, true);
  if p_banned then
    update public.forum_profiles set banned_at = coalesce(banned_at, now()), role = 'member' where id = other.id;
  else
    update public.forum_profiles set banned_at = null where id = other.id;
  end if;
end $$;

-- The admin appoints and removes moderators. A new admin can only be set in the Supabase dashboard.
create function public.forum_set_role(p_member uuid, p_role text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform forum_private.admin();
  if p_role is null or p_role not in ('member', 'moderator') then raise exception 'Unknown role.'; end if;
  update public.forum_profiles set role = p_role
    where id = p_member and role <> 'admin' and deleted_at is null and (p_role = 'member' or banned_at is null);
  if not found then raise exception 'You cannot change this account.'; end if;
end $$;

create function public.forum_add_category(p_name text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  v_name text := forum_private.one_line(p_name);
  v_id bigint;
begin
  perform forum_private.staff();
  if char_length(v_name) not between 2 and 24 then raise exception 'Write a name of 2 to 24 characters.'; end if;
  insert into public.forum_categories (name, position)
    values (v_name, (select coalesce(max(position), 0) + 1 from public.forum_categories)) returning id into v_id;
  return v_id;
exception when unique_violation then
  raise exception 'That name is already used.';
end $$;

-- Leave a setting out (null) to keep it as it is.
create function public.forum_update_category(p_id bigint, p_name text default null,
  p_staff_only boolean default null, p_hidden boolean default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_name text := forum_private.one_line(p_name);
begin
  perform forum_private.staff();
  if p_name is not null and char_length(v_name) not between 2 and 24 then
    raise exception 'Write a name of 2 to 24 characters.';
  end if;
  update public.forum_categories set
    name = case when p_name is null then name else v_name end,
    staff_only = coalesce(p_staff_only, staff_only),
    hidden = coalesce(p_hidden, hidden)
    where id = p_id;
  if not found then raise exception 'That category is not there any more.'; end if;
exception when unique_violation then
  raise exception 'That name is already used.';
end $$;

-- p_step is -1 (up) or 1 (down).
create function public.forum_move_category(p_id bigint, p_step integer) returns void
language plpgsql security definer set search_path = '' as $$
declare
  here bigint;
  total bigint;
begin
  perform forum_private.staff();
  if p_step is null or p_step not in (-1, 1) then raise exception 'Unknown change.'; end if;
  lock table public.forum_categories in share row exclusive mode;
  select n, count_all into here, total from (
    select id, row_number() over (order by position, id) as n, count(*) over () as count_all
    from public.forum_categories) ordered where id = p_id;
  if here is null or here + p_step not between 1 and total then raise exception 'It cannot move further.'; end if;
  perform set_config('forum.moved', p_id::text, true);
  with ordered as (select id, row_number() over (order by position, id) as n from public.forum_categories)
  update public.forum_categories c set position =
      case when o.id = p_id then here + p_step when o.n = here + p_step then here else o.n end
    from ordered o where c.id = o.id;
end $$;

create function public.forum_move_topics(p_from bigint, p_to bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform forum_private.staff();
  if p_from = p_to or not exists (select 1 from public.forum_categories where id = p_to and not hidden) then
    raise exception 'Choose another category that is not hidden.';
  end if;
  update public.forum_topics set category_id = p_to where category_id = p_from;
end $$;

create function public.forum_delete_category(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform forum_private.staff();
  delete from public.forum_categories where id = p_id;
  if not found then raise exception 'That category is not there any more.'; end if;
exception when foreign_key_violation then
  raise exception 'Move the topics of this category first.';
end $$;

-- Email addresses are not part of any answer.
create function public.forum_members() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform forum_private.staff();
  return (select coalesce(jsonb_agg(jsonb_build_object(
      'id', p.id, 'nick', p.nick, 'role', p.role, 'banned', p.banned_at is not null, 'joined', p.created_at,
      'posts', (select count(*) from public.forum_topics t where t.author_id = p.id)
             + (select count(*) from public.forum_comments c where c.author_id = p.id))
      order by p.created_at), '[]'::jsonb)
    from public.forum_profiles p where p.deleted_at is null);
end $$;

create function public.forum_open_reports() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform forum_private.staff();
  return (select coalesce(jsonb_agg(jsonb_build_object(
      'id', r.id, 'topic_id', r.topic_id, 'comment_id', r.comment_id, 'title', t.title,
      'author', forum_private.nick_of(case when r.comment_id is null then t.author_id else c.author_id end),
      'body', left(case when r.comment_id is null then t.body else c.body end, 300),
      'reason', r.reason, 'reporter', forum_private.nick_of(r.reporter_id), 'created_at', r.created_at)
      order by r.created_at), '[]'::jsonb)
    from public.forum_reports r
    join public.forum_topics t on t.id = r.topic_id
    left join public.forum_comments c on c.id = r.comment_id
    where r.closed_at is null);
end $$;

-- Newest first. Give the smallest id you have to get older lines.
create function public.forum_log_list(p_before bigint default null, p_limit integer default 100) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform forum_private.staff();
  return (select coalesce(jsonb_agg(to_jsonb(l) - 'actor_id' order by l.id desc), '[]'::jsonb)
    from (select * from public.forum_log where p_before is null or id < p_before
          order by id desc limit least(greatest(coalesce(p_limit, 100), 1), 500)) l);
end $$;

-- ---------------------------------------------------------------- pictures (server only)

-- Called by the upload function after it has checked and saved a picture. 10 a day for a member.
create function public.forum_register_picture(p_owner uuid, p_path text, p_thumb text, p_bytes integer) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uploader public.forum_profiles;
  v_id uuid;
begin
  select * into uploader from public.forum_profiles
    where id = p_owner and deleted_at is null and banned_at is null for update;
  if not found then raise exception 'This account cannot add pictures.'; end if;
  if uploader.role = 'member' and (select count(*) from public.forum_pictures
      where owner_id = uploader.id and created_at > now() - interval '1 day') >= 10 then
    raise exception 'You reached the limit of 10 pictures a day.';
  end if;
  insert into public.forum_pictures (owner_id, path, thumb_path, bytes)
    values (uploader.id, p_path, p_thumb, p_bytes) returning id into v_id;
  return v_id;
end $$;

-- Anyone may look at a saved picture by its address. No rule lets the web upload, change or list files.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('forum-pictures', 'forum-pictures', true, 409600, array['image/webp']);

-- ---------------------------------------------------------------- who may call what

-- Start from nothing, then allow each function on purpose.
revoke all on all functions in schema forum_private from public, anon, authenticated;

do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'forum\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;

grant execute on function
  public.forum_categories_list(),
  public.forum_list(bigint, text, integer, integer),
  public.forum_topic(bigint),
  public.forum_nick_free(text)
to anon, authenticated;

-- Signed-in accounts only. The staff functions check the role themselves.
grant execute on function
  public.forum_me(),
  public.forum_join(text, boolean),
  public.forum_create_topic(bigint, text, text, text, text, uuid[]),
  public.forum_create_comment(bigint, text, bigint, boolean, text, text, uuid[]),
  public.forum_edit_topic(bigint, text, text),
  public.forum_edit_comment(bigint, text),
  public.forum_delete_comment(bigint),
  public.forum_delete_topic(bigint),
  public.forum_report(bigint, bigint, text),
  public.forum_set_topic(bigint, text, boolean, text),
  public.forum_hide_comment(bigint, boolean, text),
  public.forum_pin_comment(bigint, bigint),
  public.forum_close_report(bigint, boolean),
  public.forum_set_banned(uuid, boolean, text),
  public.forum_set_role(uuid, text),
  public.forum_add_category(text),
  public.forum_update_category(bigint, text, boolean, boolean),
  public.forum_move_category(bigint, integer),
  public.forum_move_topics(bigint, bigint),
  public.forum_delete_category(bigint),
  public.forum_members(),
  public.forum_open_reports(),
  public.forum_log_list(bigint, integer)
to authenticated;

grant execute on function public.forum_register_picture(uuid, text, text, integer) to service_role;

commit;

-- LATER, after your own account is registered (do this before signup opens to others),
-- make it the admin by running this line with your forum nick:
-- update public.forum_profiles set role = 'admin' where lower(nick) = lower('[CC]AfterMath');
