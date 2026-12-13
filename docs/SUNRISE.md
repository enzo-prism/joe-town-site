# Sunrise website release · 2026-12-12

Reviewed Joe Town 29.1 at game commit 80d645712a926913672cfdf48874e52e924b71a6, iOS build 129 and Mac build 130. The release fixed healthy building fractures and workshop continuity. The harvest, picnic and dress-up interactions make more useful demonstrations. Mac 24.0 build 116 was released, iOS 16.4 was live and 24.0 build 115 was waiting for review at the release check.

## Art and media

All new images are under images/sunrise. The two OFL fonts and licenses are in fonts. The manifest at docs/V16_ASSET_PROVENANCE.json keeps its historical filename to preserve the older footage records.

- Village sprites, including the rooftop chick, Hall, trees, mill, flower patches and butterfly, come from Sources/GameRenderer/Resources/VillageSprites at the commit above. The sky, lettering, terrain and composition belong to the site.
- Portraits.swift renders the JoeRig wardrobe in six looks. Turn and picnic sheets have six columns and four rows. A separate sheet holds the wave. These are interactive renders of the game models. The site stores no player identity.
- home, city, space and battle are the 29.1 roof regression captures in joy/crack, scaled to 1440 × 900. mac0 through mac3 and starflight.mp4 come from the Mac 24.0 store media in store24/outputs/Mac, encoded as WebP and H.264. The 13-second picnic.mp4 is the supplied Joe Town - Harvest and Picnic.mp4, unchanged.
- preview.mp4 is a 20-second edit with a 29.1 in-engine camera pass, the iPhone picnic clip, three character render sequences and the website title artwork. The score is the game's village-peace-excerpt.m4a. No voiceover. The public Mac trailer is a separate film.
- The older 16.0 trailer, district videos, gallery and game demos are retained with capture labels. Historical capture details remain in the December 10 and 11 records.

## Optional media tooling

Run from the site root. Set W to this checkout, G to the game checkout with the sibling store24 and joy captures, and A to a temporary directory containing rig, capture and cast subdirectories. Use the matching SwiftPM release modules. Compile scripts/footage/Portraits.swift with GameCore.o, JoeRig.swift and JoeStudio.swift, then pass the rig directory as its first argument. Compile scripts/footage/VillageFilm.swift with GameAI, GameCore, GamePersistence and GameRenderer objects, placing CavernCrown_GameRenderer.bundle beside the executable. Pass the capture directory and 162 as its arguments. Only the scratch save directory is used.

The scripts in scripts/footage/sunrise use Sharp, opentype.js 1.3.4, @fontsource/lilita-one and Playwright. Run export.cjs, scene.cjs and mark.cjs, serve the site locally on port 8317 and run card.cjs. Run cast.cjs then cut.sh with FFmpeg to encode the preview. Check newly rendered media before replacing the asset hashes.

## Preflight

Static validation checked 486 references and the asset manifest. Browser coverage included desktop and phone Chromium, WebKit, a tablet, small and landscape layouts, reduced motion, no JavaScript, the four film entry points, turns, treats, world wraparound, menu and legacy playground. Automated axe checks on the homepage were clear. These checks use emulated viewports and do not measure real visitor behavior.
