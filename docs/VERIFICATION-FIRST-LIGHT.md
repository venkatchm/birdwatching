> Archive of the original three-bird release. See [The Rising](VERIFICATION.md) for the current build.

The MP4 and game ZIP names below refer to local playtest exports. The [public game](https://venkatchm.github.io/birdwatching/) runs directly in a browser.

# Verifying First Light

This report follows the [acceptance criteria](PLAN.md) established before implementation. All runs use local files. The [production preview](http://127.0.0.1:4173/) is private to the machine running Vite. The [README](../README.md) covers startup and controls.

## Results on 25 December 2026

| Check | Result |
| --- | --- |
| Build | TypeScript strict checks and Vite 7.3.8 production build passed. Vite flags the single large engine and application chunk at 1,051 kB minified, 269 kB gzip. |
| [Simulation, anatomy, mesh and data tests](../evidence/node-tests.txt) | 34 passed, zero skipped. All six GLBs validate, including the reduced versions. |
| [Playwright 1.58.2 in production Chrome](../evidence/browser-tests.json) | 21 passed on the first attempt in the final run, with no skips or retries. |
| [Recorded browser test](../evidence/production-trace.json) | All 45 events matched over 427 ticks. Three species were identified with standard game controls. |
| [Five-minute visit](../evidence/recording-trace.json) | All 442 events matched over 3,941 ticks. The observer triggered no bird alerts. The egret caught a fish at tick 108 and was photographed at tick 126. |
| Static game archive (`first-light-web.zip`) | Checked the ZIP, extracted into an empty directory and ran an independent Python static server bound to loopback. Chrome loaded 27 local resources including all six compressed GLBs, saved the egret and reopened the sighting after a reload. |
| Clean build | In a separate temporary directory, installed dependencies from the lockfile with the local npm cache, ran the production build and 34 tests, and compared every output file with the running preview. The releases were byte-identical. Regenerating all GLBs, surface maps, edited audio and the WorldCover crop from the documented source inputs also reproduced the distributed files byte for byte. |

## A second walk with the developer controls off

In a fresh 1024 × 680 Chrome window I chose clicks, drags and keys from the visible scene. I tried the wrong ID on the first bird and checked that the [field clue](../evidence/field-hint.png) preserved my photograph. I saved the egret, rotated its flight pose, took a [9× photograph of the cormorant](../evidence/cormorant.png), followed the trail sketch and found the white wagtail at 12×. The [reloaded journal](../evidence/journal-reloaded.png) retained all three pictures. This was a separate functional check with pauses between inputs.

The optional `node scripts/qa.mjs release interactive` command opens a clean, headless Playwright session on the ordinary game URL. It writes numbered screenshots under `.work/field-session/`. Enter `key b,wait 1000` to raise the glass and inspect the view, then `key Space,wait 300` to review a photograph. It accepts `click x y`, `drag x y X Y`, `wheel delta`, `hold w milliseconds`, `reload` and `quit`. It has no access to the encounter lab or subject positions.

## Rendering measurements

The [raw frame measurements](../evidence/performance.json) come from headless Chrome 159.0.8154.113 on an Apple M5 Pro, arm64 macOS, WebGL 2 through ANGLE Metal. No CPU throttling. Each cell is average frames per second and the 95th percentile interval in milliseconds. The phone profiles use touch and DPR 3 emulation on this Mac. Light caps the canvas at one rendered pixel per CSS pixel here.

| Viewport and canvas | Quality | Open water | Binoculars | Walk north | Face the grove |
| --- | --- | --- | --- | --- | --- |
| Desktop 1440 × 900 | High | 60.0 / 17.6 | 60.0 / 17.4 | 60.0 / 17.6 | 60.0 / 17.4 |
| Portrait 390 × 844 | Light | 60.0 / 17.5 | 60.0 / 17.3 | 60.0 / 17.4 | 60.0 / 17.2 |
| Landscape 844 × 390 | Light | 60.0 / 17.6 | 60.0 / 17.5 | 60.0 / 17.5 | 60.0 / 17.4 |

The [benchmark](../scripts/benchmark.mjs) gives each scene 1.6 seconds to settle, then times six seconds of animation callbacks while checking for active simulation ticks. The results describe browser frame cadence. They do not measure GPU execution time or available headroom. No sampled interval exceeded 40 ms. Local readiness took 593–615 ms with 8.85 MB of encoded resource bodies reported at that point. Audio loads on a user gesture. Real network conditions, sustained thermal performance and a physical mobile frame rate have yet to be measured.

### Safari on the iPhone simulator

An isolated iPhone 17 Pro simulator running iOS 26.4 opened the production [field](../evidence/safari.png) and [binoculars](../evidence/safari-binoculars.png) in Safari. The binocular screenshot pauses the default visit at tick 126. A [development fixture](../scripts/safari-check.html) ran the same game with a fresh seed on a 402 × 714 canvas at DPR 3. It measured 300 frames over 5,000 ms outdoors and 301 over 5,016 ms through the glass, both 60.0 FPS on the Mac. The [result](../evidence/safari-check.png) confirms a saved egret ID, a decoded image on reload and the reopened study. The fixture invokes DOM clicks. Chrome's touch input tests cover stick movement, drag, pinch and rotation of the viewport.

To repeat the Safari fixture, run `npm start` and open `http://127.0.0.1:5173/scripts/safari-check.html?dev=1&hideDev&seed=47` in Safari in an isolated iOS simulator. Use a new seed for any further run in the same profile so a duplicate sighting does not supersede the expected save. The fixture is excluded from the production bundle. A physical phone is still needed to verify the 30 FPS goal and live multi-touch behaviour.

## Repeating the checks

Run `npm ci` once, then `npm run build` and `npm run preview -- --port 4173 --strictPort`. Leave the preview running. In a second terminal use the commands below. The Playwright suite uses an installed Google Chrome. Its profiles are disposable and separate from a personal game journal.

```sh
npm test
node scripts/qa.mjs release test
node scripts/test-report.mjs
npm run replay -- evidence/field-walk.json
npm run replay -- evidence/production-trace.json
npm run replay -- evidence/recording-trace.json
node scripts/qa.mjs release bench
node scripts/qa.mjs package
```

The benchmark saves a fresh local result under `.work`. Pass `evidence` after `bench` only to update the release report. The optional package check uses macOS zip, unzip, Python 3 and Chrome. It writes the portable archive after passing.

The first simulation trace is an immutable reference captured early in development. It fixes seed 2481, three exposures, the final trail position and all 45 events over 427 ticks. [The reference test](../tests/reference.test.ts) reads this file and never rewrites it. The other two traces hold a live, time-dependent test walk and the recorded five-minute visit. Replays compare every event. Playwright also compares its complete final simulation snapshot against a renderer-free replay. The trace carries exposure visibility IDs. A separate pass with actual geometry verifies these IDs. Notes, ID guesses, saved photographs and personal browser data are outside the trace.

## Acceptance evidence

| Gate | What was checked | Evidence |
| --- | --- | --- |
| A · Place | The game starts at walking height without species labels. Movement follows dry ground. The actual satellite crop, attribution, photo references and invented features are distinguished. | [Arrival](../evidence/marsh.png) · [Terrain](GEOGRAPHY.md) · [Sources](ASSETS.md) · [Boundaries](../tests/boundaries.test.ts) |
| B · Simulation | Start, pause, step, change time, weather and position, stage an encounter and export actions. Pure simulation repeats the live trace. | [Developer and input tests](../tests/e2e/controls.spec.ts) · [Fixed reference](../evidence/field-walk.json) · [Unstaged route](../tests/e2e/walk.spec.ts) |
| C · Visibility | Screened, out-of-frame, misfocused and submerged birds receive no credit. Nearest and visible subjects are tested separately from the ID choices. | [Projection](../tests/observations.test.ts) · [Actual depth pass](../tests/e2e/visibility.spec.ts) · [Dive](../tests/e2e/fieldwork.spec.ts) |
| D · Identification | A wrong choice gives a clue. An unknown image keeps its evidence across a reload. Duplicate confirmations, including simultaneous tabs, yield one record. A new visit may add another. | [Journal](../tests/e2e/journal.spec.ts) · [Storage and export](../tests/e2e/storage.spec.ts) · [Two tabs and new morning](../tests/e2e/fieldwork.spec.ts) |
| E · Persistence and guide | Close Chrome entirely, relaunch with the same isolated profile, compare the original image, note, ID, preferences and unlock. Check three language fields, guide sections, rotating geometry and multiple poses. | [Restart](../tests/e2e/journal.spec.ts) · [Study](../evidence/inspector.png) · [Saved note](../evidence/notes.png) · [Guide](../evidence/guide.png) |
| F · Devices | Keyboard, mouse, touch, simultaneous pinch contacts, manual focus, orientation change and quality. Safari Simulator checks the shutter, ID, storage and 3D study. Physical device performance remains open. | [Controls](../tests/e2e/controls.spec.ts) · [Safari](../evidence/safari.png) · [Machine measurements](../evidence/performance.json) |
| G · Handoff | Type check, Vite production build, field walk with all three species, browser measurements, screenshots and local recording. | Video (`first-light.mp4`) · [Journal](../evidence/journal.png) · [Recording trace](../evidence/recording-trace.json) |

## The recording

One-minute highlights (`highlights.mp4`) use 12 real-time excerpts from the same walk. [The cut list](../scripts/highlights.mjs) follows the recorded scene times. Both videos were decoded from start to finish, with image and sound checked at the main transitions.

| Time in the full recording | Field activity |
| --- | --- |
| 0:00 | Arrival, first strike and study of the egret |
| 0:49 | Photograph and rotate the cormorant, compare drying and flight poses |
| 1:24 | Watch a swimmer and follow a departure from the branch |
| 1:46 | Read the trail sketch, then walk north |
| 2:28 | Save the wagtail as unidentified, revisit the image and confirm it |
| 3:14 | Review three sightings, save a field note and consult the guide |
| 3:48 | Continue around the bend, pan across the channel and return to the shallows |

The walk (`first-light.mp4`) comes from Chrome's composited frames at 1440 × 900. [Playwright](../scripts/film.mjs) uses ordinary keyboard, click, wheel and drag input. It reads subject positions and tick numbers to time the framing. It never stages an encounter, edits a sighting, sets the camera position or advances time. The trail sketch includes the same return to the trailhead available to any player. The field pauses while reading, so elapsed game time is shorter than the recording.

[The recorder](../scripts/recorder.mjs) samples the real frame timestamps into 30 fps H.264 and mixes the game's own audio as AAC with 6 dB gain. Silence until the first input is intentional. There is no microphone or desktop capture. The [timeline](../evidence/timeline.json) gives scene times, simulation ticks and frame counts. For an isolated short run, use `node scripts/qa.mjs release film sample`. A full `node scripts/qa.mjs release film walk` takes five minutes and **replaces the current film and its screenshots**. Back those up first. Neither command writes the reference fixture.

## Problems reproduced during the build

- Changing the live bird or reopening the inspector could dispose shared geometry. Switching to a detailed bird could leave only the reduced index range visible. Repeated staging, inspector rotation and index-count assertions cover both failures.
- An edge subject fell outside a centred review crop. Closing an enlarged image could also dismiss its review. Browser tests now exercise the subject position and each individual Escape press.
- Cross-engine trigonometry differed in the last digits of some snapshot values. Public measurement values use eight decimals. Physics, action inputs and ordered event comparisons retain their full precision. The browser test still checks the entire exported snapshot.
- Triangle sampling under the feeding wagtail first found a 5.59 mm height difference. Local terrain refinement reduced the largest observed difference to 0.104 mm across four seeded five-minute simulations. [Grounding tests](../tests/grounding.test.ts) also check the mesh for open edges and reject palm trunks inside the walkable strip.
- Approaching slowly and retreating from a warning needed separate checks. [Habitat tests](../tests/habitat.test.ts) cover both and keep very close approaches disturbing even at low speed.
- A second visit could bring a distant swimmer into the binoculars when the foreground wader dominated the view. This happened on 254 of the first 900 seeds at aspect 1.6. Ranking the distance to centre relative to the apparent size of the bird resolved it. [Framing tests](../tests/framing.test.ts) cover 7,200 starts across eight aspect ratios and preserve deliberate aim at the swimmer. This adjustment followed the video capture. Replaying the recording on the revised build preserves all 442 events.
- A rehearsal timed out as the recorder typed a long note. The typing budget now includes the intended per-character delay. An exact input-value check and the journal's save acknowledgement guard the result.

## Before expanding the world

1. Test on physical iPhones and mid-range Android phones. Keep the field moving for a sustained session and check thermal throttling, touch response, audio unlock, interruptions, memory pressure, storage limits and landscape safe areas. Use those results to set the Light preset and the supported device floor.
2. Ask a Chennai ornithologist and a Tamil editor to check names, the winter plumages, the habitual poses and alarm behaviour. The species are original animated studies based on published evidence. No local expert has signed them off. Full gait and flight use a shader and are not baked into the Blender shape keys.
3. Confirm public access, habitat boundaries and seasonal water levels with the wetland authority before claiming a precise route. The land-cover data dates to 2021. The trail, viewing distances and three encounters are designed to teach observation. The white wagtail is intentionally easier to find here than its local scarcity suggests.
4. Obtain appropriate permissions before recording site-specific dawn ambience or acquiring new reference photography. Current recordings are licensed environmental sound from other places. Continue avoiding baiting, playback of target calls and disclosure of vulnerable real locations.
