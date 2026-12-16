# New Babylon development plan

updated: 2026-12-16

Open work only. P0 covers immediate risks, P1 the next milestone, P2 further development and P3 long-term options. See the [five milestones](overview.md) for the proposed sequence. Targets are provisional until measured.

## economy-supply-recovery | Keep workshop deliveries moving
group: economy
status: verify
priority: P0
depends: -
sources: roadmap/overview.md

### Description
Construction can spend stock reserved by an automatic order. An empty source can then prevent a workshop from ordering available clay elsewhere.

### Evidence
45e90db7 released unfunded automatic remainders. Regression tests cover partial and owned cargo. See the [Courtyards report](reports/2026-12-14-abundance.md).

### Next step
Replay the same construction draw and alternate depot delivery in the browser worker and main thread. Compare reservations and cargo after reload.

### Acceptance criteria
Spend the reserved clay on a house. A carrier delivers four units from another depot. Test partial shortages, reload in transit, unchanged manual orders, assigned jobs, special cargo and conservation of goods.

## economy-yield-trials | Measure how bonuses affect delivered food
group: economy
status: partial
priority: P0
depends: -
sources: docs/playtest/2026-12-05/investigation/balance-multipliers.md

### Description
Run ordinary, tool-equipped, inspiration-led and combined strategies from matched starts. Earn every tool and pay for every miracle. Compare the same seasons, population ranges and worker hours.

### Evidence
[Four paid strategies](reports/2026-12-14-abundance.md) ran for 12 seasons from the same 107 residents. Renewed inspiration increased clay by 16.7%. The combined approach delivered 1.15% more pantry food. [Field freight trials](reports/2026-12-14-grain-freight.md) recorded 12.9% fewer trips and 1.5% less total grain picked up. The [six-yard trial](reports/2026-12-14-threshing-yard.md) raised citywide threshing by 1.8% and severe thirst observations by 33.6%. In the [staffing trials](reports/2026-12-14-yard-walk.md), three nearby yards yielded the most city grain while severe thirst remained elevated. [Neighbor water aid](reports/2026-12-14-neighbor-water.md) cut severe thirst observations by 49.4% with six yards but increased them with zero and three. It defaults to off. [Waterpoint reserves](reports/2026-12-15-water-reserves.md) lowered severe thirst by 16.5% with three yards but raised it by 9.4% without yards.

### Next step
Profile WebGL frame time and simulation throughput separately. Measure displaced work and long household water trips across seeds. Use the [district observations](reports/2026-12-14-district-water.md) to check home 35,62 and measure walking time and grain actually delivered from fields 33,10 and 34,37. Separate cutting, spoilage and repair delays by district. Compare repair deliveries after urgent meals against current priorities.

### Acceptance criteria
Report harvest, threshing, food delivered, spoilage, missed meals and starvation by district. Record actual bonus uptime, wear, health, mood, hunger, walking and waiting. Count sheaves only once. Publish the runs before changing base yields.

## reliability-funeral-procession | Verify funeral processions and speed changes
group: reliability
status: verify
priority: P0
depends: -
sources: GAME_DESIGN.md; roadmap/reports/2026-11-25-settlement-1000.md; roadmap/reports/2026-12-02-settlement-playtest.md

### Description
A water carrier animation once stopped WebGL frames. Separate teams now carry biers together. A triple funeral, 25× and saving in transit passed in 3D.

### Next step
Replay Winter, Year 5 with four deaths in 2D and WebGL.

### Acceptance criteria
Enter 1× once. Pause, 2×, 4× and 25× must remain available. Match turns and steps to travel speed. Verify shared departure, insufficient bearers, reload during the rite and calendar recovery in both views.

