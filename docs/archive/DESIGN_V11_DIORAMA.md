# Joe Town site design contract (Joe Town 11, December 2026)

## Idea

The page is a storybook tour of a living miniature kingdom. The game's 11.0 identity is a sunlit 3D diorama of chickens, timber and gold, so the site leads with the real diorama and lets visitors play with the same things the game does: change the light, grow the Throne Hall, flip an upgrade, pick a battlefield, dress a hero. Everything shown is real footage, a render or a sprite from the game source, and the page moves the way the game does.

## Visual system

- **Palette:** ink `#2b1d10`, timber `#3d2817`, parchment `#fbf3df`, gold `#f7bd2c`, plus meadow greens, dusk purples and a royal accent. Sky colours are animated custom properties (`--sky-a/b/c`) driven by `body[data-light]` = `sunlit`, `golden` or `twilight`, matching the game's Sunlit Meadow, Golden Hour and Lantern Dusk.
- **Type:** Bricolage Grotesque for chunky display headlines, Figtree for text.
- **Shapes:** chunky beveled buttons (the gold App Store button is the primary action everywhere), rounded parchment cards with timber edges, sprites that "pop out" of frames.
- **Imagery:** in-engine footage sits in a diorama frame, always over its own poster frame; sprites and effect frames are trimmed, unretouched game art. The social card is the only editorial composition and must stay recognisably made from game assets. Never use AI-generated imagery of the game.
- **Icons:** `images/icons.svg` — chunky rounded-stroke symbols drawn for the site (play, sound, zoom, map, close…), coloured with `currentColor`.
- **Edges:** grass tufts on meadow sections, a timber plank on the stone section, castle crenellations on the raid section (which takes its colour from the selected biome).

## Page order

Header (with sound toggle) → hero (living diorama + light switch + trailer) → release status → village growth clips, upgrades and the explorable kingdom map → defenses (aim the cannon) → raid theater (biomes, troops, spells, siege) → heroes and skins → modes → village life → platforms and promises → FAQ → closing CTA → footer. The press kit is a separate page. Each section has one job; keep copy short and concrete.

## Interaction and accessibility

- Light switch and hero skins are ARIA radio groups (arrows, Home/End). Growth and biome selectors are ARIA tabs with roving focus. Upgrade cards are `aria-pressed` toggle buttons.
- Mobile navigation (≤820 px) is an inline disclosure that closes on Escape and on resize to desktop.
- The kingdom map is a focusable group: arrows pan, +/− zoom, 0 resets; hotspots are buttons that open a live-region card. Plain mouse-wheel scrolling always scrolls the page (only pinch or Ctrl/⌘-wheel zooms), and one finger scrolls the page until the map is zoomed in.
- The cannon is a button: arrow keys aim it, Enter fires. The trailer is a native `<dialog>` with a close button, Escape and backdrop click.
- Without JavaScript every panel is visible with its poster, the sunlit shot and classic skins show, and the light switch, tabs, map controls, sound and motion toggles are hidden; the trailer button is a plain link to the MP4.
- Visible focus states, touch targets of at least 44 px, decorative images with empty alt.

## Motion

- **Footage first.** Clips are `muted playsinline preload="none"` and started by script only when they are on screen, their panel or light mood is active, and motion is allowed; they fade in over the poster once actually playing and pause off screen. Hero and growth clips loop seamlessly; battles play through, show "Raid replay" and restart.
- **Ambient:** drifting clouds, stars at dusk, bobbing sprites, pointer parallax on the hero (fine pointers only), map hotspot pings.
- **Responsive:** effects are the game's own `fx_*` frames — dust and fireworks on upgrades, dust "poofs" on hero skins, the cannon's muzzle blast, spell effects on hover, coins from the gold App Store buttons.
- **Scroll:** native scroll-driven reveals (`animation-timeline: view()`) behind `@supports`, never scroll-jacking.
- One visible page-level control pauses everything (clips included) and is remembered in `localStorage` (`jt-motion`). Reduced-motion and data-saver preferences start static and never fetch footage; an explicit tap on Play overrides them for that visit. Motion stops while the tab is hidden. No content depends on animation.

## Sound

Off by default and never autoplayed. The header toggle turns on the game's own audio: the felt-piano village theme near the hero and village, the battle theme over the raid section (cross-faded by what is on screen), and sound effects for taps, upgrades, spells, the cannon and tabs. The choice is not stored.

## Honesty rules

- Joe Town 11 is labeled as TestFlight until an 11.x App Store version is live and verified; the App Store edition is 1.9 until then.
- Never use other games' names, characters or trademarks, even to describe genre mechanics.
- "No tracking" is always qualified ("No gameplay tracking"); the website itself uses GA4, which the privacy page explains.
- Every v11 and audio asset is recorded in `docs/V11_ASSET_PROVENANCE.json`; re-render rather than retouch.
- Battle captions describe what the clip actually shows; never promise stars, outcomes or features a clip doesn't contain.
- Release copy changes only through `scripts/launch_state.py`, so launch day is one reviewed command.
