"""Shape the old wiki's collection rows and effect totals for the collection pages."""
import re

from item_icons import Icons

TYPOS = [
    ('actiion', 'Action'), ('multii-hiit', 'Multi-hit'), ('ciritcal', 'Critical'),
    ('accessrory', 'Accessory'), ('wililpower', 'Willpower'), ('critical damage(%)', 'Critical Damage (%)'),
]
CLASSES = ['All Classes', 'Melee', 'Range', 'Mage']
# The previous wiki's curated list of exchange NPCs (spelled as the source data spells them).
NPCS = [
    'Young Momotaro', 'Prince Vaclav of Opava', 'Little Luna Heart', 'Antark Outpost Captain',
    'Manager Nimrod', 'Calypso', 'Pandora Acong', 'Bookworm Ariana', 'Goddes Lea',
    'Mystery Train Guide', 'Manager Michael', 'Crying Anna', 'Tigerfield K.T',
    'Aspiration Eternal', 'Drunk Fatty', 'Halloween Ghost', 'Paddle Doll', 'Raina',
]
SOURCE_LABELS = ['Method', 'IM Box', 'Cost', 'GC Cost', 'Pity']
# Table columns after Name, Part and Effects, in display order.
COLUMNS = ['Note', 'Method', 'IM Box', 'Cost', 'GC Cost']
SEGMENT = re.compile(r'^\[(.*?)\]\s*(.*?)\s*(?:[+-]?\s*[\d,.]+)?$')


def fix_typos(text):
    for wrong, right in TYPOS:
        text = re.sub(re.escape(wrong), right, text, flags=re.I)
    return text.strip()


def key(name):
    return re.sub(r'[^a-z0-9]', '', fix_typos(name).lower())


def distinct(values):
    return list(dict.fromkeys(v for v in values if v))


def segments(text):
    return [fix_typos(s) for s in text.split(';') if s.strip()]


def clean(text):
    return fix_typos(text or '').rstrip('; ')


def source_fields(row):
    """Split "Method: x; Cost: y" back into the sheet's SOURCE columns."""
    pieces = re.split(rf'(?:^|; )({"|".join(SOURCE_LABELS)}): ', row['source'])
    fields = {label: clean(value) for label, value in zip(pieces[1::2], pieces[2::2])}
    note = [clean(row['note'])]
    if fields.get('Pity'):
        note.append(f'Pity: {fields["Pity"]}')
    return {'Note': '\n'.join(n for n in note if n), **{k: fields.get(k, '') for k in SOURCE_LABELS[:-1]}}


def merged_cells(values):
    """Rebuild the sheet's merged cells: a value spans the blank cells under it.

    Returns [first row, row count, text] triples covering every row.
    """
    cells = []
    for row, text in enumerate(values):
        if text or not cells or not cells[-1][2]:
            cells.append([row, 1, text])
        else:
            cells[-1][1] += 1
    return cells


def build_set(set_id, rows, effect_index, icons):
    result = {'id': set_id, 'name': rows[0]['set'].strip(), 'parts': [clean(r['part']) for r in rows]}
    result['icons'] = [icons.path(part) for part in result['parts']]

    effects = distinct(s for r in rows for s in segments(r['effects']))
    result['effects'] = effects
    found = [SEGMENT.match(s) for s in effects]
    result['keys'] = sorted({effect_index[key(m[2])] for m in found if m and key(m[2]) in effect_index})
    classes = {'Mage' if m[1].strip().lower() == 'magic' else m[1].strip() for m in found if m}
    result['classes'] = [c for c in CLASSES if c in classes]

    tokens = [t.strip().lower() for r in rows for t in re.split(r'[\n,]', r['method']) if t.strip()]
    result['npcs'] = [n for n in NPCS if any(t in n.lower() or n.lower() in t for t in tokens)]

    # Same rule as the previous wiki: a piece with an exchange cost marks the whole set.
    costs = [r['cost'].strip().lower() for r in rows if r['cost'].strip()]
    if any('aspiration' in c for c in costs):
        result['tag'] = 'Aspi event'
    elif costs:
        result['tag'] = 'Event'

    fields = [source_fields(r) for r in rows]
    result['columns'] = [merged_cells([f[name] for f in fields]) for name in COLUMNS]
    return result


def build_collections(rows, totals):
    names = [fix_typos(t['effect']) for t in totals]
    effect_index = {key(n): i for i, n in enumerate(names)}
    grouped = {}
    icons = Icons()
    for row in rows:
        grouped.setdefault(row['set_id'], []).append(row)
    return {
        'effects': [
            [name, t['all_classes'], t['melee'], t['range'], t['mage']] for name, t in zip(names, totals)
        ],
        'classes': CLASSES,
        'npcs': NPCS,
        'sets': [build_set(set_id, members, effect_index, icons) for set_id, members in grouped.items()],
    }
