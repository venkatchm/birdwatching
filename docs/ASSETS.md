# Asset inventory

The [current model register](MODELS.md) covers all 40 species. See [The Rising](THE-RISING.md) and [field encounters](FIELD-ENCOUNTERS.md) for the plans and [verification](VERIFICATION.md) for checks.

## Original plan

| Asset | Proposed source and use | Review gate |
| --- | --- | --- |
| Land cover | [ESA WorldCover 2021 v200](https://esa-worldcover.org/en/data-access), CC BY 4.0, local sample at nominal 10 m. | Verify the actual crop, credit the source and distinguish hand shaping from observations. |
| Habitat | [Ramsar site 2481 information sheet, §4.1](https://rsis.ramsar.org/RISapp/files/RISrep/IN2481RIS_2207_en.pdf#page=9) and [Tamil Nadu State Wetland Authority](https://tnswa.tn.gov.in/ramsar-site-information.php?token=Pallikaranai-Marsh-Reserve-Forest). Licensed photographs for study only. | Record sources in research notes. No map imagery or reference photos shipped by default. |
| Sunrise and ground | Candidate [Poly Haven](https://polyhaven.com/license) CC0 sky, earth and wood maps. | Check each asset page. Use asset files only, no preview renders. |
| Water, reeds, grasses, trees, timber, urban horizon | Original procedural art and shaders. | Inspect from walking height and through optics. |
| White Wagtail | Original winter plumage GLB, pied face and breast, grey mantle, long wagging tail. | Check scale, plumage and locomotion against references. |
| Little Cormorant | Original compact dark GLB, hooked bill, scalloped feathers, webbed feet, wing drying. | Check swimming, diving, perching and silhouette. |
| Little Egret | Original white GLB, long S-neck, pointed black bill, dark shanks and golden toes. | Check stalking, striking, tucked neck and trailing legs in flight. |
| Field journal | Original layout, icons, facts in our own words, licensed fonts, local photographs captured in play. | Check Tamil rendering and mark local naming variants. |
| Sound | No assumed rights to bird calls or music. Consider a verified open field recording only. | No unlicensed media, paid generation or false species calls. |

There are no supplied production models, site survey, original sound recordings or signed expert approvals. Species models made here are working studies pending field review, including the Tamil copy. Cross-check against published ornithological references. Track delivered files and deviations separately.

## As built

The game ships everything it needs under `public`, with fonts supplied by local Fontsource packages during the build. [Sources and licences](../public/credits.html) is available from Settings. Visitors make no requests to asset, map or analytics services. Reference photographs remain outside the game. The [bird study](research/birds.md) and [marsh study](research/marsh.md) include the photographer credits, original links, licences and observations.

| Included material | Source, treatment and limitations |
| --- | --- |
| Land cover | [The local WorldCover extract](GEOGRAPHY.md) informs plant density and water depth. The raised trail, snags, dive channels and sightlines are authored. The game contains no navigable satellite image or Google Maps data. |
| Birds | Eighty-eight original [GLBs](../art/models) in metres, generated from [the three original species](../art/build.ts) and [the extended collection](../art/flock/build.ts). Each of the 44 studies has detailed and reduced geometry. See [species records and field marks](research/expanded-flocks.md), [herons and rails](research/herons-and-rails.md), [winter plumages](research/winter-plumages.md) and [the tree line](research/tree-line.md). Measurements informed by [AVONET](https://doi.org/10.1111/ele.13898), CC BY 4.0. No existing model or photographed skin was used. |
| Feeding and branches | [Eight original food meshes](../src/render/morsels.ts), with [motion references](research/feeding.md) and custom grip data for the mandibles. The low trees, perches and thickets share their geometry with the starting and landing positions. The six western basins and their flight paths are authored. |
| Clouds | [Drackenstein Quarry (Pure Sky)](https://polyhaven.com/a/drackenstein_quarry_puresky), Andreas Mischok and Jarod Guest. Cropped hemisphere, resized and graded for this scene. The sky texture does not establish local weather. |
| Ground, path and timber | Rob Tuytel’s [Brown Mud](https://polyhaven.com/a/brown_mud), [Bark Brown 01](https://polyhaven.com/a/bark_brown_01), [Rough Wood](https://polyhaven.com/a/rough_wood) and [Forest Ground 04](https://polyhaven.com/a/forest_ground_04) with adjustments to the last asset by Rico Cilliers. These and the sky are [CC0](https://polyhaven.com/license) and were transcoded to WebP. |
| Habitat | Mesh path and weathered green railings, diamond fence, concrete posts, fan palms, layered reed beds, climbing vines, floating leaves, shoreline, debris, power lines and skyline. The scene uses five distinct views among six user-supplied files solely for visual study. No original file, EXIF or projected photograph is distributed. Plants and prey remain visual studies without taxonomic labels. |
| Sound | [Seven edited field recordings](research/field-recordings.md). Two environmental loops from Tamil Nadu and five species recordings from southern India. The [recordings manifest](../public/assets/sound/recordings.json) gives sound-file links, authors, licences, timing and checksums. Only the stilt source was recorded at Pallikaranai. The two original archive films contain the earlier soundscape credited below. |
| Interface | Original line icons and emblem. Locally served DM Sans, Newsreader and Noto Sans Tamil under SIL OFL 1.1. Babylon.js under Apache 2.0. [Licence files](../public/licenses) come from the installed packages. |
| Evidence | Screenshots and MP4 come from the running game. The recording uses the game's Web Audio output with 6 dB of gain applied during encoding. No desktop or microphone audio is recorded. |

### Review outside the game

[Winter studies](../evidence/winter-studies.html) contains stills rendered by the game inspector. Use the arrows to move through the 44 models and the pose buttons to compare the resting view, an action and flight. The cards fit each subject to the frame. Use the [model register](MODELS.md) for physical wingspans. The five field clips retain their licensed audio, credits and edit notes. The self-contained HTML works offline and the web index loads individual WebP files. Neither is in the game ZIP.

### Bird source files

See [the generated model register](MODELS.md) for counts, links and span. Run `node --import tsx scripts/inventory.ts` after regenerating assets. The White Wagtail now has 45,776 detailed triangles and 5,332 in the reduced form. The study depicts a grey-backed winter adult. The renderer reuses the resting, feeding and flight geometry to open the jaws. The [bill table](../src/sim/bill-lines.json) must be regenerated with the models so food stays in the same grip at both resolutions. The stilt and three winter duck pairs have separate female geometry. The harrier is a female study. Most other species have a single illustrative plumage. None of these files constitutes expert sign-off.

Import an uncompressed GLB into Blender using its glTF 2.0 importer. The files contain vertex colours and two shape keys, Forage and Glide. Frame the selection to see the small bird at metre scale. The game applies rotation, gait, head, tail, wing beats, opening and closing bills and the separate drying pose through the custom `_MOTION` attribute and [vertex shader](../src/render/shaders/bird.vert.glsl). These motions are not baked Blender animation clips. The renderer reads this particular vertex layout. For a new sculpt, retain the authoring contract or adapt the reader and tests before replacing the game assets. Validation covers glTF structure and measured geometry. Review by a Chennai birder and native Tamil editor remains outstanding.

### Rebuild inputs

All distribution assets are checked into the workspace. The ordinary game build requires no separate downloads beyond the Node dependencies. To recreate individual asset families after installing dependencies, run these commands from the repository root.

- `npm run assets` writes the two GLBs per study and their matching compressed files. `npm test` checks each compressed copy for byte equality after decompression, glTF validation and key anatomy.
- `sh scripts/textures.sh` obtains only the listed CC0 source maps. Run `node art/surfaces.mjs` for surface maps and `node art/canopy.mjs` for original tree clusters.
- For sound, download each original `media` URL in [the edit list](../scripts/field-sources.json) to its `input` name under `.work/recordings/` and run `node scripts/ambience.mjs`. The script refuses a source if its bytes differ from the reviewed version. All seven delivered files play without the original downloads.
- The [geography note](GEOGRAPHY.md) gives exact WorldCover bounds, pixel indices, version, download and reconstruction steps. QGIS can inspect the source GeoTIFF. The crop was made directly with GeoTIFF.js.

### Original film archive

The two original movies First Light (`first-light.mp4`) and Highlights (`highlights.mp4`) use [Shyamal, Thiruvannamalai, 2019](https://commons.wikimedia.org/wiki/File:20191014_102654_phylloscopus_thiru.ogg), CC0, and [Dsw4, Lake Ontario](https://commons.wikimedia.org/wiki/File:Waves.ogg), public domain. These two sources are absent from The Rising and its recordings.
