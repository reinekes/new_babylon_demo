import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,encode,decode} from '../engine.js';
import {initializeBuildingInventory,putProductionOutput} from '../building-inventory.js';
import {terrain} from '../world.js';
import {syncInventory} from '../inventory.js';
import {requestTransfer,indexDistrictJobs,validateDistricts,connectedStores,districtJobLimit} from '../district-logistics.js';

test('a growing city admits more than 128 distinct physical food routes without creating stock',()=>{
 const s=createGame({start:'established',centeredStart:true}),target={type:'granary',x:10,y:9,level:3};
 s.buildings.push(target);
 const candidates=[];
 for(let y=1;y<63&&candidates.length<200;y+=2)for(let x=1;x<=13&&candidates.length<200;x+=2){
  if(['water','void'].includes(terrain(x,y,s))||s.buildings.some(b=>b.x===x&&b.y===y))continue;
  const b={type:'fishing',x,y,level:1};s.buildings.push(b);candidates.push(b);
 }
 initializeBuildingInventory(s);syncInventory(s);
 const producers=candidates.filter(b=>connectedStores(s,`${b.x},${b.y}`,'10,9')).slice(0,140);
 assert.equal(producers.length,140);
 const before=s.resources.food;
 for(const b of producers){
  assert.ok(putProductionOutput(s,b,{food:1}));
  const result=requestTransfer(s,`${b.x},${b.y}`,'10,9','food',1,{automatic:true});
  assert.ok(result.ok,`${b.x},${b.y}: ${result.reason}`);
 }
 assert.equal(indexDistrictJobs(s).active,140);
 assert.equal(new Set(s.district.jobs.map(q=>q.source+'>'+q.target)).size,140);
 assert.equal(target.stock.food,0);
 assert.equal(producers.reduce((n,b)=>n+b.workshopStock.output.food,0),140);
 assert.equal(s.resources.food,before);
 assert.equal(indexDistrictJobs(s).incoming.get('10,9:food'),140);
 assert.ok(validateDistricts(s));
 const manualA=requestTransfer(s,'9,8','10,9','wood',1),manualB=requestTransfer(s,'9,8','10,9','wood',1);
 assert.ok(manualA.ok&&manualB.ok);assert.notEqual(manualA.id,manualB.id);
 // The save guard must accept the scaled live queue plus bounded history.
 for(let i=0;i<130;i++)s.district.jobs.push({...s.district.jobs[0],id:s.district.nextId++,remaining:0,delivered:1});
 assert.ok(validateDistricts(s));
 const loaded=decode(encode(s));assert.ok(loaded);assert.equal(encode(loaded),encode(s));
 // Historical automatic records have bounded memory too; a malformed oversized
 // array must not bypass that guard merely because the city has more buildings.
 const bad=structuredClone(s);
 bad.district.jobs=Array.from({length:4097},(_,i)=>({...s.district.jobs[0],id:i+1,remaining:0,delivered:1}));
 bad.district.nextId=4098;
 assert.equal(validateDistricts(bad),false);
});


test('queue capacity counts only operational supply endpoints and retains a hard ceiling',()=>{
 const small=createGame({start:'established'});
 assert.equal(districtJobLimit(small),128);
 const empty={buildings:[],citizens:[]};
 empty.buildings=Array.from({length:600},(_,i)=>({type:'house',x:i,y:0,level:1,construction:{kind:'new'}}));
 assert.equal(districtJobLimit(empty),128);
 for(const b of empty.buildings)delete b.construction;
 assert.equal(districtJobLimit(empty),2048);
});

test('demolishing unrelated empty endpoints does not invalidate already admitted transfers',async()=>{
 const {demolish}=await import('../management.js');
 const s=createGame({start:'established',centeredStart:true});
 s.buildings.push({type:'granary',x:10,y:9,level:3});
 const empty=[];
 for(let y=1;y<63&&districtJobLimit(s)<400;y+=2)for(let x=1;x<=13&&districtJobLimit(s)<400;x+=2){
  if(['water','void'].includes(terrain(x,y,s))||s.buildings.some(b=>b.x===x&&b.y===y))continue;
  const b={type:'fishing',x,y,level:1};s.buildings.push(b);empty.push(b);
 }
 initializeBuildingInventory(s);syncInventory(s);
 assert.equal(districtJobLimit(s),400);
 for(let i=0;i<400;i++)assert.ok(requestTransfer(s,'9,8','10,9','wood',.01,{automatic:true}).ok);
 assert.ok(decode(encode(s)));
 const original=[...s.district.jobs];
 for(const b of empty.slice(0,8))assert.ok(demolish(s,b.x,b.y).ok);
 assert.equal(districtJobLimit(s),368);
 assert.equal(indexDistrictJobs(s).active,400);
 assert.ok(validateDistricts(s),'a smaller admission limit must preserve preexisting legal orders');
 assert.ok(decode(encode(s)));
 for(const q of original)assert.equal(s.district.jobs.find(row=>row.id===q.id),q);
 assert.equal(requestTransfer(s,'9,8','10,9','wood',.01,{automatic:true}).ok,false,'the smaller admission limit still applies to new routes');
});
