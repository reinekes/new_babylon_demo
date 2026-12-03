import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,advanceTime,encode,decode} from '../engine.js';
import {strictScenario} from '../scenario-profiles.js';
import {forestFor,forestStock,takeWood,restForest} from '../forest-stock.js';
import {stampBuildingCompletion} from "../building-chronology.js";
import {syncCitizens} from "../workforce.js";
import {closeForestForRest} from "../management.js";

test('two lumber yards share the nearest grove, which needs three days of explicit rest',()=>{
 const s=createGame({start:'established',mode:'mature',scenario:strictScenario()});
 const grove=s.world.deposits.find(d=>d.kind==='forest');
 const first=forestFor(s,grove.x,grove.y),second=forestFor(s,grove.x+1,grove.y);
 assert.equal(first,second);
 const total=forestStock(s,first).stock;
 assert.equal(takeWood(s,first,total-1),total-1);
 assert.equal(takeWood(s,second,4),1);
 assert.equal(takeWood(s,second,4),0);
 assert.equal(restForest(s,first),true);
 const raw=encode(s),loaded=decode(raw);
 assert.ok(loaded);assert.equal(encode(loaded),raw);
 loaded.simTime=179.99;
 assert.equal(takeWood(loaded,first,4),0);
 loaded.simTime=180;
 assert.equal(forestStock(loaded,first).stock,24);
 assert.equal(takeWood(loaded,second,4),4);
 assert.equal(forestStock(loaded,first).stock,20);
});

test('actual logging spends the last partial load, and the yard can close the shared grove',()=>{
 const s=createGame({start:'established',mode:'mature',scenario:strictScenario()});
 const site=s.world.deposits.find(d=>d.kind==='forest'&&d.x<12);
 const yard={type:'logging',x:site.x,y:site.y,level:1};
 s.buildings.push(yard);stampBuildingCompletion(s,yard);syncCitizens(s);
 const key=forestFor(s,yard.x,yard.y);
 takeWood(s,key,forestStock(s,key).stock-.5);
 for(let i=0;i<450&&forestStock(s,key).stock>0;i++)advanceTime(s,.1);
 assert.equal(forestStock(s,key).stock,0);
 assert.equal(s.citizens.reduce((n,c)=>n+(c.cargo?.wood||0),0)+(yard.workshopStock?.output?.wood||0)+s.resources.wood,20.5);
 assert.ok(closeForestForRest(s,yard).ok);
 const raw=encode(s),saved=decode(raw);
 assert.ok(saved);assert.equal(encode(saved),raw);
 assert.equal(forestStock(saved,key).resting,true);
});

test('season forecast caps wood at the shared current grove stock',async()=>{
 const {seasonBalance}=await import('../season-balance.js');
 const s=createGame({start:'established',mode:'mature',scenario:strictScenario()});
 const site=s.world.deposits.find(d=>d.kind==='forest'&&d.x<12);
 const yard={type:'logging',x:site.x,y:site.y,level:1};
 s.buildings.push(yard);stampBuildingCompletion(s,yard);syncCitizens(s);
 const key=forestFor(s,yard.x,yard.y);
 takeWood(s,key,forestStock(s,key).stock-.5);
 const before=encode(s);
 assert.equal(seasonBalance(s).wood.income,.5);
 assert.equal(encode(s),before);
 takeWood(s,key,.5);
 assert.equal(seasonBalance(s).wood.income,0);
});

test('four queued loads empty the yard and retain the delivered wood after reload',async()=>{
 const {initializeBuildingInventory}=await import('../building-inventory.js');
 const {requestTransfer}=await import('../district-logistics.js');
 const {setCitizenRole}=await import('../management.js');
 const s=createGame({start:'established',mode:'mature',scenario:strictScenario()});
 const grove=s.world.deposits.find(d=>d.kind==='forest'&&d.x<12);
 const yard={type:'logging',x:grove.x,y:grove.y,level:1};
 s.buildings.push(yard);stampBuildingCompletion(s,yard);syncCitizens(s);
 initializeBuildingInventory(s);
 yard.workshopStock.output.wood=24;
 for(const c of s.citizens.filter(c=>c.age>=16).slice(0,4))assert.ok(setCitizenRole(s,c.id,'carrier').ok);
 for(let i=0;i<4;i++)assert.ok(requestTransfer(s,`${yard.x},${yard.y}`,'9,8','wood',6,{automatic:true}).ok);
 const initial=s.resources.wood;
 for(let i=0;i<600&&s.resources.wood<initial+24;i++){s.event=null;advanceTime(s,.1);}
 assert.deepEqual(s.district.jobs.filter(q=>q.resource==='wood').map(q=>q.delivered),[6,6,6,6]);
 assert.equal(yard.workshopStock.output.wood||0,0);
 assert.equal(decode(encode(s))?.resources.wood,initial+24);
});
