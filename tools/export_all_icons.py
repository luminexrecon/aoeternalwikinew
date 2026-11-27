#!/usr/bin/env python3
"""Export every item icon of the game client, sorted by whether the wiki uses it.

    python tools/export_all_icons.py [client folder] [data/clean folder]

Writes "collection icon/classified" (used by a collection item on the wiki),
"collection icon/unclassified" (everything else) and "collection icon/index.csv".
Sheets in "asset dari GM/dui", when present, are exported the same way into
"GM classified" and "GM unclassified".
File names are "<sheet>-<cell> <name>.png", so they can be searched by name.
Needs Pillow and NumPy. The client is only read.
"""
import csv
import hashlib
import json
import re
from collections import Counter

import numpy as np
from PIL import Image

# Importing extract_icons also reads the same optional folder arguments.
from client_items import names_by_position
from extract_icons import CLIENT, DATA, PER_ROW, SIZE, open_tga
from item_icons import INDEX, ROOT, slug

OUT = ROOT / 'collection icon'
GM = ROOT / 'asset dari GM' / 'dui'
# The same picture this often is a placeholder (empty background), not an item.
FILLER_REPEATS = 8
# Other folders hold older sheets with their own layout. Only pictures found nowhere in the
# main sheets are added, without a name: the item data points into the main sheets only.
EXTRA = [('data', CLIENT.parent / 'Data' / 'Image'), ('ng', CLIENT.parent.parent / 'NGImg')]
SHEET = re.compile(rf'ITEMIMG(\d+)_{SIZE}X{SIZE}_.*\.tga$', re.I)


