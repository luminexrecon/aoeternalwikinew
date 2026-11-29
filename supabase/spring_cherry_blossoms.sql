-- Collection list: the four items of "Spring Cherry Blossoms" had no name, price or picture.
-- The items and their order are those of the Collection window in the game; names, prices and
-- pictures are Young Momotaro's on the NPC Exchange.
-- Run once in Supabase: SQL Editor > New query > paste everything > Run.
-- It is one transaction. Only rows that still have no name are filled, so running it again
-- changes nothing.

begin;

update public.collection_items as target
  set part = filled.part, cost = filled.cost, icon = filled.icon
  from (values
    (1363, 'Cherry Blossom Tree (Event)',         'Cherry Blossom Bouquet x2000', 'assets/exchange-icons/cherry-blossom-tree-event.png'),
    (1364, 'Spring Cherry Blossom Tree (Event)',  'Cherry Blossom Bouquet x3500', 'assets/exchange-icons/spring-cherry-blossom-tree-event.png'),
    (1365, 'Cherry Blossom Wings (Event)',        'Cherry Blossom Bouquet x2000', 'assets/exchange-icons/cherry-blossom-wings-event.png'),
    (1366, 'Spring Cherry Blossom Wings (Event)', 'Cherry Blossom Bouquet x3500', 'assets/exchange-icons/spring-cherry-blossom-wings-event.png')
  ) as filled (id, part, cost, icon)
  where target.id = filled.id and target.set_id = 265 and coalesce(target.part, '') = '';

commit;

-- Check: four rows, with names, prices and pictures.
select id, part, method, cost, icon from public.collection_items
  where set_id = 265 order by position, id;
