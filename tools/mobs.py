"""Shape the old wiki's Monster Book records for the mob pages."""

# Best chance first; the index is what gets stored.
RATIOS = ['Very High', 'High', 'Medium', 'Low', 'Very Low']


def places(raw):
    """The book lists (location, neighborhood) pairs after a scraped "Neighborhood" header."""
    cells = raw[1:] if raw[:1] == ['Neighborhood'] else raw
    pairs = [[cells[i], cells[i + 1] if i + 1 < len(cells) else ''] for i in range(0, len(cells), 2)]
    return [list(p) for p in dict.fromkeys(map(tuple, pairs))]


def build_mobs(records, bands):
    mobs = []
    # The id is the position in the source file, so it survives filtering and sorting.
    for mob_id, m in enumerate(records):
        # Entries the monster book shows as "???" have no usable name.
        if not any(c.isalnum() for c in m['name']):
            continue
        drops = [[i['name'].strip(), RATIOS.index(i['ratio'])] for i in m['items']]
        mobs.append({
            'id': mob_id,
            'name': m['name'].strip(),
            'level': m['level'],
            'attack': [m['attack_min'], m['attack_max']],
            'exp': m['experience'],
            'type': m['animal_type'],
            'drops': sorted(drops, key=lambda d: d[1]),
            'places': places(m['locations']),
        })
    mobs.sort(key=lambda m: (m['level'], m['name']))
    return {'bands': bands, 'ratios': RATIOS, 'mobs': mobs}
