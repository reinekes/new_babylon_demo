import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {decode} from '../../engine.js';
import {enableCareerRules} from '../../professions.js';
import {useOneDayCalendar} from '../../calendar.js';
import {workforceStats} from '../../workforce.js';
import {applyEdits, fingerprint} from './state-delta.mjs';

// Reproduce the first rejected presentation replay without a browser. The HUD
// calls workforceStats during startup and on its 350 ms refresh cadence.
const fixture = new URL('../../roadmap/evidence/2026-12-02/settlement/year202-pop1004.json',import.meta.url);
const movement = new URL('../../roadmap/evidence/2026-12-04/performance/city-playback/movement.json.gz',import.meta.url);
const raw = await readFile(fixture,'utf8');
const compressed = await readFile(movement);

function check(refreshHud) {
  const state = enableCareerRules(useOneDayCalendar(decode(raw)));
  const tape = JSON.parse(gunzipSync(compressed));
  const person = state.citizens.find(c => c.id === 2762);
  let clock = 0, lastRefresh = 0;
  const phaseChanges = [];
  if (refreshHud) workforceStats(state);
  for (const [i,frame] of tape.frames.entries()) {
    clock += tape.intervals[i];
    applyEdits(state,tape.paths,frame.edits);
    const actual = fingerprint(state);
    if (actual !== frame.pose) return {matchingFrames:i,mismatch:{frame:i,expected:frame.pose,actual},phaseChanges};
    if (refreshHud && clock-lastRefresh>350) {
      const previous = person.phase;
      workforceStats(state);
      if (person.phase !== previous) phaseChanges.push({frame:i,id:person.id,previous,current:person.phase});
      lastRefresh = clock;
    }
  }
  return {matchingFrames:tape.frames.length,mismatch:null,phaseChanges};
}

const control = check(false), hud = check(true);
assert.equal(control.matchingFrames,250);
assert.deepEqual(hud.mismatch,{frame:98,expected:'1621156b',actual:'cba70f85'});
assert.deepEqual(hud.phaseChanges,[{frame:97,id:2762,previous:'toWork',current:'toHome'}]);
console.log(JSON.stringify({control,hud}, null, 2));
