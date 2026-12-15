# New Babylon · City overview

## city-pulse-20261215 | Reading the city and measuring speed

date: 2026-12-15
type: report
release: city-pulse-20261215
commit: c0baa0b774d623d1cbbb902d2738118ca795ea6f
groups: performance; economy; reliability
source: GAME_DESIGN.md

### Released changes

The [map](../../docs/playtest/2026-12-15/hudru.png) labels frequently used supplies. All opens the complete ledger. Dinner shows households with food ready and opens supply management. Thirst counts residents at 30 or above, highlights severe thirst at 90 and opens the water tab for the most affected resident's home. [Building search](../../docs/playtest/2026-12-15/hudru-action.png) filters the existing choices across categories. Escape first clears the query. The [390 px overview](../../docs/playtest/2026-12-15/hudphone4.png) leads to the [household action](../../docs/playtest/2026-12-15/hudphone4-action.png) with the organizer's name and placement button visible. The interface uses modern navigation conventions. [Met grain accounts](https://resources.metmuseum.org/resources/metpublications/pdf/Cuneiform_Texts_in_The_Metropolitan_Museum_of_Art_Volume_I_Tablets_Cones_and_Bricks_of_the_Third_.pdf#page=201) document stock administration.

### Speed correction

Earlier Abundance reports called simulation seconds per real second the effective speed. Divide those ratios by 0.6, the normal clock rate from calendar.js. For example, 2.39 simulation seconds per second means about 3.98×. Earlier browser FPS figures counted animation callbacks, some of which did not draw. The new probe reports callback rate separately and counts scene render calls per wall second. These are submitted frames. CPU method timings overlap and should never be summed or interpreted as FPS.

### Courtyards at 4×

Run `node scripts/abundance-webgl.mjs SAVE 720` on the 1,006-person Courtyards save. The instrumented browser used Chrome WebGL 2 on Apple M5. For the narrow test, emulate 390 × 844 and click the thirst shortcut before starting the timer. The camera remains focused on that home after the field inspection.

| View | Simulation seconds | Render FPS | Clock speed |
|---|---:|---:|---:|
| [Earlier overview](../../docs/playtest/2026-12-15/hudbase.json) | 120 | 34.20 | 4.00× |
| [Russian build search](../../docs/playtest/2026-12-15/hudru.json) | 120 | 35.87 | 4.00× |
| [Updated overview](../../docs/playtest/2026-12-15/hudfinal.json) | 720 | 40.19 | 3.95× |
| [Narrow household view](../../docs/playtest/2026-12-15/hudphone4.json) | 60 | 19.86 | 3.96× |

The overview submitted 12,206 frames over 303.72 seconds at 1440 × 663 drawing resolution. Population reached 1,011 with no starvation deaths or sampled missed meals. Reload passed. No worker conflicts or fallbacks occurred. Only the final resource label width changed after the year run. The runs differ in duration and camera context. They cannot establish a percentage performance gain or a sustained frame-rate floor. Profile close-up actor updates and repeated camera moves next.
