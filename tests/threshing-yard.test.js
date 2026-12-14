import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,advanceTime,encode,decode} from '../engine.js';
import {setThreshingYard,assignWorkplace} from '../management.js';
import {stampBuildingCompletion} from '../building-chronology.js';
import {putStock} from '../inventory.js';
import {buildingKey} from '../definitions.js';
import {workThreshingYard,yardRoom} from '../threshing-yard.js';
import {yardPanel} from '../ui-threshing-yard.js';
import {workplaceActivity,workplaceIndex} from '../game3d/work-poses.js';
import {networkFor} from '../workforce.js';
import {syncDistrictJobs,requestTransfer} from '../district-logistics.js';
import {putProductionOutput} from '../building-inventory.js';
import {cityDiagnostics} from '../city-diagnostics.js';

function setup(){
 const s=createGame({start:'established',mode:'mature',seed:137});
 const field=s.buildings.find(b=>b.type==='field');
 const b={type:'granary',x:11,y:8,level:1},key=buildingKey(b);
 s.buildings.push(b);stampBuildingCompletion(s,b);putStock(s,key,'food',1);
 field.crop.sheaves=60;
 const c=s.citizens[0];
 assert.ok(setThreshingYard(s,key,true).ok);
 assert.ok(assignWorkplace(s,c.id,key).ok);
 const network=networkFor(s);
 const ctx={network,buildings:workplaceIndex(s),ports:new Map(network.ports.map(p=>[buildingKey(p.building),p]))};
 return {s,b,key,field,c,ctx};
}

test('yard mode preserves the worker, the grain source and the unfinished cycle on reload',()=>{
 const {s,b,key,field,c}=setup();
 assert.equal(setThreshingYard(s,key,false).ok,false);
 assert.equal(assignWorkplace(s,s.citizens[1].id,key).ok,false);
 for(let i=0;i<500&&!(c.phase==='working'&&c.workElapsed>0);i++)advanceTime(s,.1);
 assert.equal(c.work,key);
 assert.equal(workplaceActivity(s,c,workplaceIndex(s)).task,'threshing');
 const raw=encode(s),loaded=decode(raw);
 assert.ok(loaded);assert.equal(encode(loaded),raw);
 for(const state of [s,loaded]){
  const yard=state.buildings.find(y=>y.threshingYard);
  for(let i=0;i<400&&!yard.productionHistory;i++)advanceTime(state,.1);
  assert.ok(yard.productionHistory);
  assert.equal(yard.grainStock.at(-1).field,buildingKey(field));
  assert.equal(yard.stockAccount,undefined);
  assert.ok(decode(encode(state)));
 }
 assert.equal(field.crop.threshed,loaded.buildings.find(f=>f.type==='field').crop.threshed);
 assert.ok(assignWorkplace(s,c.id,'').ok);
 assert.ok(setThreshingYard(s,key,false).ok);
 assert.equal(b.threshingYard,undefined);
 assert.ok(decode(encode(s)));
});

test('one cycle consumes only adjacent sheaves and leaves booked and carried space intact',()=>{
 const {s,b,key,field,c,ctx}=setup();
 c.work=key;
 putStock(s,key,'food',134);
 const order=requestTransfer(s,'9,8',key,'food',12);
 assert.ok(order.ok);
 const q=s.district.jobs.find(j=>j.id===order.id);
 q.remaining-=5;
 Object.assign(s.citizens[1],{districtJob:q.id,cargo:{food:5}});
 assert.equal(yardRoom(s,b),3);
 const before=s.resources.food;
 assert.equal(workThreshingYard(s,b,c,3,ctx),0);
 assert.equal(workThreshingYard(s,b,c,.5,ctx),3);
 assert.equal(s.resources.food,before+3);
 assert.equal(field.crop.sheaves,57);assert.equal(field.crop.threshed,3);
 assert.equal(workThreshingYard(s,b,c,3.5,ctx),0);
 assert.equal(q.remaining,7);assert.equal(s.citizens[1].cargo.food,5);
});

