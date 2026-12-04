-- NPC Exchange, Bookworm Ariana (December 2026): the first event tab has new books.
-- 20 books are new, 3 stay, and the 85 others of that tab move to the second tab.
-- Run AFTER the website with the new icons is deployed:
-- Supabase > SQL Editor > New query > paste everything > Run.
-- It is one transaction and running it twice changes nothing more.

begin;

-- The books that stay on the first tab.
update public.exchange_items i set tab = 'Event 1', position = v.position
  from (values (69, 210), (70, 220), (71, 230)) as v(id, position)
 where i.id = v.id and i.npc_id = 'bookworm-ariana';

-- Everything else goes to (or stays on) the second tab: first the books that moved, then the old ones.
update public.exchange_items i set tab = 'Event 2', position = v.position
  from (values
  (72, 240) /* Magic Book: Unyielding [Lv.4] */,
  (73, 250) /* Book: All Out [I] */,
  (74, 260) /* Book: All Out [II] */,
  (75, 270) /* Book: All Out [III] */,
  (76, 280) /* Book: All Out [IV] */,
  (77, 290) /* Book: Beast Claw [I] */,
  (78, 300) /* Book: Beast Claw [II] */,
  (79, 310) /* Book: Beast Claw [III] */,
  (80, 320) /* Book: Beast Claw [IV] */,
  (81, 330) /* Book: Mantle Of Death [I] */,
  (82, 340) /* Book: Mantle Of Death [II] */,
  (83, 350) /* Book: Mantle Of Death [III] */,
  (84, 360) /* Book: Mantle Of Death [IV] */,
  (85, 370) /* Book: Demon's Sickle [I] */,
  (86, 380) /* Book: Demon's Sickle [II] */,
  (87, 390) /* Book: Demon's Sickle [III] */,
  (88, 400) /* Book: Demon's Sickle [IV] */,
  (89, 410) /* Book: Silence Of The Grave [I] */,
  (90, 420) /* Book: Silence Of The Grave [II] */,
  (91, 430) /* Book: Silence Of The Grave [III] */,
  (92, 440) /* Book: Silence Of The Grave [IV] */,
  (93, 450) /* Book: Gift Of Prometheus [I] */,
  (94, 460) /* Book: Gift Of Prometheus [II] */,
  (95, 470) /* Book: Gift Of Prometheus [III] */,
  (96, 480) /* Book: Gift Of Prometheus [IV] */,
  (97, 490) /* Book: Chione's Fury [I] */,
  (98, 500) /* Book: Chione's Fury [II] */,
  (99, 510) /* Book: Chione's Fury [III] */,
  (100, 520) /* Book: Chione's Fury [IV] */,
  (101, 530) /* Book: Tempest Spirit [I] */,
  (102, 540) /* Book: Tempest Spirit [II] */,
  (103, 550) /* Book: Tempest Spirit [III] */,
  (104, 560) /* Book: Tempest Spirit [IV] */,
  (105, 570) /* Book: Queen's Command [Lv.1] */,
  (106, 580) /* Book: Queen's Command [Lv.2] */,
  (107, 590) /* Book: Queen's Command [Lv.3] */,
  (108, 600) /* Book: Queen's Command [Lv.4] */,
  (109, 610) /* Book: Arrow of Curse [Lv.1] */,
  (110, 620) /* Book: Arrow of Curse [Lv.2] */,
  (111, 630) /* Book: Arrow of Curse [Lv.3] */,
  (112, 640) /* Book: Arrow of Curse [Lv.4] */,
  (113, 650) /* Book: Will of the Queen [Lv.1] */,
  (114, 660) /* Book: Will of the Queen [Lv.2] */,
  (115, 670) /* Book: Will of the Queen [Lv.3] */,
  (116, 680) /* Book: Will of the Queen [Lv.4] */,
  (117, 690) /* Book: Spell of Amazoness [Lv.1] */,
  (118, 700) /* Book: Spell of Amazoness [Lv.2] */,
  (119, 710) /* Book: Spell of Amazoness [Lv.3] */,
  (120, 720) /* Book: Spell of Amazoness [Lv.4] */,
  (121, 730) /* Book: Rally [I] */,
  (122, 740) /* Book: Rally [II] */,
  (123, 750) /* Book: Rally [III] */,
  (124, 760) /* Book: Rally [IV] */,
  (125, 770) /* Book: Demoralize [I] */,
  (126, 780) /* Book: Demoralize [II] */,
  (127, 790) /* Book: Demoralize [III] */,
  (128, 800) /* Book: Demoralize [IV] */,
  (129, 810) /* Book: Thunderbolt Slash [I] */,
  (130, 820) /* Book: Thunderbolt Slash [II] */,
  (131, 830) /* Book: Thunderbolt Slash [III] */,
  (132, 840) /* Book: Thunderbolt Slash [IV] */,
  (133, 850) /* Book: Absolute Resolve [I] */,
  (134, 860) /* Book: Absolute Resolve [II] */,
  (135, 870) /* Book: Absolute Resolve [III] */,
  (136, 880) /* Book: Absolute Resolve [IV] */,
  (137, 890) /* Book: Revenge [I] */,
  (138, 900) /* Book: Revenge [II] */,
  (139, 910) /* Book: Revenge [III] */,
  (140, 920) /* Book: Revenge [IV] */,
  (141, 930) /* Book: Soul Fortitude [I] */,
  (142, 940) /* Book: Soul Fortitude [II] */,
  (143, 950) /* Book: Soul Fortitude [III] */,
  (144, 960) /* Book: Soul Fortitude [IV] */,
  (145, 970) /* Book: Crushing Blow [I] */,
  (146, 980) /* Book: Crushing Blow [II] */,
  (147, 990) /* Book: Crushing Blow [III] */,
  (148, 1000) /* Book: Crushing Blow [IV] */,
  (149, 1010) /* Magic Book: Dark Fate [Lv.1] */,
  (150, 1020) /* Magic Book: Dark Fate [Lv.2] */,
  (151, 1030) /* Magic Book: Dark Fate [Lv.3] */,
  (152, 1040) /* Magic Book: Dark Fate [Lv.4] */,
  (153, 1050) /* Book: Quick Draw I */,
  (154, 1060) /* Book: Quick Draw II */,
  (155, 1070) /* Book: Quick Draw III */,
  (156, 1080) /* Book: Quick Draw IV */,
  (157, 1090) /* Book: Chorus [I] */,
  (158, 1100) /* Book: Chorus [II] */,
  (159, 1110) /* Book: Chorus [III] */,
  (160, 1120) /* Book: Chorus [IV] */,
  (161, 1130) /* Book: Anthem of Peace [I] */,
  (162, 1140) /* Book: Anthem of Peace [II] */,
  (163, 1150) /* Book: Anthem of Peace [III] */,
  (164, 1160) /* Book: Anthem of Peace [IV] */,
  (165, 1170) /* Book: Encore! Encore! [I] */,
  (166, 1180) /* Book: Encore! Encore! [II] */,
  (167, 1190) /* Book: Encore! Encore! [III] */,
  (168, 1200) /* Book: Encore! Encore! [IV] */,
  (169, 1210) /* Book: Amp Up [I] */,
  (170, 1220) /* Book: Amp Up [II] */,
  (171, 1230) /* Book: Amp Up [III] */,
  (172, 1240) /* Book: Amp Up [IV] */,
  (173, 1250) /* Magic Book: Blessing of Music [Lv.1] */,
  (174, 1260) /* Magic Book: Blessing of Music [Lv.2] */,
  (175, 1270) /* Magic Book: Blessing of Music [Lv.3] */,
  (176, 1280) /* Magic Book: Blessing of Music [Lv.4] */
) as v(id, position)
 where i.id = v.id and i.npc_id = 'bookworm-ariana';

