# Verification · First Light

The MP4 and game ZIP names below refer to local playtest exports. The [public game](https://venkatchm.github.io/birdwatching/) runs directly in a browser.

[Play at Tree line](http://127.0.0.1:4173/?walk=trees) · [Follow the kingfisher](http://127.0.0.1:4173/?walk=dive) · [Watch five minutes](http://127.0.0.1:5173/evidence/watch.html?film=morning) · [Controls](../README.md#first-morning)

For offline viewing, double-click **evidence/watch.html** or **evidence/morning.mp4** in Finder. The recordings, journal examples and the separate review collection contain spoilers.

This report covers the December 2026 tree line and feeding update. The [original three-bird report](VERIFICATION-FIRST-LIGHT.md), [original acceptance criteria](PLAN.md), [Long Pool plan](THE-RISING.md) and [current goals](FIELD-ENCOUNTERS.md) are separate. Mobile tests here use desktop emulation and iOS Simulator. The 30 FPS target on physical phones remains open.

## Results

| Check | Result |
| --- | --- |
| Build | Strict TypeScript and Vite production build passed. The engine and application chunk triggered Vite’s size warning at 1,234.44 kB minified, 344.17 kB gzip. |
| [Simulation, geometry, asset and data tests](../evidence/rising-node.txt) | 113 passed with no skips. All 88 GLBs passed validation. The 17 original verification files are [byte-identical](../evidence/first-light-tests.sha256) to the saved first release. The [later tests with fixed collection sizes](../evidence/pre-tree-line-tests.zip) are archived separately. The expanded checks include the additional birds, forms and meshes. |
| [Production Chrome and Playwright](../evidence/rising-browser-tests.json) | 52 passed on the first attempt with no retries or skips in 210.3 s. Includes a profile restart, concurrent writes, touch input, storage errors, partial occlusion, an underwater bird, flight, catches, the trail sketch, studies and the photo story. |
| [Field positions](../evidence/rising-visibility.json) | 80 of 80 exposures selected the intended individual at 11×. All 40 species passed at 1280 × 800 and 390 × 844, DPR 1. [Waterhen](../evidence/rising-waterhen.png), [swamphen](../evidence/rising-swamphen.png) and [Painted Stork](../evidence/rising-stork.png) are examples. |
| [Full collection](../evidence/rising-collection.json) | A single 390 × 844, DPR 3 Chrome emulation session opened all 44 studies, checked all [nine chapters](../evidence/rising-chapter.png) and reopened the [40-photo journal](../evidence/rising-all.png) after a reload. No browser errors. |
| Static game (`rising-web.zip`) | 79,884,327 bytes. All 107 entries matched the build and start instructions. Chrome used 47 local resources from an extracted copy served with Python. The check saved Little Egret, Black-winged Stilt, Indian Roller and White-throated Kingfisher, switched plumages, played a recording and reopened the journal. |
| [Clean rebuild](../scripts/rebuild-check.sh) | Using Node 24.14.0 and an offline install from the lockfile, a separate directory regenerated the land-cover crop, maps, audio, 88 GLBs and bill coordinates from local inputs. All 113 tests passed again. The public assets, uncompressed GLBs, crop, bill table and built site matched byte for byte. |

## Encounters and replay

**Look left.** The default seed has 247 individuals of 40 species. Fourteen birds use the branches and paving, with six hiding places that reward a quiet approach. Six western basins house 18 swimmers and three flocks of 11 Indian Spot-billed Ducks, nine Northern Pintails and eight Garganeys. These are game counts. [Flight clearance](../tests/flight-lanes.test.ts) samples the actual vegetation and flock trajectories. [Approach tests](../tests/edge.test.ts) check a slow versus a fast walk, flight, settling and return. The [browser test](../tests/e2e/tree-line.spec.ts) checks the first exposed bird on the left and follows the ducks from water to flight and back.

**On foot.** Two [walks from the rail](../scripts/western-walk.mjs) follow the paved trail north and south with a stepped clock. No map shortcuts. Each route was repeated at 1280 × 800 and 390 × 844. The watcher held the same 6× view before and after each arrival. On [all 12 approaches](../evidence/western-approach.json), the branch started empty and the shutter selected the bird that landed. Both routes also replayed exactly on each screen size. [Trail sketch](../evidence/western-sketch.png)

**Feeding.** The [surface test](../tests/catch.test.ts) follows all 35 species with surface strikes and checks an interrupted approach. The [mandible check](../tests/mandibles.test.ts) reads the actual mesh geometry. [Live browser checks](../tests/e2e/feeding-line.spec.ts) measure visible pixels in the [Little Egret's catch](../evidence/tree-line-record.png) and verify the [Great Egret on the mudbar](../evidence/tree-line-frog.png). The [plunge test](../tests/plunge.test.ts) checks the entry point and flight path. [Phone and desktop exposures](../tests/e2e/kingfisher.spec.ts) test the same individual before, during and after entry. The first fish and every completed strike are intentional rewards. See [reference and limits](research/feeding.md).

The [frame-by-frame check](../scripts/foraging-report.mjs) follows each full surface strike during the five-minute recording, including birds outside the frame. It found food on [all 3,511 completed lifts](../evidence/morning-foraging.json) across 35 species. This excludes aerial dives, interrupted strikes and birds still feeding when the recording ends. Both the Little Egret and the White-throated Kingfisher had a fish in the bill at the exact shutter tick. These are simulation checks. The close views above demonstrate what can be seen through the lens.

**Long Pool.** The lift includes 26 Black-winged Stilts, 13 Wood Sandpipers, seven Marsh Sandpipers and eight egrets. A female Western Marsh Harrier flies a separate patrol. [Airspace](../tests/airspace.test.ts) and [encounter](../tests/rising.test.ts) tests check spacing, banking and staggered departures.

**Replays.** The [first release](../evidence/field-walk.json) reproduced 45 events in 427 ticks. The [current browser test](../evidence/rising-production-trace.json) reproduced 1,316 events in 438 ticks. The [new five-minute walk](../evidence/morning-trace.json) matched 15,762 events over 4,943 simulation ticks, including all eight shutter targets in order. The [previous walk](../evidence/rising-trace.json) matched all 11,566 events in 4,575 ticks. All nine [Tree line takes](../evidence/tree-line-traces) replayed as well. Review pauses the field. Headless replay checks the event stream using the saved visibility decisions. Independent browser tests exercise the real depth buffer.

## Playing through the release

I used the regular controls in a 1024 × 680 Chrome window with the encounter lab off. From the rail I clicked the small bird on the left, raised binoculars, zoomed in and photographed it. I chose Indian Roller to test the [field clue](../evidence/kingfisher-clue.png), saved as unidentified, reloaded, opened the photo and correctly identified the [White-throated Kingfisher](../evidence/kingfisher-study.png). On the trail I tried approaching the roller and watched it fly off while the mynas stayed on the paving.

In the earlier Long Pool build I played through the ordinary field controls in a 1024 × 680 Chrome window, without the developer switch or subject coordinates. I photographed a stilt, compared plumages and played the field recording. I tried the wrong heron to check the [clue](../evidence/rising-heron-clue.png), then recorded the Indian Pond Heron. I looked for a [Bronze-winged Jacana](../evidence/rising-jacana.png) at 10×. The [reopened journal](../evidence/rising-reloaded.png) kept all three. This was a separate session with pauses between inputs.

I repeated this on the Long Pool build after the crop change. From the starting rail I centred a [mixed flock](../evidence/rising-stork-group.png) at 8×. The [first photo](../evidence/rising-stork-review.png) correctly selected the Painted Stork behind the white egret. I paused and turned its [spread-wing study](../evidence/rising-stork-flight.png). I tapped farther right and the [second photo](../evidence/rising-ibis-review.png) picked out the Black-headed Ibis. I checked the [probing posture](../evidence/rising-ibis-study.png). After a full reload, [both sightings](../evidence/rising-manual-journal.png) retained their respective photographs. There were no browser errors.

The command `node scripts/qa.mjs release interactive` opens a fresh Playwright session. Its text controls include `key b,wait 1000`, `key Space`, `click x y`, `drag x y X Y`, `wheel delta`, `hold w milliseconds`, `reload` and `quit`. Read the numbered screenshots in `.work/field-session/`. No subject positions are supplied.

## Watching the films

- Full morning walk (`morning.mp4`) runs 300.233 seconds in one take at 1440 × 900. The [script](../scripts/rising-film.mjs) reads positions and time for camera guidance and uses regular mouse and keyboard input. No staging, clock controls or cuts. Eight sightings include the roller, myna and kingfisher. The sandpiper is identified later through the journal. [Timeline](../evidence/morning-timeline.json) · [Inspector](../evidence/morning-inspector.png) · [Journal](../evidence/morning-journal.png) · [Photo story](../evidence/morning-story.jpg)
- Tree line (`tree-line.mp4`) uses nine [real-time shots](../evidence/tree-line-cuts.json) in a minute. The camera is scripted. The ducks take off at 0:28 in the sequence and the feeding details start at 0:38.
- Quiet bank (`kingfisher.mp4`) is 27 seconds in one take using the normal game with the lab off. Watch the branch and the water, then the return and the photo. [The catch](../evidence/kingfisher-close.png) · [The saved observation](../evidence/kingfisher-photo.png)
- The previous 36-species game is preserved in Long Pool (`rising.mp4`), its one-minute trailer (`rising-trailer.mp4`) and Reed Walk (`rising-reeds.mp4`). Compare the [empty opening](../evidence/rising-gap.png) with the [bittern at 9×](../evidence/rising-bittern.png).
- The [recorder](../scripts/recorder.mjs) samples Chrome’s composed frames and holds them as needed for 30 FPS H.264. Only the game’s Web Audio output is encoded as AAC stereo. No microphone, score, artificial calls or narration. The player, metadata and [game credits](../public/credits.html) give attribution.
- [Player checks](../evidence/rising-player-tests.json) passed for all six films over HTTP and from disk. Each player decoded video and audio and jumped to three chapters. All six HTTP downloads passed. The Tree line player reached all 44 bird studies from both the web and Finder.

## Model review

[Winter studies](../evidence/winter-studies.html) is a standalone review copy with 132 inspector views, the five call excerpts, field marks and Tamil and scientific names. It opens directly from disk. A [smaller web index](http://127.0.0.1:5173/evidence/studies/index.html) loads individual images. This review collection is outside the game. It contains spoilers and has no access to the journal.

All 132 poses have distinct encoded images. The [render checks](../evidence/winter-studies-checks.json) record image bounds and verify a margin around each pose. The sheet was checked at 320, 390, 1280 and 1440 CSS pixels wide, including all images, Tamil and scientific searches, playback and closing an audio entry. A narrow-screen test caught an audio element still present just after dismissal. The player now stops and clears on dismissal. Run `node scripts/qa.mjs study-book` with the development server on 5173 to rebuild and check both forms.

## Problems reproduced and checked again

- The offline player’s **All models** link opened a directory listing with zero studies. It now opens the self-contained collection in Finder and the lighter index over HTTP. The [player test](../scripts/watch-check.mjs) follows the actual link in each case.
- The Great Egret in the original mixed flock lifted an empty bill on its first full strike. The [new recovery](../evidence/tree-line-frog.png) holds a frog. A startled feeder could also lose its catch on the transition to alert. A separate regression now follows the mouthful through that transition.
- A fast reload immediately after saving an uncertain photo could lose that image. A unique insert now queues the JPEG before the first asynchronous callback. Repeated attempts preserve the original record, including the catch and notes. See the [storage tests](../tests/e2e/storage.spec.ts).
- Preliminary duck flight paths crossed tree geometry. The [clearance test](../tests/flight-lanes.test.ts) samples positions against the actual rendered batches. It cannot rule out every wingtip contact.
- A passing pintail could be selected in place of the new arrival. The wider fishing viewpoint keeps the approach, entry and landing within the frame on both tested aspect ratios without granting a species priority.
- Turning at the trailhead could highlight two lookouts and leave a stale hint. The location could also be wrong in the journal. [Lookout regressions](../tests/e2e/lookouts.spec.ts) cover direction, the map, labels, persistence and the introduction with normal controls. The correction applies to new photos. Saved records are preserved.
- At the south edge of the grove, an arriving Asian Green Bee-eater was [hidden by a trunk](../evidence/bee-eater-before.png) at both screen sizes. The game correctly rejected the exposure. Moving one tree back from the sightline lets a patient visitor see the [empty twig](../evidence/bee-eater-empty.png) and the [same view with the bird](../evidence/bee-eater-after.png). The occlusion checks, route and camera aim are unchanged.

### Earlier regressions still covered

* A wide journal tile cropped the crown of a Watercock on a 390 × 844 display. Compare the [old preview](../evidence/rising-crop-before.png) and [current preview](../evidence/rising-crop.png). The [browser regression](../tests/e2e/thumbnail.spec.ts) measures the crop against known image landmarks in portrait, after rotation and [after reload](../evidence/rising-crop-landscape.png). The new card keeps the bird and the original JPEG. Older records continue to use their saved centre.

* Sampling rendered triangles under wading birds exposed a 16.24 mm vertical gap at a Painted Stork. After refining and joining local terrain patches, the maximum in the [bank sample](../tests/bank.test.ts) was 0.41 mm. The separate [wagtail run](../tests/grounding.test.ts) measured 0.104 mm. These compare feet datums with geometry and say nothing about real marsh elevations.
* Two whistling ducks overlapped by 0.252 m at tick 2328 and a turn reached 13.16 radians per second. [Raft checks](../tests/rafts.test.ts) now exercise clearances, heading and swimming speed.
* Raising binoculars in an empty-looking gap steered the player from 1.50 to 1.39 radians toward a concealed bittern. A second test exposed a turn from 1.46 to 1.57 toward a screened cormorant. The [headless checks](../tests/patience.test.ts) and [browser sequence](../tests/e2e/patience.spec.ts) preserve direction and focus while the birds are hidden. The camera can still find the returning bird.
* The shutter uses the actual depth buffer. Headless replay records the visible IDs and replays the attribution. It cannot independently test a GPU occluder. The browser checks include live depth and framing from the same trail as the player.
* Loading all studies in a single tab retained detailed geometry. In the [before](../evidence/rising-before-cache.json) and [after](../evidence/rising-after-cache.json) development runs, the last V8 array-buffer and external-string estimate fell from 207.0 MB to 122.2 MB. Eviction increased the cumulative encoded resource count from 76.7 MB to 105.3 MB over that exhaustive visit. These are Chrome counters after garbage collection, excluding GPU memory. [Returning to an old study](../tests/e2e/cache.spec.ts) exercises reloading an evicted model.

## Frame timing

[Chrome measurements](../evidence/rising-performance.json) on Apple M5 Pro with macOS, Chrome 159.0.8154.113 headless and WebGL 2 through ANGLE Metal. The desktop canvas was 1440 × 900 at DPR 1. Portrait 390 × 844 and landscape 844 × 390 used touch emulation and DPR 3. The Light preset capped their WebGL canvases at one render pixel per CSS pixel. Each of the 30 samples measures six seconds after a warmup. The browser received no CPU throttling.

Each cell gives **mean FPS / 95th percentile frame interval in milliseconds**. These are animation-frame intervals on this host, including game logic, UI and rendering. They measure browser cadence and do not establish a maximum GPU frame rate or performance on a handset.

| Scene | Desktop High | Portrait Light | Landscape Light |
| --- | ---: | ---: | ---: |
| Open water | 60.0 / 17.5 | 60.0 / 17.5 | 60.0 / 17.8 |
| Binoculars | 60.0 / 17.3 | 60.0 / 17.5 | 60.0 / 17.4 |
| Walking north | 60.0 / 17.1 | 60.0 / 17.5 | 60.0 / 17.4 |
| Western trees | 60.0 / 17.0 | 60.0 / 17.5 | 60.0 / 17.4 |
| Long Pool feeding | 60.0 / 17.0 | 60.0 / 17.4 | 60.0 / 17.1 |
| Long Pool in flight | 60.0 / 17.1 | 60.0 / 17.0 | 60.0 / 17.1 |
| Reed walk | 60.0 / 17.5 | 60.0 / 17.1 | 60.0 / 17.1 |
| Tree line | 60.0 / 17.5 | 60.0 / 17.0 | 60.0 / 17.4 |
| West pool takeoff | 60.0 / 17.8 | 60.0 / 17.3 | 60.0 / 17.1 |
| Kingfisher dive | 60.0 / 17.8 | 60.0 / 17.5 | 60.0 / 16.9 |

Across the 30 samples, 0 of 10,822 intervals exceeded 40 ms. Ready times for the three fresh pages were 817, 829, 827 ms respectively. Each crossing sample ended with the 11 ducks airborne. Each dive sample ended with a fish on the perch. Local loopback loading does not predict performance on a public network.

**Safari in iOS Simulator.** An isolated iPhone 17 Pro simulator on this Mac ran [the game](../evidence/kingfisher-safari.png) and a [controlled trial](../evidence/kingfisher-simulator.png). A 402 × 714 WebGL 2 canvas at DPR 3 measured 60.0 FPS on the branch, 60.1 during arrival, 60.0 during the plunge and 60.0 for the 11-duck flight. These are short 5–5.6 second samples. The trial reopened three photos including both fish catches and rotated the roller in flight. The [earlier Long Pool test](../evidence/rising-simulator-check.png) covered the stilt and harrier sequence. Neither simulator run measures sustained performance on an actual phone.

To repeat, serve a temporary copy of the production directory with [the Safari fixture](../scripts/safari-tree-line.html) beside index.html. Use a fresh, isolated simulator origin and open `/safari-tree-line.html?dev&hideDev&seed=2481&walk=trees`. The result appears after the reload. No fixture or test journal ships in the game.

## How to reproduce the checks

From the project root, start the [production preview](../README.md#run-locally). Use an installed Chrome and run the following in a second terminal. The player check also needs `npm start` on port 5173. Keep the other tabs quiet during frame timing.

```sh
shasum -a 256 -c evidence/first-light-tests.sha256
npm test
node scripts/qa.mjs release test
node scripts/test-report.mjs
npm run replay -- evidence/field-walk.json
npm run replay -- evidence/rising-production-trace.json
npm run replay -- evidence/rising-trace.json
npm run replay -- evidence/morning-trace.json
for f in evidence/tree-line-traces/*.json; do npm run replay -- "$f"; done
node scripts/western-walk.mjs
node scripts/foraging-report.mjs
node scripts/qa.mjs release habitats
node scripts/qa.mjs release habitats mobile
node scripts/qa.mjs release almanac release
node scripts/survey-report.mjs
node scripts/qa.mjs release bench check
node scripts/qa.mjs study-book
node scripts/qa.mjs watch
node scripts/qa.mjs package
```

The two habitat checks centre the shutter on individual birds from positions along the walkable trail. The independent collection check uses [saved angles](../tests/fixtures/winter-positions.json) and four [branch views](../tests/fixtures/branches-positions.json), enters each ID through the interface and checks the English, scientific and Tamil text, plumage controls, recording availability, chapters and reload. These are controlled views at seed 2481, tick 78. They establish a clear view for each species at this time. Finding all 40 in an ordinary five-minute walk would be unrealistic.

After refreshing the archive and performance data, run `node scripts/release-audit.mjs` to compare every ZIP member, check the reviewed audio and plate images and write the [release manifest](../evidence/rising-release.json).

Use a separate copy when reproducing the films. The commands write local files. Run `node scripts/qa.mjs release morning film` and then `node scripts/morning.mjs` for the long take. Use `node scripts/qa.mjs release encounters` for Tree line and `node scripts/qa.mjs release dive` for the short continuous observation. Repeat the player checks afterward. For a clean build use `sh scripts/rebuild-check.sh` with the [local sources](ASSETS.md#rebuild-inputs) and a populated npm cache.

## What still needs review

1. Measure sustained sessions on real iPhones and mid-range Android devices, including memory pressure, thermal throttling, touch precision, rotation, sound interruption and journal quota. Use the results to tune Light and set the supported device floor.
2. Ask a Chennai ornithologist and Tamil editor to check the 44 original studies, plumage, gait, names and timing of behaviour against local winter observations. The [recorded herons](research/herons-and-rails.md) include scarcer visitors. A midwinter Little Heron is an extrapolation. No exhaustive species census or expert sign-off is implied.
3. Review the [five species recordings](research/field-recordings.md) with an acoustic specialist. The stilt clip is from Pallikaranai in May. Its timing here does not prove an alarm response. Acquire additional consented field recordings where needed. The other 35 species have no assigned voice.
4. Verify trail access, planting and seasonal water levels with the local authority before using the sketch for any geographical claim. The [land-cover input](GEOGRAPHY.md) is dated 2021. The landscape and wildlife sequence are authored around that sample and the supplied photographs. No personal photos or real nesting locations are in the static package.
