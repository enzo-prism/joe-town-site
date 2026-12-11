# Joe Town marketing site

Dependency-free static website for Joe Town at https://gojoetown.com/. The December 10, 2026 redesign is current to **Joe Town 16.4**: the wooden-miniature town that grows from a timber farm into a streetcar city and an orbital station, the working village, the walking flock, one light from noon to lantern dusk, a fully animated army and heroes, breakable buildings and the koi pond. The page shows real in-engine footage and lets visitors play with the game's own sprites, effects and (opt-in) sounds. Nothing is AI-generated. Design rules are in `DESIGN.md`.

## Develop and validate

```sh
python3 -m http.server 8137
python3 scripts/validate_site.py
python3 scripts/launch_state.py      # release copy matches release.json
git diff --check
```

The validator checks every local reference (including `<source>`, `srcset` and inline `style="…url()"`), image aspect ratios and alt text, duplicate IDs, broken fragments, the single GA4 installation (loaded `async`) and the site's own scroll-depth event, per-page SEO and social tags (title ≤ 60, description 70–160, canonical, Open Graph, Twitter, favicon, manifest), sitemap and robots, `llms.txt` links, qualified tracking language, that release claims appear only inside `rel:` markers and match `release.json`, stale v11 wording, banned third-party game terms, SHA-256 of every shipped image, clip and sound against `docs/V16_ASSET_PROVENANCE.json`, unreferenced files, that every sound cue exists, video attributes (decorative clips `muted playsinline preload="none"`, never `autoplay`), per-clip byte budgets, a 2.2 MB desktop first-view budget (fonts excluded), CSS asset targets and JavaScript syntax. GitHub Actions runs it on pull requests and main.

Also check in a browser at 320×640, 375×667, 390×844, 430×932, 844×390 (landscape), 768×1024 and 1440×900, in Chromium and WebKit (iPhones run Safari): the phone dock (hidden by the hero buttons, the eras scene, the closing, the menu and the trailer), the menu sheet, the swipe rails and their dots, the eras swipe, header and mobile menu, hero loop and walkers, the eras scroll (farm → city → orbit, tabs, fits the phone screen), postcards, flock costume switch and pecks, raid captions and replay, knock-down cards, the duel, figurines, the pond ripples, hero skins, sound toggle, trailer dialog, motion toggle (persists on reload), reduced motion and no JavaScript. `python3 -m http.server` handles video range requests poorly, so judge Safari video on the Vercel preview.

## Page and assets

