#!/bin/zsh
# usage: JT_BIN=<path to JoeTown built with VillageSnapshotQA-capture.patch> OUT=<dir> \
#        cap.sh <name> <frames> <WxH points> <scale> -- <harness args...>
# Streams deterministic offscreen SpriteKit frames into a lossless-ish x264 master: $OUT/<name>.master.mp4
set -e
name=$1; frames=$2; size=$3; scale=$4; shift 4; [[ $1 == -- ]] && shift
D=${OUT:?set OUT to an output folder}; BIN=${JT_BIN:?set JT_BIN to the JoeTown binary}
mkdir -p $D
w=${size%x*}; h=${size#*x}; pw=$(printf %.0f $(( w*scale ))); ph=$(printf %.0f $(( h*scale )))
fifo=$D/$name.fifo; rm -f $fifo; mkfifo $fifo
ffmpeg -loglevel error -y -f rawvideo -pix_fmt bgra -s ${pw}x${ph} -r 30 -i $fifo -c:v libx264 -preset slow -crf 12 -pix_fmt yuv444p $D/$name.master.mp4 &
$BIN --village-snapshot /dev/null --qsize $size --scale $scale --frames $frames --raw $fifo "$@" 2>&1 | grep -v "^$" | grep -iv "warning" | tail -2
wait
rm -f $fifo
