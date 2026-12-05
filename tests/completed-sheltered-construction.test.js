import {strictScenario} from '../scenario-profiles.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,build,decode,encode} from '../engine.js';
import {finishConstruction,workRequired} from '../construction.js';
import {syncCitizens} from '../workforce.js';

test('completion releases a sheltered builder without moving their shelter or changing cargo',()=>{
 const s=createGame({start:'established'});
 assert.equal(build(s,'house',10,9).ok,true);
 const site=s.buildings.at(-1),c=s.citizens[0],home=c.home;
 Object.assign(c,{phase:'blocked',floodShelter:home,site:'10,9',sitePort:'10,9',siteDuty:'builder',store:home,cargo:{stone:2},buildCargo:{}});
 site.construction.delivered={...site.construction.required};
 site.construction.remaining=Object.fromEntries(Object.keys(site.construction.required).map(k=>[k,0]));
 site.construction.work=workRequired(site);
 const identity={id:c.id,home:c.home,cargo:structuredClone(c.cargo),shelter:c.floodShelter};
 assert.equal(finishConstruction(s),true);
 syncCitizens(s);
 assert.equal(c.site,null);
 assert.equal(c.sitePort,null);
 assert.equal(c.siteDuty,null);
 assert.deepEqual({id:c.id,home:c.home,cargo:c.cargo,shelter:c.floodShelter},identity);
});

test('loading recovers only an empty stale completed-site assignment in an old sheltered save',()=>{
 const s=createGame({start:'established',scenario:strictScenario()});
 assert.equal(build(s,'house',10,9).ok,true);
 const site=s.buildings.at(-1),c=s.citizens[0],home=c.home;
 site.construction.delivered={...site.construction.required};
 site.construction.remaining=Object.fromEntries(Object.keys(site.construction.required).map(k=>[k,0]));
 site.construction.work=workRequired(site);
 finishConstruction(s);syncCitizens(s);
 Object.assign(c,{phase:'blocked',floodShelter:home,site:'10,9',sitePort:'10,9',siteDuty:'builder',store:home,cargo:{stone:2},buildCargo:{}});
 const restored=decode(encode(s));
 assert.ok(restored,'the original affected save must load without discarding the resident');
 const loaded=restored.citizens.find(p=>p.id===c.id);
 assert.equal(loaded.site,null);
 assert.equal(loaded.floodShelter,home);
 assert.deepEqual(loaded.cargo,{stone:2});
 assert.deepEqual(decode(encode(restored)),restored);
 const missing=structuredClone(s);missing.citizens[0].site='63,63';assert.equal(decode(encode(missing)),null);
 const loadedCargo=structuredClone(s);loadedCargo.citizens[0].buildCargo={clay:1};assert.equal(decode(encode(loadedCargo)),null);
});
