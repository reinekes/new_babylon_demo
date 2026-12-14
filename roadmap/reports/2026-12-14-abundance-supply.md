# Abundance · Repairs, threshing and drinking water

## abundance-supply-20261214 | Courtyards at 4×

date: 2026-12-14
type: report
release: abundance-supply-20261214
commit: 7f53f05bfeef456b62800bbc86684204b61a3884
completed: economy-settlement-1000
groups: economy; people; reliability
source: GAME_DESIGN.md

### Two years from one save

The [Courtyards run](2026-12-14-abundance.md) reached 1,006 residents in spring of year 105. Both comparisons started from that same JSON file. Its SHA-256 was `1c53c7c9a8a6e03b2975c32c33e009a3ea4b4c2d4392119c59e2148b64ddbe65`. The control used f02cec1c. Each branch advanced 6,000 steps of 0.1 seconds at 4×. The simulation ran without new orders, miracles, population edits or grants. Both started with the same active bonuses, stocks and workers. Every final save reloaded byte for byte.

| Measure | Control | Updated |
| --- | ---: | ---: |
| Repairs and vessels used | 8 | 54 |
| Blunt sickles at the end, out of 86 | 85 | 44 |
| Cut with a sharp edge | 589.7 | 909.2 |
| Cut with a blunt edge | 6,727.6 | 6,524.2 |
| Left standing and spoiled | 853.3 | 919.5 |
| Grain threshed | 11,066.4 | 12,802.4 |
| Sheaves remaining | 32,079.2 | 30,459.3 |
| Water delivered | 17,169 | 19,963 |
| Mean residents at thirst ≥90 per step | 35.61 | 5.04 |
| Peak residents with missed meals | 8 | 6 |
| Residents with missed meals at finish | 2 | 0 |
| Starvation deaths | 0 | 0 |
| Population at finish | 1,008 | 1,011 |

[Control log](../../docs/playtest/2026-12-14/control.ndjson) and [updated log](../../docs/playtest/2026-12-14/final.ndjson). The script counts edge resets and vessels used separately. It checks that opening sheaves plus newly cut barley equal closing sheaves plus threshed grain. Severe thirst exposure sums resident counts at each fixed step. The three northern homes at (27,1), (27,4) and (27,7) peaked at one severely thirsty resident across those homes in each branch.

### What changed

- A field orders one spare when one full cut remains. A potter can dispatch a real vessel to a blunt sickle without an intermediate warehouse. Existing shipments still reserve their cargo. Fitting the spare costs a work cycle and consumes the vessel, including between harvests.
- A full output store used to block a seed trip or repair. The seed buffer now works independently. A smaller threshing batch can fill remaining output space without converting excess sheaves. Nearby households can order unreserved grain directly.
- First dinners retain priority. A stocked household waits to combine small top-ups. The dispatcher sizes crews using the actual hand load, since two porters sent for one small order delayed other jobs.
- A courier returning empty used to block the next water run. Deliveries now consider remaining days of supply and road length. The short calendar allows half a day of lead time for refills. No water is credited until it arrives.

### Remaining risks

After the first year the updated settlement still had 36,317 sheaves, up from 35,828. The backlog declined over the full two years. Harvest size changed substantially as the starting rain, haste and fertility expired. Only 28 of 86 fields had canal coverage at the initial snapshot. The lower final backlog alone cannot establish long-term self-sufficiency.

The updated branch cut 116 more units but lost 66 more standing units. Keep the existing yield, tool life and carrying limits. Next, measure where field crews spend the last harvest day and compare staggered sowing and canal maintenance across seeds. The city still experienced isolated missed meals and severe thirst. A complete pre-harvest capacity forecast remains open.

### One year in WebGL

The [browser trace](../../docs/playtest/2026-12-14/webgl-final.json) covers a separate year on the same save at 4× in headless Chrome with WebGL 2, Apple M5 Metal and a 1440 × 623 canvas. The browser recorded 10,764 frames over 303.77 seconds (35.43 FPS on average). One life analytics conflict triggered a 531 ms replay. There were no worker fallbacks or lost contexts. Reload passed.

The city grew from 1,006 to 1,013. All 16 deaths were natural. All homes, stores and assigned jobs were connected at both endpoints. No sampled check recorded a missed dinner. One of twelve northern samples recorded one severely thirsty resident. Across the city 10 were still severely thirsty at the end. Crews repaired 40 sickles and threshed 5,535 units. Sheaves rose from 35,828 to 36,630. The browser uses variable frame intervals, so use the fixed-step runs above for the comparison.

### Completed task as originally recorded

#### economy-settlement-1000 | Reach 1,000 residents without starvation
group: economy
status: verify
priority: P0
depends: -
sources: GAME_DESIGN.md; roadmap/reports/2026-11-25-settlement-1000.md

#### Description
Test survival from the first twelve founders through sustained growth.

#### Evidence
[Courtyards](2026-12-14-abundance.md) reached 1,006 from 12 founders. All 950 deaths were from old age. All homes, stores and assignments share a connected network. Reload and 4× simulation passed. The older city had 119 starvation deaths.

#### Next step
Import the verified save in WebGL and inspect the northern water routes and work access in the rendered valley.

#### Acceptance criteria
A fresh 3D valley has 1,000 living residents, connected districts, reachable work for every able worker and zero starvation deaths since founding. Export and reload the city without test grants.
