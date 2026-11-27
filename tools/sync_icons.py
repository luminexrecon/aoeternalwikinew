#!/usr/bin/env python3
"""Point collection items in Supabase at their pictures, and list the ones without.

    python tools/sync_icons.py --check   change nothing, only report
    python tools/sync_icons.py           update the "icon" column

A picture in assets/collection-icons/ always wins. A client icon only fills an
empty "icon" cell, or replaces an extracted icon whose file no longer exists, so a
path typed in the dashboard is kept.
"""
import argparse
import csv
import sys
from collections import defaultdict
from urllib.parse import quote

from import_supabase import ROOT, Api, read_env
from item_icons import CUSTOM, EXTRACTED, Icons, slug

BATCH = 200


def fetch_all(api, path):
    rows = []
    while True:
        rows_page = api.get(f'{path}&limit=500&offset={len(rows)}')
        rows += rows_page
        if len(rows_page) < 500:
            return rows


def live_items():
    """Every collection piece as it is in Supabase now (read with the public key)."""
    env = read_env()
    api = Api(env['SUPABASE_URL'], env['SUPABASE_PUBLISHABLE_KEY'])
    return fetch_all(api, 'collection_items?select=id,set_id,part,icon&order=id')


def plan(items, icons):
    """icon path -> ids of the items that should change to it."""
    changes = defaultdict(list)
    for item in items:
        found = icons.path(item['part'])
        # The game changed this picture and the old extracted file was removed.
        gone = item['icon'].startswith(EXTRACTED + '/') and not (ROOT / item['icon']).is_file()
        if found != item['icon'] and (gone or (found and (found.startswith(CUSTOM + '/') or not item['icon']))):
            changes[found].append(item['id'])
            item['icon'] = found
    return changes


def write_missing(items, set_names):
    """List the pieces without a picture, with the file name to use when drawing one."""
    missing = {}
    for item in items:
        if not item['icon'] and slug(item['part']):
            missing.setdefault(slug(item['part']), (item['part'], set_names.get(item['set_id'], '')))
    with (ROOT / 'missing-icons.csv').open('w', encoding='utf-8-sig', newline='') as handle:
        writer = csv.writer(handle)
        writer.writerow(['file name', 'item', 'collection'])
        writer.writerows([f'{key}.png', part, name] for key, (part, name) in missing.items())
    return len(missing)


def main():
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--check', action='store_true', help='change nothing')
    options = parser.parse_args()

    env = read_env()
    # Checking only reads, so it does not need the secret key.
    name = 'SUPABASE_PUBLISHABLE_KEY' if options.check else 'SUPABASE_SECRET_KEY'
    api = Api(env['SUPABASE_URL'], env[name])
    items = fetch_all(api, 'collection_items?select=id,set_id,part,icon&order=id')
    set_names = {s['id']: s['name'] for s in fetch_all(api, 'collection_sets?select=id,name&order=id')}

    changes = plan(items, Icons())
    total = sum(map(len, changes.values()))
    if not options.check:
        for path, ids in changes.items():
            for start in range(0, len(ids), BATCH):
                chosen = ','.join(map(str, ids[start:start + BATCH]))
                status, _, text = api.call('PATCH', f'collection_items?id=in.({quote(chosen, safe=",")})',
                                           {'icon': path})
                if status >= 300:
                    raise SystemExit(f'update failed (HTTP {status}) {text[:300]}')
    print(f'{total} items {"would change" if options.check else "updated"}')
    print(f'{write_missing(items, set_names)} item names without a picture, see missing-icons.csv')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
