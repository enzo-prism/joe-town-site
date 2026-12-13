# Joe Town · From island to orbit

## The idea

A single coop can grow into a civilization with a space program. The site follows that progression through the decisions the player makes. Do you spend labor on a mine or a wall? Do you take a detour for a third star before upgrading the Hall? Is there room for a healer after deploying a Nova Ram?

Enzo asked for a tougher strategy identity on December 13, 2026. The blocky flock stays at the center of it. The scale comes from the low camera angle, planetary horizon, detailed materials and city below the commander. Keep the actual gameplay bright, legible and intact.

## Identity and layout

- Use the geometric crest and weathered wordmark in `images/orbit`. Use Barlow Condensed for navigation and headings, Inter for reading and IBM Plex Mono for costs, stages and version labels. All three fonts are self-hosted with OFL licenses.
- The background is near black #090c10. Reserve flight orange #ff702c for controls, the active selection and short labels. A cut corner marks primary actions.
- The hero has a manual three-scene gallery. The commander, first settlement and launch are campaign illustrations. The Gameplay shelf begins with real footage. Use the press kit to keep the two asset types identifiable.
- Portrait phones get a dedicated crop, a dark gradient behind the title, separate touch targets and a full-width gallery control. Short landscape screens use the panorama. Keep header, artwork and actions clear of one another at 320 px, tablet widths, the desktop menu breakpoint and wide desktop.
- Use native links for store, MP4 and full-screen capture destinations. The enhanced player adds an optional queue, direct clip selection and a link into a related activity. Audio starts off. Pause background music while playing a film and when the page is hidden.
- Preserve the archived Playground scenes and old section links. Its navigation, entry screen and footer carry the new identity. Current site development lives in `css/orbit.css` and `js/orbit.js`.

## Gameplay contract

The reference is [Joe Town 31.2](https://github.com/enzo-prism/joe-town/tree/5235c80c76ca71004f2f9cf66239fa983b8f6063). On December 13, 2026, Apple showed iPhone and iPad 16.4 and Mac 24.0 for sale. The 31.2 builds were internal, 137 for iOS and 138 for macOS. Check release.json against Apple before updating availability. Preserve capture versions on individual recordings.

- Show one example per decision. The campaign milestones visit Halls 1, 7, 11 and 20. A squad raid and the World Egg show why the landmark matters.
- Starflight uses the ten chart maps from GameCore. Each new star reduces the corresponding Hall's future build time by 20%. A browser session can try all maps in any order. Its scores never affect the game.
- The squad planner counts **only bonus spaces** from World Egg ranks 1–3. The limit is 16 times the rank, from VillageEngine.swift. The five recruits use 5, 9, 16, 8 and 23 spaces, from VillageModels.swift, property housingSpace. Lowering rank preserves the draft and flags an overage. It makes no prediction about winning a raid.
- The field guide uses eight actual game panels. On a phone, swipe or use the topic picker. The Tailor uses the game's 18 presets with 24 angles. Retain keyboard rotation, repeated-name protection and local card rendering. Never send a callsign in analytics.
- The Lantern Roads boards come from the Swift export. Expanding a demo moves the existing controls into a dialog to preserve the current moves and undo history.

## Media

The [campaign production notes](docs/ORBIT.md) cover the artwork, new footage and tests. [Candy Village](docs/CANDY.md) records the earlier capture and rig pipeline. [Sunrise](docs/SUNRISE.md) covers the Mac captures. Regenerate the asset manifest after changing a shipped image, movie or audio file.
