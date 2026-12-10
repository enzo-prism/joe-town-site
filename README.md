# Joe Town marketing site

Dependency-free static website for Joe Town at https://gojoetown.com/. The December 2026 redesign is built around Joe Town 11 ("Living 3D Diorama"): a sunlit storybook page that shows the real 3D-miniature village, its three lighting moods, defenses, raids, heroes and modes, using only real renders and sprites from the game source.

## Develop and validate

```sh
python3 -m http.server 8137
python3 scripts/validate_site.py
git diff --check
```

The validator checks local references, image dimensions and alt text, duplicate IDs, broken fragments, the single GA4 installation, qualified tracking language, release-status honesty (TestFlight vs. App Store 1.9), banned third-party game terms, v11 asset hashes against `docs/V11_ASSET_PROVENANCE.json`, unreferenced deployed images, CSS asset targets and JavaScript syntax (`node --check`). GitHub Actions runs it on pull requests and main.

Also check in a browser at about 375–390 px and 1440 px: navigation disclosure, light switch, growth/raid tabs, hero skins, upgrade flips, the motion toggle, reduced motion and the no-JavaScript fallback.

## Page and assets

- `index.html`: hero diorama with a three-mood light switch, release status strip, village growth (Throne Hall 1/5/10) and upgrade flips, defenses, raids across five biomes with troops/spells/siege, heroes and skins, modes, village life, platforms, FAQ, closing CTA, VideoGame + FAQPage structured data.
- `css/style.css`: the storybook design system (see `DESIGN.md`), responsive layouts, motion and no-JS fallbacks, privacy page styles.
- `js/main.js`: navigation disclosure, accessible radio groups and tabs, upgrade flips, one page-level motion preference, GA4 events (`app_store_click`, `light_switch`, `hero_skin`, `upgrade_preview`).
- `images/v11/shots/`: real Joe Town 11 renders (village in three moods, Throne Hall 1/5/10, five campaign battles), WebP in two sizes each.
- `images/v11/art/`: game sprites trimmed from `Sources/GameRenderer/Resources/VillageSprites`.
- `images/v11/og.jpg`: 1200×630 editorial social card.
- `docs/V11_ASSET_PROVENANCE.json`: source commit, render commands, crops and SHA-256 of every v11 asset.
- `docs/WEBSITE_V11_2026_12_09.md`: this redesign's release record and checks.
- `docs/archive/`: earlier design contracts, provenance and release records (historical, not current truth).
- `art/`: the earlier Blender hero source (historical; not deployed and no longer used by the page).

## Product truth — December 9, 2026

- **App Store today: Joe Town 1.9** (iOS and macOS READY_FOR_SALE, $9.99 US, one purchase for iPhone, iPad and Mac, iOS/iPadOS 17+, macOS 14+). Structured data stays at `softwareVersion` 1.9.
- **Joe Town 11 is in TestFlight** (iOS build 65, macOS build 66, game commit `6d77777`). No 11.0 App Store version exists yet. The page says so in the hero badge, status strip, FAQ and footer. When 11 ships, update the status strip, badge, FAQ answer, `softwareVersion` and the validator's release-honesty check together.
- The game has no ads, no in-app purchases, no accounts and no gameplay tracking; it plays offline. Optional Game Center goes through Apple. Towns move between devices by manual `.joetown` transfer, not automatic sync.
- Joe Town uses familiar base-building genre mechanics. The site deliberately uses only Joe Town's own names (Throne Hall, King Joe, Queen Cluck, Corn, Relics…); the validator rejects other games' names and trademarks.

## Production

Canonical: https://gojoetown.com/ • GitHub: enzo-prism/joe-town-site • Vercel: joe-town-site.

The existing Vercel Git integration deploys **main** to production. The `prod` branch mirrors the released source; it does not change the configured Vercel production branch. Do not manually deploy unless the integration fails, and never create a replacement Vercel project.

After pushing, verify the deployment is READY for the exact main commit, then check the canonical HTML, CSS, JavaScript, social image and privacy page on the live domain. A Git push alone is not release confirmation; record receipts in the release doc.
