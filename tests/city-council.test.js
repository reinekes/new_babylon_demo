import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,decode,encode,build} from '../engine.js';
import {strictScenario} from '../scenario-profiles.js';
import {useOneDayCalendar} from '../calendar.js';
import {foodWarnings} from '../food-planning.js';
import {councilReport} from '../council-report.js';
import {policies,ordered,setCouncilPolicy,councilSaleReason} from '../council-policies.js';
import {sickleRepairReady,workField,SICKLE_EDGE} from '../agriculture.js';
import {activeLaborKind} from '../city-labor.js';
import {syncCitizens,invalidateAssignments} from '../workforce.js';

function city(){
 const s=createGame({start:'established',mode:'mature',seed:137,scenario:strictScenario()});
 useOneDayCalendar(s);
 return s;
}
test('six signals read live records without modifying the save',()=>{
 const s=city(),field=s.buildings.find(b=>b.type==='field');
 field.sickle={edge:0,pottery:0};
 const home=s.buildings.find(b=>b.type==='house');
 home.water=0;
 const key=home.x+','+home.y;
 s.citizens.find(c=>c.home===key).thirst=100;
 const raw=encode(s),r=councilReport(s);
 assert.equal(encode(s),raw);
 assert.equal(r.water.key,key);
 assert.equal(r.blunt,1);
 assert.equal(r.tool,field);
 assert.equal(r.days,foodWarnings(s).forecast.daysOfFood);
 assert.equal(r.vacancies,Math.max(0,r.beds-s.population));
 assert.equal(r.jobs,0);
 assert.ok(r.risk<=r.crop);
});
test('orders are reversible, saved, scoped to one season and validated',()=>{
 const s=city();
 for(const k of policies)assert.ok(setCouncilPolicy(s,k,true).ok);
 const copy=decode(encode(s));
 for(const k of policies){
  assert.ok(ordered(copy,k));
  setCouncilPolicy(copy,k,false);assert.ok(!ordered(copy,k));
 }
 s.tick++;assert.ok(!policies.some(k=>ordered(s,k)));
 setCouncilPolicy(s,'reserve',true);
 assert.deepEqual(s.council,{tick:s.tick,reserve:true});
 copy.council.reserve='yes';assert.equal(decode(encode(copy)),null);
});
test('export limits protect food above seeds and account for half-value milk',()=>{
 const s=city();s.resources.milk=4;
 setCouncilPolicy(s,'reserve',true);
 assert.ok(councilSaleReason(s,'food',3,12,10));
 assert.equal(councilSaleReason(s,'food',2,12,10),'');
 setCouncilPolicy(s,'exports',true);
 assert.ok(councilSaleReason(s,'milk',3,19,10));
 assert.equal(councilSaleReason(s,'milk',2,19,10),'');
 assert.equal(councilSaleReason(s,'wood',999,0,10),'');
});
test('early repair uses a vessel and a cycle without harvesting',()=>{
 const s=city(),b=s.buildings.find(b=>b.type==='field');
 s.season=2;b.sickle={edge:1,pottery:1};
 assert.ok(!sickleRepairReady(b,s));setCouncilPolicy(s,'sickles',true);
 assert.ok(sickleRepairReady(b,s));
 const before=b.crop.remaining;
 workField(s,b,4);
 assert.equal(b.crop.remaining,before);
 assert.deepEqual(b.sickle,{edge:SICKLE_EDGE,pottery:0});
});
test('harvest policy does not spend the annual labour call and stops with demand',()=>{
 const s=city(),b=s.buildings.find(b=>b.type==='field');
 s.season=2;b.crop.remaining=12;
 setCouncilPolicy(s,'harvest',true);
 assert.equal(activeLaborKind(s),'harvest');
 assert.equal(s.cityLabor,undefined);
 b.crop.remaining=0;assert.equal(activeLaborKind(s),null);
});
test('optional work waits and returns without duplicating reserves',()=>{
 const s=city();
 setCouncilPolicy(s,'building',true);
 assert.ok(build(s,'pottery',8,7).ok);
 const b=s.buildings.find(v=>v.x===8&&v.y===7);
 const q=JSON.stringify(b.construction.sources);
 invalidateAssignments(s);syncCitizens(s);
 assert.ok(s.citizens.every(c=>c.site!=='8,7'));
 setCouncilPolicy(s,'building',false);
 invalidateAssignments(s);syncCitizens(s);
 assert.equal(JSON.stringify(b.construction.sources),q);
 assert.ok(s.citizens.some(c=>c.site==='8,7'));
});
test('matched shortage prioritises missed meals without promising food twice',async()=>{
 const {syncInventory}=await import('../inventory.js');
 const {syncDistrictJobs}=await import('../district-logistics.js');
 function compare(enabled){
  const s=city();s.foodPlan.protectSeeds=false;s.resources.food=3;syncInventory(s);
  for(const b of s.buildings)if(b.type==='house')b.pantry=0;
  for(const c of s.citizens)if(c.home==='9,9')c.missedMeals=2;
  s.district.jobs=[];s.district.lastScan=-1;
  setCouncilPolicy(s,'families',enabled);
  syncDistrictJobs(s);
  return s.district.jobs.filter(q=>q.resource==='food');
 }
 const standard=compare(false),priority=compare(true);
 assert.equal(standard[0].target,'8,8');
 assert.equal(priority[0].target,'9,9');
 assert.equal(priority.reduce((n,q)=>n+q.remaining,0),3);
 assert.ok(priority.some(q=>q.target==='8,8'&&q.remaining>0));
});
