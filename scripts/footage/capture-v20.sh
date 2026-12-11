#!/bin/zsh
# Joe Town 17.0–20.0 site footage. Masters → $OUT. Runs the patched QA harness: a scratch clone of
# game 97f7f81 (main; Joe Town 20.0, TestFlight builds 95/96 at 8830286) with
# scripts/footage/VillageSnapshotQA-capture-v20.patch applied, built with
# `swift build -c release --product JoeTown`.
#   JT_BIN=<.build/release/JoeTown> OUT=<masters> zsh scripts/footage/capture-v20.sh
set -e
C=$(dirname $0)/cap.sh
V=(--same --nowalls --clean --noupgrade --warm 4)
L=960x540
# 18.0: a late raid with named Joes: name tags over the squad (favorites starred, Heroes gold).
zsh $C tags45 330 $L 2 -- --battle --stage 45 --strong --joes --presteps 0 --warm 0.2 --cam "8.8,17.4,0.66;13.2,17.6,0.62"
# 18.0: rested Joes strolling the village with their name tags.
zsh $C joes 300 $L 2 -- --th 6 $V --joes --cam "17.0,16.6,0.62"
# 19.0: a rival crew raids the village while the Mayor is away: the game's own raid plan
# (VillageEngine.dueRivalRaid) fought against the Throne Hall 7 showcase village. Greer's crew brings
# balloons and a Lava Owl at Throne Hall 7, which read best at site size.
zsh $C rival 480 $L 2 -- --th 7 --same --clean --noupgrade --warm 0.2 --battle --rival greer --presteps 0 --cam "18.6,17.4,0.86;18.4,17.6,0.72"
# In-game screens (the shipped stills are chosen runs; see docs/WEBSITE_V20_2026_12_11.md) (SwiftUI sheets, rendered offscreen by --village-sheet at 1180x820 points, 2x).
# --recent dates the fixture to the past week and gives it a typically defended Throne Hall 6 (walls
# and seven defenses), so relative times read "2 d ago" and the raid record lands in the game's own
# calibration (3–6 of 8 held). Rival raids are fought for real, so re-run until the newest raid on
# The Watch is a hold, as in the shipped stills.
mkdir -p $OUT/ui
for tab in lucky legends raids welcome peck joe; do
  $JT_BIN --village-sheet $OUT/ui/$tab.png --tab $tab --size 1180x820 --recent | grep village-sheet
done