## perf-city-1004-live | Keep camera moves smooth at 1,004 residents
group: performance
status: partial
priority: P0
depends: -
sources: roadmap/reports/2026-12-04-camera-orbit.md; roadmap/reports/2026-12-04-worker-commands.md; roadmap/reports/2026-12-04-evening-experiments.md; roadmap/reports/2026-12-04-evening-city.md; roadmap/reports/2026-12-04-city-playback.md; roadmap/reports/2026-12-04-porter-assignments.md; roadmap/reports/2026-12-03-harvest-performance.md; roadmap/reports/2026-12-03-bottleneck-audit.md; roadmap/reports/2026-12-03-house-shadows.md

### Description
Test crowded streets and moves between districts with the HUD and autosave active at 4×.

### Evidence
A [street replay](reports/2026-12-15-street-light.md) at home 35,59 measured 26.00 and 27.02 FPS at matching resolution. The longer 35.35 FPS sample used a smaller buffer.

The [city ledger check](reports/2026-12-15-city-ledger.md) measured 38.76 render FPS over 50 seconds at 4.004× with the dialog closed. Close-up camera performance remains open.

[City overview and corrected speed measurements](reports/2026-12-15-city-pulse.md) recorded 40.19 render FPS at 3.95× over one year with 1,006 starting residents. The narrow household view averaged 19.86 FPS.

One-minute orbit and stationary runs averaged 43.10 and 45.02 FPS at 500 residents and 260 buildings, then 31.22 and 34.14 at 1,004 and 520. The 3D worker starts at 500. Distant residents move between steps. [Camera runs](reports/2026-12-04-camera-orbit.md).

Earlier tests covered [commands, saving and switching cities](reports/2026-12-04-worker-commands.md), [90 worker comparisons](reports/2026-12-04-evening-experiments.md), [evening frames](reports/2026-12-04-evening-city.md), [live versus playback](reports/2026-12-04-city-playback.md) and [92 freight operations](reports/2026-12-04-porter-assignments.md).

### Next step
Profile actor updates at household zoom and repeat camera moves with the new render counter. Frame time p95 was 82.2 ms in orbit and 77.5 ms at rest.

### Acceptance criteria
Repeat both moves twice at 30 FPS or better with about 2.4 game seconds per real second. Check long frames, resident selection, assignments and freight.

## perf-water-trip-spike | Reduce the afternoon water collection hitch
group: performance
status: partial
priority: P1
depends: -
sources: docs/PERFORMANCE_CITY_500_2026-11-13.md; docs/PERFORMANCE_CITY_500_2026-11-16.md; roadmap/reports/2026-12-02-city-rendering.md

### Description
At 4× a 500-person city sometimes stalls near 14:00.

### Evidence
November 13 averaged 33.20 FPS with 383–467 ms spikes. Shared shoreline searches cut peak simulation time from 20.67 to 5.41 ms with 31 identical saves. Preloading reduced peak frame time from 483 to 117–133 ms. At 612 residents and 303 buildings, wide and street views improved from 3.63 to 9.02 and 3.77 to 4.64 FPS. [Measurements](reports/2026-12-02-city-rendering.md).

### Next step
Profile detailed models and road updates on changed tiles.

### Acceptance criteria
Two consecutive runs with 500 residents, 250 buildings, HUD and autosave average at least 30 FPS at 4× without the spike. Freight, assignments and saves agree.

## ux-new-player-playtest | Observe first-time players
group: ux
status: planned
priority: P2
depends: -
sources: docs/UNFINISHED_DISCUSSIONS_AUDIT_2026-10-27.md; docs/GODHOOD_GAME_DESIGN_2026-10-20.md

### Description
Check whether players recognize the first witness, understand costs and follow two generations through loss of memory.

### Evidence
The [20-minute protocol](../docs/NEW_PLAYER_PLAYTEST.md) includes neutral prompts, help levels and notes. A shared seed, sowing calendar and material hints support the opening. Two importable saves cover adulthood and the last witness. Tests cover import, adulthood, reconnection and observation at 4×. No participants yet.

### Next step
Wait for volunteers as agreed on November 9. Run generation and forgetting sessions when their rules are available.

### Acceptance criteria
Document observed behavior and specific findings for 5–8 people on one release. Keep automated QA separate.

