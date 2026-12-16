# Joe Town marketing site

Static HTML, CSS and JavaScript. Serve the repository root. No build step or runtime package dependencies. The homepage follows a chicken civilization from one coop to an orbital capital. It includes 29 films and gameplay previews, four campaign milestones, ten Starflight routes, a World Egg squad planner, an eight-topic field guide, a 42-look Tailor and four Lantern Roads puzzles. [Sky Fleet](fleet.html) covers all 120 forts with a loot calculator and a Flock Wars practice board. The [Sunlit Village](village.html) tour includes Hall comparisons, the new dock, the Christmas Express, land planning and a Golden Egg payout guide. [Friends & Visits](friends.html) includes a postcard maker. The [Starflight atlas](atlas.html) pairs a ten-world map with a searchable index of stages 61–120. Historic 16.4–20 scenes remain in the Playground. See the [design notes](DESIGN.md), [33.0 export instructions](docs/FLEET.md), [Island Cards production notes](docs/ISLANDS.md) and [original campaign guide](docs/ORBIT.md).

## Validate a change

Run `python3 scripts/version_assets.py` after editing CSS or JavaScript. Commit the updated HTML with the assets. This keeps returning phones from combining a new script with a cached stylesheet.

```sh
python3 scripts/validate_site.py
git diff --check
python3 -m http.server 8317 --bind 127.0.0.1
```

In a second terminal run `node scripts/browser_tests.cjs`, `node scripts/fleet_tests.cjs` and `node scripts/mobile_tests.cjs` with Playwright, Chromium and WebKit installed. Set `AXE=1` with axe-core installed to check accessibility. Set `BASE=https://gojoetown.com/` to exercise production. Analytics is stubbed in these checks. A server supporting byte ranges gives the best video coverage.

The phone suite checks swiping in Chromium, touch navigation in both engines, playback across rotation, short-screen menus, control sizes, the land table and search with the keyboard. For release checks use Safari on iOS as well. Open Gameplay with the toolbar expanded, change clips, rotate during playback and check search with the software keyboard.

## Update availability

1. Check each platform in App Store Connect and its public listing. Edit `release.json` with the two current versions, the optional internal beta and any versions awaiting review. Omit a platform from the review object when its review is over.
2. Run `python3 scripts/launch_state.py --verify-apple --apply` on a Mac with authenticated asc. The read-only Apple check verifies both store versions, review entries and the listed beta. Check separately for newer builds. It cannot decide which preview to promote.
3. Review the diff to index.html, friends.html, atlas.html, fleet.html, village.html, press.html and llms.txt. Keep version labels on recordings tied to capture dates. Review the trailer copy in index.html and press.html and platform requirements before each release. Update sitemap.xml dates for changed pages.
4. After media changes, record the source in scripts/provenance.py and run it. Run validation and browser checks before publishing. CI checks local consistency without Apple credentials.

## Analytics

GA4 loads asynchronously on the homepage only. The main conversion is `app_store_click` with a placement of header, hero or closing. Trailer, character, card and flight interactions are separate events. Card names stay in the browser. The Friends, atlas, fleet and village pages load no analytics. Postcards are rendered locally. The custom 90% scroll event excludes direct anchor jumps. It measures page traversal, never completed reading or installs. Motion preference stays local. For the original property configuration see docs/ANALYTICS_SEO_2026_12_11.md.

## Production

Canonical: https://gojoetown.com/ • GitHub: enzo-prism/joe-town-site • Vercel: joe-town-site.

The existing Vercel Git integration deploys **main** to production. The `prod` branch mirrors the released source. Do not manually deploy unless the integration fails, and never create a replacement Vercel project.

After pushing, verify the deployment is READY for the exact main commit, then check the canonical HTML, CSS, JavaScript, social image and privacy page on the live domain. A Git push alone is not release confirmation. Record receipts in the release doc.
