# First Light · The Rising

It’s 06:42 at Pallikaranai Marsh in Chennai. A harrier leaves a dead tree. A few stilts raise their heads. Then the pool takes flight. Spend five minutes following the flock, or walk the bank at your own pace. This edition has 40 species, 12 trail views and a private field journal.

**[Play First Light in your browser](https://venkatchm.github.io/birdwatching/)**

Drag to look around, use **B** for binoculars and press **Space** to take a photograph. Open **M** for the trail map or **J** for your journal. On a phone, use the on-screen controls and pinch to zoom.

The journal lives in your browser. The public site and the local preview each keep their own sightings. Use the same browser profile and address to revisit them.

[Look left at Tree line](https://venkatchm.github.io/birdwatching/?walk=trees) · [Wait at Quiet bank](https://venkatchm.github.io/birdwatching/?walk=quiet) · [Watch West pool](https://venkatchm.github.io/birdwatching/?walk=west) · [See an egret feed](https://venkatchm.github.io/birdwatching/?walk=feeding)

[Play at Long Pool](https://venkatchm.github.io/birdwatching/?walk=rising) · [Start at the shallows](https://venkatchm.github.io/birdwatching/) · [Walk the reeds](https://venkatchm.github.io/birdwatching/?walk=reeds)

[![Ducks crossing the marsh at first light](evidence/morning-sunrise.png)](https://venkatchm.github.io/birdwatching/)

## A morning on the marsh

[Over the path](evidence/morning-overhead.png) · [Indian Roller](evidence/morning-roller.png) · [Common Myna](evidence/morning-myna.png) · [A fish in the bill](evidence/morning-fish.png) · [Bird inspector](evidence/morning-inspector.png) · [Field journal](evidence/morning-journal.png)

On a fresh visit to [West pool](https://venkatchm.github.io/birdwatching/?walk=west), watch the water for about nine seconds. Turn to follow the ducks over the path. Then [wait by the fishing branch](https://venkatchm.github.io/birdwatching/?walk=dive) for a visitor to plunge into the water and return to its perch.

### Local recordings

The original playtest folder includes a [chapter player](http://127.0.0.1:5173/evidence/watch.html?film=morning) for six films. Open `evidence/watch.html` directly in Finder, or double-click `morning.mp4` for the five-minute walk, `tree-line.mp4` for the one-minute preview or `kingfisher.mp4` for the 27-second dive. Choose **Over the trees** or **The kingfisher dives** in the full walk to jump to those scenes.

The large video and game ZIP exports stay outside the source repository and the playable site. The [verification report](docs/VERIFICATION.md) includes camera traces, stills, test results and instructions for making a local capture.

## Review the birds

With `npm start` running, the [winter collection](http://127.0.0.1:5173/evidence/studies/index.html) reveals all the species. Open it separately to check the [White Wagtail](http://127.0.0.1:5173/evidence/studies/index.html?bird=wagtail), switch the entire collection between resting, behaviour and flight, search in three languages or listen to a credited field recording. For offline review, double-click [winter-studies.html](evidence/winter-studies.html) in Finder. The collection uses 132 still views from the in-game inspector. Only the game has the interactive 3D models and journal.

## Run locally

For the published game, open [GitHub Pages](https://venkatchm.github.io/birdwatching/). See [publishing](docs/PAGES.md) to build a site under a project path.

Use a current Node.js release with npm. This project was built on Node 24.14.0. The production build is static. Assets, fonts, terrain data and ambient recordings are local. The browser needs WebGL 2, WebP, gzip DecompressionStream support and IndexedDB for journal storage.

```sh
npm ci
npm run build
npm run preview -- --port 4173 --strictPort
```

Open [the preview](http://127.0.0.1:4173/). For live editing run `npm start` and open [the development server](http://127.0.0.1:5173/). Both servers bind only to this computer.

On macOS with Python 3, double-click [Play First Light.command](Play%20First%20Light.command) in Finder after the first build. It starts or reuses the preview. If Terminal says to keep its window open, leave it running while you play. Press Control+C there to stop the server.

To try the local build on an iPhone, connect it and the Mac to the same trusted Wi-Fi. After building, double-click [Preview on iPhone.command](Preview%20on%20iPhone.command) in Finder and scan the QR code. The shortcut serves only the built game on the local network and starts at Flooded grove. Press Control+C in Terminal to stop it. Each preview uses a temporary address with its own browser journal. Download any photographs you want to keep.

In iPhone Safari, open the gear after a few seconds of play. **Last view** shows the rendered scene size and recent frame rate. **Automatic** adapts to the phone. Choose **High** for fine detail, **Balanced** for a middle setting or **Light** to save power. A previous manual setting is remembered. See the [iPhone checks](docs/SAFARI.md) for the tested display sizes and limitations.

For the released game, open the public Pages link in Safari or Chrome. For a local ZIP export, run `node scripts/qa.mjs package` after building on macOS and follow [START-HERE](docs/START-HERE.txt).

## First morning

For the quickest look at the new behaviour, [open the wide view](https://venkatchm.github.io/birdwatching/?walk=dive). Hold still. The visitor lands after about five seconds and dives around 14 seconds. When the bird returns, click or tap it to centre, zoom in, and press **P** or tap the shutter before it swallows. A [successful catch](evidence/kingfisher-photo.png) appears in the saved observation.

Turn left from the opening view. Check the low branches, then look down at the paving. Hold **Shift** as you walk to get a longer look. If a bird moves away, wait at a distance. The map **M** has three western views. **Tree line** opens with the binoculars up. **Quiet bank** frames an empty branch where a bird may settle after a few seconds. **West pool** has a group of ducks that takes off about nine seconds into a fresh visit. Follow them up and turn east to see them over the island. On the phone, lower the glasses to reach the map.

At the shallows, watch the tip of a bird’s bill. Wait for the head to rise and press **P**. The saved photo remembers the food if the bird was still holding it when you released the shutter. A full strike always produces a catch in this game. This is a design choice for observation.

Press **M → Visit Long Pool**. Keep the binoculars down to see the lift across the whole waterline. The flight repeats in just over a minute. Open **J → The rising** for three illustrated clues. Confirm the three subjects during one morning in any order. You can keep the finished page as a JPEG. Personal notes stay in the journal.

For a harder search, try **Reed Walk**. Face the trail and walk north to a low rail. Scan the water at the base of the stems. Stop if you see a bird retreat. Wait quietly and it may come back.

Take a moment to watch the shallows. Try the binoculars while the bird is still, then wait for movement. Select a name only after a photograph. A first mismatch offers a field clue. A photograph saved as unidentified can be reopened from **Field journal → Sightings**. A confirmed sighting unlocks a 3D study with English, Tamil and scientific names. Drag it to turn, compare poses and scroll for field marks. Open a saved sighting to enter a note or download its photograph.

If you lose the path, open the trail sketch and choose **Face trail**. The first bend is about 20 m north. **Trailhead** returns to the opening view and resets the birds for that seed. Keep to the raised path. If a bird becomes alert, stop and give it space.

| Action | Desktop | Phone |
| --- | --- | --- |
| Walk | W A S D, Shift for a slower approach | Left thumb stick, move it less for a slow approach |
| Look | Drag or use the arrow keys. Click to centre. | Drag the field or tap to centre |
| Binoculars | B, right click or double click | Binocular icon or double tap |
| Zoom 3–12× | Wheel, + and − or slider | Pinch, + and − or slider |
| Focus | Shift and wheel or bracket keys. F restores AF. | Tap AF and slide to focus. Tap MF to return to AF. |
| Photograph | Space, P or shutter button | Shutter button |
| Journal, trail, settings | J, M, H | Book, folded map, gear |
| Lower binoculars or close a page | Escape | Binocular icon or close button |
| Inspect a model | Drag, arrow keys, wheel, rotation buttons | Drag or use rotation buttons |

Sounds begin with the first gesture. The gear menu controls volume, render quality and natural or steady walking. Start a new morning there to vary encounters and keep previous sightings. Photographs and notes are private browser data. There is no account or cloud backup. Save favourite images before clearing site data.

Five species have [licensed field recordings](docs/research/field-recordings.md). The [Black-winged Stilt](https://www.inaturalist.org/observations/219029217) was recorded by Ashwin at Pallikaranai. Other calls, the grove and the water come from elsewhere in southern India. The timing and spatial mix are composed. There are no synthesized calls or music. Turn the volume down or use headphones around real wildlife.

## Testing

```sh
npm test
npm run test:e2e
npm run replay -- evidence/field-walk.json
npm run replay -- evidence/rising-production-trace.json
npm run replay -- evidence/rising-trace.json
npm run replay -- evidence/tree-line-traces/flock.json
npm run replay -- evidence/morning-trace.json
```

The first command checks the renderer-free game rules, reference trace, geography, GLBs and actual terrain geometry. Playwright uses an installed Google Chrome and starts the local development server if needed. With the production preview running, `node scripts/qa.mjs release test` runs the suite against that build. Run `node scripts/western-walk.mjs` to walk both directions from the rail and check each sheltered branch before and after an arrival. `node scripts/qa.mjs release bench` measures the current GPU and writes `.work/performance-current.json`. The [verification notes](docs/VERIFICATION.md) describe the recording, saved regressions and Safari fixture. The [release manifest](evidence/rising-release.json) lists the ZIP contents and SHA-256 checksums of the models and recordings.

[Local encounter lab](http://127.0.0.1:4173/?dev=1&seed=2481) is opt-in. Press **Dev** to stage a clear or screened encounter with a species and range, set position in metres, heading, pitch, weather and time, change seed, pause, advance one second or export a JSON trace. Append `&pause` for a frozen start. The replay command checks the event stream without a browser. Use a separate browser profile if you want lab photographs kept apart from a personal journal.

## Design and evidence

- [Game design](docs/DESIGN.md), [expansion brief](docs/THE-RISING.md), [implementation plan and acceptance gates](docs/PLAN.md), [technical architecture](docs/ARCHITECTURE.md)
- [Geography and reconstruction](docs/GEOGRAPHY.md), [marsh references](docs/research/marsh.md) and [ornithological references](docs/research/birds.md)
- [Asset inventory and rebuilding](docs/ASSETS.md), [model register](docs/MODELS.md), [Blender-compatible GLBs](art/models), [credits](public/credits.html)
- [Flock references](docs/research/expanded-flocks.md), [herons and rails](docs/research/herons-and-rails.md), [winter plumages](docs/research/winter-plumages.md)
- [Tree line and feeding design](docs/FIELD-ENCOUNTERS.md), [perch birds](docs/research/tree-line.md), [feeding references](docs/research/feeding.md)
- [Waiting at the grove](evidence/bee-eater-empty.png), [six seconds after stopping](evidence/bee-eater-after.png) and [the six sheltered approaches](evidence/western-approach.json)
- [Measurements and outstanding review](docs/VERIFICATION.md)
- [Wagtail on the mud](evidence/rising-mudflat.png), [the watcher](evidence/rising-watcher.png), [the turn](evidence/rising-wheel.png), [pelican](evidence/rising-pelican.png) and [the bittern](evidence/rising-bittern.png)
- [White-breasted Waterhen](evidence/rising-waterhen.png), [Grey-headed Swamphen](evidence/rising-swamphen.png), [Painted Stork](evidence/rising-stork-study.png), [Black-headed Ibis](evidence/rising-ibis-study.png) and [their shared feeding grounds](evidence/rising-stork-group.png)
- [Trail sketch](evidence/western-sketch.png), [path through the grove](evidence/rising-walkway.png), [lily beds](evidence/rising-lilies.png) and [Safari on iOS Simulator](evidence/kingfisher-simulator.png)
- The original three-species release has its own [report](docs/VERIFICATION-FIRST-LIGHT.md) and [walk trace](evidence/field-walk.json).

The 200 × 300 m landscape uses a real 2021 satellite land-cover sample. The supplied photographs informed the path, fence and planting. The exact trail, ground relief, waterline, skyline and wildlife are artistic interpretations. Do not navigate the reserve from this sketch. The bird models are original field studies awaiting review by a local ornithologist and Tamil editor. The 30 FPS mobile target requires testing on a physical device.
