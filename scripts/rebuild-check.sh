#!/bin/sh
# Repeat the build from an empty local directory. Requires the reviewed raw
# inputs listed in docs/ASSETS.md and a populated local npm cache. No fetches.
set -eu
base=$(pwd)
test -d "$base/dist/assets"
test -s "$base/.work/worldcover.tif"
test -d "$base/.work/recordings"
out=$(mktemp -d "$base/.work/rebuild.XXXXXX")
echo "Independent rebuild in $out"
mkdir -p "$out/.work" "$out/evidence" "$out/art/models" "$out/public/assets/birds"
cp index.html package.json package-lock.json tsconfig.json "$out/"
cp -R scripts tests src "$out/"
cp -R public/licenses public/emblem.svg public/credits.html "$out/public/"
cp -R art/*.ts art/*.mjs art/birds art/flock art/perches "$out/art/"
cp evidence/field-walk.json "$out/evidence/"
for raw in worldcover.tif recordings drackenstein_quarry_puresky.jpg brown_mud_diff.jpg brown_mud_nor_gl.jpg forest_ground_04_diff.jpg forest_ground_04_nor_gl.jpg bark_brown_01_diff.jpg rough_wood_diff.jpg; do
  test -e "$base/.work/$raw"
  ln -s "$base/.work/$raw" "$out/.work/$raw"
done
cd "$out"
npm ci --offline --no-fund --no-audit
node scripts/geography.mjs
node art/surfaces.mjs
node art/canopy.mjs
node scripts/ambience.mjs
npm run assets
npm run build
npm test
cmp src/sim/cover.json "$base/src/sim/cover.json"
cmp src/sim/bill-lines.json "$base/src/sim/bill-lines.json"
for tree in art/models public dist; do
  diff -qr -x .DS_Store "$base/$tree" "$out/$tree"
  echo "Exact match for $tree"
done
