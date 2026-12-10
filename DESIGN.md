# Joe Town site design contract (Joe Town 11, December 2026)

## Idea

The page is a storybook tour of a living miniature kingdom. The game's 11.0 identity is a sunlit 3D diorama of chickens, timber and gold, so the site leads with the real diorama and lets visitors play with the same things the game does: change the light, grow the Throne Hall, flip an upgrade, pick a battlefield, dress a hero. Everything shown is a real render or sprite from the game source.

## Visual system

- **Palette:** ink `#2b1d10`, timber `#3d2817`, parchment `#fbf3df`, gold `#f7bd2c`, plus meadow greens, dusk purples and a royal accent. Sky colours are animated custom properties (`--sky-a/b/c`) driven by `body[data-light]` = `sunlit`, `golden` or `twilight`, matching the game's Sunlit Meadow, Golden Hour and Lantern Dusk.
- **Type:** Bricolage Grotesque for chunky display headlines, Figtree for text.
- **Shapes:** chunky beveled buttons (the gold App Store button is the primary action everywhere), rounded parchment cards with timber edges, sprites that "pop out" of frames.
- **Imagery:** game renders sit in a diorama frame; sprites are trimmed, unretouched game art. The social card is the only editorial composition and must stay recognisably made from game assets.

## Page order

Header → hero (diorama + light switch) → release status → village growth and upgrades → defenses → raids (biomes, troops, spells, siege) → heroes and skins → modes → village life → platforms and promises → FAQ → closing CTA → footer. Each section has one job; keep copy short and concrete.

## Interaction and accessibility

- Light switch and hero skins are ARIA radio groups (arrows, Home/End). Growth and biome selectors are ARIA tabs with roving focus. Upgrade cards are `aria-pressed` toggle buttons.
- Mobile navigation (≤820 px) is an inline disclosure that closes on Escape and on resize to desktop.
- Without JavaScript every panel is visible, the sunlit shot and classic skins show, and the light switch, tabs and motion toggle are hidden.
- Visible focus states, touch targets of at least 44 px, decorative images with empty alt.

## Motion

Motion is ambient (drifting clouds, twinkling stars, bobbing sprites, turret heads turning). One visible page-level control pauses all of it and is remembered in `localStorage` (`jt-motion`). Reduced-motion and data-saver preferences start static, and motion stops while the tab is hidden. No content depends on animation.

## Honesty rules

- Joe Town 11 is labeled as TestFlight until an 11.x App Store version is live and verified; the App Store edition is 1.9 until then.
- Never use other games' names, characters or trademarks, even to describe genre mechanics.
- "No tracking" is always qualified ("No gameplay tracking"); the website itself uses GA4, which the privacy page explains.
- Every v11 asset is recorded in `docs/V11_ASSET_PROVENANCE.json`; re-render rather than retouch.