## audit-awakening-to-victory | Play from awakening to victory
group: godhood
status: planned
priority: P1
depends: -
sources: GAME_DESIGN.md

### Description
Connect food, faith, relics and victory in one ordinary game.

### Evidence
The first witness, inspiration and five orders passed manual checks. Relics and endings were checked separately.

### Next step
Secure food, discover the first gift through a fisher, build a shrine and reach the ziggurat chapter by year ten.

### Acceptance criteria
One diary shows the objectives, cargo, first gift and victory screen. Reload preserves progress.

## audit-fauna-motion | Match animal motion to terrain
group: graphics
status: planned
priority: P1
depends: -
sources: docs/MODEL_INDEX.md; docs/versions/2026-11-13-03.md

### Description
Some clips drift and some models remain static.

### Evidence
Mallards walk and swim, frogs jump, pigs follow dry routes, snakes bend and fish keep course. The old pelican flyover was removed. Winter birds stay on water. The atlas lists reserve variants.

### Next step
Check quail, turtles, herds and gates across valleys. Preview supplied or freely available pelican flight and landing clips in game before replacement. Use idle poses where needed.

### Acceptance criteria
Record grounded feet, matching stride and speed, and appropriate habitats on a normal map.

## audit-building-levels | Review every building level in play
group: graphics
status: planned
priority: P2
depends: -
sources: docs/MODEL_INDEX.md; GAME_DESIGN.md

### Description
Inspect construction and upgrades under normal use.

### Evidence
The catalog lists 40 types including the guard yard. Houses, fields, shrine placement, rejection reasons and site creation have been checked.

### Next step
Check silhouettes, ground contact, entrances, worker positions and delivery animations.

### Acceptance criteria
Publish a level-by-level screenshot table and reproducible exceptions.

## audit-resource-recovery | Help players recover early supplies
group: ux
status: planned
priority: P1
depends: -
sources: GAME_DESIGN.md; docs/versions/2026-11-13-04.md

### Description
The first buildings can exhaust supplies before extraction begins.

### Evidence
Supply alerts, shrine requirements and blocked deposit explanations already appear.

### Next step
Try location hints and stock recovery across new valleys.

### Acceptance criteria
Each warning leads to a feasible action that provides the missing resource without test tools.

## dismantle-and-recover | Dismantle buildings and recover materials
group: simulation
status: planned
priority: P1
depends: -
sources: GAME_DESIGN.md; docs/versions/2026-11-13-02.md

### Description
Residents dismantle structures on site and carry reusable goods into storage.

### Evidence
Temporary reed huts already use this process after relocation. Other buildings still use the old rules.

### Next step
Show duration, salvage and destination. Respect occupants, crossings, capacity and construction stock. Release land after clearance and preserve progress and claims.

### Acceptance criteria
Test a house, workshop and unfinished site. Blocked storage leaves cargo on site. Reload never duplicates goods and cancellation preserves deliveries.

## family-home-succession | Let young couples establish households
group: simulation
status: planned
priority: P1
depends: -
sources: GAME_DESIGN.md; docs/NEW_PLAYER_PLAYTEST.md

### Description
Adults can form couples, move to some accessible houses or build a small courtyard. Saves retain age and kinship.

### Next step
Reserve a reachable home, finish work, carry belongings and establish the household on arrival. Explain delays when a partner or home is missing.

### Acceptance criteria
Two adults leave their parents for one vacant home. Names, kinship, cargo, stores and relocation progress survive reload.

## vacant-house-decay | Let vacant homes deteriorate
group: simulation
status: planned
priority: P2
depends: family-home-succession; dismantle-and-recover
sources: GAME_DESIGN.md

### Description
Show stages and time remaining as roofs and masonry decay. Allow resettlement and repairs before collapse.

### Acceptance criteria
Temporary absences, evacuations and reservations protect homes. Ruins preserve the lot and salvage for normal dismantling.

