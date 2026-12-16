# New Babylon · City Council

## city-council-20261216 | From a warning to a family

date: 2026-12-16
type: report
release: city-council-20261216
commit: 333eaa43d8b34688003b43a4896223df959512be
completed: ux-city-council
groups: ux; simulation; economy; performance
source: GAME_DESIGN.md

### Open Council beside dinner and thirst

The [live tablet](../../docs/playtest/2026-12-16/council-report.jpg) leaves the map running. Select an indicator and follow its location. The [phone view](../../docs/playtest/2026-12-16/council-phone.png) uses two columns. The tablet draws on [Ur III ration accounts from Umma](https://resources.metmuseum.org/resources/metpublications/pdf/Cuneiform_Texts_in_The_Metropolitan_Museum_of_Art_Volume_I_Tablets_Cones_and_Bricks_of_the_Third_.pdf#page=113). The forecasts and rules are game mechanics.

| Indicator | What it counts | Verified destination |
| --- | --- | --- |
| Food | Accessible ready food in homes and stores divided by daily meal demand. Seed reserves and cargo are separate. | Home 26,1 |
| Water | Occupied homes holding a day of water. Thirst counts people at 30 or higher. | Home 37,60 |
| Harvest | Projected uncut crop under current staffing and tool wear. Travel can reduce the cutting budget. | Field 32,27 |
| Sickles | Field sickles with no edge remaining. | Field 33,29 |
| Freight | Unfinished district jobs, with the waiting subset shown separately. | Destination 17,57 |
| Housing | Available beds after subtracting population from capacity. | Home 31,25 |

### Seasonal orders

[Six switches](../../docs/playtest/2026-12-16/council-orders.jpg) apply until the next season. Existing paid freight and assigned permanent jobs remain in place. Temporary harvest help uses the workforce planner. Family priority gives missed dinners precedence when demand remains after pending loads. One sale rule reserves a dinner in grain beyond seeds. Another protects two dinners of food and milk together. Early sickle repair spends a vessel and a work cycle before the final cut. Optional new sites wait for crews while essential works continue. Neighbour water aid is an independent persistent supply setting.

### Evidence

Chrome WebGL 2 used a copy of the same 1,006-person school test city, with its previously staged level II shrine. All six links matched their coordinates. The switch set and the subsequent save round-tripped byte for byte. Orders from tick 416 ceased to apply at tick 417.

Home 37,60 started with zero water and peak thirst 100. After enabling neighbour aid the [follow-up](../../docs/playtest/2026-12-16/council-after.jpg) showed 9.5 units received and peak thirst zero. That observation does not isolate the effect of aid from ordinary deliveries. In a separate matched shortage test, a three-unit order originally went to home 8,8. With priority on, 2.4 went to 9,9 after missed meals and 0.6 remained for 8,8.

The street benchmark kept Council open and enabled all six orders at the start. Chrome on Apple M5, ANGLE Metal, 1440 × 623, 50.10 seconds, 42.80 rendered FPS, effective 4.00×. No worker fallback or conflict. Population moved from 1,006 to 1,005. Seven deaths were natural. No missed meals were observed at sampling points. Thirsty residents fell from 34 to 15 and severe cases from two to zero.

With no replenishment, 13,055.7 ready units minus 723.6 per day over 120.25 simulation seconds would leave 11,605.5. Actual ready stock ended at 12,931.4. The difference of 1,325.9 includes net replenishment, changes in demand and discrete dinner timing. Daily demand ended at 722.4. Threshing increased by 1,985.7 units and food in transit rose by 341.7. Neither is counted as a household delivery on its own.

487 targeted tests passed. Multi-season labour reassignment and district comparisons across seeds remain open.
