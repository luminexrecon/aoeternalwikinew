"""Item names and icon positions, from the current client plus the older data dump.

The dump (data/clean/items.json of the previous wiki) misses items added by later
patches, so the client's own tables are decoded too, using the previous wiki's decoder.
The client is only read; decoded text goes to a temporary folder.
"""
import json
import sys
import tempfile
from pathlib import Path

from item_icons import slug


def _position(sheet, cell):
    return (int(sheet), int(cell)) if str(sheet).isdigit() and str(cell).isdigit() else None


def old_items(data):
    """(name, (sheet, cell)) from the dump."""
    rows = json.loads((data / 'items.json').read_text(encoding='utf-8'))
    for item in rows:
        position = _position(item['_all'].get('ImageFile', ''), item['_all'].get('ImageFont', ''))
        if position and item['name_en']:
            yield item['name_en'].strip(), position


def current_items(client, pipeline):
    """(name, (sheet, cell)) decoded from the client's item tables and English strings."""
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(pipeline))
    import atl_lib
    import atlantica_decode as codec

    def read(path):
        return codec.to_text(codec.decode(path.read_bytes()))

    strings = {}
    for line in read(client / 'LANG' / 'KOR' / 'TextMgr' / 'TextMgr_Item_KOR.ntx').split('\n'):
        cells = line.split('\t')
        if len(cells) > 1 and cells[0].strip().isdigit():
            strings[cells[0].strip()] = cells[1].strip()

    with tempfile.TemporaryDirectory() as folder:
        atl_lib.DECRYPTED = folder
        for number, source in enumerate(sorted((client / 'Item' / 'Data').rglob('ItemType*.ndt'))):
            target = Path(folder) / f'{number}.txt'
            target.write_text(read(source), encoding='utf-8')
            for row in atl_lib.parse_table(str(target))['rows']:
                position = _position(row.get('ImageFile', ''), row.get('ImageFont', ''))
                name = strings.get(row.get('NameTextNum', ''), '')
                if position and name:
                    yield name, position


def icon_positions(data, client):
    """Return (slug -> position, exact name -> position).

    The dump decides, because its pairs were checked by eye. The current client adds
    names the dump lacks and overrides a name whose picture it has since changed.
    """
    pipeline = data.parent.parent / 'pipeline'
    current = list(current_items(client, pipeline))
    by_slug, by_name, now = {}, {}, {}
    for name, position in current:
        if slug(name):
            now.setdefault(slug(name), []).append(position)
    for name, position in old_items(data):
        by_name.setdefault(name, position)
        if slug(name):
            by_slug.setdefault(slug(name), position)
    for key, positions in now.items():
        if by_slug.get(key) not in positions:
            by_slug[key] = positions[0]
    for name, position in current:
        by_name.setdefault(name, position)
    return by_slug, by_name


def names_by_position(data, client):
    """(sheet, cell) -> item names, current ones first, plain names before "[...]" ones."""
    pipeline = data.parent.parent / 'pipeline'
    found = {}
    for source in (current_items(client, pipeline), old_items(data)):
        batch = {}
        for name, position in source:
            batch.setdefault(position, []).append(name)
        for position, names in batch.items():
            ordered = sorted(dict.fromkeys(names), key=lambda n: (n.startswith('['), len(n)))
            found[position] = list(dict.fromkeys(found.get(position, []) + ordered))
    return found
