#!/usr/bin/env python3
"""Write docs/V16_ASSET_PROVENANCE.json: where every shipped image, clip and sound came from.

Run after changing any file under images/ or audio/:  python3 scripts/provenance.py
scripts/validate_site.py fails when a shipped file is missing from the record or differs from it.
"""
from __future__ import annotations

import hashlib
import re
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs/V16_ASSET_PROVENANCE.json"
GAME = "enzo-prism/joe-town"
COMMIT = ("97f7f81 (main; Joe Town 20.0, TestFlight builds 95 iOS / 96 macOS, built at 8830286). Sprites, the 17-20 footage "
          "and the in-game screens come from this commit; earlier art re-exported from it is byte-identical. The 16.4 footage was "
          "captured at 6d8501d, and the trailer and social card were cut from masters captured at 803d992 (Joe Town 16.0).")

HEADER = {
    "generated": "2026-12-15",
    "sunlit": "Joe Town 33.0 at a75edf2c1b4de05f7398836a8490dd139e6038f0. See docs/FLEET.md.",
    "fleet": "Joe Town 32.6 at 9576f0983fcf58cad9af2c35ad30031050d9bf2c. See docs/FLEET.md for the supplied captures, artwork and renderer.",
    "islands": "Joe Town 32.1 at e92e2bf8bca962e0bad9beb200109bdccbd6a067. Exports from the supplied Friends, Visits and Island Cards captures. See docs/ISLANDS.md.",
    "orbit": "Joe Town 31.2, 5235c80c76ca71004f2f9cf66239fa983b8f6063. See DESIGN.md for campaign illustration and in-game footage credits.",
    "tour": "Joe Town 31.1, 6522e27e649b23d3c62bd2d6321766014aaa8f2. See docs/CANDY.md for the offscreen QA capture, title overlays, game UI and Lantern Roads.",
    "candy": "Joe Town 31.0, 3c430f95011434d3b874f495e60c406f6f6bf8f2. See docs/CANDY.md for the preview films, original site compositions and rig exports.",
    "sunrise": "Joe Town 29.1, 80d645712a926913672cfdf48874e52e924b71a6. Website scene composed from VillageSprites. See docs/SUNRISE.md for media credits and dates.",
    "game_repository": GAME,
    "game_source_commit": COMMIT,
    "app_store_public_version_at_capture": "iPhone and iPad 16.4; Mac 15.2 with 16.4 in App Review; 17.0-20.0 in TestFlight (2026-12-11)",
    "footage": {
        "tool": "JoeTown --village-snapshot QA harness (Sources/GameQA/VillageSnapshotQA.swift, not shipped), built from a scratch clone of the game commit above with scripts/footage/VillageSnapshotQA-capture.patch applied (VillageSnapshotQA-capture-v20.patch for 20.0). The patches only add capture flags and fixtures to the QA harness; no art, scene or gameplay code changes.",
        "harness_flags": "--qsize WxH, --th N (Throne Hall level), --clean (no selection ring), --noupgrade (no upgrade scaffolds), --same (one fixed village layout across levels), --nowalls, --plain (meadow without decorations), --warm S (simulate S seconds before recording), --battle --stage N --strong (fixed hero army) --presteps N, --cam 'x,y,zoom[;x,y,zoom]' (eased camera), --frames N --raw FIFO --scale S (offscreen SKRenderer frames streamed to ffmpeg).",
        "commands": "scripts/footage/capture-v164.sh (masters, including the three lighting stills and the stage 45 raid) then scripts/footage/encode-v164.sh (site clips and lighting stills, which runs encode-v16.sh). 17-20: scripts/footage/capture-v20.sh (name tags in the stage 45 raid, strolling Joes, Honkmaster Greer's rival raid planned by VillageEngine.dueRivalRaid, and the in-game screens) then scripts/footage/encode-v20.sh. The trailer still comes from the 16.0 masters (scripts/footage/capture-v16.sh).",
        "post": "Masters: BGRA -> x264 CRF 12 yuv444p (scripts/footage/cap.sh). Site clips (scripts/footage/enc.sh): Lanczos scale; loops drop the first second and cross-fade the last second into the first; the raid plays straight through. AV1 (SVT-AV1 preset 5, CRF 40) WebM plus H.264 CRF 25 MP4; posters are the first frame as WebP q80, except the two 20.0 raid clips, whose posters are a mid-raid frame of the same clip. No retouching, no generated imagery.",
    },
    "sprites": "images/v16/art/<name>.webp is Sources/GameRenderer/Resources/VillageSprites/<name>.png at the game commit above, scaled to at most 480 px wide (Lanczos) and encoded as WebP with alpha, quality 86. motion_* files are the game's four-frame strips (villagers: walk and peck; troops, heroes, outfits and siege machines: pass, stride, windup, strike), exported at full size by scripts/export_sprites.py; fx_* are the game's effect frames. No retouching.",
    "game_screens": "images/v16/ui/*.webp are the game's own SwiftUI screens (Lucky Coop, Hall of Legends, The Watch, Welcome Back, Daily Peck, a Joe's page), rendered offscreen at 2x by the --village-sheet QA harness from the 20.0 commit with its fixture village (--recent: dated the past week, Throne Hall 6 with walls and seven defenses; rival raids in it are fought for real). Lanczos to 1600 and 960 px wide, WebP quality 84; Welcome Back is cropped to its card. No retouching.",
    "screenshots": "images/v16/shots/*.webp are the Joe Town 15.2 App Store screenshot set (in-game captures on iPhone, iPad and Mac), scaled with Lanczos and encoded as WebP quality 84.",
    "icon": "images/v16/app-icon-512.webp, images/icon*.png, images/apple-touch-icon.png, images/favicon-*.png and favicon.ico are the game's App Store icon (AppStore/iOS/Assets.xcassets/AppIcon.appiconset/icon_1024.png) scaled with Lanczos.",
    "social_card_and_trailer": "images/v16/og.jpg and the trailer cards are HTML compositions (scripts/footage/trailer/cards.template.html, rendered by Playwright) of the game's own era posters, sprites and icon with site typography (Nunito, OFL). trailer-1280.mp4 is cut by scripts/footage/trailer/build.py from the in-engine masters (Throne Hall 1 wide shot, eras 6/7/9, timber crew, streetcar, stage 14 raid, koi pond, shuttle) with the game's village and battle themes and the rally result sting. Not game UI; no generated imagery.",
    "audio": {
        "source": "Sources/GameRenderer/Resources/Audio at the game commit above (shipping game audio). sfx_*.m4a are byte-for-byte copies.",
        "music": "village-peace-excerpt (40 s) and battle-theme-excerpt (32 s) are excerpts of the game's Suno-made themes (Suno Premier permitted downloads, recorded in docs/archive/V11_ASSET_PROVENANCE.json), unchanged since the v11 site.",
        "playback": "Off by default. Plays only after the visitor turns sound on.",
    },
    "ui_icons": "images/icons.svg is hand-written site UI iconography (play, pause, sound, close, replay, Apple logo glyph for the App Store button).",
}


