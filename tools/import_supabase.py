#!/usr/bin/env python3
"""Upload the cleaned wiki data to Supabase. Run supabase/schema.sql first.

    python tools/import_supabase.py --dry-run   prepare the rows, send nothing
    python tools/import_supabase.py             import into empty tables
    python tools/import_supabase.py --replace   DELETE every row, then import again
                                                (edits made in the dashboard are lost)

Reads SUPABASE_URL, SUPABASE_SECRET_KEY and SUPABASE_PUBLISHABLE_KEY from .env.
The keys are never printed.
"""
import argparse
import json
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

from collection_sets import CLASSES, build_collections, clean, key, segments, source_fields
from item_icons import Icons
from mobs import RATIOS, build_mobs
from quests import build_chains

ROOT = Path(__file__).resolve().parent.parent
SOURCE = Path(r'F:\atlantica-eternal-wiki\data\clean')
BATCH = 500
EFFECT = re.compile(r'^\[(.*?)\]\s*(.*?)\s*(?:\+\s*([\d,.]+))?$')
# Parents before children.
TABLES = ['collection_effects', 'quests', 'quest_steps', 'collection_sets',
          'collection_set_effects', 'collection_items', 'mobs', 'mob_drops', 'mob_locations']
# Deleting these also deletes their children.
ROOTS = [('mobs', 'id=gte.0'), ('collection_sets', 'id=gte.0'), ('quests', 'id=gte.0'),
         ('collection_effects', 'position=gte.0')]


def load(name):
    return json.loads((SOURCE / name).read_text(encoding='utf-8'))


def number(text):
    """The source writes decimals as "5,0"; there are no thousands separators."""
    return float(text.replace(',', '.')) if text else None


def quest_tables(tables):
    chains, _ = build_chains(load('quest_trim.json'), include_hidden=True)
    for chain in chains:
        tables['quests'].append({
            'id': chain['id'], 'title': chain['title'], 'category': chain['category'],
            'tag': chain.get('tag'), 'hidden': chain['hidden'],
        })
        for position, step in enumerate(chain['steps'], 1):
            level = step.get('level', '')
            tables['quest_steps'].append({
                'quest_id': chain['id'], 'position': position,
                'title': step.get('title', ''), 'npc': step.get('npc', ''),
                'level': int(level) if level.isdigit() else None,
                'location': step.get('location', ''),
                'mission': '\n'.join(step.get('mission', [])),
                'reward_exp': step.get('exp', 0), 'reward_gold': step.get('gold', 0),
                'reward_stamina': step.get('stamina', 0),
                'reward_items': '\n'.join(step.get('items', [])),
                'notes': step.get('notes', ''),
            })


def collection_tables(tables):
    rows = load('collection_trim.json')
    built = build_collections(rows, load('illustrated_effect_trim.json'))
    names = {}
    for position, (name, *totals) in enumerate(built['effects'], 1):
        names[key(name)] = name
        tables['collection_effects'].append({
            'name': name, 'position': position,
            **{column: total if total != '' else None for column, total in
               zip(('total_all', 'total_melee', 'total_range', 'total_mage'), totals)},
        })

    grouped = {}
    for row in rows:
        grouped.setdefault(row['set_id'], []).append(row)
    icons = Icons()
    for entry in built['sets']:
        members = grouped[entry['id']]
        tables['collection_sets'].append({
            'id': entry['id'], 'name': entry['name'], 'tag': entry.get('tag'), 'npcs': entry['npcs'],
        })
        effects = [s for row in members for s in segments(row['effects'])]
        for position, text in enumerate(dict.fromkeys(effects), 1):
            found = EFFECT.match(text)
            cls = found and ('Mage' if found[1].strip() == 'Magic' else found[1].strip())
            if not found or cls not in CLASSES or key(found[2]) not in names:
                raise SystemExit(f'cannot read effect "{text}" in set {entry["id"]} ({entry["name"]})')
            tables['collection_set_effects'].append({
                'set_id': entry['id'], 'position': position, 'class': cls,
                'effect': names[key(found[2])], 'value': number(found[3]),
            })
        for position, row in enumerate(members, 1):
            fields = source_fields(row)
            part = clean(row['part'])
            tables['collection_items'].append({
                'set_id': entry['id'], 'position': position, 'part': part,
                'note': fields['Note'], 'method': fields['Method'], 'im_box': fields['IM Box'],
                'cost': fields['Cost'], 'gc_cost': fields['GC Cost'], 'icon': icons.path(part),
            })


def mob_tables(tables):
    for mob in build_mobs(load('monster_book_all.json'), [])['mobs']:
        tables['mobs'].append({
            'id': mob['id'], 'name': mob['name'], 'level': mob['level'],
            'attack_min': mob['attack'][0], 'attack_max': mob['attack'][1],
            'experience': mob['exp'], 'type': mob['type'],
        })
        for position, (item, ratio) in enumerate(mob['drops'], 1):
            tables['mob_drops'].append(
                {'mob_id': mob['id'], 'position': position, 'item': item, 'chance': RATIOS[ratio]})
        for position, (location, neighborhood) in enumerate(mob['places'], 1):
            tables['mob_locations'].append({
                'mob_id': mob['id'], 'position': position,
                'location': location, 'neighborhood': neighborhood,
            })