-- The new books.
insert into public.exchange_items (npc_id, position, tab, item, material, amount, icon)
select 'bookworm-ariana', v.position, 'Event 1', v.item, 'Cursed Coin', v.amount, v.icon from (values
  (10, 'Magic Book: Royal Defence [Lv. 1]', 30, 'assets/exchange-icons/magic-book-royal-defence-lv-1.png'),
  (20, 'Magic Book: Royal Defence [Lv. 2]', 80, 'assets/exchange-icons/magic-book-royal-defence-lv-2.png'),
  (30, 'Magic Book: Royal Defence [Lv. 3]', 150, 'assets/exchange-icons/magic-book-royal-defence-lv-3.png'),
  (40, 'Magic Book: Royal Defence [Lv. 4]', 230, 'assets/exchange-icons/magic-book-royal-defence-lv-4.png'),
  (50, 'Magic Book: Heavenly Arrow [Lv. 1]', 30, 'assets/exchange-icons/magic-book-heavenly-arrow-lv-1.png'),
  (60, 'Magic Book: Heavenly Arrow [Lv. 2]', 80, 'assets/exchange-icons/magic-book-heavenly-arrow-lv-2.png'),
  (70, 'Magic Book: Heavenly Arrow [Lv. 3]', 150, 'assets/exchange-icons/magic-book-heavenly-arrow-lv-3.png'),
  (80, 'Magic Book: Heavenly Arrow [Lv. 4]', 230, 'assets/exchange-icons/magic-book-heavenly-arrow-lv-4.png'),
  (90, 'Magic Book: Arrow of Speed [Lv. 1]', 30, 'assets/exchange-icons/magic-book-arrow-of-speed-lv-1.png'),
  (100, 'Magic Book: Arrow of Speed [Lv. 2]', 80, 'assets/exchange-icons/magic-book-arrow-of-speed-lv-2.png'),
  (110, 'Magic Book: Arrow of Speed [Lv. 3]', 150, 'assets/exchange-icons/magic-book-arrow-of-speed-lv-3.png'),
  (120, 'Magic Book: Arrow of Speed [Lv. 4]', 230, 'assets/exchange-icons/magic-book-arrow-of-speed-lv-4.png'),
  (130, 'Magic Book: Elven Pride [Lv. 1]', 30, 'assets/exchange-icons/magic-book-elven-pride-lv-1.png'),
  (140, 'Magic Book: Elven Pride [Lv. 2]', 80, 'assets/exchange-icons/magic-book-elven-pride-lv-2.png'),
  (150, 'Magic Book: Elven Pride [Lv. 3]', 150, 'assets/exchange-icons/magic-book-elven-pride-lv-3.png'),
  (160, 'Magic Book: Elven Pride [Lv. 4]', 230, 'assets/exchange-icons/magic-book-elven-pride-lv-4.png'),
  (170, 'Magic Book: Step of the Wind [Lv. 1]', 30, 'assets/exchange-icons/magic-book-step-of-the-wind-lv-1.png'),
  (180, 'Magic Book: Step of the Wind [Lv. 2]', 80, 'assets/exchange-icons/magic-book-step-of-the-wind-lv-2.png'),
  (190, 'Magic Book: Step of the Wind [Lv. 3]', 150, 'assets/exchange-icons/magic-book-step-of-the-wind-lv-3.png'),
  (200, 'Magic Book: Step of the Wind [Lv. 4]', 230, 'assets/exchange-icons/magic-book-step-of-the-wind-lv-4.png')
) as v(position, item, amount, icon)
where not exists (select 1 from public.exchange_items i
                   where i.npc_id = 'bookworm-ariana' and i.item = v.item);

commit;

-- Check: Event 1 has 23 rows, Event 2 has 105.
select tab, count(*) from public.exchange_items where npc_id = 'bookworm-ariana' group by tab order by tab;
