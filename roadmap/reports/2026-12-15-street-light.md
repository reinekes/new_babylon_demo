# New Babylon · Street lighting

## street-light-20261215 | Neighborhood detail at 4×

date: 2026-12-15
type: report
release: street-light-20261215
commit: 9fbe2cd24f92a49d8009c719d679a6de80471d56
groups: performance; reliability
source: GAME_DESIGN.md

### Visual changes

Compare the [previous view](../../docs/playtest/2026-12-15/streetBefore.png) and [new view](../../docs/playtest/2026-12-15/streetAfter.png) of home 35,59. Cooler sky fill opens up shadowed walls while warm reflected light keeps the ground visible. Large settlements spread their existing plant allowance across neighborhoods. The [wheel trace](../../docs/playtest/2026-12-15/streetWheel.json) records the camera radius easing from 23 to 22.45. No building models, save data or production rules changed.

### Street replay

The same 1,006 residents ran in Chrome WebGL on Apple M5 at 4×. The camera faced home 35,59 with radius 23 and beta 1.15. FPS counts scene draws per elapsed second. Simulation speed uses 0.6 as the 1× rate.

| Run | Drawing buffer | Simulation seconds | Render FPS | Effective speed |
| --- | --- | --- | --- | --- |
| [Before](../../docs/playtest/2026-12-15/streetBefore.json) | 1440 × 663 | 60 | 26.00 | 3.91× |
| [After](../../docs/playtest/2026-12-15/streetAfter.json) | 1440 × 663 | 60 | 27.02 | 3.92× |
| [Extended](../../docs/playtest/2026-12-15/streetFinal.json) | 1440 × 623 | 120 | 35.35 | 4.00× |

The extended run used a smaller drawing buffer. Stable 30 FPS across street views remains open. All three samples passed reload with no missed dinners or worker conflicts. An experimental longer update interval was discarded because it barely changed full scene update counts.

Repeat the extended run with `STREET_VIEW=1 node scripts/abundance-webgl.mjs docs/playtest/2026-12-13/courtyards/progress.json 120`.
