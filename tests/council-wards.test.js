import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,decode,encode} from '../engine.js';
import {strictScenario} from '../scenario-profiles.js';
import {useOneDayCalendar} from '../calendar.js';
import {foodWarnings} from '../food-planning.js';
import {syncInventory} from '../inventory.js';
import {syncDistrictJobs} from '../district-logistics.js';
import {wardReport} from '../council-wards.js';
import {wardOrder,setWardOrder} from '../council-policies.js';
import {initializeWater,advanceWater} from '../water.js';
import {generateStreets} from '../city-life.js';

const city=()=>useOneDayCalendar(createGame({start:'established',mode:'mature',seed:137,scenario:strictScenario()}));
test('districts count each resident once and orders survive reload until season end',()=>{
 const s=city(),before=encode(s),groups=wardReport(s,foodWarnings(s).houses);
 assert.equal(groups.reduce((sum,g)=>sum+g.people,0),s.population);
 assert.equal(encode(s),before);
 for(const k of ['waterWard','foodWard'])assert.ok(setWardOrder(s,k,groups[0]).ok);
 const copy=decode(encode(s));
 assert.deepEqual(copy.council,s.council);
 assert.ok(setWardOrder(copy,'foodWard',null).ok);
 assert.ok(!wardOrder(copy,'foodWard')&&wardOrder(copy,'waterWard'));
 copy.tick++;
 assert.equal(wardOrder(copy,'waterWard'),undefined);
 s.council.waterWard.homes=['bad'];
 assert.equal(decode(encode(s)),null);
});
test('district priority moves new orders without creating grain',()=>{
 for(const priority of [false,true]){
  const s=city();
  s.foodPlan.protectSeeds=false;s.resources.food=3;syncInventory(s);
  for(const b of s.buildings)if(b.type==='house')b.pantry=0;
  s.district.jobs=[];s.district.lastScan=-1;
  if(priority)setWardOrder(s,'foodWard',{focus:'9,8',homes:['9,9']});
  syncDistrictJobs(s);
  const jobs=s.district.jobs.filter(q=>q.resource==='food');
  assert.equal(jobs[0].target,priority?'9,9':'8,8');
  assert.equal(jobs.reduce((n,q)=>n+q.remaining,0),3);
 }
});
test('water priority breaks a tie between two equally dry homes',()=>{
 for(const focus of ['8,8','11,5']){
  const station={type:'waterpoint',x:11,y:8,level:1};
  const s={tick:1,buildings:[{type:'house',x:8,y:8,level:1},{type:'house',x:11,y:5,level:1},station],
   citizens:[],simTime:0,buffs:{},world:{lakes:[]},resources:{},roads:[]};
  const p=generateStreets(s.buildings,s).ports.find(p=>p.building===station);
  const worker={id:1,age:25,home:'8,8',x:p.x,y:p.y,health:100,mood:75,phase:'working',cargo:{},buildCargo:{},work:'11,8',role:'watercarrier'};
  s.citizens=[worker,{...worker,id:2,age:8,home:'11,5',work:null,phase:'home'}];
  initializeWater(s);
  s.buildings[0].water=s.buildings[1].water=0;
  setWardOrder(s,'waterWard',{focus:'11,8',homes:[focus]});
  advanceWater(s,.1);
  assert.equal(worker.waterTrip?.target,focus);
 }
});
