# iPhone Safari image quality

On the iPhone 13 Pro simulator in portrait, Safari gave the game a 390 × 699 CSS viewport. The old Light default allocated a 390 × 699 WebGL canvas. The browser scaled it to 1170 × 2097 screen pixels while drawing the controls at full display density. This reproduced the soft birds, paving and reeds. Subpixel power lines also broke into dashes.

## Results at that viewport

| Surface | Earlier | Updated |
| --- | --- | --- |
| Scene and binoculars | 390 × 699 | 1170 × 2097 at full Automatic |
| Saved exposure | 390 × 699 | 1170 × 2097 at full Automatic |
| Rotatable pelican | 690 × 386 | 1035 × 579 |

The comparison used the same seed, scene tick, camera, subject, focus and zoom. The local playtest folder contains [ten interactive comparisons](http://127.0.0.1:5173/evidence/iphone-safari/index.html). They also open directly from `evidence/iphone-safari/index.html` when the local media are present. No personal screenshots are bundled.

## Simulator measurements

Safari in iOS 26.4 Simulator ran three trials using the iPhone 13 Pro profile. Each sample followed 45 warm-up frames and covered at least 4.3 seconds with the simulation ticking. The scene remained 1170 × 2097 throughout. The figures measure animation-frame cadence on the host Mac. Physical iPhone performance, battery drain and thermal throttling are unmeasured.

| View | Trial 1, fps | Trial 2, fps | Trial 3, fps |
| --- | ---: | ---: | ---: |
| Shallows | 60.00 | 60.00 | 60.01 |
| Walking | 60.00 | 60.01 | 60.00 |
| Long Pool | 60.00 | 59.99 | 59.99 |
| Flooded grove at 3.6× | 59.99 | 59.98 | 60.01 |
| Binoculars at 12× | 60.01 | 60.00 | 60.00 |

The 15 samples contained 3,876 frame intervals. None exceeded 40 ms. In a separate browser test with deliberately delayed callbacks, Automatic reduced the canvas to 780 × 1398. The manual Balanced setting held its size across the same delay. The delay tests exercise the control logic and are excluded from the table.

## Regression results

The initial phone tests reproduced the 390 × 699 canvas and Light default. The narrow desktop and Android Chrome controls already passed. On the updated production build, all 118 Node tests and 57 Playwright tests passed without skips. The 17 original verification files retained their recorded checksums. Vite still warns about the size of the main JavaScript bundle.

For desktop comparison, each build used the same seed and frozen views at the shallows, Long Pool and the binoculars. The checks covered Chrome and WebKit at 1440 × 900 with display density 1, 1280 × 800 at 2, Balanced at 1192 × 747 at 2 and Light at 1024 × 768 at 1. All 24 pairs had identical rendered RGB pixels. The Safari simulator also reopened a saved 1170 × 2097 JPEG and switched the Little Egret study into flight.

## How it works

- The [display policy](../src/render/resolution.ts) requires an iPhone Safari user agent, a coarse pointer and at least 2× density. A narrow window alone cannot enable it. An existing manual preset takes precedence.
- Automatic starts at up to 3× and three million scene pixels. It uses the existing Light budgets for plants, shadows, model retention and reflections. It spends the extra pixels on a single sample per output pixel. Two consecutive one-second windows below 27 fps lower the scale by one step. Steps are 3×, 2×, 1.5× and 1×, up to the display density. Recovery requires 15 consecutive windows over 50 fps. Steady 30 fps needs no adjustment.
- Manual Light, Balanced and High are capped at 1×, 2× and 3× respectively. Only Automatic reacts to frame times. The gear shows the canvas dimensions when settings opened and the most recent complete frame-rate sample during play. Measurements stay in memory on the device.
- The [line shader](../src/render/shaders/cables.glsl) computes how much of a pixel the wire covers. It preserves the existing tower locations, cable curves, focus channel and shutter mask. Other browsers retain their existing tower geometry and render presets.
- New iPhone photographs retain up to 2160 pixels on the long side, bounded by the rendered scene. Existing photos stay unchanged. The guide uses up to 3× display density with a separate 900,000-pixel budget.

## Reproduce the checks

Run `npm test`, `npm run build` and `shasum -a 256 -c evidence/first-light-tests.sha256`. With `npm run preview -- --port 4173 --strictPort` running, use `GAME_URL=http://127.0.0.1:4173/ npm run test:e2e`. The [browser checks](../tests/e2e/iphone.spec.ts) include a delayed-frame test for automatic fallback, exposure size after reload, orientation changes, persistent quality, touch Chrome and a narrow desktop. The [timing tests](../tests/resolution.test.ts) exercise individual frame intervals independently.

To check Safari with a fresh simulator profile, run `npm start` and open [the Safari fixture](http://127.0.0.1:5173/scripts/safari-check.html?dev=1&hideDev&seed=2481) on that simulator. It saves an egret, reloads, opens the journal and checks its study. It writes to the test profile, so keep it separate from a personal journal.

For a physical check, double-click [Preview on iPhone.command](../Preview%20on%20iPhone.command) on a Mac after building. Use trusted Wi-Fi shared with the phone. Scan the local QR, walk along the rail, try 3.6× and 12× on a pelican, then open the gear to see the last field sample. Repeat with Low Power Mode enabled. Save a photo, reload, and reopen it from the journal before stopping the preview. The local address is temporary. The GitHub Pages journal stays separate.
