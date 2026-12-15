# New Babylon development roadmap

15 December 2026 · Progress and proposed milestones

A player should be able to follow a missing dinner from an empty household pantry back to a delayed delivery, a blunt sickle or a flooded field. The first two milestones give players the evidence and tools to act. Later milestones make those decisions visible in the streets and memorable across generations.

The [city overview](reports/2026-12-15-city-pulse.md) links dinner and thirst to household actions. The report corrects earlier speed measurements. A full year averaged 40.19 render FPS at 3.95×. Household zoom still needs work.

The [city ledger](reports/2026-12-15-city-ledger.md) connects food, water, vacancies and bottlenecks to individual homes and workshops. Resident cards link relatives and memories.

## 1. Abundance

[Courtyards](reports/2026-12-14-abundance.md) grew from 12 to 1,006 with zero starvation deaths. The [earlier settlement](reports/2026-12-02-settlement-playtest.md) recorded 119. Both cities used the same valley seed. The new run used paid miracles and different management decisions, so the improvement cannot be attributed to code changes alone.

[The supply update](reports/2026-12-14-abundance-supply.md) passed a year in WebGL at 4×. In matched two-year simulations, repairs rose from 8 to 54 and severe thirst exposure fell by 85.8%. Standing barley losses rose from 853 to 919. On the [last harvest day](reports/2026-12-14-harvest-readiness.md), water trips accounted for 22.7% of worker observations on unfinished plots. The [morning household rule](reports/2026-12-14-harvest-water.md) lowered that share to 6.7%. The [district water trial](reports/2026-12-14-district-water.md) reduced severe thirst exposure in both years. The [grain freight update](reports/2026-12-14-grain-freight.md) raised the average pickup from 10.55 to 11.92. The [six-yard trial](reports/2026-12-14-threshing-yard.md) raised citywide threshing by 1.8% and severe thirst observations by 33.6%. In the [staffing trials](reports/2026-12-14-yard-walk.md), three nearby yards yielded the most city grain while severe thirst remained elevated. [Neighbor water aid](reports/2026-12-14-neighbor-water.md) cut severe thirst observations by 49.4% with six yards but increased them with zero and three. It defaults to off. [Waterpoint reserves](reports/2026-12-15-water-reserves.md) lowered severe thirst by 16.5% with three yards but raised it by 9.4% without yards. Check home 35,62, first-year thirst and the remaining threshing queues across seeds.

- Verify workshop recovery in both browser execution modes. Monitor the first missed dinner and test repair deliveries once urgent food is secured.
- Test a shared starting granary. Before separating food from workshop stock, account for every starting material and delivery route.
- Repeat the four paid strategies across more seeds. Use matched seeds and seasons, pay the normal costs and record the time each bonus is active.
- Track labor hours, food delivered per resident, missed meals and spoilage. A crop passes through cutting, threshing and delivery before a household can eat it.

**How bonuses combine.** For eligible clay or reed work, a matching calling (×1.20), innate affinity (×1.15), a usable tool (×1.25) and inspiration (×1.75) could multiply a work step by 3.01875 if all four apply. Check each call site. Health, hunger, mood, tool wear, idle time and transport determine actual output. Measure fertility (×1.6) and Rich Catch (×1.5) on their own production chains. Track building levels, movement speed and faith generation separately.

Only if shortages persist with working deliveries and maintained tools, test a 10% increase in harvest speed or carrying capacity separately. Compare against unchanged rules before adopting either.

## 2. City Council

Give the player one clay tablet with a forecast, an explanation and a direct action for each warning. The following numbers illustrate the interface.

| Indicator | Example | Suggested action |
| --- | --- | --- |
| Food | 8 days left | Inspect district reserves |
| Water | 84% coverage | Locate homes without service |
| Harvest | 37% at risk | Assign 12 available farmers |
| Tools | 24 blunt sickles | Check pottery and clay supply |
| Freight | 86 pending jobs | Assign 5 available carriers |
| Housing | 48 vacancies | Review incoming households |

Let players opt into seasonal work, minimum reserves, export limits, early tool repairs and construction pauses. Preview the cost of each decision. Keep residents, routes and freight visible throughout.

The [Metropolitan Museum catalog of cuneiform texts](https://resources.metmuseum.org/resources/metpublications/pdf/Cuneiform_Texts_in_The_Metropolitan_Museum_of_Art_Volume_I_Tablets_Cones_and_Bricks_of_the_Third_.pdf#page=118) documents barley payments in the Ur III period. The tablet forecast and automatic policies are game abstractions.

## 3. Living Babylon

Make production readable from street level. Show active kilns, full warehouses, sheaves, shoppers, artisans, festival decorations and neighboring family courtyards. Let homes reflect long-term prosperity. Add a gallery of inspired masterpieces and smooth day-to-night music changes even at high speed.

## 4. Memory Across Generations

Let food relief, flood protection, craft inspiration, good harvests and great buildings earn different divine names. Districts may disagree. A family rescued in the eastern flood could leave descendants who bring the first fruits to the temple every year. Trace each local legend to a real event, a witness and a family.

## 5. City-State

Extend existing river trade through diplomacy and agreements with neighboring cities. Explore regional irrigation, unique monuments, scribal schools and artisan dynasties. Review the historical evidence for each institution before implementation.

| Residents | Main challenge |
| --- | --- |
| 12–50 | Survival |
| 50–150 | Reliable food and water |
| 150–300 | Specialized crafts |
| 300–500 | Districts and freight |
| 500–1,000 | Citywide management |
| 1,000–2,000 | A city-state |
| 2,000+ | Trade and cultural influence |

These ranges guide playtests. They do not lock features behind population thresholds.

## Performance throughout

On an Apple M2 at 4×, the [December camera benchmark](reports/2026-12-04-camera-orbit.md) averaged 31.22 FPS in orbit and 34.14 FPS at rest with 1,004 residents and 520 buildings. Proposed 4× targets are 60 FPS at 250 and 500 residents, 45–60 at 1,000 and 30 at 1,500 and 2,000. Measure real calendar progress, input delay, memory and long frames alongside FPS. Preserve each resident, job and load.

## Continuing work

Keep the [first-time player study](../docs/NEW_PLAYER_PLAYTEST.md) on hold until volunteers are available. Follow the first witness from awakening to victory, test animal motion in the [model atlas](../model-atlas/?group=animals&supplied=1) and on the map, and check ceremonies and saves in both views. The [November planning notes](https://github.com/reinekes/new_babylon_demo/blob/0438b9d9/roadmap/overview.md) retain earlier design discussions and recording references.
