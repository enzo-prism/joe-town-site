# Candy Village website · December 12, 2026

This is a historical record. See [From island to orbit](../DESIGN.md) for the current site and [campaign production notes](ORBIT.md) for the revised trailer.

The game review covered 31.1 at 6522e27e649b23d3c62bd2d6321766014aaa8f2f. Apple listed internal builds 135 for iOS and 136 for Mac. The US store offered iPhone and iPad 16.4 and Mac 24.0 for $9.99. The iOS 24.0 submission was waiting for review. Use release.json and the Apple verification command in README.md to refresh this snapshot.

## Why these interactions

30.0 replaced the village models. 31.0 added 28 garments and 18 featured outfits. 31.1 introduced a remembered mute switch and draws all 14 friends before repeating. The new homepage stages the new art in a title screen. It demonstrates the changes through the Tailor, shuffled names and a quiet start. Starflight is playable in the released Mac game. The site uses the ten route definitions and fuel rules but unlocks every route. It tracks the best score per route in memory, with no game rewards or account connection.

## Media and exports

Source tools live in scripts/footage/candy. They run offline during asset preparation. Production serves static files. The historical manifest docs/V16_ASSET_PROVENANCE.json records every shipped file.

- The art source is game commit 3c430f95011434d3b874f495e60c406f6f6bf8f2 (31.0). JoeRig, JoeStudio, TailorShelf and Starflight were unchanged through the reviewed 31.1 commit. For a fresh export use a matching release build of GameCore and the sources at that commit. Compile Cast.swift alongside JoeRig.swift, JoeStudio.swift and the TailorSet declaration from TailorShelf.swift. Pass the output directory as the first argument. The lead poses and greetings use the game's portrait renderer. Each spin covers 24 steps of 15 degrees.
- For export.cjs set G to the game checkout, T to a scratch directory with the rendered PNG files in rig/, and U to the creator-supplied media directory. Use Node with sharp. The two portrait-encoded iPhone screenshots (Candy Village and Tailor) are rotated to landscape and resized to 1566 pixels wide. export.cjs generates WebP images and the look and route data in js/catalog.js. Check the catalog diff against Swift when the definitions change.
- The supplied “Joe Town - Candy Village.mp4” and “Joe Town - The Tailor.mp4” were encoded as town.mp4 and tailor.mp4 using H.264 CRF 22, slow preset and fast start with AAC at 128 kbps when audio exists. No dialogue. Earlier recordings remain in the press kit. See SUNRISE.md for those sources.
- valley.cjs assembles three layered landscapes from game sprites, procedural terrain and a stream. logo.cjs sets the lettering using opentype.js 1.3.4 and the Titan One Latin WOFF from Fontsource. Run card.cjs using Playwright and the local server on port 8317 to render the share image. The OFL licenses for Titan One, Fredoka and Nunito ship under fonts.
- Rebuild the media manifest and run the checks described in README.md. Browser tests use independent route search, replay all ten solutions through real controls, check PNG dimensions, exercise the films and mobile menu, check reduced motion, and test a no-script fallback. Check actual device playback separately when needed.

## Gameplay expansion · December 12, 2026

The homepage library includes 20 films. Eight new moving shots come from the 31.1 game renderer. The new 40-second trailer combines six of those shots with the iPhone harvest and picnic footage, the 31.0 Tailor lineup, the 24.0 Mac flight chart, the website art and the game's village music. The short clips use the game's QA fixtures. Camera moves are for the website. The films have no spoken dialogue. Most have no audio track.

The catalog lives in index.html. Each shelf is a set of ordinary MP4 links with a title, capture version, time and explanation. The JS reads the catalog to drive the player. The initial shelf shows four posters. No film is requested on page load. Advancing automatically is opt-in and resets when the dialog closes. Keep the catalog count and browser tests together when changing the library.

The feature guide uses eight real SwiftUI panels populated with the game's QA town. The game documentation for Your Flock, The Road Ahead, Starflight and the 17–20 releases supplies the mechanics. Lantern Roads uses four opening boards exported from GameCore. Its browser version computes the connected houses after every clockwise turn and keeps no save. The underlying play rules and stage data remain independent of the website.

### Reproduce the capture

Use a scratch folder outside both repositories and the 31.1 macOS release products at 6522e27e649b23d3c62bd2d6321766014aaa8f2f. Set G to the matching game checkout, W to the website root, and CAP to the scratch folder. The scripts are in scripts/footage/tour. Copy the JoeTown dev executable, GameCore, GameAI, GamePersistence and GameRenderer object files and modules and the GameRenderer resource bundle from the release folder into CAP.

1. Run prepare.py with the game's Sources/GameQA/VillageSnapshotQA.swift as input and a scratch Shoot.swift as output. From CAP compile with `swiftc -O -parse-as-library -target arm64-apple-macosx14.0 -I . Shoot.swift Game*.o -o film`. Run shoot.sh from CAP. This uses muted, offscreen scenes. The 24 fps JPEG sequences are scratch files.
2. In CAP run `JOE_TOWN_MUTE_AUDIO=1 ./JoeTown --village-sheet "$PWD/$tab.png" --tab "$tab" --size 1100x780` for peck, watch, legends, joe, raising, nests, friends and lucky. Review the populated examples and alt text before replacing existing captures.
3. From W, run encode.sh (FFmpeg), assets.cjs (sharp) and trailer.cjs (Playwright and FFmpeg) in that order with CAP and G exported. The title plates use the site's Fredoka font. assets.cjs resizes the smaller posters and the game art for the road puzzle. The background is lantern-valley.jpg. The post, flower and tree use prop_toy_lantern_post, detail_flowers and detail_tree from VillageSprites.
4. Compile Roads.swift with the same target, module path and GameCore.o. Redirect its output to js/roads.js. The first district has no gears or bridges. Verify solutions against the exported data whenever the generator changes.
5. Run the manifest, validation and browser checks from README.md. Review rendered frames because the animated fixtures are not bit-for-bit repeatable.

## Phone layout · December 13, 2026

- Use the same rig source and game sprites as above. With G and T set, run `node scripts/footage/candy/valley.cjs --phone` for the narrow grove and `node scripts/footage/candy/export.cjs --phone` for both center greetings. The tablet glen and wide valley keep their own compositions. The phone wave uses 228 px frames.
- With CAP pointing to the eight 31.1 panels, run `node scripts/footage/tour/assets.cjs --guide` to build the small WebP previews. Each screenshot link points to the original. Its modal loads that file on demand. Run the manifest and browser checks after changes.
- The mobile pagers use native horizontal scrolling. Leave vertical gestures and zoom to the browser. With JavaScript off, all 20 movies remain ordinary links. Expanding either puzzle moves its existing board into a dialog to keep progress and undo history. Tailor shares only the locally rendered PNG on supported devices after an explicit tap. Save card works independently.