def kind(rel: str) -> tuple[str, str]:
    name = rel.rsplit("/", 1)[-1]
    stem = name.split(".")[0]
    if rel.startswith("images/fleet/"):
        if stem.startswith("sun-") or stem == "flutter":
            return "Sunlit Village 33.0", "Supplied game art, captures and character reel, scripts/footage/fleet/sunlit.cjs and films.sh"
        if stem.startswith("admiral") or stem == "share":
            return "Campaign illustration", "OpenAI image generation, scripts/footage/fleet/assets.cjs and card.cjs"
        if stem in ("newyear_blimp", "newyear_tower", "newyear_digits"):
            return "New Year’s art", "54.1 VillageSprites eve_blimp, eve_tower and eve_digit_0 through 9, resized"
        if stem.startswith(("newyear", "ny-")) or stem in ("eggdrop", "confetti", "toot"):
            return "New Year’s 54.1", "Game captures at 3859b29f with a test village. See docs/NEW_YEAR.md"
        if stem in ("fox", "wars", "meet"):
            return "Gameplay clip and poster", "Supplied 32.2–32.5 recording, scripts/footage/fleet/films.sh"
        if stem.startswith("fleet") or stem in ("gold", "corn", "relic"):
            return "Game art", "32.6 VillageSprites, scripts/footage/fleet/assets.cjs"
        return "Village and battle preview", "Supplied game captures and artwork, scripts/footage/fleet/assets.cjs"
    if rel.startswith("images/islands/"):
        if stem == "satellite":
            return "Island Cards satellite", "VillageSprites/isle_satellite.png, scripts/footage/islands/media.cjs"
        if stem == "joe-can":
            return "15-second campaign film and poster", "Joe-Town-Joe-Can.mp4, 3D pilot and game captures. See docs/ISLANDS.md"
        if stem.startswith("pilot") or stem == "share":
            return "Campaign illustration", "OpenAI image generation, responsive exports in scripts/footage/islands"
        if stem in ("maple", "creek", "directory"):
            return "32.0 Friends and Visits", "Supplied Mac preview screenshots, scripts/footage/islands/media.cjs"
        return "32.1 Island Cards", "Supplied iPhone captures and in-game card exports, scripts/footage/islands/media.cjs"
    if rel.startswith("images/orbit/"):
        if stem in ("sailChick", "tideMedic", "novaRam", "riftRunner", "quasarHen"):
            return "31.2 Starflight recruit", f"VillageSprites/cosmos_{stem}.png, scripts/footage/orbit/recruits.cjs"
        if stem == "island":
            return "31.2 in-engine footage and poster", "Joe Town - Island to Orbit.mp4, H.264 transcode and still at 19 seconds"
        if stem == "share":
            return "Campaign social card", "scripts/footage/orbit/card.cjs from the website hero"
        if name.endswith(".svg"):
            return "Website identity", "Original vector paths for the campaign crest and wordmark"
        return "Campaign illustration", "OpenAI image generation, scripts/footage/orbit/art.cjs responsive exports"
    if rel.startswith("images/tour/"):
        if stem.endswith("-small"):
            return "31.1 game UI thumbnail", "scripts/footage/tour/assets.cjs from " + stem[:-6] + ".png"
        if stem == "gameplay":
            return "40-second site trailer", "scripts/footage/tour/trailer.cjs. Game footage 24.0 through 54.1, campaign end card and village-peace-excerpt."
        if stem in {"lamp", "hills", "tree", "flowers"}:
            return "Lantern Roads art", "31.1 game resources. See docs/CANDY.md"
        if stem in {"peck", "watch", "legends", "joe", "raising", "nests", "friends", "lucky"}:
            return "31.1 game UI", f"JoeTown --village-sheet --tab {stem} --size 1100x780"
        if stem in {"picnic", "tailor", "preview", "starflight"}:
            return "film poster", f"{stem}.mp4. See scripts/footage/tour/encode.sh"
        return "31.1 in-engine QA footage", "scripts/footage/tour/shoot.sh and encode.sh"
    if rel.startswith("images/candy/"):
        if re.fullmatch(r"hall1[1-9]|hall20", stem):
            return "Sunlit Village 33.0", "VillageSprites/cosmos_" + stem + ".png"
        if re.fullmatch(r"(?:look|turn|thumb)(?:1[89]|2[0-5])", stem):
            return "JoeRig 54.1", "TailorSet.newYear and TailorSet.winter. See docs/NEW_YEAR.md"
        if stem == "fireworks":
            return "Wardrobe backdrop", "54.1 VillageSprites wardrobe_backdrop_fireworks"
        if re.fullmatch(r"(?:look|turn|thumb)[0-9]+", stem):
            return "JoeRig 33.0", "scripts/footage/fleet/portraits.sh and assets.cjs"
        if stem in ("autumn", "laurel"):
            return "Wardrobe backdrop", "32.6 VillageSprites, scripts/footage/fleet/assets.cjs"
        if stem.startswith(("hello", "look", "turn", "thumb", "lead", "badge")):
            return "JoeRig 31.0", "scripts/footage/candy/Cast.swift and export.cjs"
        if stem in {"town", "tailor", "village", "fitting"}:
            return "Creator-provided in-engine media", "Candy Village and The Tailor. See docs/CANDY.md"
        if stem in {"logo", "share", "valley", "glen", "grove"}:
            return "Website composition", "scripts/footage/candy/ (Titan One, VillageSprites and JoeRig)"
        if stem.startswith("hall"):
            stem = "cosmos_" + stem
        if stem in {"meadow", "barn", "ocean", "velvet", "sunset", "night"}:
            stem = "wardrobe_backdrop_" + stem
        return "game-sprite 31.0", f"VillageSprites/{stem}.png"
    if rel.startswith("images/sunrise/"):
        if stem.startswith(("spin", "friend", "joe", "chick", "wave", "treat")):
            return "JoeRig 29.1", "scripts/footage/Portraits.swift"
        if stem.startswith("hall"):
            return "game-sprite 29.1", f"VillageSprites/cosmos_{stem}.png"
        if stem.startswith("mac") or stem == "starflight":
            return "gameplay 24.0", "Mac store capture set, build 116"
        if stem == "preview":
            return "preview 29.0–29.1", "VillageFilm.swift, iPhone Picnic, JoeRig turntables and village music"
        if stem == "picnic":
            return "gameplay 29.0", "Joe Town - Harvest and Picnic.mp4"
        if stem in ("home","city","space","battle"):
            return "in-engine 29.1", "Village snapshot, roof regression capture"
        if stem in ("village","village-sm","share","wordmark"):
            return "site artwork", "docs/SUNRISE.md"
        return "game-sprite 29.1", "VillageSprites/" + ("prop_butterfly" if stem == "butterfly" else stem) + ".png"
    if rel.startswith("images/v16/video/trailer"):
        return "trailer", "scripts/footage/trailer"
    if rel.startswith("images/v16/video/"):
        master = stem.split("-")[0] if stem.startswith("tod-") else stem.rsplit("-", 1)[0]
        if stem.startswith("tod-"):
            light = stem.split("-")[1]
            portrait = "-p" if "-p-" in stem else ""
            return "in-engine-still", f"frame 45 of master tod-{light}{portrait} (scripts/footage/capture-v164.sh)"
        if master in ("tags45", "joes", "rival"):
            return "in-engine-footage", f"master {master} (scripts/footage/capture-v20.sh)"
        return "in-engine-footage", f"master {master} (scripts/footage/capture-v164.sh)"
    if rel.startswith("images/v16/ui/"):
        return "in-game-screen", f"--village-sheet --tab {stem.rsplit('-', 1)[0]} (scripts/footage/capture-v20.sh)"
    if rel.startswith("images/v16/art/"):
        return "game-sprite", f"VillageSprites/{stem}.png"
    if rel.startswith("images/v16/shots/"):
        return "app-store-screenshot", "Joe Town 15.2 App Store screenshot set"
    if rel == "images/v16/og.jpg":
        return "social-card", "scripts/footage/trailer/cards.template.html#og"
    if rel == "images/icons.svg":
        return "site-ui-icons", "hand-written SVG"
    if rel.startswith("audio/sfx_"):
        return "game-audio", f"Resources/Audio/{name}"
    if rel.startswith("audio/"):
        return "game-audio-excerpt", "game theme excerpt"
    return "app-icon", "AppIcon icon_1024.png"


def shipped() -> list[Path]:
    files = [p for folder in ("images", "audio") for p in (ROOT / folder).rglob("*")]
    files.append(ROOT / "favicon.ico")
    return sorted(p for p in files if p.is_file() and not p.name.startswith(".") and "images/raw/" not in p.as_posix())


def main() -> None:
    assets = []
    for path in shipped():
        rel = path.relative_to(ROOT).as_posix()
        k, src = kind(rel)
        data = path.read_bytes()
        assets.append({"path": rel, "kind": k, "source": src, "sha256": hashlib.sha256(data).hexdigest(), "bytes": len(data)})
    OUT.write_text(json.dumps({**HEADER, "assets": assets}, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {OUT.relative_to(ROOT)}: {len(assets)} assets")


if __name__ == "__main__":
    main()