test('no disconnected or diagonal sheaves, no unofficial yard on another building',()=>{
 const {s,b,key,field,c,ctx}=setup();
 c.work=key;
 ctx.buildings.set('12,9',{...field,x:12,y:9});
 ctx.buildings.delete('12,8');
 assert.equal(workThreshingYard(s,b,c,3.5,ctx),0);
 ctx.buildings.set('12,8',field);
 ctx.ports.delete('12,8');
 assert.equal(workThreshingYard(s,b,c,3.5,ctx),0);
 assert.equal(setThreshingYard(s,'12,8',true).ok,false);
 field.threshingYard=true;
 assert.equal(decode(encode(s)),null);
 delete field.threshingYard;b.threshingYard=1;
 assert.equal(decode(encode(s)),null);
});

test('the staffed yard keeps a batch free and its bilingual panel is read only',()=>{
 const {s,b,key,field}=setup();
 putStock(s,key,'food',139);
 assert.ok(putProductionOutput(s,field,{food:20}));
 s.district.lastScan=-1;syncDistrictJobs(s);
 assert.ok(yardRoom(s,b)>=7);
 const raw=encode(s);
 assert.match(yardPanel(s,b,'en'),/Threshing yard · open/);
 assert.match(yardPanel(s,b,'ru'),/Поле 12,8/);
 assert.ok(cityDiagnostics(s).workshops.find(w=>w.key===key).threshingYard);
 assert.equal(encode(s),raw);
});

test('upgraded floors scale the batch but cannot multiply the remaining crop',()=>{
 for(const [level,batch] of [[1,7],[2,11.2],[3,16.8]]){
  const {s,b,key,field,c,ctx}=setup();
  b.level=level;c.work=key;
  field.crop.sheaves=field.crop.humanSheaves=batch+2;
  const before=b.stock.food;
  assert.ok(Math.abs(workThreshingYard(s,b,c,3.5,ctx)-batch)<1e-8);
  assert.ok(Math.abs(workThreshingYard(s,b,c,3.5,ctx)-2)<1e-8);
  assert.equal(workThreshingYard(s,b,c,3.5,ctx),0);
  assert.equal(field.crop.sheaves,0);
  assert.equal(field.crop.humanSheaves,0);
  assert.ok(Math.abs(b.stock.food-before-field.crop.threshed)<1e-8);
 }
});

test('yard preview respects household water, protected posts and active water trips',async()=>{
 const {yardCandidates}=await import('../yard-staffing.js');
 const {s,b,c}=setup();
 assert.ok(assignWorkplace(s,c.id,'').ok);
 const raw=encode(s);
 const rows=yardCandidates(s,b);
 assert.ok(rows.length>=2);
 assert.match(yardPanel(s,b,'en'),new RegExp('data-yard-hire="'+rows[0].worker.id+'"'));
 assert.match(yardPanel(s,b,'ru'),/переходов от дома/);
 assert.match(yardPanel(s,b,'en'),/Priority field 12,8 · available this cycle 7/);
 assert.equal(encode(s),raw);
 const first=rows[0].worker;
 first.waterTrip={};
 assert.ok(!yardCandidates(s,b).some(r=>r.worker===first));
 delete first.waterTrip;
 first.guardPost='occupied';
 assert.ok(!yardCandidates(s,b).some(r=>r.worker===first));
 delete first.guardPost;
 const home=s.buildings.find(h=>buildingKey(h)===first.home);
 home.water=0;
 const ranked=yardCandidates(s,b);
 assert.ok(ranked.find(r=>r.worker===first).low);
 assert.ok(ranked.every((r,i)=>!i||Number(r.low)>=Number(ranked[i-1].low)));
 assert.ok(setThreshingYard(s,buildingKey(b),false).ok);
 assert.match(yardPanel(s,b,'en'),/data-yard-preview/);
 assert.doesNotMatch(yardPanel(s,b,'en'),/data-yard-hire/);
});
