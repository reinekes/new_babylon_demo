# Abundance · Threshing yard

## threshing-yard-20261214 | Courtyards granary trial

date: 2026-12-14
type: report
release: threshing-yard-20261214
commit: 8ef0c372b412fc57802dbf1a4d375616a9b3ef8c
groups: economy; people; reliability
source: GAME_DESIGN.md

### Released changes

Free the granary desk, open the yard and assign one adult. Release the worker to restore the desk. The building keeps its existing model and storage. The worker takes the largest accessible pile across a shared edge. A road connection is required. Automatic pickups leave room for one batch when staffed and supplied. Existing bookings and carried loads retain priority.

One cycle costs 3.5 units of field labor with normal work rate modifiers including farmer vocation. Granary levels allow up to 7, 11.2 or 16.8 units, capped by actual sheaves and available storage. Threshing does not use a sickle. [The Farmer’s Instructions](https://etcsl.orinst.ox.ac.uk/section5/tr563.htm) describe threshing. The text does not establish this layout, staffing or throughput for third-millennium Sumer.

### Two years from 1,006 residents

Run `YARDS=6 node scripts/abundance-check.mjs SAVE 6000` with 0, 1, 3 or 6 yards. Orders rank vacant granaries by neighboring backlog and choose nearby eligible adults using player commands. These development trials preceded the final automatic career correction for vacant yards. The control matched the earlier freight run byte for byte. All runs preserved grain accounting and reloaded without starvation deaths.

| Yards | Yard grain | City grain threshed | Waiting sheaves | Food | Severe thirst resident-steps | Peak residents missing meals |
|---|---:|---:|---:|---:|---:|---:|
| [0](../../docs/playtest/2026-12-14/yard-a0.ndjson) | 0 | 13008 | 30673 | 3438 | 7790 | 0 |
| [1](../../docs/playtest/2026-12-14/yard-b1.ndjson) | 22 | 12905 | 30728 | 3116 | 11948 | 0 |
| [3](../../docs/playtest/2026-12-14/yard-b3.ndjson) | 206 | 13358 | 30346 | 3429 | 10950 | 2 |
| [6](../../docs/playtest/2026-12-14/yard-b6.ndjson) | 931 | 13239 | 30622 | 3307 | 10404 | 1 |

Yard output is included in city grain. Six yards added 231.46 grain citywide over the control, while severe thirst observations (thirst ≥90) increased 33.6%. Three yards produced the largest net gain but two residents missed meals simultaneously. One yard reduced total output. The earlier trials without reserved space yielded [zero at one yard](../../docs/playtest/2026-12-14/yard-a1.ndjson), [73 at three](../../docs/playtest/2026-12-14/yard-a3.ndjson) and [763 at six](../../docs/playtest/2026-12-14/yard-a6.ndjson). Local output alone cannot predict the benefit of moving workers.

### WebGL verification

Set YARD_ORDERS to the first line of yard-b6.ndjson and run `node scripts/abundance-webgl.mjs SAVE 720`. Both runs used the panel and staffing selector on Apple M5 at 1440 × 623. All six yards produced grain. Neither run showed missed meals in samples, starvation deaths, worker conflicts, fallbacks or reload errors.

The [isolated run](../../docs/playtest/2026-12-14/yard-isolated.json) reached 1,010 residents and averaged 39.97 FPS over 12,034 frames. The 4× setting advanced 720.21 simulation seconds in 301.07 seconds of wall time (2.39×). The [concurrent run](../../docs/playtest/2026-12-14/yard-webgl.json) reached 1,009 and averaged 22.98 FPS alongside tests and simulations.

### Proposed follow-up

Compare walking time, water trips, displaced jobs and storage waits across seeds before recommending more staffed yards. Measure simulation throughput separately from frame rate.