## event-micro-videos | Show short clips for miracles and evening games
group: graphics
status: planned
priority: P2
depends: -
sources: docs/ASSET_BRIEF_2026-11-13.md

### Description
Start with four clips from the [asset list](../docs/ASSET_NEEDS_2026-11-08.md). Offer skip, replay and shared volume controls.

### Next step
Obtain source files. Trigger clips after confirmed events, including both players sitting at the board.

### Acceptance criteria
Skipping, missing files and reloads leave play available. A clip never repeats a transaction, consumes resources or replays automatically after loading.

## production-fishing-and-workshops | Expand fish drying and workshop orders
group: economy
status: partial
priority: P1
depends: -
sources: docs/PRODUCTION_AND_MIRACLES_2026-11-21.md; roadmap/reports/2026-11-21-fishery.md

### Description
Offer fresh or dried fish, a second freight cart, fish oil for gear, trade dates and ceremonial temple cloth.

### Evidence
Two measures of fresh catch can dry on a rack. Batch one travelled from shore through the granary to a home with two carriers.

### Next step
Compare dairy storage for butter and dry cheese, sandals, basket seals, lapis beads and a second cart at busy depots.

### Acceptance criteria
For every adopted chain verify the artisan, final recipient, inventory and reload during transport.

## miracles-in-the-city | Show miracles in the city
group: godhood
status: partial
priority: P1
depends: -
sources: docs/PRODUCTION_AND_MIRACLES_2026-11-21.md; roadmap/assets/rich-catch-storyboard-2026-11-21.webp; roadmap/reports/2026-11-21-fishery.md

### Description
Develop river, field and yard effects. Rich Catch has three concept frames. Heavenly Rain and Breath of the Earth have motion notes for water, light and plants.

### Evidence
WebGL captures compare ordinary and blessed bites from one angle. The selected yard shows ripples and successful bites reveal fish.

### Next step
Select from [17 signs and three concepts](../docs/PRODUCTION_AND_MIRACLES_2026-11-21.md). Try Tailwind on a real carrier route first.

### Acceptance criteria
Each accepted effect reflects the real outcome at close and wide zoom and in a large city at 4×.

## reliability-away-meals | Trace missed meals and deaths away from home
group: reliability
status: partial
priority: P0
depends: -
sources: GAME_DESIGN.md; roadmap/reports/2026-11-23-starvation-stock-diagnosis.md

### Description
Workers once missed dinner in transit despite full home stores.

### Evidence
Reproduced at 200 residents. Meals now debit home stock for absent workers. Public food still requires delivery. The chronicle records location, phase, health, hunger, thirst, missed portions, home food and water, and city totals.

### Next step
Investigate disconnected homes and repeat at 500 residents on 4×.

### Acceptance criteria
Workers with sufficient home supplies survive. Empty homes and city totals appear separately in the chronicle and survive reload.

## graphics-neighboring-yards | Connect neighboring courtyards
group: graphics
status: planned
priority: P2
depends: -
sources: GAME_DESIGN.md

### Description
Try woven awnings, covered paths or shared passages between adjacent houses or workshops of the same type. Choose by building type.

### Acceptance criteria
Inspect connected and isolated pairs. Entrances and routes remain usable after a neighbor is removed.

## godhood-masterpiece-gallery | Create a gallery of inspired masterpieces
group: godhood
status: planned
priority: P2
depends: -
sources: GAME_DESIGN.md

### Description
Let a god inspire a resident to make a unique work with an AI-generated image and named creator.

### Acceptance criteria
Players can revisit each finished work and its author after saving and loading.

## audio-fast-speed-transitions | Smooth music at high speeds
group: audio
status: planned
priority: P2
depends: -
sources: GAME_DESIGN.md

### Description
Set a minimum real-time theme duration. Crossfade between day and night, skipping obsolete events, dawns and sunsets.

### Acceptance criteria
At 4× and 25×, rapid changes resolve to the current theme without abrupt cuts or a backlog.

