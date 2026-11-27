"""Find the picture for a collection piece.

A PNG the user drew (assets/collection-icons/<slug>.png) wins over the icon cut from
the game client (assets/item-icons/, written by extract_icons.py).
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CUSTOM = 'assets/collection-icons'
EXTRACTED = 'assets/item-icons'
# slug -> extracted file name
INDEX = ROOT / 'tools' / 'item_icons.json'


def slug(name):
    """"+10 Pegasus Sword" and "[All Grade] Pegasus Sword" share one picture."""
    name = re.sub(r"^\s*(?:(?:\[[^\]]*\]|\+\d+|LEGEND\b)\s*)+", '', name or '', flags=re.I)
    return re.sub(r'[^a-z0-9]+', '-', re.sub("['‘’]", '', name.lower())).strip('-')


class Icons:
    def __init__(self):
        self.extracted = json.loads(INDEX.read_text(encoding='utf-8')) if INDEX.exists() else {}
        self.custom = {p.stem.lower(): p.name for p in (ROOT / CUSTOM).glob('*.png')}

    def path(self, part):
        """Site-relative path of the piece's picture, or '' when there is none."""
        key = slug(part)
        if key in self.custom:
            return f'{CUSTOM}/{self.custom[key]}'
        if key in self.extracted:
            return f'{EXTRACTED}/{self.extracted[key]}'
        return ''
