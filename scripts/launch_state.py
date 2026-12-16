"""Render per-platform availability from the reviewed release snapshot.

Edit release.json after checking Apple. Run --verify-apple --apply locally.
CI checks content without App Store credentials and never rewrites files.
"""
import argparse
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
PAGES = ("index.html", "press.html", "atlas.html", "friends.html", "fleet.html", "village.html", "llms.txt")
MARK = re.compile(r"<!--rel:([a-z-]+)-->(.*?)<!--/rel-->", re.S)
PLATFORMS = {"ios": "iPhone and iPad", "mac": "Mac"}


def key(version):
    if not re.fullmatch(r"\d+(?:\.\d+){1,2}", version):
        raise ValueError(f"Expected a numeric version, got {version!r}")
    return tuple(map(int, version.split(".")))


def copy(data):
    def available(version):
        names = [label for platform, label in PLATFORMS.items() if key(data[platform]) >= key(version)]
        if len(names) == 2:
            return "on iPhone, iPad and Mac"
        if names:
            return "on " + names[0]
        if version in data.get("review", {}).values():
            return "awaiting Apple’s approval"
        return "in testing"

    facts = " · ".join(f"{label} {data[platform]}" for platform, label in PLATFORMS.items()) + "."
    pending = {}
    for p, version in data.get("review", {}).items():
        if key(version) <= key(data[p]):
            raise ValueError("Remove completed review entries")
        pending.setdefault(version, []).append(p)
    for version, targets in pending.items():
        devices = "all three devices" if len(targets) == 2 else PLATFORMS[targets[0]]
        facts += f" Version {version} for {devices} is awaiting Apple’s approval."
    testing = data.get("testing")
    if testing and key(testing) > max(key(data[p]) for p in PLATFORMS):
        facts += f" Version {testing} is in testing."
    flight = f'Starflight is {available("24.0")}. It expands the campaign from 60 to 120 stages across 20 Hall levels.'
    wardrobe = (f'Picnics, the candy village and the original 18 Tailor looks are {available("31.0")}. '
                f'The full collection of 42 is {available("32.4")}.')
    label = "31.2 preview" if available("31.2") == "in testing" else "Joe Town 31.2"
    cards = "32.1 preview" if not available("32.1").startswith("on ") else "Joe Town 32.1"
    fleet = "32.6 preview" if not available("32.6").startswith("on ") else "Joe Town 32.6"
    sunlit = "33.0 preview" if not available("33.0").startswith("on ") else "Joe Town 33.0"
    return {"sunlit": sunlit, "fleet": fleet, "cards": cards, "friends": "Island Cards (32.1) are " + available("32.1") + ".", "art": label, "versions": facts, "flight": flight, "wardrobe": wardrobe,
            "preview": "Joe Town 31.2 is " + available("31.2") + "."}


def verify(data):
    def asc(*args):
        return json.loads(subprocess.check_output(
            ["asc", *args, "--app", "6790244910", "--output", "json"], text=True))
    versions = asc("versions", "list", "--paginate")["data"]
    review = {}
    for p, code in (("ios", "IOS"), ("mac", "MAC_OS")):
        records = [v["attributes"] for v in versions if v["attributes"]["platform"] == code]
        live = [r for r in records if r.get("appVersionState") == "READY_FOR_DISTRIBUTION" or
                (not r.get("appVersionState") and r.get("appStoreState") == "READY_FOR_SALE")]
        current = max(live, key=lambda r: r["createdDate"])["versionString"]
        if data[p] != current:
            raise SystemExit(f"Apple reports {p} {current}, check release.json")
        for r in records:
            if r.get("appVersionState") in {"WAITING_FOR_REVIEW", "IN_REVIEW"}:
                review[p] = r["versionString"]
    if review != data.get("review", {}):
        raise SystemExit(f"Apple review changed: {review}")
    if data.get("testing"):
        for platform in ("IOS", "MAC_OS"):
            result = asc("builds", "list", "--platform", platform, "--version", data["testing"],
                         "--include", "buildBetaDetail", "--exclude-expired")
            if not any(item["type"] == "buildBetaDetails" and
                       item["attributes"].get("internalBuildState") == "IN_BETA_TESTING"
                       for item in result.get("included", [])):
                raise SystemExit(f"Confirm testing availability on {platform}")
    print("Confirmed store, review and listed internal beta with Apple")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true")
    parser.add_argument("--verify-apple", action="store_true")
    args = parser.parse_args()
    data = json.loads((ROOT / "release.json").read_text())
    if args.verify_apple:
        verify(data)
    values = copy(data)
    updates = {}
    seen = set()
    for name in PAGES:
        path = ROOT / name
        before = path.read_text()
        seen.update(m[1] for m in MARK.finditer(before))
        if "<!--rel:versions-->" not in before:
            raise SystemExit(f"{name}: missing platform summary")
        after = MARK.sub(lambda m: f"<!--rel:{m[1]}-->{values[m[1]]}<!--/rel-->", before)
        if before != after:
            updates[path] = after
    if seen != set(values):
        raise SystemExit(f"Missing markers: {set(values)-seen}")
    if updates and not args.apply:
        raise SystemExit("Stale platform copy in " + ", ".join(p.name for p in updates))
    for path, text in updates.items():
        path.write_text(text)
    print("Release markers match release.json")


if __name__ == "__main__":
    main()
