#!/bin/zsh
# Joe Town 16.4 masters -> site clips and stills. Same settings as encode-v16.sh, plus the stage 45 raid and the lighting stills.
set -e
SITE=${SITE:-$(cd $(dirname $0)/../.. && pwd)}
E=$SITE/scripts/footage/enc.sh
M=${MASTERS:?set MASTERS}
O=$SITE/images/v16/video
MASTERS=$M SITE=$SITE zsh $SITE/scripts/footage/encode-v16.sh
# Stage 45: the first 12.5 s (the rest is settled rubble)
ffmpeg -loglevel error -y -i $M/raid45.master.mp4 -t 12.5 -c:v libx264 -preset slow -crf 12 -pix_fmt yuv444p $M/raid45t.master.mp4
for w in 1280 720; do zsh $E $M/raid45t.master.mp4 $O/raid45-$w $w; done
# Lighting stills: frame 45 of each 90-frame master, WebP q82
for tod in sun golden twilight; do
  for w in 1600 960; do ffmpeg -loglevel error -y -i $M/tod-$tod.master.mp4 -vf "select=eq(n\,45),scale=$w:-2:flags=lanczos" -frames:v 1 -c:v libwebp -quality 82 $O/tod-$tod-$w.webp; done
  ffmpeg -loglevel error -y -i $M/tod-$tod-p.master.mp4 -vf "select=eq(n\,45),scale=720:-2:flags=lanczos" -frames:v 1 -c:v libwebp -quality 82 $O/tod-$tod-p-720.webp
done
echo V164_DONE
