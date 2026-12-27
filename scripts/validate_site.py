#!/usr/bin/env python3
"""Dependency-free source checks for the Joe Town static site."""

from __future__ import annotations

import re
import json
import hashlib
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit


ROOT = Path(__file__).resolve().parents[1]
HTML_FILES = (ROOT / "index.html", ROOT / "privacy.html", ROOT / "press.html", ROOT / "playground.html", ROOT / "friends.html", ROOT / "atlas.html", ROOT / "village.html", ROOT / "fleet.html")
CSS_FILES = (ROOT / "css" / "style.css", ROOT / "css" / "orbit.css", ROOT / "css" / "voyage.css", ROOT / "css" / "fleet.css")
JS_FILES = (ROOT / "js" / "main.js", ROOT / "js" / "orbit.js", ROOT / "js" / "catalog.js", ROOT / "js" / "roads.js", ROOT / "js" / "voyage.js", ROOT / "js" / "friends.js", ROOT / "js" / "atlas.js", ROOT / "js" / "fleet.js", ROOT / "js" / "village.js", ROOT / "js" / "campaign.js")
GA_ID = "G-3XJQL5PVS1"


class SiteHTMLParser(HTMLParser):
    def __init__(self, path: Path) -> None:
        super().__init__(convert_charrefs=True)
        self.path = path
        self.ids: list[tuple[str, int]] = []
        self.references: list[tuple[str, str, int]] = []
        self.missing_alt: list[int] = []
        self.images: list[tuple[str, str | None, str | None, int]] = []
        self.videos: list[tuple[dict[str, str | None], int]] = []

    def handle_starttag(
        self, tag: str, attrs: list[tuple[str, str | None]]
    ) -> None:
        values = dict(attrs)
        if "id" in values and values["id"]:
            self.ids.append((values["id"], self.getpos()[0]))
        if tag == "video":
            self.videos.append((values, self.getpos()[0]))
        if tag == "img" and "alt" not in values:
            self.missing_alt.append(self.getpos()[0])
        if tag == "img" and values.get("src"):
            self.images.append(
                (
                    values["src"],
                    values.get("width"),
                    values.get("height"),
                    self.getpos()[0],
                )
            )
        for attribute in ("src", "href", "poster", "data-poster", "data-art", "data-desktop-src", "data-mobile-src"):
            value = values.get(attribute)
            if value:
                self.references.append((attribute, value, self.getpos()[0]))
        for match in re.finditer(r"url\(\s*['\"]?([^'\")]+)['\"]?\s*\)", values.get("style") or ""):
            self.references.append(("style", match.group(1), self.getpos()[0]))
        if "srcset" in values and values["srcset"]:
            for candidate in values["srcset"].split(","):
                value = candidate.strip().split()[0]
                if value:
                    self.references.append(("srcset", value, self.getpos()[0]))
        if tag == "meta" and values.get("content"):
            key = values.get("property") or values.get("name")
            if key in {"og:image", "og:image:secure_url", "twitter:image"}:
                self.references.append(("content", values["content"], self.getpos()[0]))


def local_path(source: Path, reference: str) -> Path | None:
    value = reference.strip()
    parsed = urlsplit(value)
    if parsed.scheme and parsed.hostname in {"gojoetown.com", "www.gojoetown.com"}:
        clean = unquote(parsed.path)
        return None if clean in {"", "/"} else ROOT / clean.lstrip("/")
    if (
        not value
        or value.startswith(("#", "mailto:", "tel:", "data:", "javascript:"))
        or parsed.scheme
        or value.startswith("//")
    ):
        return None
    clean = unquote(parsed.path)
    if not clean or clean == "/":
        return None
    return ROOT / clean.lstrip("/") if clean.startswith("/") else source.parent / clean


def fail(errors: list[str], message: str) -> None:
    errors.append(message)


