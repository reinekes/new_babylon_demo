import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advanceTime,build,createGame,decode,encode} from '../engine.js';
import {districtPickup,requestTransfer,setStoreMinimum,syncDistrictJobs,validateDistricts} from '../district-logistics.js';
import {putStock,stockStores,storeCapacity,storeStock,syncInventory,takeStock} from '../inventory.js';
import {captureWorkforceRuntime,restoreWorkforceRuntime,invalidateAssignments,networkFor,syncCitizens} from '../workforce.js';

function twoOrders() {
 const s=createGame({start:'established'});
 s.simTime=s.seasonElapsed=5;
 s.buildings.push({type:'depot',x:10,y:9,level:1});
 for(const b of s.buildings.filter(b=>b.type==='house')){
  b.pantry=b.pantryDelivered=20;
  b.water=20;
 }
 const [returning,owner,worker]=s.citizens;
 for(const c of s.citizens)if(c.age>=16)c.role='builder';
 worker.role='production';
 returning.role=owner.role='carrier';
 returning.phase='toHome';
 returning.route=[];
 returning.routeIndex=0;
 syncInventory(s);
 assert.ok(setStoreMinimum(s,'10,9','food',0).ok);
 const wood=requestTransfer(s,'9,8','10,9','wood',4);
 const clay=requestTransfer(s,'9,8','10,9','clay',3);
 assert.ok(wood.ok&&clay.ok);
 syncDistrictJobs(s);
 syncCitizens(s);
 assert.equal(owner.districtJob,wood.id);
 assert.equal(returning.districtJob,undefined);
 return {s,returning,owner,worker,wood:wood.id,clay:clay.id};
}

test('returning porter fills the next seat without rebuilding the roster',()=>{
 const {s,returning,owner,worker,wood,clay}=twoOrders();
 const workplace=worker.work;
 assert.ok(workplace);
 const roster=s.citizens;
 advanceTime(s,.01);
 assert.equal(returning.districtJob,wood);
 assert.equal(owner.districtJob,wood);
 assert.equal(worker.work,workplace);
 assert.ok(!s.citizens.some(c=>c.districtJob===clay));
 assert.ok(s.citizens===roster,'a single return must not rebuild citywide assignments');
});

function atReceivingDepot(s,returning,owner) {
 returning.phase='home';
 const amount=districtPickup(s,owner);
 assert.equal(amount,4);
 const port=networkFor(s).ports.find(p=>p.building.type==='depot');
 Object.assign(owner,{x:port.x,y:port.y,phase:'toDistrictStore',route:[],routeIndex:0});
 return amount;
}

test('unloading a district shipment keeps the cargo on the receiving site and the roster intact',()=>{
 const {s,returning,owner,wood}=twoOrders();
 const order=s.district.jobs.find(q=>q.id===wood);
 const amount=atReceivingDepot(s,returning,owner);
 syncCitizens(s);
 const roster=s.citizens;
 advanceTime(s,.01);
 assert.equal(order.delivered,amount);
 assert.equal(storeStock(s,'10,9','wood'),amount);
 assert.deepEqual(owner.cargo,{});
 assert.equal(owner.districtJob,undefined);
 assert.ok(validateDistricts(s));
 assert.ok(s.citizens===roster,'unloading must not redistribute the whole workforce');
});

for(const role of ['carrier','production']){
 test('open construction checks whether the released '+role+' can fill its freight vacancy',()=>{
  const {s,returning,owner}=twoOrders();
  atReceivingDepot(s,returning,owner);
  owner.role=role;
  assert.ok(build(s,'house',11,9).ok);
  syncCitizens(s);
  assert.ok(!owner.site);
  const roster=s.citizens;
  advanceTime(s,.01);
  assert.ok(validateDistricts(s));
  if(role==='carrier'){
   assert.equal(owner.site,'11,9');
   assert.equal(owner.siteDuty,'carrier');
  }else{
   assert.ok(!owner.site);
   assert.ok(s.citizens===roster,'a vacancy this worker cannot take must not rebuild assignments');
  }
 });
}

test('simultaneous returns share the last seat in the existing carrier order',()=>{
 const {s,returning,owner,wood}=twoOrders();
 const second=s.citizens[3];
 second.role='carrier';
 second.phase='toHome';
 second.route=[];
 second.routeIndex=0;
 syncCitizens(s);
 const roster=s.citizens;
 advanceTime(s,.01);
 const owners=s.citizens.filter(c=>c.districtJob===wood).map(c=>c.id);
 assert.deepEqual(owners,[owner.id,second.id]);
 assert.equal(returning.districtJob,undefined);
 assert.ok(s.citizens===roster,'coalescing simultaneous returns must preserve the roster');
});

