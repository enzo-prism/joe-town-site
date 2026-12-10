# gojoetown.com v16 phone pass — December 10, 2026

The v16 redesign (`docs/WEBSITE_V16_2026_12_10.md`) was built desktop-first and checked on phones. This pass redesigns the experience for phones themselves: one thumb, a small screen, touch instead of hover. Release copy, media and provenance are unchanged; no new assets.

## What changed

- **First screen is the game.** Below 640 px the hero order is chip → headline → square footage board → pitch → buttons. On a 390×844 iPhone the farm loop, walkers and King Joe are fully on screen at load (before: the first screen was all text, with the footage starting at the bottom edge).
- **Bottom dock** (≤760 px): app icon, "$9.99 once", a trailer button and the App Store button (`data-store="dock"`), floating above the home indicator. It replaces the header's store button on phones and steps aside while the hero buttons, the closing or the footer are in view, during the eras scene, and while the menu or trailer is open.
- **Menu sheet** (≤960 px): eight picture tiles using the game's sprites (Town, Flock, Raid, Pond, Heroes, Modes, What's new, FAQ), the current section highlighted, a dimmed and blurred page behind it, page scroll locked while open. Heroes and What's new are phone/tablet-only entries. The header's glass moved to a pseudo-element so the fixed sheet is positioned against the screen.
- **Swipe rails** (≤760 px): the three postcards, seven mode cards and three devices are scroll-snap carousels with a peek of the next card and dots that follow the swipe and jump on tap (GA4 `rail_swipe`). Promises become a 2×3 grid. The update timeline gets a dashed track between badges.
- **Raid:** one caption at a time under the footage instead of the four-step list.
- **Eras:** a sideways swipe on the town moves between Farm, City and Orbit. The gap above the scene is shorter. Landscape phones get a two-column scene.
- **Pond:** the pond bleeds nearly to the screen edges (about 16% wider) and shows a pulsing "Tap the water" hint until the first tap.
- **Heroes:** the four outfits sit in one row (2×2 below 350 px).
- **Touch:** hover lifts only on hover-capable pointers, so nothing sticks after a tap; `:active` presses on toys, tabs and switches; no tap highlight or double-tap delay; short haptic taps on Android (`navigator.vibrate`) for pecks, knock-downs, figurines, pond taps and era swipes.
- **Rhythm:** section padding about 64 px on phones; a thin scroll-progress line in the stuck header.
- **Trailer on a portrait phone:** full width, close button above the frame so it no longer covers the video's own label, and a "turn your phone sideways" hint.
- **Safe areas:** gutters and header honor the landscape notch; dock and footer honor the home indicator.
- **Fixed on the way:** without JavaScript the narrow header used to wrap its section links over the hero; narrow no-JS headers now show the brand and the store button only.

The page is 16,562 px tall on a 390 px phone, down from 19,776 px (about 4 screens shorter), with nothing removed.

## Checks (local, before push)

- `python3 scripts/validate_site.py`: passed (305 references, 38 IDs). `python3 scripts/launch_state.py`: OK (review). `node --check js/main.js`, `git diff --check`: clean.
- Headless Chromium (Playwright 1.64), top-to-bottom captures at 320×640, 375×667, 390×844, 430×932 and 844×390: no page errors, no horizontal overflow (`scrollWidth` equals the viewport).
- Interactions at 390×844 in **Chromium and WebKit**: menu opens (dock hides, scroll locks), outside tap closes, a tile jumps to its section; a rail dot scrolls the postcards to the last card and marks it current; the pond hint disappears on the first tap; the trailer opens from the dock (dock hides) and Escape closes it (dock returns).
- Eras at 375×667, 390×844 and 430×932: the tabs stay on screen in all three districts, the dock is hidden for the whole scene and returns after it, and a sideways swipe on the board moves Farm → City.
- Regression: 1440×900 desktop, 820×1180 and 768×1024 tablet, reduced motion on desktop and phone (`motion-off`, no running animations), no JavaScript on desktop and phone, press kit and privacy at 1440 and 375: no console or page errors, no overflow, every reveal fired.
- Smooth scrolling makes mid-scroll screenshots show the fixed header displaced; capture with `scroll-behavior: auto` (the header itself never moves).

## Deploy receipts

- Commit `6728eb3` pushed to `main` and `prod` (both were at `1b71158`) on 2026-12-10, about 18:55 UTC.
- GitHub commit statuses: Vercel "Deployment has completed" (success) for both branch deployments:
  - https://vercel.com/enzo-design-prisms-projects/joe-town-site/7gp8A8cUGLqnkcUQtKk49UWFaBi7
  - https://vercel.com/enzo-design-prisms-projects/joe-town-site/CzYUXg57RxtU6nAVfmb6V83DusqR
- GitHub Actions `validate`: success.
- Live https://gojoetown.com at 19:03 UTC: `/`, `/press.html`, `/privacy.html`, `css/style.css?v=20261210-m1` and `js/main.js?v=20261210-m1` are byte-identical to the commit.
- Against production: the phone interaction run passed in Chromium and WebKit at 390×844; the eras check passed at 375×667, 390×844 and 430×932; desktop, tablet (820 and 768), phone, reduced motion, no JavaScript, press and privacy showed no console or page errors, no overflow, every reveal fired, and the dock is absent at 768 px and without JavaScript.
- As before, the Vercel connector has no access to the team, so READY comes from Vercel's GitHub statuses and the live bytes.
