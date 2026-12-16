# New Babylon · Living City

## living-valley-20261216 | Wildlife and atmosphere

date: 2026-12-16
type: report
release: living-valley-20261216
commit: fff8e56ae03c0edf1fbfd88b8fea869d5978e365
groups: people; performance
source: GAME_DESIGN.md

### Watch the valley

[Watch nine WebGL views](../../docs/playtest/2026-12-16/valley.mp4) or [compare the screenshots](../../docs/playtest/2026-12-16/valley.jpg). The silent 27-second reel has Russian subtitles and a lightning flash at 0:18.

Rooftop birds hop and take flight. Butterflies visit cultivated plots in dry daylight. Fish jump and disturb the water away from bridges. Breezes move palms, wind lifts dust, rain marks the river, and mist gathers above it at dawn. The sunset preset now shows the sun before it sets. Fishing-yard lamps and nearby homes cast broken reflections on the channel. The shader approximates up to four lights. Reduced motion suppresses lightning and the new airborne activity.

[UNESCO's account of the Ahwar](https://whc.unesco.org/en/list/1481/) provides context for the wetland setting around southern Mesopotamian cities. Behaviour, density and timing are artistic choices. The two near-view geometry batches stop drawing at overview scale. Wildlife has no effect on food, jobs or save data.

### Matched street view

Run `STREET_VIEW=1 node scripts/abundance-webgl.mjs docs/playtest/2026-12-13/courtyards/progress.json 120` in Chrome on macOS. One 50-second pass per revision used the same camera at 35,59 with a 1440 × 623 WebGL buffer on Apple M5.

| Run | Rendered FPS | Effective speed | Population | New deaths |
| --- | ---: | ---: | ---: | ---: |
| [Before](../../docs/playtest/2026-12-16/ambient-before.json) | 35.70 | 4.00× | 1,006 | 0 |
| [After](../../docs/playtest/2026-12-16/ambient-after.json) | 34.32 | 4.00× | 1,006 | 0 |

Both saves round-tripped without worker fallback or conflict. The [separate camera tour](../../docs/playtest/2026-12-16/valley-capture.json) averaged 28.53 FPS with live video encoding, screenshots, camera changes and concurrent tests. It used lighting presets and visual weather overrides on a copy of the rainy city. Simulation weather stayed unchanged. 325 targeted tests passed, including a lamp uniform check against the shipping Babylon runtime.
