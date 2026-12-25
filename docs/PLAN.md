# Delivery plan and acceptance criteria

The original acceptance gates below remain in force. The [expansion plan](THE-RISING.md) adds six sets of checks. See [current results](VERIFICATION.md).

1. Establish references, licence record, physical units, player route and independent acceptance scenarios.
2. Build the renderer-free clock, encounters, locomotion, line of sight, trace/replay and identification rules. Verify against known inputs.
3. Author original species meshes and animation, build the landscape, check silhouettes, reflections and grounding. Keep asset sources reproducible.
4. Connect field controls, binoculars, photography, review, journal and the rotating guide. Keep all three species discoverable during ordinary play.
5. Exercise a normal walk and controlled cases in Playwright. Reproduce bugs before fixing. Measure browser performance and inspect layout at phone and desktop sizes.
6. Run a production preview, play, record, capture evidence and document remaining art, science and device risks. Keep the build local.

## Acceptance gates

| ID | Evidence required |
| --- | --- |
| A | A fresh start enters the marsh without a quiz or name tag. Land cover, reference rights, artistic additions and model status are documented. Walkable ground is bounded away from sensitive habitat. |
| B | A fixed seed and tick-ordered actions reproduce positions and events without rendering. Pausing and stepping work. Developers can place an encounter, change weather, time and viewpoint and export traces. |
| C | A clear bird is photographable. A bird behind a solid obstacle, behind the viewer, submerged or outside the frame earns no credit. A foreground subject wins over one hidden behind it. |
| D | Each species is attributable from its own encounter. Wrong and unknown IDs never unlock the wrong species. An uncertain photograph can later be confirmed. Repeated confirmation of the same encounter cannot create two records. |
| E | A saved image, ID and guide unlock survive a fresh page. All three studies rotate and contain English, Tamil, scientific name, field marks, habitat, diet and local seasonality. |
| F | Keyboard, mouse and touch can walk, look, use optics, capture and review. Quality can change. Verify both narrow and wide layouts. Collect FPS by machine, browser, resolution and quality. A physical mobile target of 30 FPS remains unverified until measured on hardware. |
| G | Release build, automated tests, playable URL, real gameplay video, journal and inspector images, limitations and next steps are handed over. Never publish or send project data to paid services. |

These gates are the baseline. Add regression scenarios without dropping or relaxing earlier checks. Keep test assertions separate from implementation.
