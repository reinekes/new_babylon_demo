import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createGame,build,advanceTime,encode,decode} from '../engine.js';
import {strictScenario} from '../scenario-profiles.js';
import {floodFootprint} from '../river-flood.js';
import {rerouteCitizens} from '../workforce.js';
import {cancelConstruction} from '../management.js';
const raw=gunzipSync(fs.readFileSync(new URL('./fixtures/legacy-v36-ended-flood-reroute.json.gz',import.meta.url))).toString();

test('rerouting keeps the physical flood evacuation and its cargo owner intact',()=>{
 const s=createGame({start:'established',mode:'mature',scenario:strictScenario()});
 assert.ok(build(s,'house',10,9).ok);
 Object.assign(s,{year:4,tick:12,season:0,simTime:540,riverFlood:{year:4,along:6,bank:-1}});
 const c=s.citizens[0],id=c.id,[x,y]=[...floodFootprint(s,s.riverFlood)][0].split(',').map(Number);
 Object.assign(c,{x,y,phase:'toStore',route:[{x,y},{x:x-1,y}],routeIndex:1,cargo:{stone:2}});
 advanceTime(s,.1);
 assert.ok(c.floodShelter);assert.equal(c.phase,'blocked');
 const before=structuredClone(c);
 assert.ok(cancelConstruction(s,10,9).ok);
 rerouteCitizens(s);
 assert.deepEqual(c,before,'city commands must not replace the shelter route or travel phase');
 assert.equal(c.id,id);assert.deepEqual(c.cargo,{stone:2});
 s.season=1;delete s.riverFlood;
 const stock=s.resources.stone;
 for(let i=0;i<1000&&c.cargo.stone>0;i++){s.event=null;advanceTime(s,.1);}
 assert.equal(c.floodShelter,undefined);
 assert.equal(c.cargo.stone||0,0,'the retained load is physically delivered after the flood');
 assert.equal(s.resources.stone,stock+2);
 assert.equal(c.id,id);
});

test('a real ended-flood reroute save loses only its empty stale shelter markers',()=>{
 const original=JSON.parse(raw),loaded=decode(raw);assert.ok(loaded);
 const expected=structuredClone(original);
 for(const c of expected.citizens)if(c.floodShelter)delete c.floodShelter;
 assert.deepEqual(loaded,expected);
 assert.equal(encode(decode(encode(loaded))),encode(loaded));
 const c=loaded.citizens.find(c=>c.id===2),position={x:c.x,y:c.y};
 advanceTime(loaded,.1);
 assert.ok(Math.hypot(c.x-position.x,c.y-position.y)<.2,'return proceeds by walking');
 assert.ok(decode(encode(loaded)));
});

for(const [name,mutate] of [
 ['active flood',s=>{s.season=0;s.tick--;s.riverFlood={year:4,along:28,bank:-1};}],
 ['loaded courier',s=>{s.citizens.find(c=>c.floodShelter).cargo={stone:1};}],
 ['missing shelter',s=>{s.citizens.find(c=>c.floodShelter).floodShelter='63,63';}],
 ['shifted position',s=>{s.citizens.find(c=>c.floodShelter).x+=1;}],
 ['unrelated phase',s=>{s.citizens.find(c=>c.floodShelter).phase='working';}],
 ['changed route destination',s=>{s.citizens.find(c=>c.floodShelter).route.at(-1).x+=1;}],
 ['water waypoint',s=>{s.citizens.find(c=>c.id===2).route[2]={x:31,y:0};}],
 ['nonadjacent walking nodes',s=>{const c=s.citizens.find(c=>c.id===2);c.route[2]={...c.route.at(-1)};}],
])test(`ended-flood recovery rejects ${name}`,()=>{const s=JSON.parse(raw);mutate(s);assert.equal(decode(JSON.stringify(s))===null,true);});
