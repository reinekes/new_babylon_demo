import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,build,decode,encode} from '../engine.js';
import {strictScenario} from '../scenario-profiles.js';
import {advanceWorkers,networkFor,syncCitizens,invalidateAssignments} from '../workforce.js';

test('a hungry builder releases an empty construction assignment when collecting household food',()=>{
 const s=createGame({start:'established',mode:'mature',scenario:strictScenario()});
 s.event=null;s.resources.clay=1000;s.resources.reed=1000;
 assert.equal(build(s,'house',10,9).ok,true);
 s.simTime=s.seasonElapsed=10;
 const c=s.citizens.find(c=>c.site);
 c.role='builder';
 for(const b of s.buildings)if(b.type==='house')b.pantry=20;
 advanceWorkers(s,.1);
 const port=networkFor(s).ports.find(p=>p.building.x===10&&p.building.y===9);
 Object.assign(c,{phase:'constructing',x:port.x,y:port.y,hunger:80,buildCargo:{}});
 s.buildings.find(b=>`${b.x},${b.y}`===c.home).pantry=0;
 advanceWorkers(s,.1);
 assert.equal(c.pantryTrip,true);
 assert.ok(['toPantrySupply','toPantryHome','blocked'].includes(c.phase),c.phase);
 assert.equal(c.site,null);
 assert.equal(c.sitePort,null);
 assert.equal(c.siteDuty,null);
 assert.deepEqual(c.buildCargo,{});
 assert.ok(s.buildings.find(b=>b.x===10&&b.y===9).construction);
 for(let i=0;i<600&&!(c.pantryFood>0);i++)advanceWorkers(s,.1);
 assert.ok(c.pantryFood>0,'the builder physically collects food');
 const payload=structuredClone({food:c.pantryFood,origin:c.pantryOrigin,grain:c.grainPantry,gift:c.giftPantry,fish:c.fishPantry});
 invalidateAssignments(s);syncCitizens(s);
 assert.equal(c.site,null);
 assert.deepEqual({food:c.pantryFood,origin:c.pantryOrigin,grain:c.grainPantry,gift:c.giftPantry,fish:c.fishPantry},payload);
});

test('loading a legacy meal trip releases its empty construction assignment and keeps its food',()=>{
 const s=createGame({start:'established',scenario:strictScenario()});
 assert.ok(build(s,'house',10,9).ok);
 const c=s.citizens.find(c=>c.site),site=c.site;
 Object.assign(c,{phase:'toPantryHome',pantryTrip:true,pantryFood:.8,store:null,cargo:{},buildCargo:{}});
 const control=structuredClone(s);Object.assign(control.citizens.find(p=>p.id===c.id),{site:null,sitePort:null,siteDuty:null});
 assert.ok(decode(encode(control)),'the food trip itself is a valid save');
 const loaded=decode(encode(s));assert.ok(loaded);
 const restored=loaded.citizens.find(p=>p.id===c.id);
 assert.equal(restored.site,null);assert.equal(restored.pantryFood,.8);assert.equal(restored.pantryTrip,true);
 assert.ok(loaded.buildings.find(b=>`${b.x},${b.y}`===site).construction);
 assert.deepEqual(decode(encode(loaded)),loaded);
 const bad=structuredClone(s);bad.citizens.find(p=>p.id===c.id).site='63,63';assert.equal(decode(encode(bad)),null);
});
