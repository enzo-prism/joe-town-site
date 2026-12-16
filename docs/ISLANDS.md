# Island Mail · December 13, 2026

Historical notes for 32.1. See [Sky Fleet](FLEET.md) for the current campaign, trailer and social image.

[Joe Town 32.1](https://github.com/enzo-prism/joe-town/tree/e92e2bf8bca962e0bad9beb200109bdccbd6a067) adds illustrated Island Cards to the Friends and Visits feature from 32.0. The homepage introduces the cards. Friends explains how to exchange snapshots and shows visits to Cherry Creek and Maple Landing. The website makes a 1440 × 1200 keepsake from a greeting and signature in a local canvas. Only an invitation made in the game can open a town.

The atlas reads the ten StarAge entries in GameCore and joins them to the landmark table in docs/STARFLIGHT_24_0.md. Regenerate the three marked sections when this data changes. World selection uses `atlas.html#hall-13` and the corresponding puzzle uses `/?hall=13#starflight`. The stage index also works as a static directory.

## Media and data

Use Sharp, FFmpeg, Python 3 and Playwright. Set GAME to the game checkout, CAPTURES to the supplied Friends screenshots and Island Cards folder, PILOT to the original 1774 × 887 artwork, and SPOT to Joe-Town-Joe-Can.mp4. The spot combines staged animation with 31.2 footage. Retain that label. Run from the site root with a local server on 127.0.0.1 port 8317 for the social card.

```sh
python3 scripts/footage/islands/atlas.py "$GAME"
node scripts/footage/islands/media.cjs "$CAPTURES" "$PILOT" "$GAME"
ffmpeg -i "$SPOT" -vf "scale=1280:720:flags=lanczos" -pix_fmt yuv420p -c:v libx264 -crf 23 -preset slow -threads 5 -c:a aac -b:a 128k -movflags +faststart images/islands/joe-can.mp4
ffmpeg -ss 1 -i images/islands/joe-can.mp4 -vf scale=800:450 -frames:v 1 -quality 85 images/islands/joe-can.webp
node scripts/footage/islands/card.cjs
python3 scripts/provenance.py
```

## Pilot illustration

Built-in OpenAI image generation used a 720 px wide reference from images/orbit/commander.webp. The responsive exports are [pilot.webp](../images/islands/pilot.webp) and [pilot-square.webp](../images/islands/pilot-square.webp). The [social preview](../images/islands/share.jpg) uses the site typography. The visit walkthrough and postcard scenes use the supplied game imagery.

### Generation prompt

Create original panoramic ultra-wide 2:1 key art for a new chapter of a high-end science fiction strategy game called Friends & Visits. The attached previous campaign picture supplies the CHARACTER DESIGN and lighting reference. Create an entirely different scene. A cinematic airmail mission over two islands at sunset. Full-bleed landscape, with clear and intentional hierarchy. In the rightmost third, large foreground heroic 3/4 portrait of a blocky white chicken pilot in an aged, orange utility flight suit and brown leather postal satchel with several real cream airmail envelopes sticking out, red and blue striped edges, one little red heart seal, no writing. One wing clutching a single large envelope against its chest. Square voxel face, stepped red cube comb, black square eyes, yellow orange cuboid beak, retro brass aviator goggles up on the forehead, black radio headset, windswept red scarf trailing right, looking out to the left. You can see the envelope. Midground to the left of the chicken at x=60%, a beautifully detailed terraced, forested island town with a tall lit lighthouse and miniature stepped block houses with golden windows and a harbor, linked by the glowing curved wake of one mail boat to the mainland. A tiny retro-future illuminated airship rising over the island. Glowing horizon over ocean with brilliant peach and amber sunlight under a massive blue crescent planet and stars against the teal blue sky. Dramatic warm rim light, convincing tactile weathering and reflections on metal. Mysterious, gorgeous, ambitious, a little nostalgic, mature, AAA-level detailed dimensional rendering. Composition constraint for website header: All important subjects and detail to the RIGHT of center, with the left 42 percent of image quiet dark blue sky/cloud and shadowed coast, plenty of negative space for us to add typography later. Keep the head and envelopes comfortably inside the right half, leave space above the comb. No text anywhere, no letters, no watermark, no typography, no overlays, no border, no interface, no people.

## Verification

Follow the [release procedure](../README.md). Run the browser suite locally and on production with AXE=1. It covers four hero scenes, 22 clips, the three card designs, screenshot switching, PNG download, private signature handling, ten planets, filtering, clearing search and the journey from stage 73 to the Hall 13 puzzle. To verify native sharing, use a supported phone and inspect the shared file. To test actual invitations use two devices with a compatible Joe Town build.
