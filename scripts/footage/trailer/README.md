# Trailer and social card

`images/v16/video/trailer-1280.mp4`, `trailer.poster.jpg` and `images/v16/og.jpg` are made here.

1. `cards.template.html` holds the caption pills, title card, end card and the 1200x630 social card.
   Replace `SITE` with the absolute path of this checkout and save it as `cards.html` next to `render.cjs`.
2. `node render.cjs` (Playwright) renders each card to a transparent PNG and `og.png`.
3. `python3 build.py` cuts the in-engine masters (see `../capture-v16.sh`; set the `M` path in the script)
   with the captions, the game's village theme, the battle theme during the raid and the rally sting,
   into a 36 s 1280x720 H.264 MP4.
4. Poster: `ffmpeg -ss 2.2 -i trailer-1280.mp4 -frames:v 1 -q:v 3 trailer.poster.jpg`.
   Social card: `og.png` to JPEG quality 86.

Every shot is game footage from the QA harness; the cards use only the game's own icon and sprites.
