#!/usr/bin/env python3
"""Write assets/config.js, the website's Supabase settings, from .env.

Only the URL and the publishable key go into the file. Both are meant to be public;
what visitors may do is decided by the row level security rules.

    python tools/write_config.py
"""
import base64
import json

from import_supabase import ROOT, read_env


def is_public_key(key):
    if key.startswith('sb_publishable_'):
        return True
    if key.startswith('eyJ'):  # old-style token: its role must be "anon"
        payload = key.split('.')[1]
        return json.loads(base64.urlsafe_b64decode(payload + '=' * (-len(payload) % 4))).get('role') == 'anon'
    return False


def main():
    env = read_env()
    key = env['SUPABASE_PUBLISHABLE_KEY']
    if not is_public_key(key) or key == env['SUPABASE_SECRET_KEY']:
        raise SystemExit('SUPABASE_PUBLISHABLE_KEY is not a publishable (anon) key. Nothing written.')
    settings = {'url': env['SUPABASE_URL'].rstrip('/'), 'key': key}
    (ROOT / 'assets' / 'config.js').write_text(
        '// Written by tools/write_config.py. Public values only.\n'
        f'window.WIKI_CONFIG = {json.dumps(settings)}\n', encoding='utf-8')
    print('assets/config.js written')


if __name__ == '__main__':
    main()
