# Joe Town site motion release — December 9, 2026

The v11 redesign (`docs/WEBSITE_V11_2026_12_09.md`) gave the site the right structure and art, but every scene was a still. This release makes the page move the way the game does, using only footage, sprites, effects and sound from the game itself.

## What changed

- **Real footage pipeline.** The game's QA harness (`Sources/GameQA/VillageSnapshotQA.swift`) gained capture-only flags: deterministic offscreen frames streamed to ffmpeg, an eased camera, a fixed hero army (`--strong`), a second wave with spells (`--horde`) and building hotspots for the map. The patch and the two scripts live in `scripts/footage/`; commands and encode settings are in `docs/V11_ASSET_PROVENANCE.json`.
- **Lighting fixed before filming.** At game commit `6d77777` (and in TestFlight builds 65/66) the 11.0 lighting shader fails Metal compilation, so the game draws its unlit fallback, and the koi pond's caustic shader draws an opaque rectangle. Both are fixed by game commit `8cc5ff5` (branch `fix/diorama-lighting-and-pond`), and all footage was captured with that fix. The identical change landed on game `main` in `c85168e`, so TestFlight builds from Joe Town 13 onward include it; game `prod` was fast-forwarded to `ed38dd0` (Joe Town 15) on 2026-12-09. TestFlight builds 65/66 (11.0) and 67/68 (12.0) still lack it.
- **Living hero.** Seamless in-engine loops in Sunlit Meadow, Golden Hour and Lantern Dusk, cross-faded by the light switch, with pointer parallax on the frame and the hero sprites. A "Watch the trailer" button opens a native `<dialog>` player.
- **Growth clips** for Throne Hall 1, 5 and 10.
- **Raid theater.** Five campaign battles (stages 8, 22, 33, 45, 58) play as 11-second clips with timed captions describing what is on screen; the section's colour follows the selected biome; each raid ends on a "Raid replay" beat and restarts.
- **Explorable kingdom map.** A 4000 px render of a whole kingdom with drag, pinch, Ctrl/⌘-wheel and button zoom, keyboard control and 17 hotspots that open a card with the building's art and the game's own description (paraphrased).
- **Playable set pieces.** The cannon tracks the pointer (or arrow keys) and fires with recoil and the game's muzzle blast; upgrade flips raise dust and fireworks; hero skins swap with a dust poof; spells cast their effect on hover; the gold App Store buttons shed coins; the toybox props wiggle.
- **Opt-in sound.** A header toggle (off by default, never stored) plays the game's felt-piano village theme or battle theme depending on what is on screen, plus its sound effects for each interaction.
- **Craft.** A site icon sprite (`images/icons.svg`), grass, timber and crenellation section edges, biome tints, scroll-driven reveals (native `animation-timeline`, no scroll-jacking), a gold closing wordmark, mobile header and light-switch fixes.
- **Trailer.** A 46-second HyperFrames cut (1080p 17.4 MB, 720p 7.8 MB, -16 LUFS) made only from the same footage, sprites, logo and the game's music and sound effects; its end card says Joe Town 11 arrives as an update. The page music and clips pause while it plays. The social card was re-rendered from the lit golden-hour poster.
- **Press kit** at `/press.html` (fact sheet, trailer, screenshots, logo and icon, contact; no analytics), linked from every footer.
- **Prebuilt launch state.** `release.json` holds the release state; `scripts/launch_state.py --apply --version 11.0` rewrites all 13 release sentences (status strip, badge, both FAQ copies, closer, footer, press kit, `softwareVersion`) in one step on the day Joe Town 11 is Ready for Sale. The validator runs its check mode so later copy edits cannot break it.
- **Removed:** the v11 still renders (`images/v11/shots/`), replaced by the clips' posters.
- **Privacy page** now lists the interactions measured with GA4, states that the press kit loads no analytics, and explains the motion preference in local storage and the unstored sound choice.

## Weight and performance guardrails

- First view (HTML, CSS, JS, icons, hero poster, hero AV1 loop, four sprites): about 736 KB before compression; HTML, CSS and JS are 14, 13 and 8.5 KB gzipped. The hero poster is preloaded with `fetchpriority="high"`; the clip fades in only once it is actually playing.
- Every decorative clip is `muted playsinline preload="none"`, started by script only while on screen and wanted, and paused off screen or in a hidden tab. Reduced motion, Save-Data and the motion toggle keep footage from loading at all.
- Per-file budgets enforced by the validator: hero loops ≤ 650 KB, growth loops ≤ 450 KB, battles ≤ 1.7 MB, trailer ≤ 20 MB (1080p) and ≤ 9 MB (720p). Largest battle file: `battle-58-1280.mp4`, 1.48 MB. AV1 WebM is served first, H.264 MP4 as the fallback.
- All footage: 22 MB on disk across two widths and two codecs, of which a visitor downloads only what they scroll to.

## Checks (local, December 9)

- `python3 scripts/validate_site.py` passes. New checks were negative-tested on a copy: a planted orphan audio file, a missing sound cue, a decorative video without `muted`/`preload="none"`, and "out now" copy each failed as expected (the last also broke the launch-state anchors, which the validator reports).
- `scripts/launch_state.py --apply` dry-run on a copy removes every TestFlight mention.
- Browser at 1440 px and 375 px: hero clip plays (AV1), light switch swaps clips, parallax, raid tabs with captions and biome tint, map zoom/pan/hotspots and reset, cannon aim and fire, upgrade dust and fireworks, spell effects, skin poofs, coins, toys, sound toggle, press kit; no horizontal overflow, no broken images, no console errors.
- Found and fixed during QA: the spell shelf's image rule shrank effect sprites to about 25 px; the first hero-skin change never played its poof; effect frames could animate before decoding; the trailer poster loaded eagerly on page load; the mobile header wrapped and the light switch overflowed at 375 px; the pause button overlapped the light switch between 761 and about 880 px; the page music and hero clips kept playing behind the trailer.
- Local testing note: `python3 -m http.server` has a 5-connection backlog and resets connections when the page requests many images at once, which looks like broken images. Test with a threaded server with a larger `request_queue_size`, or on a Vercel preview. It also ignores HTTP range requests, so test Safari video on Vercel.

## Deployment receipts (December 9, 2026, Pacific)

- `223764d` pushed to `main` and mirrored to `prod`.
- Vercel commit status: success (`https://vercel.com/enzo-design-prisms-projects/joe-town-site/4C6qLhQmNM2h1a4SEWtUv3kSKCCv`). Hosted CI "Site validation" passed (run `48471190037`).
- Live check: all 185 files the three pages, the stylesheet and the script reference (footage, posters, map, sprites, effects, audio, trailer) returned from https://gojoetown.com/ byte-identical to source; `README.md`, `release.json`, `scripts/` and the removed `images/v11/shots/` return 404. Video answers range requests (HTTP 206), as Safari needs.
- In a browser on production at 1440 px: hero, growth and raid clips play as AV1, captions run, no broken images, no console errors.
