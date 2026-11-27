"""Turn the old wiki's flat quest rows into quest lines with readable text."""
import re

# The lookahead rejects typos such as "40,0000,000": shown as written rather than guessed.
NUMBER = r'(\d{1,3}(?:[,.]\d{3})+|\d+)(?!\d*[,.]\d)'
AMOUNTS = {
    'exp': re.compile(rf'\b(?:Experience|EXP)(?![a-z])\.?\s*:?\s*{NUMBER}', re.I),
    # No leading \b: "...000Gold" has no word boundary when the EXP before it was not removed.
    'gold': re.compile(rf'(?<![A-Za-z])Gold\b\s*:?\s*{NUMBER}', re.I),
    'stamina': re.compile(rf'\bStamina\s*:\s*{NUMBER}', re.I),
}
LEADING_QUANTITY = re.compile(r'^(\d{1,3}) (?!Days?\b|Hours?\b)(?=[A-Z\[])([^×]+)$')
# Quest lines that hand out a piece of the "Eternal Costumized Set (Old Weapon)" collection.
OLD_WEAPON_CHAINS = {43, 53, 60, 141, 145, 224, 225}


def tidy(line):
    return re.sub(r'[ \t]+', ' ', line).strip(' /,;')


def split_lines(text):
    return [t for t in (tidy(part) for part in text.split('\n')) if t]


def mission_lines(text):
    """The crawl lost the line breaks and spaces around wiki links; restore the obvious ones."""
    text = (text or '').replace('•', '\n')
    text = re.sub(r'(?:(?<=\])|(?<=×\d))(?=(?:Kill|Talk|Use|Hunt|Craft|Answer)\b)', '\n', text)
    text = re.sub(r'(?<=[)])(?=[A-Z\[]|talk\b|Talk\b)', '\n', text)
    text = re.sub(r'(?<=[)\]])(?=[a-z])', ' ', text)
    text = re.sub(r'(?<=[A-Za-z])(?=[(\[])', ' ', text)
    text = re.sub(r'(?<=[a-z])(?<!Mc)(?<!Mac)(?=[A-Z])', ' ', text)
    return split_lines(text)


def parse_rewards(text):
    """Return ({exp, gold, stamina}, [other reward lines])."""
    rest = text or ''
    amounts = {}
    for key, pattern in AMOUNTS.items():
        match = pattern.search(rest)
        amounts[key] = int(re.sub(r'[,.]', '', match[1])) if match else 0
        if match:
            rest = rest[:match.start()] + '\n' + rest[match.end():]
    rest = re.sub(r'Items?\s*:\s*(?:None\b)?', '\n', rest, flags=re.I)
    rest = re.sub(r'\(\s*[x×]\s*(\d+)\s*\)', r' ×\1', rest)
    rest = re.sub(r'(?<!Bo)(?<=[A-Za-z\]) ])[x×]\s*(?=\d)', ' ×', rest)
    rest = re.sub(r'(×\d+)\s*(?=[A-Z\[])', r'\1\n', rest)
    rest = re.sub(r'(?<![\w,.])(\d+)(?=[A-Z\[])', r'\1 ', rest)

    lines = []
    for line in split_lines(rest.replace(' / ', '\n')):
        # Some pages put an item under the "Gold:" label, or leave the label empty.
        line = re.sub(r'^(?:Gold\s*:|Items?\b)\s*', '', line)
        # "2 Dragon God's Equipment Box" -> "Dragon God's Equipment Box ×2", so totals add up.
        line = LEADING_QUANTITY.sub(r'\2 ×\1', line)
        if line.strip('- ') and line.lower() != 'none':
            lines.append(line)
    return amounts, lines


def build_chains(rows, include_hidden=False):
    """Return (quest lines, number hidden). With include_hidden every line is kept
    and carries a "hidden" flag."""
    chains = {}
    for row in sorted(rows, key=lambda r: r['quest_id']):
        chain = chains.setdefault(row['chain_id'], {
            'id': row['chain_id'],
            'title': row['chain_title'] or row['title'],
            'category': row['category'],
            'steps': [],
        })
        amounts, items = parse_rewards(row['rewards_text'])
        step = {
            'title': row['title'],
            'npc': row['npc'].strip(),
            'level': str(row['level']).strip(),
            'location': row['location'].strip(),
            'mission': mission_lines(row['mission']),
            'items': items,
            # Provenance notes from screenshot imports are not meant for players.
            'notes': '' if row['notes'].startswith('From in-game') else row['notes'].strip(),
            **amounts,
        }
        chain['steps'].append({k: v for k, v in step.items() if v})

    for chain in chains.values():
        if chain['id'] in OLD_WEAPON_CHAINS:
            chain['tag'] = 'Old WP quest'
    # Same rule as the previous wiki: a recruit line that rewards a Summoning Book is redundant.
    hidden = {
        row['chain_id'] for row in rows
        if row['category'] == 'Recruit'
        and any('summoning book' in item['name'].lower() for item in row['rewards']['items'])
    }
    if include_hidden:
        for chain in chains.values():
            chain['hidden'] = chain['id'] in hidden
        return list(chains.values()), len(hidden)
    return [c for c in chains.values() if c['id'] not in hidden], len(hidden)
