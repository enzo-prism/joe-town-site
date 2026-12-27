# New Year’s on the website · December 26, 2026

Joe Town 54.1 replaced Christmas with a New Year’s party. The site follows it. Game reference: `3859b29f`, docs/VILLAGE_54_1.md.

- **Village page.** `#newyear` replaces the winter section. The divider compares the same island with New Year’s off and on. The countdown is a web preview: five numbers, the airship, a few sparks and the coming year. It reads the visitor’s clock only to pick the year. With reduced motion it goes straight to the year.
- **Hall tour.** New 54.1 captures of Halls 1, 8, 9 and 20 by day and by night. The night switch replaces the comparison with 32.6, whose pictures showed Christmas.
- **Films.** `eggdrop`, `confetti` and `toot` replace `express`, `snow` and `carol`. The gallery still has 29. The 40-second trailer uses the new clips.
- **Tailor.** Web looks 18–25 are the five New Year’s looks and the three winter looks of 54.1. The other 34 keep their numbers. 170 pieces is every wardrobe item in 54.1 except the 17 packed-away Christmas ones, and it includes hats won in duels.
- **Season.** The game shows the party on its own from December 26 through January 6. Nothing on the site turns itself off after that date.

## Checks and limits

- `scripts/validate_site.py`, the browser tests in 18 combinations of size and mode with axe-core, the fleet tests and the phone tests pass in Chromium. WebKit was not available where they ran, so Safari is unchecked.
- `scripts/footage/fleet/portraits.sh` no longer compiles against today’s game files. The eight looks were drawn by the game’s own renderer instead.
- Several pictures show the game’s real sign from December 26, “6 days to go”. They will look dated after New Year’s Day. After January 6, swap them for pictures without the party.
