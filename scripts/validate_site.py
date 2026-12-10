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
HTML_FILES = (ROOT / "index.html", ROOT / "privacy.html", ROOT / "press.html")
CSS_FILES = (ROOT / "css" / "style.css",)
JS_FILES = (ROOT / "js" / "main.js",)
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
        if tag == "source" and values.get("srcset"):
            self.images.append(
                (
                    values["srcset"].split(",")[0].strip().split()[0],
                    values.get("width"),
                    values.get("height"),
                    self.getpos()[0],
                )
            )
        for attribute in ("src", "href", "poster", "data-poster", "data-art", "data-desktop-src", "data-mobile-src"):
            value = values.get(attribute)
            if value:
                self.references.append((attribute, value, self.getpos()[0]))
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
            if declared != actual:
                fail(
                    errors,
                    f"{path.relative_to(ROOT)}:{line}: {reference!r} declares "
                    f"{declared[0]}x{declared[1]} but file is "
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
    release = json.loads((ROOT / "release.json").read_text())
    live = release.get("joe_town_11") == "app-store"
    if game.get("softwareVersion") != release.get("app_store_version"):
        fail(errors, f"index.html: softwareVersion must match release.json ({release.get('app_store_version')})")
    for phrase in ("coming to iphone", "coming soon", "awaiting app store review", "version 1.7.1"):
        if phrase in index.lower():
            fail(errors, f"index.html: stale release wording {phrase!r}")
    if "manual transfer, not automatic sync" not in index:
        fail(errors, "index.html: manual transfer must not imply automatic sync")
    index_ids = {value for value, _ in parsers[ROOT / "index.html"].ids}
    for attribute, reference, line in parsers[ROOT / "index.html"].references:
        if reference.startswith("#") and reference[1:] not in index_ids:
            fail(errors, f"index.html:{line}: broken fragment {reference!r}")
    # Until release.json says otherwise, Joe Town 11 is in TestFlight and the App Store
    # ships 1.9: say so plainly on every page, and keep the launch-day swap applicable.
    for path in HTML_FILES:
        lowered = html_text[path].lower()
        name = path.relative_to(ROOT)
        if live:
            if "testflight" in lowered:
                fail(errors, f"{name}: still mentions TestFlight after launch")
            continue
        if path.name in {"index.html", "press.html"}:
            for phrase in ("testflight", "1.9"):
                if phrase not in lowered:
                    fail(errors, f"{name}: release status must mention {phrase!r}")
        for phrase in ("joe town 11 is out", "joe town 11 is available on the app store",
                       "11 is on the app store", "out now", "available now"):
            if phrase in lowered:
                fail(errors, f"{name}: overstates release status with {phrase!r}")
    if not live:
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

    # Every v11 capture must match its recorded provenance, and every shipped image must be used.
    provenance = json.loads((ROOT / "docs/V11_ASSET_PROVENANCE.json").read_text())
    recorded = set()
    for asset in provenance["assets"]:
        recorded.add(asset["path"])
        path = ROOT / asset["path"]
        if not path.is_file():
            fail(errors, f"{asset['path']}: recorded in provenance but missing")
        elif hashlib.sha256(path.read_bytes()).hexdigest() != asset["sha256"]:
            fail(errors, f"{asset['path']}: differs from recorded v11 provenance")
    on_disk = {
        str(p.relative_to(ROOT))
        for folder in ("images/v11", "audio")
        for p in (ROOT / folder).rglob("*")
        if p.is_file() and not p.name.startswith(".")
    }
    for extra in sorted(on_disk - recorded):
        fail(errors, f"{extra}: v11 asset has no provenance record")
    sources = "\n".join(p.read_text(encoding="utf-8") for p in (*HTML_FILES, *CSS_FILES, *JS_FILES))
    sources += (ROOT / "site.webmanifest").read_text() if (ROOT / "site.webmanifest").is_file() else ""
    unused_ok = {"images/icon.png", "images/icon-512.png"}
    shipped = [p for folder in ("images", "audio") for p in sorted((ROOT / folder).rglob("*"))]
    for image in shipped:
        if not image.is_file() or image.name.startswith("."):
            continue
        rel = str(image.relative_to(ROOT))
        if rel in unused_ok or "images/raw/" in rel:
            continue
        # Effect frames and sound cues are named in main.js without their extension.
        stem = image.name.split(".")[0].removeprefix("sfx_")
        if image.name not in sources and f"'{stem}'" not in sources and f'"{stem}"' not in sources:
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
    budgets = {"hero-": 650_000, "grow-": 450_000, "battle-": 1_700_000,
               "trailer-1080": 20_000_000, "trailer-720": 9_000_000}
    for clip in sorted((ROOT / "images/v11/video").glob("*")):
        if clip.suffix not in {".mp4", ".webm"}:
            continue
        limit = next((v for k, v in budgets.items() if k in clip.name), 2_000_000)
        if clip.stat().st_size > limit:
            fail(errors, f"{clip.relative_to(ROOT)}: {clip.stat().st_size:,} bytes exceeds the {limit:,} byte budget")
    first_view = sum((ROOT / rel).stat().st_size for rel in (
        "index.html", "css/style.css", "js/main.js", "images/logo-mark.svg", "images/apple-mark.svg",
        "images/icons.svg", "images/v11/video/hero-sunlit-1600.poster.webp",
        "images/v11/video/hero-sunlit-1600.mp4", "images/v11/art/unit_king_joe.webp",
        "images/v11/art/unit_queen_cluck.webp", "images/v11/art/icon_currency_gold.webp",
        "images/v11/art/icon_currency_gem.webp") if (ROOT / rel).is_file())
    if first_view > 1_500_000:
        fail(errors, f"first view weighs {first_view:,} bytes (budget 1,500,000, fonts excluded)")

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
        "GA singleton, tracking language, release honesty, third-party terms, "
        "v11 provenance, unused files, sound cues, video budgets, launch state, CSS assets, "
        "and JavaScript syntax."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
