# Joe Town site design contract (Joe Town 16 to 20, December 2026)

## Idea

Joe Town 14–16 turned the game into a town of painted wooden miniatures that changes district as the Throne Hall levels up: a timber farm, a streetcar city, an orbital station. The site is built as a toy box of that town. It leads with real in-engine footage on a "board" (a cream-bordered frame on a wooden toy base), then hands the visitor the same toys the game has: scroll the hall through three eras, dress the flock for orbit, knock a building down to its ruin, tap the koi pond, swap a hero's outfit. Everything shown is footage, a screenshot or a sprite from the game; the page moves the way the game moves.

## Visual system

- **Palette (`:root`):** cream `#fff6e6` paper, ink `#2a1d12`, wood `#c98a4b` (toy bases, bevels), gold `#ffc93c` (the primary action), coral `#e8604c` (accent, "orbit"), meadow `#86c548`, canal `#35b9c6`, space `#0f1533` (orbit and closing), night `#221a2f` (raid), royal plum `#34183a` (the heroes' hall), amethyst `#8a5cd6` (the army), crimson `#e04a3c` (combat).
- **Type:** Nunito 500–1000 (Google Fonts, OFL): heavy rounded display that matches the game's UI, readable body.
- **Toy buttons (the game's 16.2 rule):** every button is a glossy face on a ledge; pressing sinks the face onto the ledge. One color per meaning, as in the game: amber spends (the App Store), crimson fights (Strike, the chosen raid), amethyst is the army (the chosen unit), cream is secondary. Outfit buttons take their outfit's color.
- **Shapes:** beveled buttons with a wooden underside (`.btn`, `.btn-gold` is the App Store action everywhere), `.hud-chip` pills like the game HUD, boards with a cream border and wood base, figurines standing on round wooden bases, scalloped and crenellated section edges.
- **Imagery:** footage always sits over its own poster; sprites are the game's exported art, unretouched. The social card and trailer cards are the only compositions, and they use only game art. Never AI-generated imagery of the game.
- **Icons:** `images/icons.svg` (`#i-play`, `#i-pause`, `#i-sound-*`, `#i-close`, `#i-replay`, `#i-apple`), `currentColor`.

## Page order

Header (nav: Town, Light, Flock, Raid, Heroes, Legends, FAQ; the phone menu is a 3×3 sheet that adds Modes and What's new; sound toggle, Get Joe Town; on phones a bottom dock carries the store button) → hero (farm loop, walking flock, trailer) → release board (three plaques, one per channel, each with its color bar: Mac App Store, iPhone and iPad, In testing) → **eras** (sticky scroll morph farm → city → orbit with a diagonal wipe, sky to space; tabs jump) → working village postcards (timber crew, streetcar, shuttle) → **hours** (one city in Sunlit Meadow, Golden Hour and Lantern Dusk: a slider and three toy buttons crossfade three in-engine stills and the section's own sky; it plays the day by itself until touched; after dusk the section's sky fills with stars, fireflies and a lantern glow along the horizon, drawn by the site, not the game) → **flock** (four workers walking on the game's four-pose strips, farm/orbit costume switch, tap to peck) → **raid** (Stage 14 / Stage 45 switch, each raid with its own timed captions and replay; knock-down toy with the 12 ruins; **army stage**: pick any of 15 troops, 2 heroes or 3 siege machines, watch it march on its game strip, tap Strike for windup and hit; spell marquee) → practice (raid report, three result figurines with sounds, iPhone frame) → **pond** (canvas koi pond: tap for two ripples) → heroes in a royal hall (plum walls, bunting, two spotlights, gold pedestals; King Joe and Queen Cluck march on their strips in four outfits; tap for windup, strike and the ability name; each names its ability on a chip) → **next: Joe Town 17 to 20** (`#next`, a starry night chapter with three parts, each opened by a footage or screen board: *legends* `#legends`: stage 45 with name tags, strolling Joes, the rank ladder, **Hatch a Joe** (an egg wobbles, pops and hatches a random name, kind and trait from the game's own name book), the game's Joe, Hall of Legends and Daily Peck screens, the eleven titles, the four flock-life cards; *gate* `#gate`: Greer's crew raiding your village, the Old Barnyard Code's three outcomes, the six crews and their leaders, The Watch and Welcome Back screens, the **night yard** (the visitors lurk on their strips; Ring the Alarm Bell and the goose charges and they flee); *lucky* `#lucky`: the Lucky Coop screen, the machine's own odds table, a **Lucky Meter** that lights a bulb per pull on the game's reel strips and guarantees the tenth, how Lucky Tokens are earned) → modes (campaign islands + mode cards) → devices and promises → nine-update timeline (14, 15, 15.2, 16, 16.4, 17, 18, 19, 20) → FAQ → closing (space scene) → footer. Press kit and privacy are separate pages in the same system (`.sub-page`).

## Motion

- Clips are `muted playsinline preload="none"`, started by script only when on screen and motion is allowed, faded in over the poster once playing, paused off screen. Loops are seamless (cross-faded at encode); the raid plays through, then offers Replay.
- Walks use the game's own sprite strips (`motion_*.webp`, 4 frames, `steps(3)`), with random peck pauses and turn-arounds. Combat strips are four square cells (pass, stride, windup, strike): the army stage and hero pedestals march on cells 1–2 and strike on 3–4 with the game's `fx_boom_1`, shown as a CSS background (stage) or an `<img>` cropped with `object-position` (pedestals). The army stage shows off a strike every few seconds until someone touches it.
- On wide screens with a mouse the hero leans toward the pointer: the board tilts a couple of degrees and King Joe, the blueprint chick, the sun and the clouds drift at different depths. It eases back to rest when the pointer leaves, and never moves with motion off.
- The 17–20 toys (hatch, night yard, Lucky Meter) are site-drawn stagings of game sprites; they say what the game does and never pretend to be the game. With motion off they show their result without the animation.
- Effects are the game's `fx_*` frames: dust on costume swaps and knock-downs, fireworks on Victory.
- Eras: one sticky stage per section (340vh); progress drives a diagonal clip-path wipe and the sky. Without motion it is three stacked eras with tabs.
- One page-level control pauses everything and is remembered in `localStorage` (`jt-motion`). Reduced motion and Save-Data start static and fetch no footage. No content depends on animation; without JavaScript everything is visible and JS-only controls are hidden.

## Sound

Off by default, never autoplayed, not stored. The header toggle turns on the game's village theme (hero, eras, flock, pond, closing) cross-faded with the battle theme over the raid (`data-bed`), plus the game's sound effects on taps (clucks, collapses, rebuilds, hits, result stings, pond drops).

## Interaction and accessibility

- Costume switch and hero skins are ARIA radio groups (arrow keys). Knock-down cards are `aria-pressed` buttons. Era tabs scroll to their era. The trailer is a native `<dialog>` (close button, Escape, backdrop).
- Navigation at ≤960 px is a sheet of eight picture tiles (the game's own sprites) over a dimmed page; it closes on Escape, outside tap, link tap or widening the window, and locks page scroll while open. Without JavaScript, narrow headers show only the brand and the store button. Visible focus, 44 px targets, decorative sprites have empty alt.
- Sticky eras must fit phones from 667 px tall (iPhone SE) up; check it.

## Phones (≤760 px)

Designed for one thumb, from 320 px wide up, portrait and landscape:

- **First screen is the game.** Below 640 px the hero runs chip → headline → square footage board → pitch → buttons (`.hero-copy` becomes `display: contents` and its children are ordered), so the living farm is on screen before any paragraph.
- **The dock.** A floating bar at the bottom (app icon, price, trailer button, App Store button) replaces the header's store button. It respects the home-indicator safe area and steps aside whenever a store button is already in view (hero buttons, closing, footer), during the eras scene (its tabs live at the bottom of the screen), and while the menu or trailer is open. JS-only; without JavaScript the header keeps its button.
- **Swipe rails.** Postcards, modes and devices are scroll-snap carousels with a peek of the next card and dots that follow the swipe and jump on tap (`[data-rail]`). Cards in a rail don't use scroll reveals. Promises become a 2×3 grid; the update timeline gets a dashed track from badge to badge.
- **Gestures.** A sideways swipe on the eras board moves between districts. The raid shows one caption at a time under the footage instead of the full list. The pond bleeds nearly to the screen edges and shows a pulsing "Tap the water" hint until the first tap.
- **Touch feedback.** Hover lifts only apply on hover-capable pointers (`@media (hover: hover)`), so nothing sticks after a tap; toys get `:active` presses instead, and short haptic taps where the browser supports `navigator.vibrate` (Android). No tap-highlight flashes, no double-tap zoom delay.
- **Rhythm.** Section padding drops to about 64 px, and the header shows a thin scroll-progress line once it is stuck. The trailer on a portrait phone fills the width, puts its close button above the frame and suggests turning the phone sideways.
- **Safe areas.** The gutter and header honor `env(safe-area-inset-*)` (landscape notch); the dock and footer honor the bottom inset. Landscape phones get a two-column sticky eras scene.

## Honesty rules

- Release status lives only in `<!--rel:KEY-->…<!--/rel-->` markers written by `scripts/launch_state.py` from `release.json`. Today (state `ios`): iPhone and iPad 16.4, Mac App Store 15.2 with Mac 16.4 in review, 17 to 20 in testing. 16.x features carry "New in 16.4"; each 17–20 feature carries "New in 17.0 · in testing" (and so on) until both stores sell that version. The Lucky Coop is always described as it is: played only with tokens earned in play, never with money, odds shown as the machine shows them.
- Never other games' names, characters or trademarks, even for genre mechanics.
- "No tracking" is always "No gameplay tracking"; the website uses GA4, which the privacy page explains.
- Every shipped image, clip and sound is in `docs/V16_ASSET_PROVENANCE.json`; re-capture rather than retouch.
- Captions and copy describe what the footage shows. Footage labels say "in-engine".
