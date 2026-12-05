import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {decode,encode} from '../engine.js';
import {advanceFuneral,validateFuneral} from '../funerals.js';
import {recoverUnstartedFuneralRoute} from '../desert-funeral.js';
const raw=gunzipSync(fs.readFileSync(new URL('./fixtures/legacy-v36-unstarted-funeral.json.gz',import.meta.url))).toString();
const fixture=()=>JSON.parse(raw);

test('a real unstarted family rite replans only its future procession around a new site',()=>{
 const original=fixture(),s=decode(raw);assert.ok(s);
 const expected=structuredClone(original);expected.funeral.procession=s.funeral.procession;
 assert.deepEqual(s,expected,'all recorded identities, positions, cargo and rite progress stay unchanged');
 assert.notDeepEqual(s.funeral.procession,original.funeral.procession);
 assert.deepEqual(s.funeral.procession[0],original.funeral.gather);
 assert.deepEqual(s.funeral.procession.at(-1),original.funeral.boundary);
 const saved=encode(s);assert.equal(encode(decode(saved)),saved,'a valid route is never rewritten');
 const ids=s.citizens.map(c=>c.id),cargo=s.citizens.map(c=>[c.cargo,c.buildCargo]),time=s.simTime,seen=new Set();
 for(let i=0;i<2000&&s.funeral;i++){seen.add(s.funeral.stage);advanceFuneral(s,.1);if(s.funeral)assert.equal(validateFuneral(s),true);}
 assert.equal(s.funeral,null);assert.ok(seen.has('procession')&&seen.has('returning'));
 assert.deepEqual(s.citizens.map(c=>c.id),ids);assert.deepEqual(s.citizens.map(c=>[c.cargo,c.buildCargo]),cargo);assert.equal(s.simTime,time);
});

for(const [name,mutate] of [
 ['a started body',s=>{s.funeral.bierProgress[0]=.1;}],
 ['a shifted coffin',s=>{s.funeral.coffin.x+=.1;}],
 ['an active procession',s=>{s.funeral.stage='procession';}],
 ['an invalid actor route',s=>{s.funeral.actors[0].route[1]={x:31,y:26};}],
 ['an actor inside the new site',s=>{const c=s.citizens.find(c=>c.id===s.funeral.actors[0].id);c.x=31;c.y=26;}],
 ['a loaded actor',s=>{s.citizens.find(c=>c.id===s.funeral.actors[0].id).cargo={food:1};}],
 ['a completed obstruction',s=>{delete s.buildings.find(b=>b.x===31&&b.y===26).construction;s.capacity+=8;}],
 ['a changed deceased identity',s=>{s.funeral.deceased[0].id=-1;}],
])test(`repair rejects ${name}`,()=>{const s=fixture();mutate(s);const before=structuredClone(s);assert.equal(recoverUnstartedFuneralRoute(s),false);assert.deepEqual(s,before);assert.equal(decode(JSON.stringify(s)),null);});