def build_tables():
    tables = {name: [] for name in TABLES}
    quest_tables(tables)
    collection_tables(tables)
    mob_tables(tables)
    return tables


def read_env():
    path = ROOT / '.env'
    if not path.exists():
        raise SystemExit('.env not found in the project folder')
    values = {}
    for line in path.read_text(encoding='utf-8-sig').splitlines():
        name, separator, value = line.partition('=')
        if separator and not name.lstrip().startswith('#'):
            values[name.strip()] = value.strip().strip('"\'')
    missing = [n for n in ('SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'SUPABASE_PUBLISHABLE_KEY')
               if not values.get(n)]
    if missing:
        raise SystemExit(f'missing in .env: {", ".join(missing)}')
    return values


class Api:
    def __init__(self, url, api_key):
        self.base = url.rstrip('/') + '/rest/v1/'
        self.key = api_key

    def call(self, method, path, body=None, prefer='return=minimal'):
        """Return (status, headers, text). HTTP errors are returned, not raised."""
        headers = {'apikey': self.key, 'Content-Type': 'application/json',
                   'Prefer': prefer, 'User-Agent': 'wiki-import'}
        # Old-style keys are tokens and also go in Authorization; new sb_ keys must not.
        if self.key.startswith('eyJ'):
            headers['Authorization'] = f'Bearer {self.key}'
        data = None if body is None else json.dumps(body).encode()
        request = urllib.request.Request(self.base + path, data=data, method=method, headers=headers)
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return response.status, response.headers, response.read().decode()
        except urllib.error.HTTPError as error:
            return error.code, error.headers, error.read().decode(errors='replace')
        except urllib.error.URLError as error:
            raise SystemExit(f'cannot reach Supabase: {error.reason}')

    def get(self, path):
        status, _, text = self.call('GET', path)
        if status >= 300:
            raise SystemExit(f'cannot read {path.split("?")[0]} (HTTP {status}) {text[:300]}')
        return json.loads(text)

    def count(self, table):
        status, headers, text = self.call('HEAD', f'{table}?select=*', prefer='count=exact')
        if status == 404:
            raise SystemExit(f'table "{table}" not found - run supabase/schema.sql in the SQL Editor first')
        if status >= 300:
            raise SystemExit(f'cannot read "{table}" (HTTP {status}) {text[:300]}')
        return int(headers['Content-Range'].split('/')[-1])


def upload(admin, tables, replace):
    existing = {name: admin.count(name) for name in TABLES}
    filled = {name: n for name, n in existing.items() if n}
    if filled and not replace:
        raise SystemExit(f'tables already contain data: {filled}\n'
                         'Nothing was changed. Use --replace only if those rows may be deleted.')
    if filled:
        print(f'deleting existing rows: {filled}')
        for table, everything in ROOTS:
            status, _, text = admin.call('DELETE', f'{table}?{everything}')
            if status >= 300:
                raise SystemExit(f'delete from {table} failed (HTTP {status}) {text[:300]}')

    for name in TABLES:
        rows = tables[name]
        for start in range(0, len(rows), BATCH):
            status, _, text = admin.call('POST', name, rows[start:start + BATCH])
            if status >= 300:
                raise SystemExit(f'insert into {name} failed at row {start} (HTTP {status}) {text[:500]}\n'
                                 'Fix the cause, then run again with --replace.')
        stored = admin.count(name)
        print(f'{name:24} sent {len(rows):6}  stored {stored:6}')
        if stored != len(rows):
            raise SystemExit(f'{name}: row count does not match')


def check_public(public, tables):
    """The key used by the website must be able to read, and unable to write."""
    visible = sum(not q['hidden'] for q in tables['quests'])
    seen = public.count('quests')
    if seen != visible:
        raise SystemExit(f'public key sees {seen} quests, expected {visible}')
    status, _, _ = public.call('POST', 'mobs', {'name': 'write test', 'level': 0})
    if status < 300:
        raise SystemExit('DANGER: the public key was able to insert a row into "mobs". '
                         'Delete the "write test" row and check the policies.')
    print(f'public key: reads {seen} visible quests, writing refused (HTTP {status})')


def main():
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--dry-run', action='store_true', help='send nothing')
    parser.add_argument('--replace', action='store_true', help='delete existing rows first')
    options = parser.parse_args()

    tables = build_tables()
    if options.dry_run:
        for name in TABLES:
            print(f'{name:24} {len(tables[name]):6} rows')
        return
    env = read_env()
    upload(Api(env['SUPABASE_URL'], env['SUPABASE_SECRET_KEY']), tables, options.replace)
    check_public(Api(env['SUPABASE_URL'], env['SUPABASE_PUBLISHABLE_KEY']), tables)
    print('done')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
