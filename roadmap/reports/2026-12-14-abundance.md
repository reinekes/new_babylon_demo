# Abundance · Courtyards

## abundance-courtyards-20261214 | From 12 to 1,006 with zero starvation deaths

date: 2026-12-14
type: report
release: abundance-grain-20261214
commit: db7d5dbf
groups: people; economy; reliability
source: GAME_DESIGN.md

### Result

In spring of year 105 the settlement grew from 997 to 1,006. All 950 recorded deaths were from old age. The 1,956 distinct life histories reconcile with 12 founders, 1,240 births and 704 additional arrivals. The city has 1,404 housing places and 533 buildings including four construction sites.

The headless player started a new mature valley on seed 1524547168 with the one-day calendar, 100 food and 12 residents. It issued ordinary game commands at up to 25×, including trade, staffing, irrigation, building upgrades and miracles paid for with faith. No grants, edits to saves or timeline rollbacks. This run used the game simulation directly. It does not measure rendered frame rates or test the WebGL import interface.

| Year | Residents | Old age | Starvation |
| --- | ---: | ---: | ---: |
| 1 | 12 | 0 | 0 |
| 14 | 100 | 0 | 0 |
| 51 | 400 | 171 | 0 |
| 76 | 506 | 504 | 0 |
| 89 | 801 | 695 | 0 |
| 99 | 902 | 849 | 0 |
| 105 | 1,006 | 950 | 0 |

All 472 checkpoints had equal total and natural death counts. Reload checks covered the founders, each hundred through 900, both previously rejected saves and the final city. The final save re-encoded byte for byte. A copy advanced 20 frames at 4× and reloaded. Every occupied home, every warehouse and all 374 assigned workplaces share one connected network with 134 food production sites. All 803 adults can reach that network. This does not imply continuous employment.

Save SHA-256 `1c53c7c9a8a6e03b2975c32c33e009a3ea4b4c2d4392119c59e2148b64ddbe65`. The save stays local. [Checkpoint log](../../docs/playtest/2026-12-13/courtyards/checkpoints.ndjson) and [verification results](../../docs/playtest/2026-12-13/courtyards/verification.txt).

### Confirmed fixes

- 45e90db7 released the unfunded part of untouched automatic workshop orders after construction spent the source stock. Food in transit to a family now counts toward its next dinner.
- 4ca5ade2 gave reachable homes a first dinner before assigning second servings during shortages. Food still travels physically.
- 06a612b2 restored loading at 374 residents. Two stores supplied 9.5 and 0.5 reeds for one whole sale. The remaining load arrived and the balance reached 242 silver.
- db7d5dbf restored loading at 985 residents. Adjacent grain lots overlapped by about 0.000000014 after repeated merges. Merges preserve the first offset and older saves allow small boundary drift. The physical stock bound is unchanged.

### Remaining pressure points

- A separate opening stalled around 413. Diagnostic continuations showed starvation risk. An early valley trial stopped at 20 with poor health. Neither supplied the final city.
- In Courtyards, 22 checkpoints showed at least one resident with a missed meal. These are snapshots and can overlap. The first was year 2 with three affected residents out of 16. The peak was 66 of 112 in year 20. At the finish nobody had a missed meal.
- The city held about 16,714 food including 10,355 at home, 3,372 in stores and 2,563 at producers. One dinner costs 723.6. Total food includes other holdings and cannot predict which family eats.
- Northern water points stood idle while central points had two workers each. Staffing the north helped locally. At the finish 60 people had thirst of at least 30, including 16 at 90 or more. Check route time and staffing per neighborhood.
- Clay deposits ran out near the start. A bridge opened the opposite bank. In year 96 all 148 observed district carriers had food jobs while clay waited. At the finish 63 of 86 fields had blunt sickles without a spare vessel and about 35,828 sheaves still required processing. Test one repair delivery after urgent dinners are secured. Measure missed dinners before adopting that priority.

### Balance decision

Keep base yields, carrying capacity and mortality unchanged. In a separate [matched twelve-season comparison](../../docs/playtest/2026-12-13/abundance/balance.md), inspiration raised clay output by 16.7%. Tools plus renewed inspiration raised pantry deliveries only 1.15%. The baseline retained inspiration for 384 of 1,464 frames. The copper branches each recorded six wear events. The final city used pottery for sickle repair and finished with no sharp copper tools.

| Paid strategy | Sampled worker-hours | Pantry food per evaluated resident meal | Missed meals |
| --- | ---: | ---: | ---: |
| No renewal or copper | 9.58 | 0.865 | 0 |
| Renew inspiration | 9.81 | 0.873 | 0 |
| Copper tools | 9.40 | 0.874 | 0 |
| Both | 10.00 | 0.874 | 0 |

Worker-hours use sampled working seconds divided by 3,600. Deliveries can replenish reserves. These figures do not represent individual consumption. Separate district spoilage, cutting and threshing measurements remain open. No universal bonus can be inferred from one seed.
