#!/bin/bash
# Run in a scratch folder with film and its resource bundle.
set -eu
export JOE_TOWN_MUTE_AUDIO=1
take() {
  local name="$1" duration="$2" path="$3"
  shift 3
  ./film --village-snapshot "$name" --overview --frames "$((24*duration))" --path "$path" "$@"
}
take orchard 7 18,17.3,1.13,17.9,17.4,0.49 --th 1
take street 8 14.8,18.3,.57,17.5,17,.99 --th 7 --golden --joes
take launch 8 13.0,19.4,.68,18,17.5,1.21 --th 10
take squad 10 8,17.4,.72,13,17.2,.73 --battle --stage 45 --ticks 0 --joes
take blue 8 17.3,16.4,.95,18,17.3,.54 --th 13 --twilight --night-watch
take world 8 17.8,17.5,.51,17.8,17.5,1.31 --th 20
take stroll 8 16.5,16.6,.52,20,17.6,.52 --th 6 --joes
take first 9 7.5,17.2,.63,11.4,17.8,.72 --battle --stage 14 --ticks 0