- `index.html`: the page (sections listed in `DESIGN.md`), trailer dialog, WebSite + VideoGame (with trailer VideoObject) + FAQPage structured data, release markers.
- `press.html`: press kit (release status, fact sheet, what's new, trailer, screenshots, downloadable game art, app icon, contact). No analytics.
- `privacy.html`: game vs website data. No analytics.
- `robots.txt`, `sitemap.xml` (bump `lastmod` when a page changes), `llms.txt` (plain-language summary for AI assistants; keep it free of version numbers), `site.webmanifest`, `favicon.ico` (48×48, the size Google Search uses) and `images/favicon-*.png`.
- `css/style.css`: the toy-box design system, layouts, motion, no-JS fallbacks, sub-page styles.
- `js/main.js`: progressive enhancement only: motion preference, sound beds and cues, header and nav, clip playback, raid captions and the stage 14/45 raid switch, eras scroll morph, walkers, flock, the lighting slider, knock-down, the army stage, spell marquee, figurines, animated heroes with outfits and abilities, koi pond canvas, the 17–20 toys (Hatch a Joe from the game's name book, the night watch's Alarm Bell, a Lucky Meter on the game's reel strips), trailer dialog, reveals; on phones the dock, menu sheet, swipe rails, eras swipe and haptics. GA4 events: `app_store_click` (placements `header`, `hero`, `dock`, `closing`), `army_pick`, `army_strike`, `era_tab`, `flock_costume`, `flock_tap`, `hero_ability`, `hero_skin`, `hour_pick`, `hour_slide`, `joe_hatch`, `knock_down`, `lucky_demo_pull`, `motion_toggle`, `night_bell`, `pond_tap`, `rail_swipe`, `raid_replay`, `raid_switch`, `result_sound`, `sound_toggle`, `trailer_open`.
- `images/v16/video/`: in-engine clips (AV1 WebM + H.264 MP4 + WebP poster; widths picked with `<source media>`), the three lighting stills (`tod-*`), the 36 s trailer and its poster.
- `images/v16/art/`: game sprites, four-frame strips (`motion_*`: villager walks; troop, hero, outfit and siege pass/stride/windup/strike), Brawler Joe and Feather Archer pose files, ruins and `fx_*` effect frames. `images/v16/shots/`: App Store screenshots for the device frames. `images/v16/ui/`: the game's own 20.0 screens (Lucky Coop, Hall of Legends, The Watch, Welcome Back, Daily Peck, a Joe's page) at 960 and 1600 px. `images/v16/og.jpg`: 1200×630 social card. `images/icons.svg`: UI icons.
- `audio/`: the game's sound effects and two music excerpts, loaded only after a visitor turns sound on.
- `release.json` + `scripts/launch_state.py`: release state and all release copy (not deployed).
- `scripts/export_sprites.py`: re-exports every sprite in `images/v16/art/` (plus any names given) from a game checkout. Strips keep full size.
- `scripts/provenance.py`: rewrites `docs/V16_ASSET_PROVENANCE.json` after any asset change.
- `scripts/footage/`: how the media is made: `VillageSnapshotQA-capture.patch`, `VillageSnapshotQA-capture-v164.patch` and `VillageSnapshotQA-capture-v20.patch` (QA-harness capture flags for game 16.0, 16.4 and 20.0; the 20.0 patch adds `--rival <crew>` and the `--recent` screen fixture), `cap.sh` (deterministic frames → master), `capture-v164.sh` (every shot, from game 16.4; `capture-v16.sh` is the 16.0 run the trailer came from), `capture-v20.sh` (name tags, strolling Joes, Greer's raid on your village and the game screens, from game 20.0), `enc.sh`, `encode-v16.sh`, `encode-v164.sh` and `encode-v20.sh` (masters → site clips and lighting stills), `trailer/` (cards, social card and trailer cut).
- `docs/ANALYTICS_SEO_2026_12_11.md`: GA4, Search Console and SEO audit, settings and receipts.
- `docs/WEBSITE_V16_2026_12_10.md`: the v16 redesign's record, checks and deploy receipts. `docs/WEBSITE_V16_MOBILE_2026_12_10.md`: the phone pass that followed it. `docs/WEBSITE_V164_2026_12_10.md`: the 16.4 pass (army, heroes, lighting, stage 45 raid, Mac release state). `docs/WEBSITE_V20_2026_12_11.md`: 16.4 out on iPhone and the Joe Town 17–20 chapter. `docs/archive/`: earlier design contracts, provenance and release records (historical). `art/`: the old v11 Blender hero source (historical, not deployed).

## Analytics and search

- **GA4**: property *Joe Town, Marketing Site* (account Joe Town), web stream `https://gojoetown.com`, measurement ID `G-3XJQL5PVS1`, on `index.html` only. The tag loads `async`, as Google ships it. Enhanced measurement is on except **Scrolls**: a cached `gtag.js` runs before the page is laid out and GA's own scroll tracking logged a false 90% `scroll` on every visit, so `js/main.js` sends `scroll` with `percent_scrolled: 90` itself, only after a real scroll (December 11, 2026). GA4 batches the first `page_view` for about 5 s and sends it at once on `pagehide`, so quick bounces still count (checked December 11, 2026).
- **Key event**: `app_store_click`. Event data retention: 14 months.
- **Custom dimensions** (event scope): `placement` (App Store placement), `unit` (Army unit), `era`, `costume` (Flock costume), `building` (Knocked down building), `raid`, `hero`, `skin` (Hero skin), `hour` (Hour of day), `on` (Toggle state). Register any new event parameter the same day it ships, or reports cannot show it.
- **Search Console**: domain property `gojoetown.com`, verified by DNS TXT on Vercel DNS, linked to the GA4 property. `sitemap.xml` is submitted there; resubmit it and request indexing for any new page.
- `www.gojoetown.com` is attached to the Vercel project as a permanent (308) redirect to `https://gojoetown.com/`. Audit, settings and receipts: `docs/ANALYTICS_SEO_2026_12_11.md`.

## Product truth — December 11, 2026

- **iPhone and iPad App Store: Joe Town 16.4** (Ready for Sale since December 11, 2026). It carries 14.0 through 16.4: the wooden-miniature towns, the working village, raid reports and free practice, the walking flock, building damage with 12 ruins, the koi pond, four poses for every troop, hero, outfit and siege machine, and the Sunlit Meadow / Golden Hour / Lantern Dusk lighting. $9.99 US once, one purchase for iPhone, iPad and Mac; iOS/iPadOS 17+, macOS 14+. Structured data `softwareVersion` is 16.4. Apple's iTunes lookup API lagged and still said 1.9 for a while; the App Store page and App Store Connect are the source of truth.
- **Mac App Store: Joe Town 15.2** (Ready for Sale); **Mac 16.4 is in App Review**.
- **Joe Town 17.0–20.0** (TestFlight builds 89–96; 20.0 is builds 95/96 at game rev `8830286`, main `97f7f81`) are in testing, none submitted. 17.0 The Flock Remembers (named Joes, ranks, traits, nests, petitions, the Old Roost, the Daily Peck, Town Links, night visitors), 18.0 Legends of the Coop (name tags and feed in raids, titles, the Hall of Legends), 19.0 Raiders at the Gate (six rival crews raid while you're away and take nothing), 20.0 The Lucky Coop (a machine played only with earned Lucky Tokens, odds on the machine). The site tags them "New in 17.0 · in testing" and so on; the tags drop "in testing" by themselves once both stores sell that version.
- Release state is `ios` (`release.json`). Flips are one command each, only after Apple shows the version Ready for Sale:
  - Mac 16.4 approved (16.x live everywhere): `python3 scripts/launch_state.py --apply --state current --store 16.4 --testing 20.0`
  - iPhone moves on while the Mac waits: `python3 scripts/launch_state.py --apply --state ios --store <iOS version> --mac <Mac version> --testing <testing version>`
  - Mac moves on while iPhone waits: `python3 scripts/launch_state.py --apply --state mac --store <iOS version> --mac <Mac version> --testing <testing version>`
  then `python3 scripts/validate_site.py`, commit, push main and prod.
- The game has no ads, no in-app purchases, no accounts and no gameplay tracking; core play works offline. Optional Game Center goes through Apple. Towns move between devices by manual `.joetown` transfer, not automatic sync.
- Only Joe Town's own names (Throne Hall, King Joe, Queen Cluck, Brawler Joe, Feather Archer…); the validator rejects other games' names and trademarks.

## Production

Canonical: https://gojoetown.com/ • GitHub: enzo-prism/joe-town-site • Vercel: joe-town-site.

The existing Vercel Git integration deploys **main** to production. The `prod` branch mirrors the released source; it does not change the configured Vercel production branch. Do not manually deploy unless the integration fails, and never create a replacement Vercel project.

After pushing, verify the deployment is READY for the exact main commit, then check the canonical HTML, CSS, JavaScript, social image and privacy page on the live domain. A Git push alone is not release confirmation; record receipts in the release doc.
