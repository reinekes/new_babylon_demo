# Abundance · Water before field work

## harvest-water-20261214 | Courtyards household dispatch

date: 2026-12-14
type: report
release: harvest-water-20261214
commit: e44e16965d98aa77eb9ae5d2b2c8924f9e39e9e1
groups: economy; people; reliability
source: GAME_DESIGN.md

### Released rule

From 05:00 to 09:00 on the one-day calendar, a household with a worker assigned to standing grain offers the water trip to another eligible adult at home first. The regular dispatch still handles lone reapers. Emergency trips and first project deliveries take precedence. Existing route, vessel, capacity and reservation checks apply. The change adds no stock, workers or production bonuses.

### Choosing the window

All trials used the same [Courtyards save](2026-12-14-abundance-supply.md) at 1,006 residents with no additional player orders or grants. Run `node scripts/abundance-check.mjs <save.json> 6000` for two years at 4×. The [control](../../docs/playtest/2026-12-14/final.ndjson) was reproduced byte for byte through step 750 on 2f17c991. The forecast release used the same yield and cutting formulas.

[Offering the early trip to any adult](../../docs/playtest/2026-12-14/harvest-water-family.ndjson) at 03:00 raised first-harvest losses from 840 to 876. Restricting the first offer to other adults gave better results. The [03:00 trial](../../docs/playtest/2026-12-14/harvest-water-03.ndjson) used a two-hour window before ordinary dispatch. The [released version](../../docs/playtest/2026-12-14/harvest-water.ndjson) uses the normal morning departure period.

| Measure | Control | 03:00 | 05:00 |
| --- | ---: | ---: | ---: |
| Standing losses in first harvest | 840 | 536 | 530 |
| Standing losses in two years | 919 | 593 | 595 |
| Severe thirst observations in year one | 9,370 | 8,017 | 13,166 |
| Severe thirst observations in two years | 30,265 | 30,291 | 28,060 |
| Peak residents with missed meals | 6 | 0 | 0 |
| Final food stock | 3,157 | 2,977 | 3,102 |
| Final population | 1,011 | 1,013 | 1,019 |
| Starvation deaths | 0 | 0 | 0 |

Each step counts residents at thirst 90 or higher. These are repeated observations. The released window reduced two-year crop loss by 35.3% and severe thirst exposure by 7.3%. First-year severe thirst increased by 40.5%. The second-year improvement is large enough to reverse that result on this save. Check other seeds before drawing a general conclusion.

### Final harvest day

Run `node scripts/harvest-labor.mjs <save.json>`. On [unfinished fields](../../docs/playtest/2026-12-14/harvest-water-labor.json), 615 of 9,206 worker observations were water trips (6.7%), down from [2,309 of 10,172](../../docs/playtest/2026-12-14/harvest-labor.json) (22.7%). The working phase rose from 39.6% to 47.3%. Fields leave the sample once cut.

### Remaining costs

After two years the city held 30,714 sheaves versus 30,459 in the control. It threshed 12,944 units versus 12,802. There were 48 blunt sickles versus 44. Snapshot counters saw 50 edge restorations and 49 net vessel decreases. Deliveries and consumption can occur within one step, so net changes alone cannot audit every repair. Next, measure early thirst by household and count repairs at the point of consumption.

### WebGL verification

In a [separate WebGL year](../../docs/playtest/2026-12-14/harvest-water-webgl.json) on the same save, headless Chrome with Apple M5 Metal at 1440 × 623 recorded 10,215 frames in 306.29 seconds (33.35 FPS at 4×). The city reached 1,010 residents. All 18 deaths were natural. Three residents were severely thirsty at the end. No sampled check saw a missed dinner. Two worker conflicts triggered replays lasting up to 574.5 ms. There were no fallbacks or lost contexts. Save round-trip passed.
