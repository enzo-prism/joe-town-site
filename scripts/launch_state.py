#!/usr/bin/env python3
"""Prebuilt "Joe Town 11 is out" launch state for the static site.

The site tells the truth today: Joe Town 1.9 is on the App Store and Joe Town 11
is in TestFlight. When Apple shows Joe Town 11 as Ready for Sale, run

    python3 scripts/launch_state.py --apply --version 11.0

to rewrite every release-status sentence at once, update release.json (which the
validator reads), then run scripts/validate_site.py and ship. Without --apply it
only checks that every sentence it would replace is still present exactly once,
so copy edits cannot silently break launch day. The validator runs that check.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

# (file, text today, text on launch day). {v} is the App Store version string.
SWAPS: list[tuple[str, str, str]] = [
    ("index.html",
     '"softwareVersion": "1.9",',
     '"softwareVersion": "{v}",'),
    ("index.html",
     '"text": "Not yet. The App Store currently offers Joe Town 1.9. Joe Town 11, the Living 3D Diorama update shown on this page, is in TestFlight testing and will arrive as an update to the same app, so you will not need to buy it again."',
     '"text": "Yes. Joe Town 11, the Living 3D Diorama update shown on this page, is the current App Store version ({v}). If you already own Joe Town, it arrives as a free update to the same app."'),
    ("index.html",
     '<span class="badge-extra"> · in TestFlight now</span>',
     '<span class="badge-extra"> · on the App Store</span>'),
    ("index.html",
     '<strong>On the App Store now:</strong> Joe Town 1.9 for iPhone, iPad and Mac.',
     '<strong>On the App Store:</strong> Joe Town 11 for iPhone, iPad and Mac.'),
    ("index.html",
     '<span class="status-dot is-test" aria-hidden="true"></span><strong>In TestFlight:</strong> Joe Town 11, the update on this page. It arrives in the same app, so you won’t buy it twice.',
     '<span class="status-dot is-live" aria-hidden="true"></span><strong>Already own Joe Town?</strong> Joe Town 11 is a free update to the same app.'),
    ("index.html",
     '<p>Not yet. The App Store currently offers <strong>Joe Town 1.9</strong>. Joe Town 11, the Living 3D Diorama update shown on this page, is in TestFlight testing. It will arrive as an update to the same app, so you won’t need to buy it again.</p>',
     '<p>Yes. Joe Town 11, the Living 3D Diorama update shown on this page, is the current App Store version ({v}). If you already own Joe Town, it arrives as a free update to the same app.</p>'),
    ("index.html",
     '<p>Joe Town is $9.99 once for iPhone, iPad and Mac. Get it today, and Joe Town 11 arrives as an update to the same app.</p>',
     '<p>Joe Town is $9.99 once for iPhone, iPad and Mac, and Joe Town 11 is the version you get today.</p>'),
    ("index.html",
     'Joe Town 11 is in TestFlight; the App Store edition today is 1.9.',
     'Joe Town 11 is the App Store edition ({v}).'),
    ("index.html",
     'Joe Town 1.9 can move a town with a .joetown file',
     'Joe Town can move a town with a .joetown file'),
    ("index.html",
     '<p>Each device keeps its own town. Joe Town 1.9 can move a town as a',
     '<p>Each device keeps its own town. Joe Town can move a town as a'),
    ("press.html",
     '<strong>Release status.</strong> Joe Town 1.9 is on the App Store now. Joe Town 11, the Living 3D Diorama update shown in this kit, is in TestFlight and will arrive as an update to the same app.',
     '<strong>Release status.</strong> Joe Town 11, the Living 3D Diorama update shown in this kit, is on the App Store ({v}), and is a free update for existing players.'),
    ("press.html",
     '<div><dt>On the App Store</dt><dd>Joe Town 1.9</dd></div>',
     '<div><dt>On the App Store</dt><dd>Joe Town 11 ({v})</dd></div>'),
    ("press.html",
     '<div><dt>In TestFlight</dt><dd>Joe Town 11: Living 3D Diorama</dd></div>',
     '<div><dt>Update</dt><dd>Joe Town 11: Living 3D Diorama</dd></div>'),
]


def check() -> list[str]:
    problems = []
    texts: dict[str, str] = {}
    for name, before, _ in SWAPS:
        text = texts.setdefault(name, (ROOT / name).read_text(encoding="utf-8"))
        count = text.count(before)
        if count != 1:
            problems.append(f"{name}: expected one copy of launch anchor, found {count}: {before[:70]!r}")
    return problems


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--apply", action="store_true", help="rewrite the site into the launch state")
    parser.add_argument("--version", default="11.0", help="App Store version string, e.g. 11.0")
    args = parser.parse_args()

    release = json.loads((ROOT / "release.json").read_text())
    if release.get("joe_town_11") != "testflight":
        print("release.json already says Joe Town 11 is on the App Store; nothing to do.")
        return 0
    problems = check()
    if problems:
        print("Launch state is out of date with the copy:", file=sys.stderr)
        for problem in problems:
            print(f"- {problem}", file=sys.stderr)
        return 1
    if not args.apply:
        print(f"Launch state ready: {len(SWAPS)} release sentences mapped.")
        return 0

    texts: dict[str, str] = {}
    for name, before, after in SWAPS:
        text = texts.setdefault(name, (ROOT / name).read_text(encoding="utf-8"))
        texts[name] = text.replace(before, after.format(v=args.version))
    for name, text in texts.items():
        (ROOT / name).write_text(text, encoding="utf-8")
    release.update({"joe_town_11": "app-store", "app_store_version": args.version})
    (ROOT / "release.json").write_text(json.dumps(release, indent=2) + "\n")
    print(f"Applied launch state for Joe Town 11 ({args.version}). Now run scripts/validate_site.py.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
