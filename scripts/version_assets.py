"""Refresh local script and stylesheet cache keys in the static pages."""
import hashlib
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSET = re.compile(r'((?:src|href)=")((?:css|js)/[\w.-]+\.(?:js|css))(?:\?v=[\w.-]+)?"')


def version(match):
    prefix, path = match.groups()
    key = hashlib.sha256((ROOT / path).read_bytes()).hexdigest()[:10]
    return f'{prefix}{path}?v={key}"'


if __name__ == "__main__":
    for page in ROOT.glob("*.html"):
        original = page.read_text(encoding="utf-8")
        refreshed = ASSET.sub(version, original)
        if original != refreshed:
            page.write_text(refreshed, encoding="utf-8")
            print(f"Updated {page.name}")
