# New Babylon · Living City

## living-streets-20261216 | Encounters in the streets

date: 2026-12-16
type: report
release: living-streets-20261216
commit: 00866e1f8450869cc1cc5ec70c1eedc6be095e4a
groups: people; performance
source: GAME_DESIGN.md

### Watch the streets

[Watch four close views](../../docs/playtest/2026-12-16/streets.mp4) or [compare the frames](../../docs/playtest/2026-12-16/streets.jpg). The silent 12-second edit uses a closer test camera than normal play. The merchant gestures while trading. Neighbours exchange greetings on the move. Children who stop near one another clap in rhythm. A seated resident rests under the awning. The game keeps existing routes, jobs and deliveries.

[Scenes from Ur in the British Museum teaching collection](https://www.britishmuseum.org/sites/default/files/2019-09/Visit_Mesopotamia_KS2b.pdf#page=14) inform the setting. The gestures and games are artistic interpretations.

### WebGL checks

Chrome WebGL 2 ran the courtyards progress save at 4×. The capture tracked the Uruk merchant and residents 1952, 1692 and 1879. Each right hand changed height during observation. The camera can lose fast-moving pairs. Rain kept morning visitors at the threshold, so the outdoor stretch was checked by a unit test only. The recorded pass averaged 28.82 FPS with capture and tracking enabled. A longer exploratory pass ended with 1,005 residents. Its final population change was not classified.

Without capture, the street benchmark averaged 33.25 FPS over 50.10 seconds at an effective 4.00×. The earlier build measured 34.32 FPS in one matching run. Repeat measurements are needed to distinguish a regression from run variation. Population stayed at 1,006 and the death counter stayed at 950. No reported fallbacks or conflicts. The final save reloaded byte for byte.

### Save recovery

A failed intermediate reload also reproduced without rendering. A shrine held 199.98349452346207 food while the last grain label ended at 199.9834945336425. Positive deductions below the tracking threshold now move the offsets. Loading can trim a trailing label overhang up to 0.0000001 on an otherwise valid store queue. Physical stock remains untouched. The rejected city recovered and its next save round trip was byte-stable. All 339 targeted tests passed.
