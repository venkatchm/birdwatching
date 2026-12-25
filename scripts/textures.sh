#!/bin/sh
# CC0 data only, fixed asset list. Save originals outside the distribution.
set -eu
mkdir -p .work
if [ ! -s .work/drackenstein_quarry_puresky.jpg ]; then
  curl -fLsS --max-time 120 --retry 1 -o .work/drackenstein_quarry_puresky.jpg 'https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/drackenstein_quarry_puresky.jpg'
fi
for asset in brown_mud forest_ground_04 bark_brown_01 rough_wood; do
  maps=diff
  case "$asset" in brown_mud|forest_ground_04) maps="diff nor_gl";; esac
  for map in $maps; do
    if [ ! -s ".work/${asset}_${map}.jpg" ]; then
      echo "Downloading ${asset} ${map}"
      curl -fLsS --max-time 55 --retry 1 -o ".work/${asset}_${map}.jpg" "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/${asset}/${asset}_${map}_1k.jpg"
    fi
  done
done
