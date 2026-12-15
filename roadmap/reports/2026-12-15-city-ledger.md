# New Babylon · City ledger

## city-ledger-20261215 | Reading districts and workshops

date: 2026-12-15
type: report
release: city-ledger-20261215
commit: f7512c825676bf0738f0d48d3e8490b1dcea5ec2
groups: economy; people; reliability
source: GAME_DESIGN.md

### Using the overview

City opens a [problem map and annual output chart](../../docs/playtest/2026-12-15/ledgerWide-map.png). Food and Water count homes, Vacancies counts workplaces with free slots, and Bottlenecks covers access, storage and exhausted deposits. The numbered pins highlight a subset of addresses to keep dense neighborhoods readable. The list includes every match. Bars compare output quantities across six resources. The Output tab opens the full annual breakdown.

On a [390 px viewport](../../docs/playtest/2026-12-15/ledgerSmall-map.png), select an address to see the [household water panel](../../docs/playtest/2026-12-15/ledgerSmall-water.png). A thirsty resident keeps the home visible even when incoming water covers daily demand. Returning restores the layer. The [workplace card](../../docs/playtest/2026-12-15/ledgerSmall-building.png) shows activity, assignments, seasonal output and inventory. The [resident card](../../docs/playtest/2026-12-15/ledgerSmall-resident.png) links to relatives and personal history.

### Checks

The same 1,006 residents and 533 buildings loaded in Chrome WebGL on desktop and in mobile emulation. Five exhausted sites moved from vacancies to bottlenecks, leaving 24 workplaces with openings. Both layouts passed the home and workplace return paths, annual output navigation and memory disclosure check.

The [4× run](../../docs/playtest/2026-12-15/ledger-webgl.json) measured 38.76 scene draws per second and 4.004× simulation speed over 50 wall seconds with the overview closed. Population held at 1,006 with no new deaths, missed dinners, worker conflicts or fallbacks. Reload passed. This short run does not establish a full-year rate or performance on physical phones.
