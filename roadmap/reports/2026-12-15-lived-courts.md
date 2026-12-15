# New Babylon · Courtyard homes

## lived-courts-20261215 | Six level I household layouts

date: 2026-12-15
type: report
release: lived-courts-20261215
commit: b42c0539e4ff3496a9d0bce74fd95d460622dfe7
groups: people; performance
source: GAME_DESIGN.md

### Street and courtyard views

Compare the [previous street](../../docs/playtest/2026-12-15/streetAfter.png) with the [updated street](../../docs/playtest/2026-12-15/courtsFinal-street.png) and the [entrances](../../docs/playtest/2026-12-15/courtsFinal-front.png). The original [level I shell](../evidence/2026-11-18/building-models/house.webp) still provides the doorway, ladder, walls and roof. The renderer adds plaster finishes, shade frames, textiles, work tables, pots and shelves. Layouts follow lot coordinates. Moving families and reloading the city leave them in place. Decorative objects supply no goods. Purchased mats retain their own visible upgrades.

[Archaeological evidence from Abu Salabikh](https://people.bu.edu/chamley/HSFref/Ur2012CompanionArchANE.pdf#page=10) supports courtyard houses of varying sizes. These furnishings and their positions are artistic interpretations.

### Verification

The 1,006-person save contains 178 level I houses. The six variants appear on 33, 27, 27, 33, 28 and 30 lots respectively. Higher levels and starter huts retain their existing look.

The [WebGL replay](../../docs/playtest/2026-12-15/courtsFinal.json) ran at 4× on Chrome with a 1440 × 663 drawing buffer. After inspecting both sides of the street, the camera returned to lot 35,59 at radius 23 and beta 1.15. The scene averaged 33.72 draws per second over 50.11 real seconds. Population stayed at 1,006 with no new deaths, missed dinners, worker conflicts or fallbacks. Save round-trip passed. This is a fixed-camera sample. The 287 targeted checks included template separation, stock independence and lot bounds.
