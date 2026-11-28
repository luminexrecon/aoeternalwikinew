-- Collection list: nine prices brought in line with the NPC windows in the game
-- (screenshots of 27 November 2026), and misspellings in the method and cost columns.
-- Run once in Supabase: SQL Editor > New query > paste everything > Run.
-- It is one transaction. Each line only changes the old text, so running it again changes nothing.

begin;

-- ---------------------------------------------------------------- prices
-- The part name is checked too, so a row that has since been changed is left alone.

-- Crying Anna
update public.collection_items set cost = replace(cost, 'x2500', 'x3500')
  where id = 461 and part like '%Mysterious Sea Stingray%';
update public.collection_items set cost = replace(cost, 'x1500', 'x2500')
  where id = 540 and part like '%Halloween Sharp%Mount%';

-- Calypso
update public.collection_items set cost = replace(cost, 'x2500', 'x2000')
  where id = 586 and part like '%Anniversary Celebration Hair Ornament%';
update public.collection_items set cost = replace(cost, 'x2500', 'x2000')
  where id = 587 and part like '%Phantom Thief Costume%';
update public.collection_items set cost = replace(cost, 'x2000', 'x1500')
  where id = 635 and part like '%Dragon Hair%';
update public.collection_items set cost = replace(cost, 'x2000', 'x1500')
  where id = 636 and part like '%Uniform%';

-- Little Match Girl
update public.collection_items set cost = replace(cost, 'x2700', 'x1800')
  where id = 787 and part like '%Eve''s Night Hat%';
update public.collection_items set cost = replace(cost, 'x2700', 'x1800')
  where id = 788 and part like '%Eve''s Night Outfit%';

-- Manager Nimrod
update public.collection_items set cost = replace(cost, 'x1000', 'x1500')
  where id = 912 and part like '%Burnt Fireworks Hair Decoration%';

-- ---------------------------------------------------------------- spelling
update public.collection_items
  set cost = replace(replace(replace(replace(cost,
        'Litle', 'Little'),
        'Cheery Blossom Banquet', 'Cherry Blossom Bouquet'),
        'Cherry Blossom Banquet', 'Cherry Blossom Bouquet'),
        'Lolipop', 'Lollipop')
  where cost ~ 'Litle|Blossom Banquet|Lolipop';

update public.collection_items
  set method = replace(replace(replace(method,
        'Litle', 'Little'),
        'Price Vaclav', 'Prince Vaclav'),
        'MIchael', 'Michael')
  where method ~ 'Litle|Price Vaclav|MIchael';

commit;

-- Shows the nine rows. "typos_left" should be 0.
select id, part, cost,
       (select count(*) from public.collection_items
         where method || ' ' || cost ~ 'Litle|Blossom Banquet|Lolipop|Price Vaclav|MIchael') as typos_left
from public.collection_items
where id in (461, 540, 586, 587, 635, 636, 787, 788, 912)
order by id;
