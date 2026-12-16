import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,encode} from '../engine.js';
import {strictScenario} from '../scenario-profiles.js';
import {buildingKey} from '../definitions.js';
import {assignWorkplace} from '../management.js';
import {syncCitizens,invalidateAssignments} from '../workforce.js';
import {clayRemaining,takeClay} from '../clay-stock.js';
import {availableExtractionSources} from '../extraction-stock.js';
import {outputCapacity,productionOutputFits} from '../building-inventory.js';
import {claySites} from '../production-map.js';

function setup(){
 const s=createGame({start:'established',mode:'mature',scenario:strictScenario()});
 const b=s.buildings.find(b=>b.type==='clay');
 return {s,b,sites:availableExtractionSources(s,b)};
}

test('depletion releases permanent assignments without changing the worker or goods',()=>{
 const {s,b,sites}=setup(),key=buildingKey(b);
 const c=s.citizens.find(v=>v.workplace===key)||s.citizens.find(v=>assignWorkplace(s,v.id,key).ok);
 assert.equal(c.workplace,key);
 const identity=[c.id,c.role,c.calling],goods={...s.resources};
 for(const d of sites)takeClay(s,d.x,d.y,1e5);
 invalidateAssignments(s);syncCitizens(s);
 assert.ok(!c.workplace);
 assert.deepEqual([c.id,c.role,c.calling],identity);
 assert.deepEqual(s.resources,goods);
 assert.match(assignWorkplace(s,c.id,key).reason,/исчерпана/);
});

test('an inspired pit can store its precise last half unit',()=>{
 const {s,b,sites}=setup();
 s.buffs.inspiration=10;
 b.workshopStock.output.clay=outputCapacity(b)-.5;
 assert.equal(productionOutputFits(s,b),false);
 for(const d of sites)takeClay(s,d.x,d.y,clayRemaining(s,d.x,d.y)-.5);
 assert.equal(productionOutputFits(s,b),true);
 b.workshopStock.output.clay+=.1;
 assert.equal(productionOutputFits(s,b),false);
});

test('prospecting is read-only and excludes occupied and depleted deposits',()=>{
 const {s,b}=setup(),before=encode(s),sites=claySites(s);
 assert.equal(encode(s),before);
 assert.ok(sites.length);
 assert.ok(!sites.some(d=>d.x===b.x&&d.y===b.y));
 const [d]=sites;
 takeClay(s,d.x,d.y,1e5);
 assert.ok(!claySites(s).includes(d));
});
