# Abundance · The last harvest day

## harvest-readiness-20261214 | Cutting capacity and field labor

date: 2026-12-14
type: report
release: harvest-readiness-20261214
commit: 56d7939674176665f4ca729c519e3c009d19b45e
groups: economy; people; reliability
source: GAME_DESIGN.md

### Reading the field card

Select a growing or ripe barley field. The first number estimates what the assigned crew can cut before the harvest closes. The second shows standing yield, projected during growth from current water access, fertility, salt and sown area. The gap is the minimum shortfall under those assumptions. Zero does not guarantee a safe harvest.

The estimate uses the field shift, individual departure and return times, current worker rates, tool wear, plot level and sickle edge. Fitting a delivered spare consumes a cycle. Ordered and carried pottery appear separately. No clay, warehouse stock or future delivery is counted as a fitted blade. Inspiration can help upstream clay and reed production. It adds no cutting multiplier. A mid-repair reload test preserved elapsed work and used one vessel.

### Last day of spring, year 105

The [labor trace](../../docs/playtest/2026-12-14/harvest-labor.json) starts from the same 1,006 residents as the [supply comparison](2026-12-14-abundance-supply.md). Run `node scripts/harvest-labor.mjs <save.json>` for 3,000 steps of 0.1 real seconds at 4×. The script observes the final harvest day between 06:00 and 19:00, retaining only fields with standing grain. No orders, grants or miracles were added.

All 5,086 field observations had assigned workers, averaging two per field. The 10,172 worker observations break down as follows.

| Activity | Observations | Share |
| --- | ---: | ---: |
| Working phase | 4,028 | 39.6% |
| Water trips | 2,309 | 22.7% |
| Going to work | 2,162 | 21.3% |
| Other phases | 1,673 | 16.4% |

The working phase can include waiting. These are repeated observations, not unique people. Across the final day, crews on unfinished plots cut 1,443.6 units, threshed 11.2 and fitted three sickles. The season closed with 840.3 units lost. This single city cannot establish how much crop would be saved by moving a water trip.

### Browser check

The [WebGL trace](../../docs/playtest/2026-12-14/harvest-webgl.json) records the live field card for two workers and 167.1 units standing. The card was closed for the timed run. Headless Chrome on Apple M5, 1440 × 623, WebGL 2 at 4× recorded 12,105 frames in 301.77 seconds, averaging 40.11 FPS. The city grew from 1,006 to 1,009 in one year. All 19 deaths were natural. Reload passed. No worker conflicts, fallbacks or lost contexts occurred.

### Next test

Compare pre-shift household refills with the current schedule across matched seeds. Measure severe thirst, missed meals, cutting time and standing losses together. The current forecast omits travel, water trips, emergency threshing and future clay deliveries. No yields, staffing priorities or water rules changed in this release.
