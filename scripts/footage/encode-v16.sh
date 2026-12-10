#!/bin/zsh
set -e
E=${SITE:-$(cd $(dirname $0)/../.. && pwd)}/scripts/footage/enc.sh
M=${MASTERS:?set MASTERS}
O=${SITE:-$(cd $(dirname $0)/../.. && pwd)}/images/v16/video
CRF=27 zsh $E $M/hero.master.mp4 $O/hero-1600 1600 loop
zsh $E $M/hero.master.mp4 $O/hero-960 960 loop
zsh $E $M/hero-p.master.mp4 $O/hero-p-720 720 loop
for th in 6 7 9; do
  for w in 1600 960; do zsh $E $M/era-$th.master.mp4 $O/era-$th-$w $w loop; done
  zsh $E $M/era-$th-p.master.mp4 $O/era-$th-p-720 720 loop
done
for s in pond crew tram shuttle; do zsh $E $M/$s.master.mp4 $O/$s-720 720 loop; done
for s in raid14s; do for w in 1280 720; do zsh $E $M/$s.master.mp4 $O/$s-$w $w; done; done
echo ALL_DONE