test('population growth still reconciles the whole roster without disturbing freight in transit',()=>{
 const {s,returning,owner,wood,clay}=twoOrders();
 advanceTime(s,.01);
 let loaded=false;
 for(let step=0;step<240;step++){
  advanceTime(s,.1);
  assert.ok(validateDistricts(s),'each order balances uncollected, carried, delivered and cancelled goods');
  if(loaded)continue;
  const carrier=[returning,owner].find(c=>c.districtJob===wood&&c.cargo.wood>0);
  if(!carrier)continue;
  loaded=true;
  const cargo={...carrier.cargo},roster=s.citizens;
  const priorIds=new Set(roster.map(c=>c.id));
  s.population++;
  syncCitizens(s);
  assert.ok(s.citizens!==roster,'population growth needs full housing and work allocation');
  assert.equal(s.citizens.length,priorIds.size+1);
  const newcomer=s.citizens.find(c=>!priorIds.has(c.id));
  assert.ok(newcomer?.home);
  assert.equal(carrier.districtJob,wood);
  assert.deepEqual(carrier.cargo,cargo);
  const reopened=decode(encode(s));
  assert.ok(reopened);
  assert.deepEqual(reopened.citizens.find(c=>c.id===carrier.id).cargo,cargo);
  assert.equal(reopened.citizens.find(c=>c.id===carrier.id).districtJob,wood);
 }
 assert.ok(loaded);
 assert.equal(s.district.jobs.find(q=>q.id===wood).delivered,4);
 assert.equal(s.district.jobs.find(q=>q.id===clay).delivered,3);
 assert.equal(storeStock(s,'10,9','wood'),4);
 assert.equal(storeStock(s,'10,9','clay'),3);
});

test('finishing an overflow delivery restores the idle porter’s usual store',()=>{
 const s=createGame({start:'established'});s.simTime=s.seasonElapsed=5;
 s.buildings.push({type:'depot',x:10,y:9,level:1});
 for(const b of s.buildings.filter(b=>b.type==='house'))b.pantry=b.pantryDelivered=b.water=25;
 const c=s.citizens[0];c.role='builder';syncDistrictJobs(s);syncCitizens(s);
 const near=c.store,stores=stockStores(s),full=stores.find(b=>near===b.x+','+b.y);
 const other=stores.find(b=>b!==full),destination=other.x+','+other.y;
 const port=networkFor(s).ports.find(p=>p.building===full);
 assert.equal(c.site,null);assert.equal(c.work,null);
 putStock(s,near,'wood',storeCapacity(full));
 const load=takeStock(s,near,'wood',2);putStock(s,near,'wood',2);
 Object.assign(c,{phase:'unloading',store:near,cargo:{wood:load},x:port.x,y:port.y,route:[],routeIndex:0});
 advanceTime(s,.01);
 assert.equal(c.store,destination);assert.equal(c.cargo.wood,2);
 const before=storeStock(s,destination,'wood'),roster=s.citizens;
 for(let i=0;i<240&&c.cargo.wood;i++)advanceTime(s,.05);
 assert.deepEqual(c.cargo,{});
 assert.equal(storeStock(s,destination,'wood')-before,load);
 assert.equal(c.store,near);
 assert.equal(s.citizens,roster);
});


test('a second simulation owner resumes individual porter decisions from a compact plan',()=>{
 const {s,returning,owner}=twoOrders();
 const snapshot=captureWorkforceRuntime(s);
 assert.ok(snapshot.plan);
 assert.deepEqual(captureWorkforceRuntime(s,snapshot.revision),{revision:snapshot.revision,released:[],evening:undefined});
 const remote=structuredClone(s);
 restoreWorkforceRuntime(remote,structuredClone(snapshot));
 const localRoster=s.citizens,remoteRoster=remote.citizens;
 advanceTime(s,.01);advanceTime(remote,.01);
 assert.equal(s.citizens,localRoster);
 assert.equal(remote.citizens,remoteRoster);
 assert.equal(returning.districtJob,owner.districtJob);
 assert.deepEqual(remote,s);
 const next=captureWorkforceRuntime(s,snapshot.revision);
 assert.equal(next.plan,undefined);
 restoreWorkforceRuntime(remote,next);
 invalidateAssignments(s);
 restoreWorkforceRuntime(remote,captureWorkforceRuntime(s,next.revision));
 syncCitizens(s);syncCitizens(remote);
 assert.deepEqual(remote,s);
});

test('short calendar assigns one waiting porter per hand load before sending a second',async()=>{
 const {useOneDayCalendar}=await import('../calendar.js');
 const s=useOneDayCalendar(createGame({start:'established'}));
 s.simTime=20;
 s.buildings.push({type:'depot',x:10,y:9,level:1});
 for(const b of s.buildings.filter(b=>b.type==='house'))b.pantry=30;
 for(const c of s.citizens)if(c.age>=16)c.role='carrier';
 syncInventory(s);
 const wood=requestTransfer(s,'9,8','10,9','wood',4);
 const clay=requestTransfer(s,'9,8','10,9','clay',3);
 assert.ok(wood.ok&&clay.ok);
 syncCitizens(s);
 for(const q of [wood,clay])assert.equal(s.citizens.filter(c=>c.districtJob===q.id).length,1);
});
