-- Collection list, four new sets (December 2026): Vanguard, Chroma Fan Scarves,
-- Sylvia's Bow and Sylvia's Armor. Items and effects are taken from the game client and
-- match the in-game collection window. Sources that are not known yet are "?".
-- Run AFTER the website with the new icons is deployed:
-- Supabase > SQL Editor > New query > paste everything > Run.
-- It is one transaction. A set that already exists is left alone, so running it twice is safe.

begin;

create temporary table new_sets (id integer, name text) on commit drop;
insert into new_sets
select v.id, v.name from (values
  (281, 'Collection: Vanguard'),
  (282, 'Collecting Chroma Fan Scarves'),
  (283, 'Sylvia''s Bow Collection'),
  (284, 'Collecting Sylvia''s Armor')
) as v(id, name)
where not exists (select 1 from public.collection_sets s where s.id = v.id or s.name = v.name);

insert into public.collection_sets (id, name)
select id, name from new_sets;

insert into public.collection_set_effects (set_id, position, class, effect, value)
select v.set_id, v.position, 'All Classes', v.effect, v.value from (values
  (281, 1, 'Magic Damage (%)', 6),
  (281, 2, 'Earned Exp (%)', 6),
  (281, 3, 'Critical Damage (%)', 6),
  (281, 4, 'Fishing speed (+%)', 5),
  (281, 5, 'Damage Taken (-%)', 2),
  (281, 6, 'Willpower Increase (+)', 20),
  (282, 1, 'Magic Damage (%)', 5),
  (282, 2, 'Critical Damage (%)', 5),
  (282, 3, 'Damage Taken (-%)', 1),
  (282, 4, 'Willpower Consumed on Teleport (-)', 2),
  (283, 1, 'Magic Damage (%)', 5),
  (283, 2, 'Critical Damage (%)', 5),
  (283, 3, 'Max. Attack Power', 500),
  (283, 4, 'Min. Attack Power', 500),
  (284, 1, 'Earned Exp (%)', 20),
  (284, 2, 'Accuracy', 20),
  (284, 3, 'Critical', 20),
  (284, 4, 'Auto-battle Count', 20)
) as v(set_id, position, effect, value)
where v.set_id in (select id from new_sets);

-- A blank cell continues the cell above it: the five armor pieces come out of one package.
-- Avangard boxes are Item Mall boxes (500 GC each); the Costume Box holds head and body.
-- The Avangard boxes have no pity.
insert into public.collection_items (set_id, position, part, note, method, im_box, cost, gc_cost, icon)
select v.set_id, v.position, v.part, v.note, v.method, v.im_box, v.cost, v.gc_cost, 'assets/item-icons/' || v.icon from (values
  (281, 1, '[All Grade] Avangard Headgear',            'Pity: NO', '',  'Avangard Costume Box',    '',  '500GC', '89-72.png'),
  (281, 2, '[All Grade] Avangard Suit',                'Pity: NO', '',  'Avangard Costume Box',    '',  '500GC', '89-74.png'),
  (281, 3, '[All Grade] Avangard Jet',                 'Pity: NO', '',  'Avangard Decoration Box', '',  '500GC', '89-80.png'),
  (281, 4, '[All Grade] Avangard Combat Vehicle',      'Pity: NO', '',  'Avangard Mount Box',      '',  '500GC', '89-84.png'),
  (282, 1, '[All Grade] Supporter Cheer Scarf (Pink)', '',         '?', '',                        '?', '',      '87-75.png'),
  (282, 2, '[All Grade] Supporter Cheer Scarf (Mint)', '',         '?', '',                        '?', '',      '87-74.png'),
  (283, 1, '+10 Elven Bow',                            '',         '?', '',                        '?', '',      '91-41.png'),
  (283, 2, 'LEGEND Honorable Elven Bow',               '',         '?', '',                        '?', '',      '91-42.png'),
  (284, 1, '+10 Elven Chainmail Helmet', 'Mercenary Sylvia and the armor come in one package', '', 'Sylvia Premium Package', '', '80,000GC', '91-43.png'),
  (284, 2, '+10 Elven Light Armor',      '', '', '', '', '', '91-44.png'),
  (284, 3, '+10 Elven Pants',            '', '', '', '', '', '91-45.png'),
  (284, 4, '+10 Elven Chainmail Boots',  '', '', '', '', '', '91-47.png'),
  (284, 5, '+10 Elven Chainmail Gloves', '', '', '', '', '', '91-46.png')
) as v(set_id, position, part, note, method, im_box, cost, gc_cost, icon)
where v.set_id in (select id from new_sets);

commit;

-- Check: 4 sets, 13 items, 18 effects.
select s.id, s.name,
       (select count(*) from public.collection_items i where i.set_id = s.id) as items,
       (select count(*) from public.collection_set_effects e where e.set_id = s.id) as effects
  from public.collection_sets s where s.id between 281 and 284 order by s.id;
