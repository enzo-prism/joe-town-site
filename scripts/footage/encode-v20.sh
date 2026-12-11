#!/bin/zsh
# Joe Town 17.0–20.0 masters -> site clips and in-game screens. Same clip settings as encode-v164.sh.
#   MASTERS=<masters> zsh scripts/footage/encode-v20.sh
set -e
SITE=${SITE:-$(cd $(dirname $0)/../.. && pwd)}
E=$SITE/scripts/footage/enc.sh
M=${MASTERS:?set MASTERS}
O=$SITE/images/v16/video
U=$SITE/images/v16/ui
mkdir -p $U
# Clips: the tags raid and Bristle's raid play through; the strolling Joes loop.
# Raids get the raid clips' 2.5 MB budget at 1280; CRF 28 keeps the MP4s inside it.
for w in 1280 720; do CRF=28 zsh $E $M/tags45.master.mp4 $O/tags45-$w $w; done
for w in 1280 720; do CRF=28 zsh $E $M/rival.master.mp4 $O/rival-$w $w; done
zsh $E $M/joes.master.mp4 $O/joes-960 960 loop
# Screens: Lanczos to 1600 and 960 wide, WebP q84. Welcome Back is cropped to its card.
for s in lucky legends raids peck joe; do  # raids is The Watch
  for w in 1600 960; do ffmpeg -loglevel error -y -i $M/ui/$s.png -vf "scale=$w:-2:flags=lanczos" -c:v libwebp -quality 84 $U/$s-$w.webp; done
done
for w in 936 640; do ffmpeg -loglevel error -y -i $M/ui/welcome.png -vf "crop=936:896:712:372,scale=$w:-2:flags=lanczos" -c:v libwebp -quality 84 $U/welcome-$w.webp; done
# Posters for the two raids come from mid-raid, not the opening frame.
for w in 1280 720; do
  ffmpeg -loglevel error -y -ss 6.2 -i $O/rival-$w.mp4 -frames:v 1 -c:v libwebp -quality 80 $O/rival-$w.poster.webp
  ffmpeg -loglevel error -y -ss 2.6 -i $O/tags45-$w.mp4 -frames:v 1 -c:v libwebp -quality 80 $O/tags45-$w.poster.webp
done
echo V20_DONE