def cells(folder):
    """(sheet number, cell index, picture) for every non-empty cell of a folder's sheets."""
    for path in sorted(folder.glob('*')):
        match = SHEET.match(path.name)
        if not match:
            continue
        sheet = open_tga(path)
        for cell in range(PER_ROW * (sheet.height // SIZE)):
            x, y = cell % PER_ROW * SIZE, cell // PER_ROW * SIZE
            icon = sheet.crop((x, y, x + SIZE, y + SIZE))
            if len(icon.getcolors(SIZE * SIZE) or range(2)) > 1:  # not one flat colour
                yield int(match[1]), cell, icon


def signature(icon):
    """A small copy of the picture, for finding the same one stored elsewhere."""
    return np.asarray(icon.convert('RGB').resize((10, 10), Image.Resampling.BOX), np.int16).ravel()


class Seen:
    """Pictures met so far; tolerates the colour differences between 16-bit and 32-bit copies."""

    def __init__(self, icons):
        self.rows = np.stack([signature(i) for i in icons])

    def add_if_new(self, icon):
        new = signature(icon)
        if np.abs(self.rows - new).mean(axis=1).min() < 6:
            return False
        self.rows = np.vstack([self.rows, new])
        return True


def digest(icon):
    return hashlib.md5(icon.tobytes()).digest()


def file_name(text):
    return re.sub(r'\s+', ' ', re.sub(r'[<>:"/\\|?*\x00-\x1f]', ' ', text)).strip(' .')[:80] or 'no name'


def wiki_names():
    """"<sheet>-<cell>.png" -> collection item names that show this icon."""
    index = json.loads(INDEX.read_text(encoding='utf-8'))
    used = {}
    for row in json.loads((DATA / 'collection_trim.json').read_text(encoding='utf-8')):
        icon = index.get(slug(row['part']))
        if icon:
            used.setdefault(icon, []).append(row['part'].strip())
    return {icon: list(dict.fromkeys(parts)) for icon, parts in used.items()}


def clear_previous():
    """Remove only the files an earlier run listed, never anything added by hand."""
    listing = OUT / 'index.csv'
    if listing.exists():
        with listing.open(encoding='utf-8-sig', newline='') as handle:
            for row in csv.DictReader(handle):
                (OUT / row['folder'] / row['file']).unlink(missing_ok=True)


def main():
    if not CLIENT.is_dir():
        raise SystemExit(f'client image folder not found: {CLIENT}')
    items, used = names_by_position(DATA, CLIENT.parent.parent), wiki_names()
    clear_previous()
    gm = list(cells(GM)) if GM.is_dir() else []
    client_cells = list(cells(CLIENT))
    repeats = Counter(digest(icon) for *_, icon in client_cells)
    fillers = {d for d, n in repeats.items() if n >= FILLER_REPEATS}
    folders = ['classified', 'unclassified'] + (['GM classified', 'GM unclassified'] if gm else [])
    for folder in folders:
        (OUT / folder).mkdir(parents=True, exist_ok=True)

    rows, main_icons = [], {}

    def save(folder, name, icon, sheet, cell, source, wiki, client):
        icon.save(OUT / folder / name, optimize=True)
        rows.append([folder, name, sheet, cell, source, '; '.join(wiki), '; '.join(client)])

    def save_named(prefix, sheet, cell, icon, source, wiki, client):
        label = re.sub(r'^(?:(?:\[[^\]]*\]|\+\d+)\s*)+', '', wiki[0]) if wiki else (client[0] if client else '')
        save(prefix + ('classified' if wiki else 'unclassified'), f'{sheet:03d}-{cell:03d} {file_name(label)}.png',
             icon, sheet, cell, source, wiki, client)

    blank_mapped = []
    for sheet, cell, icon in client_cells:
        if digest(icon) in fillers:
            if f'{sheet}-{cell}.png' in used:
                blank_mapped += used[f'{sheet}-{cell}.png']
            continue
        main_icons[sheet, cell] = icon
        save_named('', sheet, cell, icon, 'DUI/Image', used.get(f'{sheet}-{cell}.png', []), items.get((sheet, cell), []))

    # The item data describes the client's sheets, so a GM picture gets the item's name
    # only when the client holds the same picture in the same place.
    gm_same = gm_new = gm_changed = 0
    for sheet, cell, icon in gm:
        if digest(icon) in fillers:
            continue
        mine = main_icons.get((sheet, cell))
        same = mine is not None and np.abs(signature(mine) - signature(icon)).mean() < 6
        gm_same += same
        gm_new += mine is None
        gm_changed += mine is not None and not same
        save_named('GM ', sheet, cell, icon, 'asset dari GM',
                   used.get(f'{sheet}-{cell}.png', []) if same else [],
                   items.get((sheet, cell), []) if same else [])

    seen, extras = Seen(main_icons.values()), 0
    for tag, folder in EXTRA:
        for sheet, cell, icon in cells(folder):
            if digest(icon) not in fillers and seen.add_if_new(icon):
                extras += 1
                save('unclassified', f'{sheet:03d}-{cell:03d} {tag}.png', icon, sheet, cell, folder.name, [], [])

    with (OUT / 'index.csv').open('w', encoding='utf-8-sig', newline='') as handle:
        writer = csv.writer(handle)
        writer.writerow(['folder', 'file', 'sheet', 'cell', 'source', 'wiki collection items', 'client item names'])
        writer.writerows(sorted(rows))
    count = lambda name: sum(r[0] == name for r in rows)
    print(f'classified {count("classified")} | unclassified {count("unclassified")} '
          f'(of which from other folders: {extras})')
    if gm:
        print(f'GM classified {count("GM classified")} | GM unclassified {count("GM unclassified")}')
        print(f'GM pictures: {gm_same} same as client, {gm_new} not in client, {gm_changed} changed')
    if blank_mapped:
        print(f'note: {len(blank_mapped)} collection items point at an empty picture: {blank_mapped[:10]}')
    unused = set(json.loads(INDEX.read_text(encoding='utf-8')).values()) - set(used)
    if unused:
        print(f'note: {len(unused)} mapped icons belong to no current collection item')


if __name__ == '__main__':
    main()
