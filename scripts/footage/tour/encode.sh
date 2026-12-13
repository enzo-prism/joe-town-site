#!/bin/bash
set -eu
: "${CAP:?set CAP to the capture directory}"
for item in orchard:64 street:94 launch:68 squad:110 blue:77 world:113 stroll:104 first:32; do
  name=${item%:*}
  frame=${item#*:}
  ffmpeg -y -loglevel error -framerate 24 -i "$CAP/$name/%04d.jpg" -vf scale=1152:648:flags=lanczos,setsar=1,format=yuv420p -an -c:v libx264 -preset slow -threads 4 -crf 26 -movflags +faststart "images/tour/$name.mp4"
  ffmpeg -y -loglevel error -i "$CAP/$name/$(printf "%04d" "$frame").jpg" -vf scale=960:540 -quality 86 "images/tour/$name.webp"
done
for tab in peck watch legends joe raising nests friends lucky; do
  ffmpeg -y -loglevel error -i "$CAP/$tab.png" -vf scale=1650:-2 -quality 91 "images/tour/$tab.webp"
done
for shot in "sunrise/picnic:8" "sunrise/preview:16" "candy/tailor:4" "sunrise/starflight:10"; do
  name=${shot%:*}
  ffmpeg -y -loglevel error -ss "${shot#*:}" -i "images/$name.mp4" -frames:v 1 -vf scale=800:-2 -quality 86 "images/tour/${name#*/}.webp"
done
