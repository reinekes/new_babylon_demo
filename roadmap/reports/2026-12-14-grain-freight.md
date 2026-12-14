# Abundance · Grain pickup size

## grain-freight-20261214 | Fewer trips from Courtyards fields

date: 2026-12-14
type: report
release: grain-freight-20261214
commit: 5e3bc2a4764a6cbf2ca85f2242f1c29b144d9937
groups: economy; people; reliability
source: GAME_DESIGN.md

### Released changes

When a field ships grain on the one-day calendar, it looks for the nearest connected store with room for at least one hand load (18.75) or all remaining free grain if less. Incoming orders and cargo already in transit count against free space. If no store has that much space, a partial load can still go to the closest available store.

For automatic field shipments to storage of up to one base yield (7), the worker skips the detour to fetch an empty cart. Direct household orders, manual orders and already borrowed carts keep their rules. Hand, basket and cart capacities remain 18.75, 25 and 37.5. No free stock, equipment or extra workers were added.

### Matched runs

Use Node 22.15+ and run `node scripts/abundance-freight.mjs <save.json> 6000` on [Courtyards](2026-12-14-abundance-supply.md) at 1,006 residents. For the control, copy the observer script into revision 0f9e2eef. The Node hook counts successful non-household grain pickups from fields, including loads still moving at the end. Direct input orders are excluded. Trips are loaded departures, not completed deliveries or distance walked. The last line of each trace contains the counters. The [control](../../docs/playtest/2026-12-14/grain-freight-before.ndjson) reproduced the previous simulation trace byte for byte before the counters. The [release](../../docs/playtest/2026-12-14/grain-freight-after.ndjson) used the same two years at 4× without new orders or grants.

| Measure | Before | After |
| --- | ---: | ---: |
| Porter trips | 988 | 862 |
| Average porter load | 9.10 | 10.40 |
| Cart trips | 287 | 249 |
| Average cart load | 15.52 | 17.19 |
| Trips smaller than 4 | 335 | 175 |
| All field-to-store trips | 1,275 | 1,111 |
| Grain picked up | 13,447 | 13,248 |
| Mean grain per pickup | 10.55 | 11.92 |
| Grain threshed | 13,210 | 13,008 |
| Sheaves remaining | 30,615 | 30,673 |
| Standing losses | 571 | 573 |
| Final food stock | 3,170 | 3,438 |
| Severe thirst observations in year one | 5,941 | 6,447 |
| Severe thirst observations in year two | 2,416 | 1,343 |
| Peak residents with missed meals | 0 | 0 |
| Starvation deaths | 0 | 0 |
| Final population | 1,015 | 1,011 |

The simulation recorded 12.9% fewer trips and 13.1% more grain per pickup. Total grain picked up fell 1.5%. The higher final stock does not establish a production increase. First-year severe thirst rose 8.5% and two-year exposure fell 6.8%. Each observation counts one resident at thirst 90 or higher on one step.

### Decisions and limits

Topping up at pickup had little headroom because other orders already reserved the grain. In a separate trial, skipping cart collection for every field order that fit in a hand load increased severe thirst to 14,631 observations. Restricting the detour exception to small automatic loads retained larger cart runs. The selected thresholds were tested on a single save. Check other cities and measure travel time and delivered grain before treating this as a general throughput gain.

### WebGL at 4×

In a [separate year](../../docs/playtest/2026-12-14/grain-freight-webgl.json) headless Chrome on Apple M5, WebGL 2 at 1440 × 623, recorded 12,800 frames in 301.19 seconds (42.50 FPS). The city grew from 1,006 to 1,012. All 17 deaths were natural. No sampled check saw a missed dinner. No resident was severely thirsty at the end. There were no worker conflicts, fallbacks or lost contexts. Save round-trip passed.
