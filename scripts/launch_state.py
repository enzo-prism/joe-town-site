#!/usr/bin/env python3
"""Release-state copy for gojoetown.com, kept in one place.

Every sentence on the site that depends on what Apple is selling sits between
marker comments, for example

    <!--rel:hero-chip-->New look · Joe Town 15.2 is in App Review<!--/rel-->

and the text for each marker comes from COPY below, for one of three states:

    review   The App Store sells the old 1.9; 15.2 is waiting for App Review;
             16.0 is in testing. (The site until the afternoon of 2026-12-10.)
    mac      The Mac App Store sells the new look ({mac}, 15.2); on iPhone and
             iPad the App Store still sells {store} (1.9); {testing} is in testing.
             (From 2026-12-10: Apple approved 15.2 for Mac; the iOS 15.2
             submission was withdrawn in favor of a later version.)
    ios      iPhone and iPad sell {store} (16.4) with everything up to 16.4; the Mac App Store
             sells {mac} (15.2) and {store} for Mac is in App Review; {testing} (20.0) is in
             testing. (From 2026-12-11: Apple released iOS 16.4; Mac 16.4 still in review.)
    live     The App Store sells the new look (15.x); 16.0 is still in testing.
    current  The App Store sells 16.0 or later: everything on the page is live.

Usage
    python3 scripts/launch_state.py                 # check: the pages match release.json
    python3 scripts/launch_state.py --apply --state mac --store 1.9 --mac 15.2 --testing 16.4
    python3 scripts/launch_state.py --apply --state ios --store 16.4 --mac 15.2 --testing 20.0
    python3 scripts/launch_state.py --apply --state live --store 16.4
    python3 scripts/launch_state.py --apply --state current --store 16.0

--apply rewrites every marker block in index.html and press.html, the
JSON-LD softwareVersion, and release.json, in one go. Then run
scripts/validate_site.py and ship. Only flip a state after Apple shows the
version as Ready for Sale (asc or App Store Connect), never on a guess.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RELEASE = ROOT / "release.json"
PAGES = ["index.html", "press.html"]
MARK = re.compile(r"<!--rel:([a-z0-9-]+)-->(.*?)<!--/rel-->", re.S)


def li(dot: str, label: str, text: str) -> str:
    return f'<li><span class="dot is-{dot}" aria-hidden="true"></span><span><strong>{label}</strong> {text}</span></li>'


def state_p(cls: str, text: str) -> str:
    return f'<p class="update-state{(" " + cls) if cls else ""}">{text}</p>'


NEW_LOOK = "with the miniature villages, raid reports and free practice"
V16 = "adds the walking flock, a fully animated army, breakable buildings and the koi pond"
V20 = "names every chicken, sends rival crews to your gate and opens the Lucky Coop"
# Features from the 17-20 updates, each tagged with the version that adds it.
NEXT = {"17": "17.0", "18": "18.0", "19": "19.0", "20": "20.0"}

COPY: dict[str, dict[str, str]] = {
    "review": {
        "hero-chip": "New look · Joe Town {review} is in App Review",
        "status": li("live", "On the App Store today:", "Joe Town {store}, the original pixel-art town.")
        + li("review", "In App Review:", f"Joe Town {{review}}, {NEW_LOOK}.")
        + li("test", "In testing:", f"Joe Town {{testing}} {V16}."),
        "new16": "New in {testing} · in testing",
        "new16b": "New in {testing} · in testing",
        "new16c": "New in {testing} · in testing",
        "new16d": "New in {testing} · in testing",
        "new16e": "New in {testing} · in testing",
        "new16f": "New in {testing} · in testing",
        "state164": state_p("is-test", "In testing"),
        "state14": state_p("", "Ships in {review}"),
        "state15": state_p("", "Ships in {review}"),
        "state152": state_p("is-review", "In App Review"),
        "state16": state_p("is-test", "In testing"),
        "faq": "<p>Not yet. Today the App Store sells <strong>Joe Town {store}</strong>, the original pixel-art town. "
        f"<strong>Joe Town {{review}}</strong>, {NEW_LOOK}, is waiting for Apple’s review and is set to release when it is approved. "
        f"<strong>Joe Town {{testing}}</strong>, which {V16}, is in testing. Both arrive as free updates to the same app.</p>",
        "cta": "$9.99 once for iPhone, iPad and Mac. Buy today and the new Joe Town arrives as a free update.",
        "footer": "App Store today: Joe Town {store} · In App Review: {review} · In testing: {testing}",
        "press-status": f"<strong>Release status.</strong> Joe Town {{store}} is on the App Store today. Joe Town {{review}}, {NEW_LOOK}, is in App Review. "
        "Joe Town {testing}, shown in this kit, is in testing. Both arrive as free updates to the same app.",
        "press-facts": "On the App Store: Joe Town {store}. In App Review: {review}. In testing: {testing}.",
    },
    "mac": {
        "hero-chip": "New look · Joe Town {mac} is on the Mac App Store",
        "status": li("live", "On the Mac App Store:", f"Joe Town {{mac}}, {NEW_LOOK}.")
        + li("review", "On iPhone and iPad:", "Joe Town {store}, the original pixel-art town, for now. The new look reaches them as a free update.")
        + li("test", "In testing:", f"Joe Town {{testing}} {V16}."),
        "new16": "New in {testing} · in testing",
        "new16b": "New in {testing} · in testing",
        "new16c": "New in {testing} · in testing",
        "new16d": "New in {testing} · in testing",
        "new16e": "New in {testing} · in testing",
        "new16f": "New in {testing} · in testing",
        "state14": state_p("", "On the Mac App Store"),
        "state15": state_p("", "On the Mac App Store"),
        "state152": state_p("", "On the Mac App Store"),
        "state16": state_p("is-test", "In testing"),
        "state164": state_p("is-test", "In testing"),
        "faq": f"<p>On Mac, yes. The Mac App Store sells <strong>Joe Town {{mac}}</strong>, {NEW_LOOK}. "
        "On iPhone and iPad the App Store still sells <strong>Joe Town {store}</strong>, the original pixel-art town, and the new look reaches them as a free update. "
        f"<strong>Joe Town {{testing}}</strong>, which {V16}, is in testing. Every update arrives in the same app at no charge.</p>",
        "cta": "$9.99 once for iPhone, iPad and Mac. Every update arrives in the same app at no charge.",
        "footer": "Mac App Store: Joe Town {mac} · iPhone and iPad: {store} · In testing: {testing}",
        "press-status": f"<strong>Release status.</strong> The Mac App Store sells Joe Town {{mac}}, {NEW_LOOK}. On iPhone and iPad the App Store sells Joe Town {{store}}, the original pixel-art town. "
        "Joe Town {testing}, shown in this kit, is in testing. Every update arrives free in the same app.",
        "press-facts": "Mac App Store: Joe Town {mac}. iPhone and iPad: {store}. In testing: {testing}.",
    },
    "ios": {
        "hero-chip": "New · Joe Town {store} is out on iPhone and iPad",
        "status": li("live", "On iPhone and iPad:", f"Joe Town {{store}}, which {V16}.")
        + li("review", "On the Mac App Store:", f"Joe Town {{mac}}, {NEW_LOOK}. Joe Town {{store}} for Mac is in App Review.")
        + li("test", "In testing:", f"Joe Town {{testing}} {V20}."),
        "new16": "New in 16.4",
        "new16b": "New in 16.4",
        "new16c": "New in 16.4",
        "new16d": "New in 16.4",
        "new16e": "New in 16.4",
        "new16f": "New in 16.4",
        "state14": state_p("", "On the App Store"),
        "state15": state_p("", "On the App Store"),
        "state152": state_p("", "On the App Store"),
        "state16": state_p("", "iPhone and iPad · Mac in App Review"),
        "state164": state_p("", "iPhone and iPad · Mac in App Review"),
        "faq": f"<p>On iPhone and iPad, yes. The App Store sells <strong>Joe Town {{store}}</strong>, which {V16}. "
        f"On Mac the Mac App Store sells <strong>Joe Town {{mac}}</strong>, {NEW_LOOK}, and Joe Town {{store}} for Mac is in App Review. "
        f"<strong>Joe Town {{testing}}</strong>, which {V20}, is in testing. Every update arrives in the same app at no charge.</p>",
        "cta": "$9.99 once for iPhone, iPad and Mac. Every update arrives in the same app at no charge.",
        "footer": "iPhone and iPad: Joe Town {store} · Mac App Store: {mac}, {store} in App Review · In testing: {testing}",
        "press-status": f"<strong>Release status.</strong> On iPhone and iPad the App Store sells Joe Town {{store}}, which {V16}. "
        f"The Mac App Store sells Joe Town {{mac}}, and {{store}} for Mac is in App Review. Joe Town {{testing}}, which {V20}, is in testing. Every update arrives free in the same app.",
        "press-facts": "iPhone and iPad: Joe Town {store}. Mac App Store: {mac} ({store} in App Review). In testing: {testing}.",
    },
    "live": {
        "hero-chip": "New look · Joe Town {store} is on the App Store",
        "status": li("live", "On the App Store today:", f"Joe Town {{store}}, {NEW_LOOK}.")
        + li("test", "In testing:", f"Joe Town {{testing}} {V16}.")
        + li("live", "Already own Joe Town?", "The new look is a free update to the same app."),
        "new16": "New in {testing} · in testing",
        "new16b": "New in {testing} · in testing",
        "new16c": "New in {testing} · in testing",
        "new16d": "New in {testing} · in testing",
        "new16e": "New in {testing} · in testing",
        "new16f": "New in {testing} · in testing",
        "state164": state_p("is-test", "In testing"),
        "state14": state_p("", "On the App Store"),
        "state15": state_p("", "On the App Store"),
        "state152": state_p("", "On the App Store"),
        "state16": state_p("is-test", "In testing"),
        "faq": f"<p>Yes. The App Store sells <strong>Joe Town {{store}}</strong>, {NEW_LOOK}. "
        f"<strong>Joe Town {{testing}}</strong>, which {V16}, is in testing and will arrive as a free update to the same app.</p>",
        "cta": "$9.99 once for iPhone, iPad and Mac. Every update arrives in the same app at no charge.",
        "footer": "On the App Store: Joe Town {store} · In testing: {testing}",
        "press-status": f"<strong>Release status.</strong> Joe Town {{store}}, {NEW_LOOK}, is on the App Store. "
        "Joe Town {testing}, shown in this kit, is in testing and will arrive as a free update to the same app.",
        "press-facts": "On the App Store: Joe Town {store}. In testing: {testing}.",
    },
    "current": {
        "hero-chip": "New · Joe Town {store} is on the App Store",
        "status": li("live", "On the App Store today:", f"Joe Town {{store}}, which {V16}.")
        + li("live", "Already own Joe Town?", "It’s a free update to the same app.")
        + li("live", "New to Joe Town?", "One purchase covers iPhone, iPad and Mac."),
        "new16": "New in 16",
        "new16b": "New in 16",
        "new16c": "New in 16",
        "new16d": "New in 16",
        "new16e": "New in 16",
        "new16f": "New in 16",
        "state164": state_p("", "On the App Store"),
        "state14": state_p("", "On the App Store"),
        "state15": state_p("", "On the App Store"),
        "state152": state_p("", "On the App Store"),
        "state16": state_p("", "On the App Store"),
        "faq": "<p>Yes. <strong>Joe Town {store}</strong> is on the App Store, with everything on this page. "
        "If you already own Joe Town, it arrives as a free update to the same app.</p>",
        "cta": "$9.99 once for iPhone, iPad and Mac. Every update arrives in the same app at no charge.",
        "footer": "On the App Store: Joe Town {store}",
        "press-status": "<strong>Release status.</strong> Joe Town {store}, shown in this kit, is on the App Store and is a free update for existing players.",
        "press-facts": "On the App Store: Joe Town {store}.",
    },
}


def load_release() -> dict:
    return json.loads(RELEASE.read_text(encoding="utf-8"))


def version_key(v: str) -> tuple[int, ...]:
    return tuple(int(x) for x in re.findall(r"\d+", v))


def next_copy(release: dict) -> dict[str, str]:
    """Tags for the 17-20 features: "in testing" until a store sells that version everywhere."""
    sold = release["app_store_version"] if release["state"] == "current" else min(
        (release["app_store_version"], release.get("mac_store_version") or release["app_store_version"]), key=version_key)
    out: dict[str, str] = {}
    for key, ver in NEXT.items():
        live = version_key(sold) >= version_key(ver)
        out[f"new{key}"] = f"New in {ver}" if live else f"New in {ver} · in testing"
        out[f"state{key}"] = state_p("", "On the App Store") if live else state_p("is-test", "In testing")
    # The 17-20 chapter's own header, which follows the newest of them.
    all_live = version_key(sold) >= version_key(NEXT["20"])
    out["next-head"] = "New in Joe Town 17 to 20" if all_live else "Joe Town 17 to 20 · in testing"
    out["next-intro"] = ("Four more free updates, all in the same app." if all_live
                         else "Four more updates are in testing, and they arrive free in the same app.")
    return out


def expected(release: dict) -> dict[str, str]:
    table = COPY[release["state"]]
    values = {"store": release["app_store_version"], "review": release.get("in_review", ""), "testing": release.get("in_testing", ""),
              "mac": release.get("mac_store_version", "")}
    want = {k: v.format(**values) for k, v in table.items()}
    want.update(next_copy(release))
    return want


def render(text: str, want: dict[str, str], seen: set[str]) -> str:
    def swap(m: re.Match) -> str:
        key = m.group(1)
        if key not in want:
            raise SystemExit(f"unknown release marker rel:{key}")
        seen.add(key)
        return f"<!--rel:{key}-->{want[key]}<!--/rel-->"
    return MARK.sub(swap, text)


def software_version(text: str, version: str) -> str:
    return re.sub(r'"softwareVersion": "[^"]*"', f'"softwareVersion": "{version}"', text)


def check() -> list[str]:
    release = load_release()
    want = expected(release)
    problems: list[str] = []
    seen: set[str] = set()
    for page in PAGES:
        text = (ROOT / page).read_text(encoding="utf-8")
        for m in MARK.finditer(text):
            key = m.group(1)
            seen.add(key)
            if key not in want:
                problems.append(f"{page}: unknown release marker rel:{key}")
            elif m.group(2) != want[key]:
                problems.append(f"{page}: rel:{key} does not match state {release['state']!r}; run launch_state.py --apply")
        if page == "index.html":
            sv = re.search(r'"softwareVersion": "([^"]*)"', text)
            if not sv or sv.group(1) != release["app_store_version"]:
                problems.append("index.html: JSON-LD softwareVersion does not match release.json app_store_version")
    for key in want:
        if key not in seen:
            problems.append(f"release marker rel:{key} is missing from the pages")
    return problems


def main() -> int:
    parser = argparse.ArgumentParser(description="Check or apply the release-state copy.")
    parser.add_argument("--apply", action="store_true", help="rewrite the pages and release.json")
    parser.add_argument("--state", choices=sorted(COPY), help="release state to apply")
    parser.add_argument("--store", help="the version the App Store sells, e.g. 15.2")
    parser.add_argument("--review", help="version in App Review (state review)")
    parser.add_argument("--testing", help="version in testing (states review, mac, live)")
    parser.add_argument("--mac", help="the version the Mac App Store sells (states mac, ios)")
    args = parser.parse_args()

    if not args.apply:
        problems = check()
        for p in problems:
            print(f"FAIL {p}")
        if not problems:
            print(f"OK release copy matches release.json ({load_release()['state']})")
        return 1 if problems else 0

    release = load_release()
    if args.state:
        release["state"] = args.state
    if args.store:
        release["app_store_version"] = args.store
    if args.review is not None:
        release["in_review"] = args.review
    if args.testing is not None:
        release["in_testing"] = args.testing
    if args.mac is not None:
        release["mac_store_version"] = args.mac
    if release["state"] != "review":
        release.pop("in_review", None)
    if release["state"] not in ("mac", "ios"):
        release.pop("mac_store_version", None)
    want = expected(release)
    seen: set[str] = set()
    for page in PAGES:
        path = ROOT / page
        text = render(path.read_text(encoding="utf-8"), want, seen)
        if page == "index.html":
            text = software_version(text, release["app_store_version"])
        path.write_text(text, encoding="utf-8")
    missing = [k for k in want if k not in seen]
    if missing:
        print("FAIL markers missing from the pages: " + ", ".join(missing))
        return 1
    RELEASE.write_text(json.dumps(release, indent=2) + "\n", encoding="utf-8")
    print(f"Applied state {release['state']!r} (App Store {release['app_store_version']}). Now run scripts/validate_site.py.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
