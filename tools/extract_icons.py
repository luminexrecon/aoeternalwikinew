#!/usr/bin/env python3
"""Cut the collection pieces' 40x40 icons out of the game client (read-only).

Needs Pillow. Run it after the client or the collection list changes, then run
sync_icons.py:

    python tools/extract_icons.py [client folder] [data/clean folder]
"""
import json
import struct
import sys
from pathlib import Path

from PIL import Image

from client_items import icon_positions
from item_icons import EXTRACTED, INDEX, ROOT, slug
from sync_icons import live_items

CLIENT = Path(sys.argv[1] if len(sys.argv) > 1 else r'F:\Atlantica Eternal INA') / 'DUI' / 'Image'
DATA = Path(sys.argv[2] if len(sys.argv) > 2 else r'F:\atlantica-eternal-wiki\data\clean')
# The client adds this to the 18 header bytes of its TGA files.
ALIASES = ROOT / 'tools' / 'icon_aliases.json'
KEY = bytes.fromhex('0000c8000035a16a429fe3d48409263ec76a')
SIZE = 40
PER_ROW = 10  # a sheet is 10 icons wide; the rest of the 512px texture is blank


def open_tga(path):
    raw = path.read_bytes()
    head = bytes((raw[i] - KEY[i]) & 0xFF for i in range(18))
    if head[2] not in (1, 2, 9, 10):
        head = raw[:18]
    idlen, has_map, kind, first, length, map_bits, _, _, width, height, bpp, flags = \
        struct.unpack('<BBBHHBHHHHBB', head)
    pos = 18 + idlen
    palette = []
    if has_map:
        step = map_bits // 8
        for i in range(length):
            b, g, r, *a = raw[pos + i * step: pos + (i + 1) * step]
            palette.append(bytes((r, g, b, a[0] if a else 255)))
        pos += length * step

    pixel = bpp // 8
    need = width * height * pixel
    if kind >= 8:  # run-length encoded
        data = bytearray()
        while len(data) < need:
            control = raw[pos]
            pos += 1
            count = (control & 127) + 1
            if control & 128:
                data += raw[pos:pos + pixel] * count
                pos += pixel
            else:
                data += raw[pos:pos + count * pixel]
                pos += count * pixel
    else:
        data = raw[pos:pos + need]

    dims = (width, height)
    if has_map:
        image = Image.frombytes('RGBA', dims, b''.join(palette[i - first] for i in data))
    elif pixel == 2:
        image = Image.frombytes('RGB', dims, bytes(data), 'raw', 'BGR;15')
    else:
        mode, order = ('RGBA', 'BGRA') if pixel == 4 else ('RGB', 'BGR')
        image = Image.frombytes(mode, dims, bytes(data), 'raw', order)
    image = image.convert('RGBA')
    return image if flags & 0x20 else image.transpose(Image.Transpose.FLIP_TOP_BOTTOM)


def item_cells():
    """slug -> (sheet number, cell index) for every named item, plus the aliases."""
    cells, by_name = icon_positions(DATA, CLIENT.parent.parent)
    # Collection names the client spells differently: slug -> client item name.
    for key, name in json.loads(ALIASES.read_text(encoding='utf-8')).items():
        if name not in by_name:
            raise SystemExit(f'{ALIASES.name}: no client item called "{name}"')
        cells.setdefault(key, by_name[name])
    return cells


def main():
    if not CLIENT.is_dir():
        raise SystemExit(f'client image folder not found: {CLIENT}')
    # Supabase is where pieces are added and renamed.
    rows = live_items()
    wanted = sorted({slug(r['part']) for r in rows} - {''})
    cells = item_cells()
    out = ROOT / EXTRACTED
    out.mkdir(parents=True, exist_ok=True)

    sheets, index, unreadable = {}, {}, set()
    for key in wanted:
        if key not in cells:
            continue
        number, cell = cells[key]
        if number not in sheets:
            files = sorted(CLIENT.glob(f'ITEMIMG{number}_{SIZE}X{SIZE}_*.tga'))
            try:
                sheets[number] = open_tga(files[0]) if files else None
            except (ValueError, IndexError, struct.error):
                sheets[number] = None
            if sheets[number] is None:
                unreadable.add(number)
        sheet = sheets[number]
        x, y = cell % PER_ROW * SIZE, cell // PER_ROW * SIZE
        if sheet is None or y + SIZE > sheet.height:
            continue
        icon = sheet.crop((x, y, x + SIZE, y + SIZE))
        # An empty cell is one flat colour.
        if len(icon.getcolors(SIZE * SIZE) or range(2)) < 2:
            continue
        name = f'{number}-{cell}.png'
        icon.save(out / name, optimize=True)
        index[key] = name

    # Keep files a database row still points at, until sync_icons.py has moved it.
    referenced = {Path(r['icon']).name for r in rows if r['icon'].startswith(EXTRACTED + '/')}
    for stale in set(p.name for p in out.glob('*.png')) - set(index.values()) - referenced:
        (out / stale).unlink()
    INDEX.write_text(json.dumps(index, indent=0, sort_keys=True), encoding='utf-8')
    print(f'{len(index)} of {len(wanted)} item names have an icon, {len(set(index.values()))} files')
    if unreadable:
        print('sheets missing or unreadable:', sorted(unreadable))


if __name__ == '__main__':
    main()
