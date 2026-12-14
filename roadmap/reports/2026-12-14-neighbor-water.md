# Abundance · Neighbor water aid

## neighbor-water-20261214 | Courtyards household supply

date: 2026-12-14
type: report
release: neighbor-water-20261214
commit: 32ad29582ca7951347a7be953c26fef4754a864d
groups: economy; people; reliability
source: GAME_DESIGN.md

### Released changes

On the one-day calendar, open a completed waterpoint to enable citywide aid. It starts off. After ordinary daytime dispatch, an empty residence with thirst at least 30 and no incoming delivery can request a neighbor. The helper must be available at home, healthy enough, free of cargo and fixed posts, and have 1.5 days of household water. Within six tiles and seven road points, the shortest estimated bank round trip plus delivery wins. The helper collects river water and carries it to the recipient. Existing trips continue when disabled. Production, carrying capacity, movement and work multipliers retain their normal rules.

The [Gudea cylinders](https://etcsl.orinst.ox.ac.uk/section2/tr217.htm) describe temple water service. They do not establish this household aid system or its numerical thresholds.

### Two years from 1,006 residents

Run `LOCAL_YARDS=2 YARDS=6 WATER_AID=1 node scripts/abundance-check.mjs SAVE 6000 NEW_DETAIL.json` with 0, 3 or 6 yards and aid off or on. The source save SHA-256 is `1c53c7c9a8a6e03b2975c32c33e009a3ea4b4c2d4392119c59e2148b64ddbe65`. The six-yard release replay reproduced both experimental logs byte for byte. Zero and three yards use experimental runs of the same dispatch rule and earlier matched controls.

| Yards | Severe thirst off | Severe thirst on | City grain off → on |
|---|---:|---:|---:|
| 0 | [7,790](../../docs/playtest/2026-12-14/yard-a0.ndjson) | [11,824](../../docs/playtest/2026-12-14/neighbor-water-help0.ndjson) | 13,008 → 13,068 |
| 3 | [13,173](../../docs/playtest/2026-12-14/yard-walk-limit3yard2.ndjson) | [17,086](../../docs/playtest/2026-12-14/neighbor-water-help3.ndjson) | 13,421 → 13,409 |
| 6 | [17,921](../../docs/playtest/2026-12-14/neighbor-water-base.ndjson) | [9,072](../../docs/playtest/2026-12-14/neighbor-water-release.ndjson) | 13,321 → 13,451 |

Each observation counts a resident at thirst ≥90 for one step. With six yards the first year worsened from 7,797 to 8,227 and the second improved from 10,124 to 845. No starvation deaths occurred. The [baseline](../../docs/playtest/2026-12-14/neighbor-water-base.json) recorded 6,324 severe observations at 27,50 in year two, including 4,593 during nonstation delivery. The [aid trial](../../docs/playtest/2026-12-14/neighbor-water-release.json) still shows waits at 35,61 in year one. Delivery counts combine all nonstation trips under the family label. Adult phase counters overlap with shortage observations. Outcomes depend on subsequent work assignments. One city cannot establish a universal benefit.

### WebGL at 4×

Run `WATER_AID=1 node scripts/abundance-webgl.mjs SAVE 720`. For six yards add TEST_YARD_HIRE=1 and set YARD_ORDERS to the first line of the six-yard release log. Both runs enabled aid through the panel, used Apple M5 at 1440 × 623, retained the switch across reload and had zero worker conflicts, fallbacks and starvation deaths.

| Staffing | Final population | FPS | Effective speed | Peak missed meals sampled |
|---|---:|---:|---:|---:|
| [Original](../../docs/playtest/2026-12-14/neighbor-original-gl.json) | 1,012 | 34.62 | 2.36× | 0 |
| [Six yards](../../docs/playtest/2026-12-14/neighbor-water-gl.json) | 1,009 | 32.53 | 2.35× | 2 |

FPS uses browser frames divided by wall time. Meal sampling every 20 frames can miss short interruptions. Proposed next test: compare work lost to neighbor trips and distant household deliveries across independent seeds.
