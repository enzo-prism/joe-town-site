#!/bin/zsh
# All Joe Town 16.4 site footage. Masters → $OUT. Runs the patched QA harness: a scratch clone of game 6d8501d (Joe Town 16.4) with scripts/footage/VillageSnapshotQA-capture-v164.patch applied (the 16.0 patch rebased onto 16.4), built with `swift build -c release --product JoeTown`.
set -e
C=$(dirname $0)/cap.sh
V=(--same --nowalls --clean --noupgrade --warm 4)
L=960x540; P=540x720
zsh $C hero 420 $L 2 -- --th 6 $V --cam "16.9,16.0,1.20;18.0,16.8,1.04"
zsh $C hero-p 420 $P 2 -- --th 6 $V --cam "17.2,16.2,1.10;17.9,16.8,0.96"
for th in 6 7 9; do
  zsh $C era-$th 300 $L 2 -- --th $th $V --cam "17.5,16.4,1.16"
  zsh $C era-$th-p 300 $P 2 -- --th $th $V --cam "17.6,16.5,1.02"
done
zsh $C pond 300 $L 2 -- --th 6 $V --cam "-3.4,15.8,0.40"
zsh $C crew 300 $L 2 -- --th 6 $V --cam "21.4,18.4,0.50"
zsh $C canal 300 $L 2 -- --th 6 $V --cam "11.6,19.4,0.52"
zsh $C tram 300 $L 2 -- --th 7 $V --cam "12.4,19.6,0.52"
zsh $C shuttle 300 $L 2 -- --th 9 $V --cam "12.6,19.4,0.52"
zsh $C orbitcrew 300 $L 2 -- --th 9 $V --cam "21.4,18.4,0.50"
# Raid (stage 14, fixed strong army, wins)
zsh $C raid14s 480 $L 2 -- --battle --stage 14 --strong --presteps 0 --warm 0.2 --cam "8.6,17.4,0.72;13.0,17.6,0.76"
# Trailer opening wide shot (Throne Hall 1, plain meadow)
zsh $C hero-farm-wide 360 $L 2 -- --th 1 --plain --clean --noupgrade --cam "17.2,16.2,1.42;18.2,16.9,1.30" --warm 3
# 16.3 lighting: the same city in sun, golden dusk and twilight (stills for the time-of-day slider)
for tod in sun golden twilight; do f=(); [[ $tod != sun ]] && f=(--$tod)
  zsh $C tod-$tod 90 $L 2 -- --th 7 $V $f --cam "16.4,16.6,0.92"
  zsh $C tod-$tod-p 90 $P 2 -- --th 7 $V $f --cam "16.9,16.6,0.80"
done
# Late raid: three heroes, rage and freeze, the full 16.3 choreography (stage 45)
zsh $C raid45 540 $L 2 -- --battle --stage 45 --strong --horde --presteps 0 --warm 0.2 --cam "9.0,17.4,0.80;14.0,17.6,0.84"
