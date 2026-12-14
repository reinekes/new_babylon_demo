# Abundance · District water and threshing

## district-water-20261214 | Courtyards household and field observations

date: 2026-12-14
type: report
release: district-water-20261214
commit: 5c24624a928094a3b462efa699dfc43a229ed087
groups: economy; people; reliability
source: GAME_DESIGN.md

### What changed

All 16 residents with severe thirst at the start belonged to four households with water already on the way. A carrier from 32,7 had reserved 35,62 across the valley. A reservation prevents a second trip, including one by the family.

On the one-day calendar, ordinary water stations now skip routes of more than 18 route points to a residence with an adult able to help and a walkable path to the bank. This is a fixed distance rule, not a comparison of arrival times. Other stations and the existing family pickup remain available. A child, guard, patient or student alone does not qualify. Existing trips, project deliveries and emergency pickup retain their rules.

Field cards now separate sheaves, free grain space and outstanding pickup quantities. The card explains how to check for stalled pickup when the next portion cannot fit. Carried cargo is excluded. No changes were made to threshing yields, capacity, freight order, tool wear or bonuses.

### Two matched years

Run `node scripts/abundance-check.mjs <save.json> 6000 <new-detail.json>` on [Courtyards](2026-12-14-abundance-supply.md). The optional diagnostic path must be new. The control used 31688e97 with the same observer. Its [aggregate trace](../../docs/playtest/2026-12-14/harvest-water.ndjson) reproduced byte for byte. The [updated trace](../../docs/playtest/2026-12-14/district-water.ndjson) uses the same 4× steps without orders, grants or miracles. Both saves passed round-trip and sheaf accounting checks.

| Measure | Before | After |
| --- | ---: | ---: |
| Severe thirst, year one | 13,166 | 5,941 |
| Severe thirst, year two | 14,894 | 2,416 |
| Peak residents with missed meals | 0 | 0 |
| Starvation deaths | 0 | 0 |
| Grain threshed | 12,944 | 13,210 |
| Standing losses | 595 | 571 |
| Sheaves remaining | 30,714 | 30,615 |
| Food stock, year one | 2,480 | 2,362 |
| Food stock, year two | 3,102 | 3,170 |
| Final population | 1,019 | 1,015 |

### Where the problems remain

Each severe observation represents one resident at thirst 90 or higher in one step. The table groups [control](../../docs/playtest/2026-12-14/district-before.json) and [updated](../../docs/playtest/2026-12-14/district-after.json) household and field coordinates by map row for analysis. These bands do not change in-game districts.

| Map rows | Severe before | Severe after | Final sheaves before | Final sheaves after |
| --- | ---: | ---: | ---: | ---: |
| 0–15 | 1,678 | 1,230 | 6,127 | 5,925 |
| 16–31 | 974 | 238 | 12,872 | 13,016 |
| 32–47 | 16,259 | 2,666 | 7,174 | 7,094 |
| 48–63 | 9,149 | 4,223 | 4,541 | 4,580 |

Home 27,50 fell from 3,332 severe observations to zero. Home 35,62 rose from 1,132 to 1,586. Three residents were severely thirsty at the end. Inspect the local bank route there before extending the rule to other calendars.

Of field observations with at least one sheaf, 240,635 of 402,775 had less than one unit of grain space, up from 232,863 of 409,299. This measures congestion even outside work hours. Fields 33,10, 34,37 and 34,27 each still held over 2,100 sheaves. Higher total throughput alone did little to clear those queues.

### Rejected experiments

Prioritizing all blocked fields in their freight class left 1,624 food and up to 16 residents with missed meals. Even restricting priority to short trips from fields with four buffers of sheaves left 1,671 food and a peak of eight. These changes were discarded. Test fuller loads on existing trips before adding more orders. Results are specific to this starting city.

### WebGL at 4×

The [separate browser run](../../docs/playtest/2026-12-14/district-water-webgl.json) opened the new field panel showing 816.5 sheaves, 3.2 free grain space and 44.8 grain awaiting pickup. Headless Chrome on Apple M5, WebGL 2 at 1440 × 623, recorded 12,180 frames in 303.54 seconds (40.13 FPS). No worker conflict, fallback or context loss occurred. Save round-trip passed.

The city grew from 1,006 to 1,010 during one year. All 18 deaths were natural. No sampled check saw a missed meal. Seven residents were severely thirsty at the end, food stock was 1,881 and 37,121 sheaves remained. Browser frame timing differs from fixed steps. Use the paired simulation for the comparison.
