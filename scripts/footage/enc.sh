#!/bin/zsh
# enc.sh <master.mp4> <outbase> <width> [loop]   -> outbase.av1.webm, outbase.mp4 (+ poster webp)
set -e
in=$1; out=$2; w=$3; loop=$4
if [[ $loop == loop ]]; then
  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $in)
  L=$(( dur - 1.0 ))
  fc="[0:v]split[a][b];[a]trim=start=1,setpts=PTS-STARTPTS[A];[b]trim=end=1,setpts=PTS-STARTPTS[B];[A][B]xfade=transition=fade:duration=1:offset=$(( L - 1.0 )),scale=$w:-2:flags=lanczos,format=yuv420p[v]"
else
  fc="[0:v]scale=$w:-2:flags=lanczos,format=yuv420p[v]"
fi
ffmpeg -loglevel error -y -i $in -filter_complex "$fc" -map "[v]" -an -c:v libsvtav1 -preset 5 -crf 40 -svtav1-params tune=0 -g 240 $out.av1.webm 2>/dev/null
ffmpeg -loglevel error -y -i $in -filter_complex "$fc" -map "[v]" -an -c:v libx264 -preset slow -crf ${CRF:-25} -profile:v high -movflags +faststart -g 240 $out.mp4
ffmpeg -loglevel error -y -i $out.mp4 -frames:v 1 -c:v libwebp -quality 80 $out.poster.webp
