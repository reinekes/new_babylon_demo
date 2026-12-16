# New Babylon · Divine guidance

## temple-mentor-20261216 | A priest brings a candidate to the temple

date: 2026-12-16
type: report
release: temple-mentor-20261216
commit: 39db05e5b964d1653f16c18319b755edffbae14e
completed: temple-mentor
groups: godhood; people; performance
source: GAME_DESIGN.md

### Using the mentor

Open a level II or III shrine or a Great Ziggurat with an assigned priest. Choose Train. Training takes four simulation seconds at the temple. One mentor serves the city. Training uses the priest's time and costs no extra faith.

The mentor looks for a reachable adult who has an innate aptitude and no calling. The search favours short journeys and work that matches the aptitude. It skips loaded workers and checks the round trip before dinner. The priest and candidate [walk together](../../docs/playtest/2026-12-16/mentor-escort.jpg).

At the [invitation](../../docs/playtest/2026-12-16/mentor-ready.jpg), check the resident's current job, aptitude, faith price and chance of acceptance. Inspire uses the normal action. Later keeps the [request at the temple](../../docs/playtest/2026-12-16/mentor-later.jpg) without holding either person there. Decline spends nothing and excludes that candidate for this mentor's term. Manual inspiration remains available.

The [Disc of Enheduanna from Ur](https://collections.penn.museum/collections/object/293415) dates to around 2300 BCE and provides context for priestly service. The mentor's training, selection and invitation are game mechanics.

### Verification

The 1,006-resident courtyards save had only level I shrines. The test confirmed the lock and staged a level II shrine at 31,29 on a disposable copy. The upgrade economy was outside this check. Priest 1344 escorted candidate 1657, a prospective scribe. Deferral cost nothing and confirmation spent two faith. A separate WebGL run resumed during the meeting and reached the same decision. The pending save round-tripped byte for byte.

Chrome WebGL 2 with the worker enabled ran at selected 4×. The full interaction with screenshots averaged 28.76 FPS at effective 3.58×. The shorter resumed capture averaged 18.35 FPS at effective 2.60×. Without capture the street benchmark averaged 32.00 FPS at effective 3.93× over 50.96 seconds. Population started and ended at 1,006. Seven deaths were natural. No fallback or worker conflict was reported.

171 targeted tests passed, including migration, worker parity, freight priority, meal interruption, refusal, save recovery and duplicate confirmation.
