#!/bin/bash
set -eu
clip(){
  local out="images/fleet/$2"
  ffmpeg -y -v error -i "$1" -vf "scale='min(1440,iw)':-2:flags=lanczos,fps=30" -an -c:v libx264 -threads 5 -pix_fmt yuv420p -crf 23 -preset medium -movflags +faststart "$out.mp4"
  ffmpeg -y -v error -ss "$3" -i "$out.mp4" -vf 'scale=800:450:force_original_aspect_ratio=increase,crop=800:450' -frames:v 1 -quality 82 "$out.webp"
}
clip "$1/Sky Fleet/Fox King.mp4" fox 4
clip "$1/Sky Fleet/Flock Wars.mp4" wars 1
clip "$1/Christmas Express/Christmas Express.mp4" express 3
clip "$1/Christmas Express/Carol.mp4" carol 2
clip "$1/Christmas 32.4/Christmas.mp4" snow 2
clip "$1/Village Studio/Meet the flock.mp4" meet 1
ffmpeg -y -v error -i "$1/Sunlit Village/Greetings.mp4" -an -c:v libx264 -threads 5 -pix_fmt yuv420p -crf 22 -preset medium -movflags +faststart images/fleet/flutter.mp4
ffmpeg -y -v error -ss 6.9 -i images/fleet/flutter.mp4 -vf 'scale=450:450,pad=800:450:175:0:color=0x0f1f28' -frames:v 1 -quality 82 images/fleet/flutter.webp