def raster_size(path: Path) -> tuple[int, int] | None:
    data = path.read_bytes()
    if data.startswith(b"\x89PNG\r\n\x1a\n") and len(data) >= 24:
        return (
            int.from_bytes(data[16:20], "big"),
            int.from_bytes(data[20:24], "big"),
        )
    if len(data) < 30 or data[:4] != b"RIFF" or data[8:12] != b"WEBP":
        return None
    chunk = data[12:16]
    if chunk == b"VP8X" and len(data) >= 30:
        return (
            int.from_bytes(data[24:27], "little") + 1,
            int.from_bytes(data[27:30], "little") + 1,
        )
    if chunk == b"VP8 " and len(data) >= 30 and data[23:26] == b"\x9d\x01\x2a":
        return (
            int.from_bytes(data[26:28], "little") & 0x3FFF,
            int.from_bytes(data[28:30], "little") & 0x3FFF,
        )
    if chunk == b"VP8L" and len(data) >= 25 and data[20] == 0x2F:
        bits = int.from_bytes(data[21:25], "little")
        return ((bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1)
    return None


def main() -> int:
    errors: list[str] = []
    parsers: dict[Path, SiteHTMLParser] = {}

    for path in HTML_FILES:
        parser = SiteHTMLParser(path)
        parser.feed(path.read_text(encoding="utf-8"))
        parsers[path] = parser

        seen: dict[str, int] = {}
        for value, line in parser.ids:
            if value in seen:
                fail(
                    errors,
                    f"{path.relative_to(ROOT)}:{line}: duplicate id {value!r} "
                    f"(first seen on line {seen[value]})",
                )
            else:
                seen[value] = line
        for line in parser.missing_alt:
            fail(errors, f"{path.relative_to(ROOT)}:{line}: img is missing alt")
        for attribute, reference, line in parser.references:
            target = local_path(path, reference)
            if target is not None and not target.is_file():
                fail(
                    errors,
                    f"{path.relative_to(ROOT)}:{line}: {attribute} target "
                    f"{reference!r} does not exist",
                )
        for reference, width, height, line in parser.images:
            target = local_path(path, reference)
            if target is None or not target.is_file():
                continue
            actual = raster_size(target)
            if actual is None:
                continue
            try:
                declared = (int(width or ""), int(height or ""))
            except ValueError:
                fail(
                    errors,
                    f"{path.relative_to(ROOT)}:{line}: raster image "
                    f"{reference!r} needs integer width and height attributes",
                )
                continue
            # width/height exist to reserve the right box: the aspect ratio must match the file.
            if abs(declared[0] / declared[1] - actual[0] / actual[1]) > 0.01:
                fail(
                    errors,
                    f"{path.relative_to(ROOT)}:{line}: {reference!r} declares "
                    f"{declared[0]}x{declared[1]} but the file's shape is "
                    f"{actual[0]}x{actual[1]}",
                )

    css_url = re.compile(r"url\(\s*(['\"]?)(.*?)\1\s*\)", re.IGNORECASE)
    for path in CSS_FILES:
        text = path.read_text(encoding="utf-8")
        for match in css_url.finditer(text):
            reference = match.group(2)
            target = local_path(path, reference)
            if target is not None and not target.is_file():
                line = text.count("\n", 0, match.start()) + 1
                fail(
                    errors,
                    f"{path.relative_to(ROOT)}:{line}: CSS target "
                    f"{reference!r} does not exist",
                )

    html_text = {
        path: path.read_text(encoding="utf-8")
        for path in HTML_FILES
    }
    index = html_text[ROOT / "index.html"]
    all_html = "\n".join(html_text.values())
    loader_count = len(
        re.findall(
            rf"https://www\.googletagmanager\.com/gtag/js\?id={re.escape(GA_ID)}",
            all_html,
        )
    )
    config_count = len(
        re.findall(
            rf"gtag\(\s*['\"]config['\"]\s*,\s*['\"]{re.escape(GA_ID)}['\"]\s*\)",
            all_html,
        )
    )
    if loader_count != 1:
        fail(errors, f"index.html: expected one GA loader for {GA_ID}; found {loader_count}")
    if config_count != 1:
        fail(errors, f"index.html: expected one GA config for {GA_ID}; found {config_count}")
    # gtag.js stays async, as Google ships it. GA4's own scroll tracking is off for the stream
    # because a cached gtag.js measured the page before layout and logged 90% on every visit;
    # main.js sends scroll after a real one.
    if not re.search(r'<script async src="https://www\.googletagmanager\.com/gtag/js', index):
        fail(errors, "index.html: load gtag.js with async, as in Google's snippet")
    if "track('scroll', { percent_scrolled: 90 })" not in (ROOT / "js" / "orbit.js").read_text(encoding="utf-8"):
        fail(errors, "js/orbit.js: must send scroll at 90% (GA4 enhanced scrolls are off)")

    # Search and social basics on every page.
    sitemap = (ROOT / "sitemap.xml").read_text(encoding="utf-8")
    robots = (ROOT / "robots.txt").read_text(encoding="utf-8")
    if "Sitemap: https://gojoetown.com/sitemap.xml" not in robots:
        fail(errors, "robots.txt: must point to https://gojoetown.com/sitemap.xml")
    for path in HTML_FILES:
        text = html_text[path]
        name = path.relative_to(ROOT)
        url = "https://gojoetown.com/" + ("" if path.name == "index.html" else path.name)
        title = re.search(r"<title>([^<]+)</title>", text)
        if not title or len(title.group(1)) > 60:
            fail(errors, f"{name}: needs a <title> of at most 60 characters")
        description = re.search(r'<meta name="description" content="([^"]+)">', text)
        if not description or not 70 <= len(description.group(1)) <= 160:
            fail(errors, f"{name}: meta description must be 70-160 characters")
        if f'<link rel="canonical" href="{url}">' not in text:
            fail(errors, f"{name}: canonical must be {url}")
        if f"<loc>{url}</loc>" not in sitemap:
            fail(errors, f"sitemap.xml: missing {url}")
        for key in ("og:title", "og:description", "og:image", "og:image:alt", "twitter:card",
                    "twitter:title", "twitter:description", "twitter:image"):
            if not re.search(rf'<meta (?:property|name)="{re.escape(key)}" content="[^"]+">', text):
                fail(errors, f"{name}: missing {key}")
        if f'<meta property="og:url" content="{url}">' not in text:
            fail(errors, f"{name}: og:url must be {url}")
        for tag in ('<link rel="icon" href="/favicon.ico" sizes="48x48">', '<link rel="manifest" href="/site.webmanifest">'):
            if tag not in text:
                fail(errors, f"{name}: missing {tag}")
    manifest = json.loads((ROOT / "site.webmanifest").read_text(encoding="utf-8"))
    for icon in manifest.get("icons", []):
        if not (ROOT / icon["src"].lstrip("/")).is_file():
            fail(errors, f"site.webmanifest: icon {icon['src']} does not exist")
    llms = (ROOT / "llms.txt").read_text(encoding="utf-8")
    if not llms.startswith("# Joe Town\n"):
        fail(errors, "llms.txt: must start with '# Joe Town'")
    for path in HTML_FILES:
        url = "https://gojoetown.com/" + ("" if path.name == "index.html" else path.name)
        if f"({url})" not in llms:
            fail(errors, f"llms.txt: missing a link to {url}")

    for path in HTML_FILES:
        text = html_text[path]
        for match in re.finditer(r"\bno[\s-]+tracking\b", text, re.IGNORECASE):
            line = text.count("\n", 0, match.start()) + 1
            fail(
                errors,
                f"{path.relative_to(ROOT)}:{line}: qualify tracking language "
                'as "no gameplay tracking" or explicitly name the Mac game',
            )

    # Release metadata must match the independently checked platform availability.
    schemas = [json.loads(value) for value in re.findall(
        r'<script type="application/ld\+json">(.*?)</script>', index, re.DOTALL)]
    game = next((value for value in schemas if value.get("@type") == "VideoGame"), {})
    if game.get("gamePlatform") != ["iPhone", "iPad", "Mac"]:
        fail(errors, "index.html: release schema must include iPhone, iPad and Mac")
    if game.get("operatingSystem") != ["iOS 17 or later", "iPadOS 17 or later", "macOS 14 or later"]:
        fail(errors, "index.html: platform requirements must match verified release")
    if "softwareVersion" in game:
        fail(errors, "Do not imply a single version for both platforms")
    for script in JS_FILES:
        if "motion_toggle" in script.read_text():
            fail(errors, f"{script.name}: motion preference must remain local")
    for phrase in ("coming to iphone", "coming soon", "version 1.7.1", "joe town 11"):
        for path in HTML_FILES:
            if phrase in html_text[path].lower():
                fail(errors, f"{path.relative_to(ROOT)}: stale release wording {phrase!r}")
    if "There is no automatic sync." not in index:
        fail(errors, "index.html: the FAQ must say towns do not sync automatically")
    for path, parser in parsers.items():
        ids = {value for value, _ in parser.ids}
        for attribute, reference, line in parser.references:
            if reference.startswith("#") and reference[1:] not in ids:
                fail(errors, f"{path.name}:{line}: broken fragment {reference!r}")
    # Every release-dependent sentence lives in a rel: marker owned by launch_state.py.
    # Outside those markers the pages must not claim anything about what Apple sells.
    for path in HTML_FILES:
        bare = re.sub(r"<!--rel:[a-z0-9-]+-->.*?<!--/rel-->", "", html_text[path], flags=re.S).lower()
        name = path.relative_to(ROOT)
        for phrase in ("out now", "available now", "in app review", "on the app store today", "is on the app store"):
            if phrase in bare:
                fail(errors, f"{name}: release claim {phrase!r} outside a rel: marker")
    result = subprocess.run([sys.executable, str(ROOT / "scripts/launch_state.py")],
                            capture_output=True, text=True, check=False)
    if result.returncode:
        fail(errors, "scripts/launch_state.py: " + (result.stderr or result.stdout).strip())

    # The game borrows familiar genre mechanics; the site must not borrow other games' names.
    banned = re.compile(
        r"\b(clash|supercell|town hall|x-bow|grand warden|elixir|tesla|air sweeper|"
        r"barbarian king|archer queen)\b",
        re.IGNORECASE,
    )
    for path in (*HTML_FILES, *CSS_FILES, *JS_FILES):
        text = path.read_text(encoding="utf-8")
        for match in banned.finditer(text):
            line = text.count("\n", 0, match.start()) + 1
            fail(errors, f"{path.relative_to(ROOT)}:{line}: third-party game term {match.group(0)!r}")

    # Every shipped file must match its recorded provenance, and every one must be used.
    provenance = json.loads((ROOT / "docs/V16_ASSET_PROVENANCE.json").read_text())
    recorded = set()
    for asset in provenance["assets"]:
        recorded.add(asset["path"])
        path = ROOT / asset["path"]
        if not path.is_file():
            fail(errors, f"{asset['path']}: recorded in provenance but missing")
        elif hashlib.sha256(path.read_bytes()).hexdigest() != asset["sha256"]:
            fail(errors, f"{asset['path']}: differs from docs/V16_ASSET_PROVENANCE.json (run scripts/provenance.py)")
    on_disk = {
        str(p.relative_to(ROOT))
        for folder in ("images", "audio")
        for p in (ROOT / folder).rglob("*")
        if p.is_file() and not p.name.startswith(".") and "images/raw/" not in p.as_posix()
    }
    for extra in sorted(on_disk - recorded):
        fail(errors, f"{extra}: shipped file has no provenance record (run scripts/provenance.py)")
    sources = "\n".join(p.read_text(encoding="utf-8") for p in (*HTML_FILES, *CSS_FILES, *JS_FILES))
    unused_ok = {"images/icon.png", "images/icon-512.png", "images/favicon-16.png"}
    for prefix, levels in (("hall", range(11,21)), ("hello", range(3)), ("look", range(42)),
                           ("thumb", range(42)), ("turn", range(42))):
        for n in levels:
            name = f"{prefix}{n}.webp"
            if "images/candy/" + name not in on_disk:
                fail(errors, f"Missing interactive frame sheet or Hall: {name}")
            sources += "\n" + name
    for n in range(1, 26):
        name = f"fleet{n}.webp"
        if "images/fleet/" + name not in on_disk:
            fail(errors, f"Missing encounter strip {n}")
        sources += "\n" + name
    raw = (ROOT / "js/campaign.js").read_text()
    chapters = json.loads(raw.split(" = ", 1)[1].strip().rstrip(";"))
    if len(chapters) != 20 or any(len(c["forts"]) != 6 for c in chapters):
        fail(errors, "Expected twenty chapters with six forts each")
    ids_in_order = [f["id"] for c in chapters for f in c["forts"]]
    index_ids = re.findall(r'href="#stage-(\d+)"', (ROOT / "fleet.html").read_text())
    if ids_in_order != list(range(1, 121)) or list(map(int, index_ids)) != ids_in_order:
        fail(errors, "Refresh the campaign directory from GameCore")
    sources += "\npilot-square.webp\nautumn.webp\nlaurel.webp"
    for scene in ("commander", "launch", "settlement"):
        for variant in ("", "-square"):
            name = f"{scene}{variant}.webp"
            if "images/orbit/" + name not in on_disk:
                fail(errors, f"Missing campaign artwork: {name}")
            sources += "\n" + name
    if "images/islands/pilot-square.webp" not in on_disk or "images/islands/pilot.webp" not in on_disk:
        fail(errors, "Missing pilot campaign artwork")
    for rel in sorted(on_disk):
        if rel in unused_ok:
            continue
        name = rel.rsplit("/", 1)[-1]
        # Effect frames, walk strips and sound cues are named in main.js without their extension.
        stem = name.split(".")[0].removeprefix("sfx_")
        # Duel poses are listed in data-poses="a b c d", so a whole-word match counts too.
        if name not in sources and not re.search(rf"(?<![\w./-]){re.escape(stem)}(?![\w.-])", sources):
            fail(errors, f"{rel}: deployed file is not referenced by the site")

    # Every sound cue the page can ask for must exist.
    for cue in sorted(set(re.findall(r"(?:Sound\.play\(|data-sfx=)['\"]([a-z_]+)['\"]", sources))):
        if not (ROOT / "audio" / f"sfx_{cue}.m4a").is_file():
            fail(errors, f"sound cue {cue!r} has no audio/sfx_{cue}.m4a")

    # Footage: decorative clips never autoplay sound or preload; budgets keep pages light.
    for path, parser in parsers.items():
        for values, line in parser.videos:
            where = f"{path.relative_to(ROOT)}:{line}"
            if values.get("preload") != "none":
                fail(errors, f"{where}: video must use preload=\"none\"")
            if "controls" in values:
                continue
            for attribute in ("muted", "playsinline"):
                if attribute not in values:
                    fail(errors, f"{where}: decorative video needs {attribute}")
            if "autoplay" in values:
                fail(errors, f"{where}: decorative video must be started by script, not autoplay")
    budgets = {"hero-1600": 2_600_000, "hero-": 1_800_000, "raid14s-1280": 2_500_000, "raid45-1280": 2_500_000, "tags45-1280": 2_500_000, "rival-1280": 2_500_000, "trailer-": 8_000_000}
    budgets.update({"town.mp4": 4_000_000, "tailor.mp4": 4_000_000, "starflight.mp4": 5_000_000, "picnic.mp4": 3_000_000, "preview.mp4": 4_000_000})
    budgets.update({"joe-can.mp4": 5_500_000, "island.mp4": 7_000_000, "gameplay.mp4": 8_000_000, "squad.mp4": 3_500_000})
    budgets.update({"fox.mp4": 6_000_000, "wars.mp4": 2_500_000, "eggdrop.mp4": 3_100_000})
    for clip in sorted((ROOT / "images").rglob("*")):
        if clip.suffix not in {".mp4", ".webm"}:
            continue
        default_limit = 2_200_000 if clip.parent.name == "tour" else 1_500_000
        limit = next((v for k, v in budgets.items() if k in clip.name), default_limit)
        if clip.stat().st_size > limit:
            fail(errors, f"{clip.relative_to(ROOT)}: {clip.stat().st_size:,} bytes exceeds the {limit:,} byte budget")
    # Conservative upper bound for a cold homepage, including the first chart,
    # fonts and decorative backgrounds. Track each responsive image variant.
    base = {"index.html", "css/orbit.css", "css/voyage.css", "css/fleet.css", "images/fleet/fox-king.webp", "js/voyage.js", "js/orbit.js", "js/catalog.js", "js/roads.js", "images/icons.svg",
            "fonts/condensed.woff2", "fonts/inter.woff2", "fonts/mono.woff2",
            "images/candy/district_shuttle.webp", "images/candy/result_star_gold.webp"}
    # Omit hidden shelves, inactive milestones and lazy images well below the fold.
    visible = re.sub(r'<div class="shelf" id="films-[1-4]".*?</div>', "", index.split("<footer>")[0], flags=re.S)
    visible = re.sub(r'<a class="snapshot".*?</a>', "", visible, flags=re.S)
    visible = re.sub(r'<article id="hall-\d+" hidden.*?</article>', "", visible, flags=re.S)
    visible = re.sub(r'<img class="panorama" alt="" loading="lazy".*?>', "", visible)
    base.update(re.findall(r'(?:src|srcset)="(images/[^"]+)"', visible))
    movies = re.findall(r'<a href="(images/[^"]+\.mp4)" data-movie="([^"]+)"', index.split('id="game"', 1)[-1].split('</section>', 1)[0])
    if len(movies) != 29 or any(len(set(col)) != 29 for col in zip(*movies)):
        fail(errors, "Expected 29 distinct films and film IDs in the gallery")
    # Only the eight New Year’s and winter buttons receive a thumbnail URL at startup.
    base.update(f"images/candy/thumb{i}.webp" for i in range(18,26))
    scenes = {"admiral-square": 1_600_000, "admiral": 1_800_000}
    base.difference_update(f"images/fleet/{scene}.webp" for scene in scenes)
    for scene, budget in scenes.items():
        weight = sum((ROOT / rel).stat().st_size for rel in base | {f"images/fleet/{scene}.webp"})
        if weight > budget:
            fail(errors, f"First view with {scene} exceeds {budget:,} bytes ({weight:,})")
    if 'preload="auto"' in index or re.search(r'<video[^>]*autoplay', index):
        fail(errors, "Only load homepage movies on request")

    # .vercelignore must never hide a file the site references.
    ignore_file = ROOT / ".vercelignore"
    if ignore_file.is_file():
        patterns = [
            line.strip() for line in ignore_file.read_text().splitlines()
            if line.strip() and not line.startswith("#")
        ]
        referenced = set()
        for path, parser in parsers.items():
            for _, reference, _ in parser.references:
                target = local_path(path, reference)
                if target is not None and target.is_file():
                    referenced.add(target.relative_to(ROOT).as_posix())
        for css in CSS_FILES:
            for match in css_url.finditer(css.read_text(encoding="utf-8")):
                target = local_path(css, match.group(2))
                if target is not None and target.is_file():
                    referenced.add(target.relative_to(ROOT).as_posix())
        for rel in sorted(referenced):
            parts = rel.split("/")
            for pattern in patterns:
                anchored = pattern.startswith("/")
                clean = pattern.strip("/")
                if pattern.endswith("/"):
                    dirs = parts[:-1]
                    hit = ("/".join(dirs) + "/").startswith(clean + "/") if anchored else any(
                        "/".join(dirs[i:i + clean.count("/") + 1]) == clean for i in range(len(dirs)))
                else:
                    hit = rel == clean if anchored or "/" in clean else parts[-1] == clean
                if hit:
                    fail(errors, f".vercelignore: {pattern!r} would drop referenced file {rel}")

    for path in JS_FILES:
        result = subprocess.run(
            ["node", "--check", str(path)],
            cwd=ROOT,
            capture_output=True,
            text=True,
            check=False,
        )
        if result.returncode:
            detail = (result.stderr or result.stdout).strip()
            fail(errors, f"{path.relative_to(ROOT)}: JavaScript syntax failed: {detail}")

    if errors:
        print("Site validation failed:", file=sys.stderr)
        for error in errors:
            print(f"- {error}", file=sys.stderr)
        return 1

    total_refs = sum(len(parser.references) for parser in parsers.values())
    total_ids = sum(len(parser.ids) for parser in parsers.values())
    print(
        "Site validation passed: "
        f"{total_refs} HTML references, {total_ids} IDs, image alts/dimensions, "
        "GA singleton (async, own scroll depth), SEO and social tags, sitemap, llms.txt, manifest, tracking language, release markers, third-party terms, "
        "asset provenance, unused files, sound cues, video budgets, first-view weight, CSS assets, "
        "and JavaScript syntax."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