## economy-starting-granary | Start with a shared granary
group: economy
status: planned
priority: P2
depends: -
sources: GAME_DESIGN.md

### Description
Show opening stores, who collects them and where deliveries go.

### Acceptance criteria
Follow an initial ration from the granary to a home and reconcile both inventories.

## economy-granary-and-warehouse | Separate granaries and warehouses
group: economy
status: planned
priority: P2
depends: -
sources: GAME_DESIGN.md

### Description
Granaries handle food while warehouses receive raw materials and manufactured goods.

### Acceptance criteria
Specify where starting materials go before a warehouse exists and test routes between both buildings and households.

## economy-district-reserves | Prioritize hungry families and district reserves
group: economy
status: planned
priority: P1
depends: -
sources: roadmap/overview.md

### Description
Rank reachable homes by missed meals and available portions. Respect food already in transit, seed grain and district reserves.

### Acceptance criteria
Compare identical shortages with and without priority. Count missed dinners per district, delivery distance and spoilage. Check that distant homes still receive food and no cargo is counted twice.

## economy-harvest-readiness | Prepare sickles before harvest
group: economy
status: partial
priority: P1
depends: economy-yield-trials
sources: roadmap/overview.md

### Description
Estimate usable cutting capacity from remaining edges, available pottery, clay deliveries and time to repair. Show the deficit before harvest.

### Evidence
The [supply comparison](reports/2026-12-14-abundance-supply.md) tracks real pottery use, cutting, threshing and field loss. Repairs can proceed with full grain storage. Field cards now show cutting capacity before and during harvest. The mid-repair reload check passed. [Morning water trips](reports/2026-12-14-harvest-water.md) reduced two-year field losses by 35.3% on Courtyards.

### Next step
Calibrate the [field forecast](reports/2026-12-14-harvest-readiness.md) against travel and water trips. Trace clay deliveries separately from available pottery.

### Acceptance criteria
Compare fields with sharp and blunt sickles. Track pottery consumed, sheaves cut, grain threshed and lost crops. Reload mid-repair without extra charges.

## ux-city-council | Open the City Council on a clay tablet
group: ux
status: planned
priority: P1
depends: -
sources: roadmap/overview.md

### Description
Show days of usable food, water coverage, harvest at risk, blunt sickles, pending deliveries and housing vacancies. Pair each warning with a cause and a link to the affected family, building or action.

### Next step
Start with a hungry home in a district where the granary still has food.

### Acceptance criteria
Trace all six indicators to city records. Follow one crisis from warning through action to recovery. Compare predicted and actual supply and demand and explain deviations.

## simulation-city-policies | Let players set seasonal policies
group: simulation
status: planned
priority: P1
depends: ux-city-council
sources: roadmap/overview.md

### Description
Offer temporary harvest work for free hands, minimum grain reserves, export restrictions during shortages, advance repairs and a pause on optional construction.

### Acceptance criteria
Each rule can be switched off. Show affected workers and trade-offs, restore assignments after harvest and preserve active journeys, physical deliveries and settings across reloads.

## graphics-working-city | Make production visible from the street
group: graphics
status: planned
priority: P2
depends: -
sources: roadmap/overview.md

### Description
Show smoke from active kilns, storage fill levels, sheaves near fields, shoppers and goods at markets, artisans at workshops and festival decorations at temples.

### Acceptance criteria
Compare working and idle states at two zoom levels. Visuals follow real inventories and events. Repeat the large-city 4× camera test.

## graphics-home-history | Show household prosperity over time
group: graphics
status: planned
priority: P2
depends: -
sources: roadmap/overview.md

### Description
Let maintained homes and shared family yards reflect sustained prosperity and hardship through visible repairs and furnishings.

### Acceptance criteria
Follow one household through growth, hardship, recovery and reload. Short absences do not erase its history.

## godhood-reputation | Let deeds shape divine epithets
group: godhood
status: planned
priority: P2
depends: -
sources: roadmap/overview.md

