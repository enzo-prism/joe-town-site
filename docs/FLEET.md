# Sky Fleet and Sunlit Village · December 15, 2026

The Christmas section, films and looks described in earlier versions of this page were replaced on December 26. See [NEW_YEAR.md](NEW_YEAR.md).

The [32.6 game revision](https://github.com/enzo-prism/joe-town/tree/9576f0983fcf58cad9af2c35ad30031050d9bf2c) supplies the catalog and encounter strips. [33.0](https://github.com/enzo-prism/joe-town/tree/a75edf2c1b4de05f7398836a8490dd139e6038f0) adds new character geometry, Hall models, animation and navigation. The campaign rules and Tailor collection stayed the same. The site serves static files. The tools below are for regenerating assets on a Mac.

## Gameplay references

- The campaign export reads VillageCampaignCatalog and ChapterBiome in GameCore. Each row of six miniatures comes from atlas_1 through atlas_20. The player can compare fresh loot with the 15% repeat amount, rounded down separately per resource. The sixth fort is the boss. Link to a specific one with `fleet.html#stage-73`.
- The practice boards use the first five ships from atlas_21 through atlas_25 and sample scores. Each board has one best target by unearned stars and then lowest Hall. These exercises do not simulate battles or award loot.
- VillageLandGrant and the Village land table in GAME_DESIGN.md define unlocks and prices. The calculator sums the rows between two island sizes. Its mint diamond illustrates added area on a fixed 56 × 56 screenshot. The Lucky Coop example uses the triple egg result in VillageLuckyCoop.swift.
- The first 24 entries of TailorSet.featured in the game supplied eight Christmas and 16 other new looks in 33.0. Web asset indices 0–17 stay stable. The remaining indices are 18–25, now the New Year’s and winter looks from 54.1, and 26–41. All 42 portraits, thumbnails and turntables are rendered with the 33.0 rig. The website initially shows Midnight Countdown. No web selection changes an in-game outfit.

## Regeneration

Set GAME to the matching game checkout with a release build of GameCore, MEDIA to the supplied Joe Town folder and ART to the original 1774 × 887 Sky Fleet PNG. Use a fresh scratch directory. Install Swift, Node with Sharp and Playwright, Python 3 and FFmpeg. Run from the site root. The hero renderer uses a server on 127.0.0.1 port 8317. Keep the ten Starflight charts in js/catalog.js in place.

```sh
SCRATCH=$(mktemp -d)
swiftc -target arm64-apple-macosx14.0 -I "$GAME/.build/release" scripts/footage/fleet/catalog.swift "$GAME/.build/release/GameCore.o" -o "$SCRATCH/catalog"
"$SCRATCH/catalog" > js/campaign.js
python3 scripts/footage/fleet/directory.py
bash scripts/footage/fleet/portraits.sh "$GAME" "$SCRATCH"
node scripts/footage/fleet/assets.cjs "$GAME" "$MEDIA" "$SCRATCH" "$ART"
node scripts/footage/fleet/sunlit.cjs "$MEDIA"
bash scripts/footage/fleet/films.sh "$MEDIA"
node scripts/footage/fleet/card.cjs
CAP="$SCRATCH" node scripts/footage/tour/trailer.cjs
python3 scripts/provenance.py
python3 scripts/validate_site.py
AXE=1 node scripts/browser_tests.cjs
node scripts/fleet_tests.cjs
```

The supplied recordings span Village Studio (32.2), Sky Fleet (32.5), and Sunlit Village (33.0). Greetings and Meet the flock are character studies from the game renderer. The 32.6 screens show test villages. The 40-second trailer combines clips from 24.0–54.1 with the game's music and a campaign end card. The Fox King clip shows a seeded army. The Flock Wars demo ends the attacks early to show the return trip and chest.

Repeat the browser checks with BASE set to the canonical URL after deployment. Compare assets against the published output. Check native share sheets and in-game invitation handling separately on devices.

## Sky Fleet illustration

Built-in OpenAI image generation used a 760 × 380 reference export of images/orbit/commander.webp. The responsive files are [admiral.webp](../images/fleet/admiral.webp) and [admiral-square.webp](../images/fleet/admiral-square.webp). The [social preview](../images/fleet/share.jpg) is a browser render of the homepage.

### Generation prompt

Create a striking new panoramic ultra-wide 2:1 cinematic key illustration for SKY FLEET, a chapter of a premium original game about a civilization of spacefaring chickens. Reference supplied for chicken face design, lighting quality and blocky construction. A completely new scene in the sky above the clouds. Right foreground: dynamic, imposing close-up of a heroic white block-shaped chicken airship admiral in heavily detailed weathered dark navy flight jacket, high collar cream shearling, gold brass shoulder epaulettes and chest straps, slim leather pilot goggles on the forehead below the signature red stepped comb, square black eyes focused on the horizon, cuboid yellow beak and a flowing scarlet scarf pulled to the right by powerful wind. Three-quarter facing left. Dramatic over-the-shoulder pose from below. Keep his eye at 78% across and 32% down the canvas, head completely inside right third. On the center right at 57% across the canvas, against bright clouds, a spectacular airborne floating terraced island fortress: many chunky towers of stone with red roofs, gold flags, pine trees, water falling from cliff into billowing clouds. Three smaller blocky vintage airships with red and white striped balloon hulls and spinning propellers flying in formation around it, long thin curved contrails. Background: epic bright molten apricot sunlight breaking through stormy indigo mountainous clouds casting a glowing amber rim on hero and fort, impossibly high altitude with curved crescent planet overhead in deep ocean blue starry sky. Beautifully convincing physical materials and atmosphere, tactile chiseled block surfaces, soft volumetric shadows, tiny sparks blowing in the wind. Exhilarating, bold, modern military sci-fi strategy box art with delightful voxel game geometry. Cinematic high-contrast. LEFT 41% of canvas must be quiet dark navy shadowy space and distant storm clouds, a little texture, no subjects, so title can be added later. Full bleed horizontal illustration. No text, no numbers, no lettering, no logos, no interface, no border, no weapons.
