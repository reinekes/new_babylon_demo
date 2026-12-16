# New Babylon · Miracles in the landscape

## land-gifts-20261216 | Rain on the fields and fish in the river

date: 2026-12-16
type: report
release: land-gifts-20261216
commit: 769f4a45999af9ffc6d657ed4c4cea6c753d1c0d
groups: people; performance
source: GAME_DESIGN.md

### Watch the WebGL city

[Watch all 17 effects](../../docs/playtest/2026-12-16/landscape.mp4) or [compare the stills](../../docs/playtest/2026-12-16/landscape.jpg). The silent reel uses three seconds of live gameplay per scene with optional Russian subtitles. It combines two recordings, including a second river pass for foam visibility. Capture caused uneven frame pacing. The last still is the paid Cat ceremony.

| Time | Miracle | What changes |
| --- | --- | --- |
| 0:00 | Bountiful catch | Fish turn through their leaps and splash back into the channel. |
| 0:03 | Breath of the earth | Green shoots spread across nearby plots. |
| 0:06 | Heavenly rain | Slanted rain falls on the neighbourhood and leaves ripples. |
| 0:09 | Inanna’s protection | Mice scatter away from the granary. |
| 0:12 | Awakening of the deep | Jets rise from the river and fall back into it. |
| 0:15 | Memory of the earth | Remnants of an earlier courtyard rise through the dust. |
| 0:18 | Cat | A preview cat chases a mouse. The paid ceremony uses the existing cat. |
| 0:21 | Abundance | Golden heads of grain fill the plots. |
| 0:24 | Blessing | Flowers open along lanes and petals swirl near residents. |
| 0:27 | Hands of the creator | Flames and sparks surround jars in the pottery yard. |
| 0:30 | Favourable wind | Gusts bend the crop and carry leaves. |
| 0:33 | Revelation | Lamps appear along the lanes near a shrine. |
| 0:36 | Quiet hearts | A flock of pale birds crosses the market. |
| 0:39 | Golden radiance | Sunbeams sweep over the shrine. |
| 0:42 | Call of new residents | Pack animals bring household goods towards the settlement. |
| 0:45 | Wisdom of the stars | Falling stars leave shimmering reflections and splashes. |
| 0:48 | Command the clay | Bricks settle into courses near a brickyard. |

The [Standard of Ur](https://www.britishmuseum.org/sites/default/files/2019-09/Visit_Mesopotamia_KS2b.pdf#page=14) provided context for pack animals. The temporary transformations are artistic interpretations. The visual layer does not change harvests, weather rules, cargo, identities or save data.

### Verification

Run `MIRACLE_LANDSCAPE=1 node scripts/abundance-webgl.mjs docs/playtest/2026-12-13/courtyards/progress.json 120` from the repository root with Chrome. The [unrecorded benchmark](../../docs/playtest/2026-12-16/landscape.json) checks 13 free previews against the original save bytes, then directly invokes all 17 production visuals, including four locked powers. It checks active geometry, vertex motion, simulation progress, cleanup and save round-trip. Only Cat was separately cast through the paid interface.

Over 141.70 seconds at 4× the game averaged 33.48 rendered FPS and effective 3.95×. Population rose from 1,006 to 1,007. The seven deaths were natural. No context loss or retained effect meshes, lights or materials. 100 targeted tests passed.
