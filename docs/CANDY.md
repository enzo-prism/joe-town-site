# Candy Village website · December 12, 2026

The game review covered 31.1 at 6522e27e649b23d3c62bd2d6321766014aaa8f2f. Apple listed internal builds 135 for iOS and 136 for Mac. The US store offered iPhone and iPad 16.4 and Mac 24.0 for $9.99. The iOS 24.0 submission was waiting for review. Use release.json and the Apple verification command in README.md to refresh this snapshot.

## Why these interactions

30.0 replaced the village models. 31.0 added 28 garments and 18 featured outfits. 31.1 introduced a remembered mute switch and draws all 14 friends before repeating. The new homepage stages the new art in a title screen. It demonstrates the changes through the Tailor, shuffled names and a quiet start. Starflight is playable in the released Mac game. The site uses the ten route definitions and fuel rules but unlocks every route. It tracks the best score per route in memory, with no game rewards or account connection.

## Media and exports

Source tools live in scripts/footage/candy. They run offline during asset preparation. Production serves static files. The historical manifest docs/V16_ASSET_PROVENANCE.json records every shipped file.

- The art source is game commit 3c430f95011434d3b874f495e60c406f6f6bf8f2 (31.0). JoeRig, JoeStudio, TailorShelf and Starflight were unchanged through the reviewed 31.1 commit. For a fresh export use a matching release build of GameCore and the sources at that commit. Compile Cast.swift alongside JoeRig.swift, JoeStudio.swift and the TailorSet declaration from TailorShelf.swift. Pass the output directory as the first argument. The lead poses and greetings use the game's portrait renderer. Each spin covers 24 steps of 15 degrees.
- For export.cjs set G to the game checkout, T to a scratch directory with the rendered PNG files in rig/, and U to the creator-supplied media directory. Use Node with sharp. The two portrait-encoded iPhone screenshots (Candy Village and Tailor) are rotated to landscape and resized to 1566 pixels wide. export.cjs generates WebP images and the look and route data in js/catalog.js. Check the catalog diff against Swift when the definitions change.
- The supplied “Joe Town - Candy Village.mp4” and “Joe Town - The Tailor.mp4” were encoded as town.mp4 and tailor.mp4 using H.264 CRF 22, slow preset and fast start with AAC at 128 kbps when audio exists. No dialogue. Earlier recordings remain in the press kit. See SUNRISE.md for those sources.
- valley.cjs assembles two layered landscapes from game sprites, procedural terrain and a stream. logo.cjs sets the lettering using opentype.js 1.3.4 and the Titan One Latin WOFF from Fontsource. Run card.cjs using Playwright and the local server on port 8317 to render the share image. The OFL licenses for Titan One, Fredoka and Nunito ship under fonts.
- Rebuild the media manifest and run the checks described in README.md. Browser tests use independent route search, replay all ten solutions through real controls, check PNG dimensions, exercise the films and mobile menu, check reduced motion, and test a no-script fallback. Check actual device playback separately when needed.