### Description
Build on existing divine names. Food relief earns the Provider, flood protection the Guardian of the Valley, artisan inspiration the Patron of Crafts, good harvests the Lord of Fertility and monuments the Great Builder.

### Acceptance criteria
Trace each title to a recorded outcome. Show how two districts can judge the same god differently. Preserve local attitudes and the name through reload.

## people-living-memory | Pass family memories into local legends
group: people
status: planned
priority: P2
depends: godhood-reputation
sources: roadmap/overview.md

### Description
Families remember who saved their ancestors. Let residents commemorate events with annual festivals, offerings and local legends.

### Acceptance criteria
Protect the eastern district in a flood. Verify that descendants can retell the event after the last witness dies, that offerings debit real stock once and that the annual celebration survives reload.

## economy-river-treaties | Negotiate with neighboring cities
group: economy
status: planned
priority: P3
depends: -
sources: roadmap/overview.md

### Description
Extend existing river trade with named neighbors, diplomacy, agreements and cultural influence.

### Acceptance criteria
Negotiate a delivery, trace the goods by river and compare fulfillment with disruption. Show the effect on relations after reload.

## simulation-great-works | Organize major irrigation projects and monuments
group: simulation
status: planned
priority: P3
depends: -
sources: roadmap/overview.md

### Description
Coordinate several districts on large canals and unique public monuments. Show labor, materials, construction stages and water access.

### Acceptance criteria
Complete a project in stages, interrupt it and resume after loading. Account for goods, affected routes, water and diverted labor.

## people-scribes-crafts | Teach scribes and sustain artisan dynasties
group: people
status: planned
priority: P3
depends: -
sources: roadmap/overview.md

### Description
Explore scribal schools and craft apprenticeships across generations. Let skilled families influence the reputation of the city.

### Acceptance criteria
Trace a named teacher, pupil and finished work across two generations. Verify relationships and skill records after loading.

## perf-city-2000 | Benchmark cities from 250 to 2,000 residents
group: performance
status: planned
priority: P2
depends: -
sources: roadmap/reports/2026-12-04-camera-orbit.md

### Description
At 4× aim for 60 FPS at 250 and 500 residents, 45–60 at 1,000 and at least 30 at 1,500 and 2,000. Keep individual residents and cargo simulated.

### Next step
Repeat each one-minute run with HUD and autosave enabled. Report CPU timings separately from rendered FPS.

### Acceptance criteria
Publish hardware, quality, resident and building counts, frame times, actual calendar speed, input latency and memory for stationary, orbit, crowd and district views. Mark missed targets explicitly. Verify identities, assignments and freight after reload.

## temple-mentor | Let a temple mentor bring candidates for inspiration
group: godhood
status: planned
priority: P2
depends: -
sources: GAME_DESIGN.md; management.js

### Description
Train a resident as a priest-mentor at an advanced temple. The mentor finds a neighbour whose aptitude suits a profession, walks to meet them and escorts them to the temple. At the altar the mentor addresses the player. “Look, my god. This resident has a gift for weaving. Will you inspire them?”

The player delegates the search and keeps the decision. Show the candidate's name, aptitude, suggested profession, current work, faith cost and chance of acceptance. Offer Inspire, Later and Decline. Keep manual inspiration available.

### Evidence
The [Disc of Enheduanna from Ur](https://collections.penn.museum/collections/object/293415) provides context for priestly service around 2300 BCE. The mentoring role and talent search are proposed game mechanics.

### Next step
Prototype a single pending invitation per mentor. Test whether prioritising professions with vacancies helps players find suitable residents. Decide the temple upgrade and training cost after playtesting.

### Acceptance criteria
The pair walks on the map. A delivery finishes before an invitation, and meals and emergencies take priority. Save and reload preserve both identities and the pending decision. Declining or deferring spends no faith. Confirming rechecks eligibility and calls the existing inspiration action exactly once with its usual cost, chance and consequences. Avoid repeat invitations after refusal. Verify at 4× in a city of 1,000 residents.
