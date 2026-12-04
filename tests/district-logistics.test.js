import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,advanceTime,encode,decode} from '../engine.js';
import {syncInventory,storeStock,putStock} from '../inventory.js';
import * as districts from '../district-logistics.js';
const setup=()=>{const s=createGame({start:'established'});s.buildings.push({type:'depot',x:10,y:9,level:1});syncInventory(s);return s;};
test('new local store starts empty and manual order does not teleport stock',()=>{const s=setup(),before=s.resources.food;assert.equal(storeStock(s,'10,9','food'),0);assert.ok(districts.requestTransfer(s,'9,8','10,9','food',10).ok);assert.equal(storeStock(s,'10,9','food'),0);assert.equal(s.resources.food,before);});
test('minimum and export rules protect donor stock; malformed orders are atomic',()=>{const s=setup();assert.ok(districts.setStoreMinimum(s,'9,8','food',95).ok);assert.equal(districts.requestTransfer(s,'9,8','10,9','food',10).ok,false);districts.setStoreMinimum(s,'9,8','food',0);districts.setStoreExports(s,'9,8',false);assert.equal(districts.requestTransfer(s,'9,8','10,9','food',1).ok,false);const before=encode(s);assert.equal(districts.requestTransfer(s,'9,8','9,8','food',1).ok,false);assert.equal(encode(s),before);});
test('real carriers bring local stock, and the same shipment survives save/load',()=>{const s=setup();districts.setStoreMinimum(s,'10,9','food',0);assert.ok(districts.requestTransfer(s,'9,8','10,9','wood',6).ok);let inHands=false;for(let i=0;i<600;i++){s.event=null;advanceTime(s,.1);if(s.citizens.some(c=>c.districtJob&&c.cargo.wood>0)){inHands=true;assert.ok(decode(encode(s)));}if(s.district.jobs.some(q=>q.resource==='wood'&&q.delivered>=6))break;}assert.ok(inHands);assert.equal(s.district.jobs.find(q=>q.resource==='wood').delivered,6);assert.ok(storeStock(s,'10,9','wood')>=6);assert.ok(decode(encode(s)));});
import {syncCitizens,invalidateAssignments,recoverCitizenCargo} from '../workforce.js';
import {river,terrain} from '../world.js';
import {setCitizenRole} from '../management.js';
function banks(){const s=createGame({start:'established'});s.buildings.push({type:'house',x:20,y:8,level:1},{type:'depot',x:21,y:8,level:1});syncInventory(s);districts.setStoreMinimum(s,'21,8','food',0);for(const c of s.citizens)setCitizenRole(s,c.id,'builder');const c=s.citizens[0];c.home='20,8';c.x=20.5;c.y=8.5;c.phase='home';c.work=null;syncCitizens(s);return {s,c};}
test('another bank cannot take a grain from an empty local warehouse while central stock is full',()=>{const {s,c}=banks(),before=s.resources.food;for(let i=0;i<200;i++){s.event=null;advanceTime(s,.1);}assert.ok(s.resources.food>20);assert.equal(s.buildings.find(b=>b.x===20&&b.y===8).pantry||0,0);assert.equal(c.pantryFood||0,0);assert.equal(districts.requestTransfer(s,'9,8','21,8','food',6).ok,false);});
test('across a real bridge a carrier loads origin then unloads destination, with no duplicate goods on reload or cancellation',()=>{const {s,c}=banks();s.buildings.push({type:'bridge',x:Math.round(river(8)),y:8,level:1});s.resources.wood=36;syncInventory(s);c.role='carrier';invalidateAssignments(s);syncCitizens(s);assert.ok(districts.requestTransfer(s,'9,8','21,8','wood',30).ok);let loaded=null;for(let i=0;i<2400;i++){s.event=null;advanceTime(s,.1);if(s.citizens.some(c=>c.districtJob&&c.cargo.wood>0)){loaded=decode(encode(s));break;}}assert.ok(loaded);const q=s.district.jobs.find(q=>q.resource==='wood'),carried=s.citizens.filter(c=>c.districtJob===q.id).reduce((n,c)=>n+(c.cargo.wood||0),0);assert.ok(carried>0);assert.equal(storeStock(s,'21,8','wood'),0);assert.ok(districts.cancelTransfer(s,q.id).ok);const origin=storeStock(s,'9,8','wood');for(let i=0;i<1800;i++){s.event=null;advanceTime(s,.1);if(q.delivered>=carried)break;}assert.equal(q.delivered,carried);assert.equal(storeStock(s,'21,8','wood'),carried);assert.equal(storeStock(s,'9,8','wood'),origin);assert.ok(decode(encode(s)));});
test('recovering a deceased transfer carrier conserves cargo without counting it delivered',()=>{const s=setup();districts.setStoreMinimum(s,'10,9','food',0);districts.requestTransfer(s,'9,8','10,9','wood',6);let carrier;for(let i=0;i<600;i++){s.event=null;advanceTime(s,.1);carrier=s.citizens.find(c=>c.districtJob&&c.cargo.wood>0);if(carrier)break;}assert.ok(carrier);const q=s.district.jobs.find(q=>q.id===carrier.districtJob),n=carrier.cargo.wood,total=s.resources.wood;recoverCitizenCargo(s,carrier.id);assert.equal(s.resources.wood,total+n);assert.equal(q.cancelled,n);assert.equal(q.delivered,0);assert.ok(decode(encode(s)));});
test('tiny losses do not create endless microscopic restocking jobs',()=>{const s=setup();putStock(s,'10,9','food',11.999);districts.syncDistrictJobs(s);assert.equal(s.district.jobs.filter(q=>q.target==='10,9').length,0);});
test('distribution courtyard is physically built with reserved goods before accepting stock',async()=>{const {build}=await import('../engine.js');const s=createGame({start:'established'});assert.ok(build(s,'depot',10,9).ok);assert.equal(storeStock(s,'10,9','food'),0);let completed=false;for(let i=0;i<1200;i++){s.event=null;advanceTime(s,.1);const b=s.buildings.find(b=>b.type==='depot');if(!b.construction){completed=true;break;}}assert.ok(completed);assert.ok(decode(encode(s)));});

test('district report explains a full destination while retaining the queued load',()=>{
 const s=setup();
 assert.ok(districts.requestTransfer(s,'9,8','10,9','wood',6).ok);
 assert.equal(districts.districtReport(s).jobs.find(q=>q.resource==='wood').status,'waiting');
 putStock(s,'10,9','wood',60);
 const row=districts.districtReport(s).jobs.find(q=>q.resource==='wood');
 assert.equal(row.reason,'В месте назначения нет места для этого груза');
 assert.equal(row.remaining,6);
});

test('lookup follows appended orders, live delivery counters and a pruned queue',()=>{
 const first={id:1,remaining:4},second={id:2,remaining:6};
 const state={district:{jobs:[first]}};
 assert.equal(districts.districtJobById(state,2),undefined);
 state.district.jobs.push(second);
 assert.equal(districts.districtJobById(state,2),second);
 second.remaining=1;
 assert.equal(districts.districtJobById(state,2).remaining,1);
 state.district.jobs=state.district.jobs.filter(job=>job!==first);
 assert.equal(districts.districtJobById(state,1),undefined);
 assert.equal(districts.districtJobById(state,2),second);
 const replacement={id:3,remaining:2};
 state.district.jobs[0]=replacement;
 districts.invalidateDistrictJobLookup(state);
 assert.equal(districts.districtJobById(state,2),undefined);
 assert.equal(districts.districtJobById(state,3),replacement);
});
