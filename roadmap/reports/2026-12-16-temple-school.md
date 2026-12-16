# New Babylon · Learning a craft

## temple-school-20261216 | A temple school for young residents

date: 2026-12-16
type: report
release: temple-school-20261216
commit: 43be079b86fccbb098d5988e0c292409bdc9e64b
groups: godhood; people; performance
source: GAME_DESIGN.md

### Open the school

Train a priest at a level II or III shrine or a Great Ziggurat. Open the temple card and select Open school. The school continues looking for pairs until stopped. There is one class at a time. Both participants have to walk to the temple. They give up time they could have spent working. Meals, emergencies and existing deliveries have priority.

The priest looks for a resident aged 10–24 whose innate aptitude matches a master's craft. A master must be at least 30, hold that calling and have a matching job or workplace. Age and employment stand in for years of practice. Medical training remains separate.

During the [lesson](../../docs/playtest/2026-12-16/school-lesson.jpg) the pupil repeats the master's gestures. The [graduate](../../docs/playtest/2026-12-16/school-graduate.jpg) retains the teacher's identity and craft. From age 16 the matching work rate is multiplied by 1.10 once. The existing inspiration, aptitude and tool factors still apply. The school does not grant a calling, change assignments or charge faith.

[Research on ceramic production under Ur III](https://riviste.unimi.it/index.php/enkiandptah/article/view/27311) provides workshop context. The temple school, aptitude search, age limits and bonus are game design choices.

### WebGL verification

The test used the same 1,006-resident courtyards city from the mentor test save, with a staged level II shrine at 31,29 and an already trained priest. The original save was untouched. The test did not cover paying for an upgrade.

Chrome WebGL 2 with the worker and 4× selected matched teacher 1803 with pupil 1616 for brickmaking. Both actors reached their lesson poses. A second run loaded the trip in progress and awarded the same qualification. Travel and graduation saves reloaded byte for byte. The short capture runs averaged 10.96 and 15.60 FPS at effective 2.78× and 2.67×. They included inspector updates, screenshots and save checks.

The separate street benchmark with an active school ran for 51.26 seconds at 32.17 FPS and effective 3.91×. Population began and ended at 1,006. All seven recorded deaths were natural. No worker fallback or conflict was reported. 273 targeted tests passed, including child tuition, multiplier stacking, interruption and validation of forged awards.
