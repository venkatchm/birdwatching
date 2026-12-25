# The ground under the walk

The source is [ESA WorldCover 10 m 2021 v200, Zanaga et al.](https://doi.org/10.5281/zenodo.7254221) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. No endorsement is implied.

The [data source](https://esa-worldcover.org/en/data-access) is a global land-cover classification. The local extract is an unrotated 22-column × 33-row window in EPSG:4326 from N12E078, bounds 80.220667–80.222500° E and 12.945083–12.947833° N, about 199 × 304 m on the ground. The row order is north to south. It contains 398 cells classed as permanent water (80), 325 as herbaceous wetland (90), and three as cropland (40). These are satellite-derived labels subject to errors. They describe 2021, independently of today's access or a particular morning's waterline.

Reproduce the extract from the 114 MB [original GeoTIFF](https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N12E078_Map.tif) by saving it as `.work/worldcover.tif` and running `node scripts/geography.mjs`. The script uses integer pixel bounds [26648, 24626, 26670, 24659) and preserves raw class values in `src/sim/cover.json`. The GeoTIFF can also be opened in QGIS. No remote tile service is called by the game.

**Interpretation.** Stretch the small cutout to local metres from –100 to 100 east and –150 to 150 north. Smooth the water class into a continuous influence on channel depth and plant density. The three cropland cells share the vegetated margin treatment. The path, view openings, relief, rooting islands, perches, mud bars, water level, city horizon and wildlife are artistic additions. The walk follows the western part of this patch. Its course has no relation to the reserve boundary or visitor access. See [the reference study](research/marsh.md) for the photos and habitat evidence.

## The second visit

Six supplied HEICs provided five distinct views, including two copies of the same photograph. I studied the images locally. The game includes no copy of these photographs, embedded location metadata or textures taken from them.

| What the photographs show | How the game interprets it |
| --- | --- |
| Light grey herringbone paving shaded by low branches. Dappled light on the walk, vegetation and fence. | A curving walk with an individual brick pattern, raised edging, fallen leaves and moving tree shadows. The bend and path width are composed. |
| Diamond mesh, green paint, concrete posts, hanging stems and pods. | Sections of wire and climbing plants between observation bays. Low tubular rails give an unobstructed view at some stops. The number and spacing of openings are fictional. |
| Fan-shaped leaves, lobed leaves, standing dead wood and lower vegetation beside open water. | Separate plant and branch geometry in front of the distant reeds. Their grouping and species mix are visual studies. |
| An island covered with thick trailing green growth, housing above a band of trees, palms and cables. | Three islands with layered creepers, branching trees and a hazy skyline. Buildings have no navigational significance. |
| Wind ripples, patches of upright and broken rushes, an egret near the edge. | A moving water surface with bird wakes, reflected vegetation, clumps with different ages and floating fragments. Light is set at a winter sunrise. |

The high-resolution sections of dry mud are numerical sampling refinements for foot placement. They add no surveyed information. No part of the simulated trail or any bird's position should be used to locate wildlife in the reserve.

## Looking west

The [six western pools](../src/sim/west.ts), openings in the hedge and [low perches](../src/sim/perches.ts) are designed for the game. They share the existing patch of terrain. The cover map cannot locate a particular branch, fence opening or pool at this scale. The ground, reflections and swimming areas use the same water datum on both sides of the path.

Some views share a spot on the paving. At the trailhead you can look across the shallows, along the tree line or back over West pool. Farther north, Reed walk and Quiet bank share a stretch of path. Your bearing determines the highlighted view and the name on a new photo. This has no effect on which bird the camera sees.
