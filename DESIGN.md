# Joe Town · From island to orbit

## The idea

A single coop can grow into a civilization with a space program. The site follows that progression through the decisions the player makes. Do you spend labor on a mine or a wall? Do you take a detour for a third star before upgrading the Hall? Is there room for a healer after deploying a Nova Ram?

Enzo asked for a tougher strategy identity on December 13, 2026. The blocky flock stays at the center of it. The scale comes from the low camera angle, planetary horizon, detailed materials and city below the commander. Keep the actual gameplay bright, legible and intact.

## Identity and layout

- Use the geometric crest and weathered wordmark in `images/orbit`. Use Barlow Condensed for navigation and headings, Inter for reading and IBM Plex Mono for costs, stages and version labels. All three fonts are self-hosted with OFL licenses.
- The background is near black #090c10. Reserve flight orange #ff702c for controls, the active selection and short labels. A cut corner marks primary actions.
- The hero has five campaign illustrations. Sky Fleet leads into Island Mail, the commander, first settlement and launch. Use arrows and horizontal swipes, leaving vertical scrolling to the browser. The Gameplay shelf separates the Joe Can campaign spot from game recordings. Use the press kit to keep the two asset types identifiable.
- Portrait phones get a dedicated crop, a dark gradient behind the title, separate touch targets and a full-width gallery control. Short landscape screens use the panorama. Keep header, artwork and actions clear of one another at 320 px, tablet widths, the desktop menu breakpoint and wide desktop.
- Use native links for store, MP4 and full-screen capture destinations. The enhanced player adds an optional queue, direct clip selection and a link into a related activity. Audio starts off. Pause background music while playing a film and when the page is hidden.
- Preserve the archived Playground scenes and old section links. Its navigation, entry screen and footer carry the new identity. The homepage uses orbit.css and orbit.js. The new pages share voyage.css, voyage.js and fleet.css with the homepage. Respect the saved motion preference and reduced motion. Keep content visible before animation starts.

## Mobile interactions

- Keep the current preview, its thumbnail and the counter in sync across swipe, genre changes and rotation. Selecting a thumbnail previews a clip. Tapping the large poster starts playback. Opening the trailer from the hero leaves the gallery alone.
- In landscape, keep the video and playback controls side by side. Leave room for the safe areas and keep the close control reachable on short screens.
- Put section shortcuts first in the menu and keep the four illustrated destinations in the same order. Keep motion preferences available in the menu on phones.
- Give standalone controls at least 44 CSS pixels of height and use 16px or larger text for phone input fields. Keep campaign search accessible while browsing long lists. Jumping to a group of results should leave the keyboard closed.

## Gameplay contract

The reference is [Joe Town 33.0](https://github.com/enzo-prism/joe-town/tree/a75edf2c1b4de05f7398836a8490dd139e6038f0). On December 15, 2026 Apple showed iPhone and iPad 16.4 and Mac 31.2 for sale. Both platforms had 32.1 waiting for review and 32.6 in internal testing (iOS build 153 and Mac build 154). Recheck release.json with Apple before promoting preview copy. Keep recording versions intact.

- The Sunlit Village tour shows 54.1 captures of a town at Halls 1, 8, 9 and 20 by day and by night. The four dock icons link to related previews. Treat the scenes as demonstrations. The site has no connection to game saves.
- Sky Fleet covers all 120 stages. Show the selected stage’s miniature, biome effect and unclaimed loot. Keep the practice board separate from saved game data. The Starflight atlas focuses on Hall upgrades and playable routes for the last ten chapters.
- The village comparison and the New Year’s countdown are web previews. Do not imply that moving a slider affects any player's save. Land planning uses permanent upgrades purchased in sequence. The Golden Egg example reports a total reward, including any overflow to the wagon.
- Use a real capture for each step of an island visit. The invitation holds a snapshot. Distinguish visiting from friendly raids and from the website's postcard maker. The browser renders a souvenir PNG without access to game saves or invite data.
- The atlas links each cluster of six stages to its Hall's puzzle. Use a planet's number and name alongside color. Keep the static directory and ordinary links available without JavaScript.
- Show one example per decision. The campaign milestones visit Halls 1, 7, 11 and 20. A squad raid and the World Egg show why the landmark matters.
- Starflight uses the ten chart maps from GameCore. Each new star reduces the corresponding Hall's future build time by 20%. A browser session can try all maps in any order. Its scores never affect the game.
- The squad planner counts **only bonus spaces** from World Egg ranks 1–3. The limit is 16 times the rank, from VillageEngine.swift. The five recruits use 5, 9, 16, 8 and 23 spaces, from VillageModels.swift, property housingSpace. Lowering rank preserves the draft and flags an overage. It makes no prediction about winning a raid.
- The field guide uses eight actual game panels. On a phone, swipe or use the topic picker. The Tailor uses the game's 42 presets with 24 angles. Retain keyboard rotation, repeated-name protection and local card rendering. Never send a callsign in analytics.
- The Lantern Roads boards come from the Swift export. Expanding a demo moves the existing controls into a dialog to preserve the current moves and undo history.

## Media

[Sky Fleet](docs/FLEET.md) covers the latest footage, artwork, stage data and Tailor. [Island Cards](docs/ISLANDS.md) covers the visit walkthrough, atlas export and artwork. [Orbit](docs/ORBIT.md) records the original campaign. [Candy Village](docs/CANDY.md) records the earlier capture and rig pipeline. [Sunrise](docs/SUNRISE.md) covers the Mac captures. Regenerate the asset manifest after changing a shipped image, movie or audio file.
