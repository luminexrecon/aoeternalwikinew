-- Collection #262: where the Seductive Succubus and Elite Spy outfits come from, as
-- confirmed by the wiki owner. Prices and pack names are those of the NPC Exchange.
-- Run after guide_packs.sql, once, in Supabase: SQL Editor > New query > paste everything > Run.
-- It is one transaction. Only rows still marked "?" are filled, so running it again
-- changes nothing.

begin;

-- Seductive Succubus Hair + Dress: Raina.
update public.collection_items set method = 'Raina', cost = E'Rose x6000\n(Succubus Dress Box)'
  where id = 1345 and method = '?';

-- Elite Spy Hat + Outfit: Drunk Fatty.
update public.collection_items set method = 'Drunk Fatty', cost = E'Turkey x5000\n(Secret Spy A Outfit Set)'
  where id = 1347 and method = '?';

commit;

-- Check: eight rows; the first of each pair has its source.
select id, part, method, cost from public.collection_items
  where set_id = 262 order by position, id;
