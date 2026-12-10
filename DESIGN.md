# Joe Town site design contract (Joe Town 16, December 2026)

## Idea

Joe Town 14–16 turned the game into a town of painted wooden miniatures that changes district as the Throne Hall levels up: a timber farm, a streetcar city, an orbital station. The site is built as a toy box of that town. It leads with real in-engine footage on a "board" (a cream-bordered frame on a wooden toy base), then hands the visitor the same toys the game has: scroll the hall through three eras, dress the flock for orbit, knock a building down to its ruin, tap the koi pond, swap a hero's outfit. Everything shown is footage, a screenshot or a sprite from the game; the page moves the way the game moves.

## Visual system

- **Palette (`:root`):** cream `#fff6e6` paper, ink `#2a1d12`, wood `#c98a4b` (toy bases, bevels), gold `#ffc93c` (the primary action), coral `#e8604c` (accent, "orbit"), meadow `#86c548`, canal `#35b9c6`, space `#0f1533` (orbit and closing), night `#221a2f` (raid).
- **Type:** Nunito 500–1000 (Google Fonts, OFL): heavy rounded display that matches the game's UI, readable body.
- **Shapes:** beveled buttons with a wooden underside (`.btn`, `.btn-gold` is the App Store action everywhere), `.hud-chip` pills like the game HUD, boards with a cream border and wood base, figurines standing on round wooden bases, scalloped and crenellated section edges.
- **Imagery:** footage always sits over its own poster; sprites are the game's exported art, unretouched. The social card and trailer cards are the only compositions, and they use only game art. Never AI-generated imagery of the game.
- **Icons:** `images/icons.svg` (`#i-play`, `#i-pause`, `#i-sound-*`, `#i-close`, `#i-replay`, `#i-apple`), `currentColor`.

## Page order

Header (nav, sound toggle, Get Joe Town) → hero (farm loop, walking flock, trailer) → release status → **eras** (sticky scroll morph farm → city → orbit with a diagonal wipe, sky to space; tabs jump) → working village postcards (timber crew, streetcar, shuttle) → **flock** (four workers walking on the game's four-pose strips, farm/orbit costume switch, tap to peck) → **raid** (stage 14 raid with timed captions and replay; knock-down toy with the 12 ruins; Brawler Joe vs Feather Archer duel loop; troop/spell/siege marquees) → practice (raid report, three result figurines with sounds, iPhone frame) → **pond** (canvas koi pond: tap for two ripples) → heroes and skins → modes (campaign islands + mode cards) → devices and promises → four-update timeline (14, 15, 15.2, 16) → FAQ → closing (space scene) → footer. Press kit and privacy are separate pages in the same system (`.sub-page`).

## Motion

- Clips are `muted playsinline preload="none"`, started by script only when on screen and motion is allowed, faded in over the poster once playing, paused off screen. Loops are seamless (cross-faded at encode); the raid plays through, then offers Replay.
- Walks use the game's own sprite strips (`motion_*.webp`, 4 frames, `steps(3)`), with random peck pauses and turn-arounds. The duel steps through pass, stride, ready, strike with impact frames from the game (`fx_boom_1`).
- Effects are the game's `fx_*` frames: dust on costume swaps and knock-downs, fireworks on Victory.
- Eras: one sticky stage per section (340vh); progress drives a diagonal clip-path wipe and the sky. Without motion it is three stacked eras with tabs.
- One page-level control pauses everything and is remembered in `localStorage` (`jt-motion`). Reduced motion and Save-Data start static and fetch no footage. No content depends on animation; without JavaScript everything is visible and JS-only controls are hidden.

## Sound

Off by default, never autoplayed, not stored. The header toggle turns on the game's village theme (hero, eras, flock, pond, closing) cross-faded with the battle theme over the raid (`data-bed`), plus the game's sound effects on taps (clucks, collapses, rebuilds, hits, result stings, pond drops).

## Interaction and accessibility

- Costume switch and hero skins are ARIA radio groups (arrow keys). Knock-down cards are `aria-pressed` buttons. Era tabs scroll to their era. The trailer is a native `<dialog>` (close button, Escape, backdrop).
- Mobile navigation (≤960 px) is a disclosure that closes on Escape and outside click. Visible focus, 44 px targets, decorative sprites have empty alt.
- Sticky eras must fit phones from 667 px tall (iPhone SE) up; check it.

## Honesty rules

- Release status lives only in `<!--rel:KEY-->…<!--/rel-->` markers written by `scripts/launch_state.py` from `release.json`. Today: App Store 1.9, 15.2 in App Review, 16.0 in testing. Features from 16.0 carry a "New in 16.0 · in testing" tag until 16 is on the store.
- Never other games' names, characters or trademarks, even for genre mechanics.
- "No tracking" is always "No gameplay tracking"; the website uses GA4, which the privacy page explains.
- Every shipped image, clip and sound is in `docs/V16_ASSET_PROVENANCE.json`; re-capture rather than retouch.
- Captions and copy describe what the footage shows. Footage labels say "in-engine".
