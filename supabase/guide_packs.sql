-- Collection list, the 24 sets of the guide: items that one exchange gives together are
-- written as one source with the name of the pack, and unknown sources as "?".
-- A blank row belongs to the cell of the row above it.
-- Run once in Supabase: SQL Editor > New query > paste everything > Run.
-- It is one transaction. Each line only changes the old text, so running it again changes nothing.

begin;

-- ---------------------------------------------------------------- #262
-- Matador Hat + Outfit: one pack of Prince Vaclav of Opava.
update public.collection_items set cost = cost || E'\n(Matador Costume Set)'
  where id = 1343 and cost = 'Faust''s Trace x1500';

-- Seductive Succubus: not what Prince Vaclav sells ("Succubus" is another item). Source unknown.
update public.collection_items set method = '?', cost = '?'
  where id = 1345 and coalesce(method, '') = '' and coalesce(cost, '') = '';
-- The game calls the second piece a Dress.
update public.collection_items set part = '[All Grade] Seductive Succubus Dress'
  where id = 1346 and part = '[All Grade] Seductive Succubus Outfit';

-- Elite Spy: not sold by Prince Vaclav. Unknown until checked in the game (see the end).
update public.collection_items set method = '?', cost = '?'
  where id = 1347 and coalesce(method, '') = '' and coalesce(cost, '') = '';

-- Dark King Arthur's Helmet + Armor: one box of Little Match Girl.
update public.collection_items set cost = cost || E'\n(Dark King Arthur''s Outfit Box)'
  where id = 1349 and cost = 'Christmas Token x4500';

-- ---------------------------------------------------------------- #263
-- Wedding Hairstyle + Dress: one pack of Crying Anna.
update public.collection_items set cost = cost || E'\n(Wedding Clothes Set)'
  where id = 1351 and cost = 'Little Luna''s Heart x1500';

-- Santa Hat + Outfit: one pack of Little Match Girl.
update public.collection_items set cost = cost || E'\n(Santa Outfit Set)'
  where id = 1353 and cost = 'Christmas Token x2700';

commit;

-- Check: the rows of both sets.
select set_id, id, part, method, cost from public.collection_items
  where set_id in (262, 263) order by set_id, position, id;

-- The two sources left as "?" are filled in by succubus_spy_sources.sql.
