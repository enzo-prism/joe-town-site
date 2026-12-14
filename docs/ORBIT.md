# Campaign production notes · December 13, 2026

This records the 31.2 campaign. See [Island Cards](ISLANDS.md) for the current hero, social image, film count and atlas. Use the newer social image renderer for current releases.

## Gameplay

The original 31.2 recording was supplied as `Joe Town - Island to Orbit.mp4` (SHA-256 `8eb4641cc4b6136b43d6f67e1cef3b9ee86b8aab1b15994bd1ffc9aec5bb9454`). The site keeps its 1280 × 800 framing in the player. The silent H.264 cut runs 23.47 seconds. The shelf crops its thumbnail to 16:9.

Run media commands from the repository root. Supply the original video, the 31.2 game checkout, the three source panoramas and a temporary directory for trailer overlays. Install Sharp and Playwright outside the static site. The social card renderer expects the site on 127.0.0.1 port 8317.

```sh
ffmpeg -i "$ISLAND" -an -c:v libx264 -pix_fmt yuv420p -movflags +faststart -crf 23 -preset slow -threads 4 images/orbit/island.mp4
ffmpeg -ss 19 -i images/orbit/island.mp4 -vf scale=960:600 -frames:v 1 -quality 82 images/orbit/island.webp
node scripts/footage/orbit/recruits.cjs "$GAME"
node scripts/footage/orbit/art.cjs "$COMMANDER" "$SETTLEMENT" "$LAUNCH"
node scripts/footage/orbit/card.cjs
CAP="$(mktemp -d)" node scripts/footage/tour/trailer.cjs
python3 scripts/provenance.py
```

The five squad portraits are lossless exports of the 160 px cosmos sprites under Sources/GameRenderer/Resources/VillageSprites. The revised 40-second trailer uses 24.0–31.2 recordings, Barlow Condensed captions, the game's village music excerpt and a three-second campaign end card. The press kit separates the illustrations from the gameplay downloads.

## Campaign art and prompt set

The built-in OpenAI image generation tool created three 1774 × 887 PNG source scenes. The website uses the WebP exports below. Each square is the rightmost 887 × 887 region of its panorama. The wordmark and crest are original SVG paths added separately. Playwright renders the 1200 × 630 social image from the live layout. No generated scene is used as a game screenshot.

- [Orbital command](../images/orbit/commander.webp) · [portrait](../images/orbit/commander-square.webp)
- [First settlement](../images/orbit/settlement.webp) · [portrait](../images/orbit/settlement-square.webp)
- [First launch](../images/orbit/launch.webp) · [portrait](../images/orbit/launch-square.webp)
- [Social image](../images/orbit/share.jpg) · [crest](../images/orbit/crest.svg) · [wordmark](../images/orbit/title.svg)

### Orbital command · reconstruction prompt

Create original, panoramic 2:1 cinematic key art for a science-fiction civilization strategy game about spacefaring chickens. A helmetless, white, cuboid chicken commander fills the right side, facing left in three-quarter profile. Give the commander a stepped red comb, orange beak, square dark eyes, angular radio headset with antenna and heavy, weathered orange and charcoal space armor. Keep the block shapes unmistakable. Light the edges with a cold blue planetary rim and low amber sun. Behind the commander, show a huge curved blue planet with white cloud systems, tiny passing ships and a sprawling orbital capital with glowing windows reaching out to the horizon. Low camera angle, detailed 3D materials, epic scale, deep navy negative space on the left for the website title. Keep the main subject intact within the right-hand square. Raw artwork only. No typography, logos, frames, borders or interface.

### First settlement · reference image Orbital command

Create matching original panoramic 2:1 campaign art for a second scene in the same premium chicken civilization strategy game, another age on the same timeline. The attached image is a STYLE and CHARACTER reference, NOT the composition to duplicate. Preserve high-end 3D rendering of blocky voxel form language and epic atmospheric light. A standalone sweeping scenic establishing shot from over a cliff of the VERY FIRST SETTLEMENT on a green island under a huge dawn sky. A dramatic detailed voxel chicken civilization with a humble but majestic large stepped stone and heavy timber great hall under a dark grassy sod roof and warm windows at x=72%, a tall wooden watchtower, a windmill turning at its side, little terraced fields of gold corn, cabins, a wooden palisade, a stream with a little arched bridge running into a bay below, smoke rising from chimneys, pine forest, jagged stepped voxel mountains far away fading into blue morning mist. A patch of warm low orange sunlight shining through clouds illuminates the roofs. One white cuboid chicken explorer wearing a brown field jacket, burnt orange scarf and worn little pack, red comb, seen from BEHIND in the foreground at lower right gazing across the valley. This chicken is a SMALL silhouette sized to 27% image height, the landscape dominates emphatically. No other large character. A few tiny chicken farmers visible by the homes. A hint of huge distant crescent moon in the upper sky. No spacesuit or futuristic technology, NO skyline, no giant face. Composition for a wide LANDSCAPE game cover: keep all important subject matter on RIGHT side. ENTIRE LEFT 40% in shadow with low contrast inky blue cloud layers and dark soft mountains for title overlay added later. Rich contrast, ember orange sunlight, cold teal shadows, painterly atmospheric realism with hand-built chunky cube world geometry, realistic materials and micro-details. Raw artwork only. Absolutely NO words, NO logo, NO letters, NO UI, NO frames, NO overlays.

### First launch · reference image Orbital command

Generate original ultra wide 2:1 panoramic cinematic strategy game campaign artwork for the FIRST LAUNCH of the chicken civilization. The attached key art is a reference for the block-shaped voxel design language, realism, scale and color grade only. TOTALLY DIFFERENT SUBJECT AND CAMERA. No foreground portrait. The hero on the right third is a large beautiful chunky science fiction exploration space shuttle, realistic weathered white ceramic hull with orange bands and black painted belly, two rocket boosters, delta wings and black cockpit windows, blasting upwards slightly rightward into the stratosphere over a vast block-built futuristic archipelago. Entire shuttle in shot, nose near x=75% y=12%, tilted about 25 degrees from vertical. Blazing HOT ORANGE fire and three thick glowing exhaust trails sweeping diagonally down into immense backlit rolling smoke banks. In the lower right foreground, silhouetted on a gantry, three SMALL cuboid chicken mission engineers in orange flight suits and red combs watch with their backs to the camera. Far below: an incredibly intricate blocky voxel futuristic spaceport, launch towers, lit industrial bridges connecting little islands in a dark blue sea, inky blue mountains and layers of peach sunset clouds along the horizon. Deep blue hour, sun flare glints on the fuselage. Cinematic rich contrast. Dark starry sky. Hint of a thin crescent moon. Crisp photoreal high-end 3D rendering of industrial chunky voxels with physical micro-texture, beautifully art directed. All action centered RIGHT of image. Reserve the left 40 percent as very dark blue-black spacious negative space with low contrast wisps of atmospheric blue and faint stars for later typography. Bottom shadow vignette. Wide spectacular game key art only. NO text, NO logos, NO watermarks, NO words, NO letters, NO overlays, NO borders, no huge chicken, no people.

## Release checks

Use the [repository validation procedure](../README.md). The browser suite exercises 18 configurations, including blocked webfonts in both engines, WebKit with JavaScript off, reduced motion, desktop, tablet and phone orientations. It checks the three scenes, 21 unique clips, campaign selectors, screenshots, all 30 chart stars, four road solutions, squad limits, card export and privacy. It also checks that no sound, video or secondary campaign panorama loads on entry. Run the suite against the canonical domain after deployment. Hardware-specific sharing and the App Store purchase flow remain manual checks.
