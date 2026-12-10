# Joe Town marketing site

Dependency-free static website for Joe Town at https://gojoetown.com/. The December 2026 redesign is built around Joe Town 11 ("Living 3D Diorama"): a sunlit storybook page that shows the real 3D-miniature village moving. In-engine footage loops in three lighting moods, raids play with timed captions, a full-size kingdom map can be explored, and the game's own sprites, effects and (opt-in) sound make the page playable. Everything is captured from the game source; nothing is AI-generated.

## Develop and validate

```sh
python3 -m http.server 8137
python3 scripts/validate_site.py
python3 scripts/launch_state.py   # checks the prebuilt launch-day copy still applies
git diff --check
```

The validator checks local references (including `<source>`, `data-poster` and `data-art`), image dimensions and alt text, duplicate IDs, broken fragments, the single GA4 installation, qualified tracking language, release-status honesty driven by `release.json` on all three pages, the launch-day swap still applying, banned third-party game terms, v11 and audio hashes against `docs/V11_ASSET_PROVENANCE.json`, unreferenced deployed files, that every sound cue exists, video attributes (decorative clips `muted playsinline preload="none"`, never `autoplay`), per-clip byte budgets, a 1.5 MB first-view budget (fonts excluded), CSS asset targets and JavaScript syntax (`node --check`). GitHub Actions runs it on pull requests and main.

Also check in a browser at about 375–390 px and 1440 px: navigation disclosure, hero video and light switch, parallax, growth/raid tabs and battle captions, the kingdom map (drag, pinch, zoom buttons, keyboard, hotspots), the cannon (aim and fire), upgrade flips, spell hover effects, hero skins, the sound toggle, the trailer dialog, the motion toggle, reduced motion and the no-JavaScript fallback. `python3 -m http.server` does not answer HTTP range requests, so test Safari video against the Vercel preview.

## Page and assets

- `index.html`: hero (in-engine video loop in three lighting moods, pointer parallax, trailer button), release status strip, village growth clips (Throne Hall 1/5/10), upgrade flips with dust and fireworks, the explorable kingdom map, the aiming cannon, raid theater (five battle clips with timed captions, biome-tinted backdrop, replay), troops/spells/siege with spell effects, heroes and skins, modes, village life, platforms, FAQ, closing CTA, trailer dialog, VideoGame + FAQPage structured data.
- `press.html`: press kit (fact sheet, trailer, screenshots, logo and icon, contact). No analytics.
- `css/style.css`: the storybook design system (see `DESIGN.md`), responsive layouts, motion layer, section edges, scroll-driven reveals, no-JS fallbacks, privacy and press styles.
- `js/main.js`: progressive enhancement only — clip playback (on screen, wanted and allowed only), captions, parallax, map pan/zoom/hotspots, cannon aim and fire, effect sprites, coin bursts, opt-in sound, trailer dialog, accessible radio groups and tabs, one page-level motion preference, GA4 events (`app_store_click`, `light_switch`, `hero_skin`, `upgrade_preview`, `sound_toggle`, `cannon_fire`, `map_zoom`, `map_spot`, `trailer_open`).
- `images/v11/video/`: in-engine footage. Each clip is AV1 WebM plus H.264 MP4 at two widths with a WebP poster (the first frame); the page picks a width with `<source media>`. The trailer lives here too.
- `images/v11/map/`: the full kingdom render at 2000 and 4000 px. `images/v11/art/`: trimmed game sprites, including the `fx_*`/`vfx_*` effect frames. `images/icons.svg`: the site's UI icon sprite.
- `audio/`: the game's own sound effects and two music excerpts, loaded only after a visitor turns sound on.
- `images/v11/og.jpg`: 1200×630 editorial social card.
- `release.json` + `scripts/launch_state.py`: the release state the validator enforces, and the prebuilt launch-day copy swap (`--apply --version 11.0`). Not deployed.
- `scripts/footage/`: how the footage is made — `VillageSnapshotQA-capture.patch` (QA-harness-only capture flags for the game repo), `cap.sh` (deterministic frames → master) and `enc.sh` (master → site clips and posters).
- `docs/V11_ASSET_PROVENANCE.json`: source commit, lighting-fix note, capture commands, encodes, audio provenance and SHA-256 of every v11 and audio asset.
- `docs/WEBSITE_V11_2026_12_09.md` and `docs/WEBSITE_V12_MOTION_2026_12_09.md`: release records and checks.
- `docs/archive/`: earlier design contracts, provenance and release records (historical, not current truth).
- `art/`: the earlier Blender hero source (historical; not deployed and no longer used by the page).

## Product truth — December 9, 2026

- **App Store today: Joe Town 1.9** (iOS and macOS READY_FOR_SALE, $9.99 US, one purchase for iPhone, iPad and Mac, iOS/iPadOS 17+, macOS 14+). Structured data stays at `softwareVersion` 1.9.
- **Joe Town 11 is in TestFlight** (iOS build 65, macOS build 66, game commit `6d77777`). No 11.0 App Store version exists yet. The page says so in the hero badge, status strip, FAQ and footer, and the press kit says so too. When Apple shows 11 as Ready for Sale, run `python3 scripts/launch_state.py --apply --version <version>`, validate, and ship: it rewrites every release sentence and `softwareVersion` together and flips `release.json`.
- The game has no ads, no in-app purchases, no accounts and no gameplay tracking; it plays offline. Optional Game Center goes through Apple. Towns move between devices by manual `.joetown` transfer, not automatic sync.
- Joe Town uses familiar base-building genre mechanics. The site deliberately uses only Joe Town's own names (Throne Hall, King Joe, Queen Cluck, Corn, Relics…); the validator rejects other games' names and trademarks.

## Production

Canonical: https://gojoetown.com/ • GitHub: enzo-prism/joe-town-site • Vercel: joe-town-site.

The existing Vercel Git integration deploys **main** to production. The `prod` branch mirrors the released source; it does not change the configured Vercel production branch. Do not manually deploy unless the integration fails, and never create a replacement Vercel project.

After pushing, verify the deployment is READY for the exact main commit, then check the canonical HTML, CSS, JavaScript, social image and privacy page on the live domain. A Git push alone is not release confirmation; record receipts in the release doc.
