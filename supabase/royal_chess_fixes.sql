-- Collection list: the Royal Chess set had no source, and two item texts were wrong.
-- The source and prices of the Royal Chess items are Manager Nimrod's on the NPC Exchange.
-- Run once in Supabase: SQL Editor > New query > paste everything > Run.
-- It is one transaction. Each line only changes the old text, so running it again changes nothing.

begin;

-- Royal Chess Collection Set: where the four items come from.
update public.collection_items set method = 'Manager Nimrod', cost = 'Firecracker[EVENT] x3000'
  where set_id = 275 and id in (1405, 1406, 1407, 1408)
    and coalesce(method, '') = '' and coalesce(cost, '') = '';

-- The NPC window calls it Royal Outfit, and its picture is not the Cafe Maid uniform.
update public.collection_items set part = 'All Grade Royal Outfit', icon = 'assets/exchange-icons/royal-outfit.png'
  where id = 1406 and part = 'All Grade Royal Attire';

-- Spelling.
update public.collection_items set part = 'Santa Outfit (Event)'
  where id = 1354 and part = 'Santa Outift (Event)';

commit;

-- Check: five rows, with the new texts.
select set_id, id, part, method, cost, icon from public.collection_items
  where id in (1354, 1405, 1406, 1407, 1408) order by id;
