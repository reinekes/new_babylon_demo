import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,decode,encode} from '../engine.js';
import {useOneDayCalendar} from '../calendar.js';
import {initializeBuildingInventory} from '../building-inventory.js';
import {requestTransfer,syncDistrictJobs,indexDistrictJobs,validateDistricts,cancelTransfer} from '../district-logistics.js';
import {syncInventory} from '../inventory.js';

const scan=s=>{s.district.lastScan=-1;syncDistrictJobs(s);};
function clinic(){
 const s=useOneDayCalendar(createGame({start:'established'}));
 const healer={type:'healer',x:10,y:9,level:1};
 s.buildings.push(healer);initializeBuildingInventory(s);syncInventory(s);
 healer.workshopStock.input={food:4,reed:.8};
 return {s,healer};
}

test('continuous medical reed demand consolidates old tiny orders and leaves room for dinner',()=>{
 const {s,healer}=clinic();
 for(let i=0;i<120;i++)assert.ok(requestTransfer(s,'9,8','10,9','reed',.01,{automatic:true,targetKind:'input'}).ok);
 const first=s.district.jobs[0].id;
 scan(s);
 const reed=()=>s.district.jobs.filter(q=>q.resource==='reed'&&q.target==='10,9'&&q.remaining>1e-7);
 assert.equal(reed().length,1);
 assert.equal(reed()[0].id,first);
 // Each point restored by a physician consumes .02 reeds. No porter has
 // arrived yet, so new medical demand must extend the pending reservation.
 for(let i=0;i<30;i++){
  healer.workshopStock.input.reed-=.02;
  scan(s);
  assert.equal(reed().length,1);
 }
 assert.ok(Math.abs(reed()[0].remaining-1.8)<1e-7);
 assert.ok(indexDistrictJobs(s).active<128);
 const home=s.buildings.find(b=>b.type==='house');
 const homeKey=`${home.x},${home.y}`;
 for(const q of s.district.jobs)if(q.resource==='food'&&q.target===homeKey&&q.remaining>0)cancelTransfer(s,q.id);
 const dinner=requestTransfer(s,'9,8',homeKey,'food',1,{targetKind:'input'});
 assert.ok(dinner.ok,dinner.reason);
 assert.ok(validateDistricts(s));
 const raw=encode(s),loaded=decode(raw);assert.ok(loaded);assert.equal(encode(loaded),raw);
 scan(s);scan(loaded);assert.equal(encode(loaded),encode(s));
});

test('medical consolidation preserves owned and manual IDs and their cargo',()=>{
 const {s,healer}=clinic();healer.workshopStock.input.reed=.4;
 const add=(n,automatic)=>requestTransfer(s,'9,8','10,9','reed',n,{automatic,targetKind:'input'});
 const first=add(.2,true),duplicate=add(.2,true),owned=add(.2,true),manual=add(1,false);
 assert.ok([first,duplicate,owned,manual].every(q=>q.ok));
 const c=s.citizens.find(c=>c.age>=16);
 Object.assign(c,{districtJob:owned.id,store:'10,9',work:null,phase:'toDistrictStore',cargo:{reed:.1}});
 const order=s.district.jobs.find(q=>q.id===owned.id);order.remaining-=.1;
 scan(s);
 const orders=s.district.jobs.filter(q=>q.resource==='reed'&&q.target==='10,9');
 assert.ok(!orders.some(q=>q.id===duplicate.id));
 assert.ok(orders.some(q=>q.id===manual.id));
 assert.ok(orders.some(q=>q.id===owned.id));
 assert.equal(c.districtJob,owned.id);assert.equal(c.cargo.reed,.1);
 assert.ok(validateDistricts(s));
});

test('a potter sends one physical vessel to a blunt sickle without duplicating an existing reservation',async()=>{
 const {strictScenario}=await import('../scenario-profiles.js');
 const {initializeArtisans}=await import('../artisan.js');
 const {districtPickup}=await import('../district-logistics.js');
 const s=useOneDayCalendar(createGame({start:'established',mode:'mature',scenario:strictScenario()}));
 const yard={type:'pottery',x:10,y:9,level:1},field=s.buildings.find(b=>b.type==='field');
 field.sickle={edge:0,pottery:0};
 s.buildings.push(yard);
 initializeArtisans(s);initializeBuildingInventory(s);syncInventory(s);
 yard.workshopStock.output.pottery=2;
 scan(s);scan(s);
 const deliveries=s.district.jobs.filter(q=>q.resource==='pottery'&&q.target===field.x+','+field.y);
 assert.equal(deliveries.length,1);
 const [q]=deliveries;
 assert.equal(q.source,'10,9');
 assert.equal(q.remaining,1);
 assert.equal(yard.workshopStock.output.pottery,2);
 const porter=s.citizens.find(c=>c.age>=16);Object.assign(porter,{districtJob:q.id,work:null,phase:'toDistrictStore'});
 assert.equal(districtPickup(s,porter),1);
 assert.equal(yard.workshopStock.output.pottery,1);
 assert.equal(porter.cargo.pottery,1);
 assert.equal(field.sickle.pottery,0);
 scan(s);
 assert.equal(s.district.jobs.filter(job=>job.resource==='pottery'&&job.target===q.target&&job.remaining>0).length,0);
 assert.ok(validateDistricts(s));
});
