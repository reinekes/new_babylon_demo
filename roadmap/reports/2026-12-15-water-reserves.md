# Abundance · Waterpoint reserves

## reserve-water-20261214 | Courtyards storage trials

date: 2026-12-15
type: report
release: reserve-water-20261214
commit: 0232cb4ed93d41510d65beb9abe2815663a9edc9
groups: economy; people; reliability
source: GAME_DESIGN.md

### Released changes

Select Store water at any finished waterpoint on the one-day calendar. The switch is citywide and off by default. After ordinary orders an idle carrier can fetch up to 12 units for an empty station. A second carrier cannot reserve the same refill. The bank trip uses normal work rate, tool wear and movement. Stock appears on return. The next delivery draws from that stock. Disabling refills preserves current trips and stored water. A Depths miracle cannot overwrite a pending refill.

The [Met collection study](https://resources.metmuseum.org/resources/metpublications/pdf/Ancient_Art_in_Miniature_Ancient_Near_Eastern_Seals_from_the_Collection_of_Martin_and_Sarah_Cherkask.pdf#page=13) documents storage jars. District scheduling and capacity are gameplay assumptions.

### Two years from 1,006 residents

Run `FILL_WATER=1 LOCAL_YARDS=2 YARDS=3 node scripts/abundance-check.mjs SAVE 6000` with 0, 3 or 6 yards. Neighbor aid was off. Compare earlier matched controls on the same Courtyards save. Severe thirst counts resident-steps at 90 or higher. Grain is cumulative threshing minus the starting counter. All six simulations recorded zero starvation deaths.

| Yards | Severe thirst off → on | Grain off → on | Reserve draw observed |
|---|---:|---:|---:|
| 0 | [7,790](../../docs/playtest/2026-12-14/yard-a0.ndjson) → [8,521](../../docs/playtest/2026-12-14/jar-0.ndjson) | 13,008 → 13,109 | 665 |
| 3 | [13,173](../../docs/playtest/2026-12-14/yard-walk-limit3yard2.ndjson) → [10,993](../../docs/playtest/2026-12-14/jar-3.ndjson) | 13,421 → 13,435 | 721 |
| 6 | [17,921](../../docs/playtest/2026-12-14/neighbor-water-base.ndjson) → [12,218](../../docs/playtest/2026-12-14/jar-6.ndjson) | 13,321 → 12,712 | 855 |

Three yards had the smallest grain change. With six, stored food fell from 3,657 to 2,975. Without yards, severe thirst rose 9.4%. Reserve draw uses net stock changes per intake per sample and may miss simultaneous flows. A reload with carrier 1208 carrying water to 26,44 reproduced 50 subsequent steps byte for byte.

### WebGL at 4×

Run `FILL_WATER=1 node scripts/abundance-webgl.mjs SAVE 720`. For three yards add TEST_YARD_HIRE=1 and set YARD_ORDERS to the first line of jar-3.ndjson. Use FILL_WATER=0 for the control. Chrome on Apple M5 rendered 1440 × 623. All three runs passed reload with zero starvation deaths, sampled missed meals, worker conflicts or fallbacks.

| Staffing | Reserve | Final population | FPS | Effective speed |
|---|---|---:|---:|---:|
| [Original](../../docs/playtest/2026-12-14/jar-original-gl.json) | On | 1,010 | 18.11 | 2.09× |
| [Three yards](../../docs/playtest/2026-12-14/jar-three-gl.json) | On | 1,005 | 16.87 | 2.04× |
| [Three yards](../../docs/playtest/2026-12-14/jar-control-gl.json) | Off | 1,012 | 22.68 | 2.32× |

Two further enabled repeats timed out. The data do not isolate the cause of the frame-rate gap. The next check should measure rendering and simulation costs separately under stable conditions.
