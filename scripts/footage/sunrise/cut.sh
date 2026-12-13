#!/bin/bash
# Run from the site root after rendering capture/, cast/ and share.jpg.
set -euo pipefail
: "${A:?Set A to the working media folder}"
ffmpeg -v error -framerate 24 -i "$A/capture/%04d.jpg" -i images/sunrise/picnic.mp4 -framerate 24 -i "$A/cast/%d.jpg" -loop 1 -framerate 24 -i images/sunrise/share.jpg -i audio/village-peace-excerpt.m4a -filter_complex '
[0:v]trim=duration=6,setpts=PTS-STARTPTS,scale=1280:720,format=yuv420p,setsar=1[v0];
[1:v]trim=start=5.5:duration=7.25,setpts=PTS-STARTPTS,fps=24,scale=1280:-2,pad=1280:720:0:(oh-ih)/2:color=0x271d37,format=yuv420p,setsar=1[v1];
[2:v]format=yuv420p,setsar=1[v2];
[3:v]scale=1372:720,crop=1280:720,trim=duration=2.75,format=yuv420p,setsar=1[v3];
[v0][v1][v2][v3]concat=n=4:v=1:a=0,fade=out:st=19.7:d=0.3[movie];
[4:a]atrim=duration=20,afade=in:d=0.3,afade=out:st=18.5:d=1.5,volume=0.65[music]' -map '[movie]' -map '[music]' -movflags +faststart -preset fast -crf 23 -c:v libx264 -c:a aac -b:a 128k -ar 48000 -t 20 images/sunrise/preview.mp4
