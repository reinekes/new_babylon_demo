import {advanceMiracleCelebration} from '../miracle-celebration.js';
import {projectLegacy} from './inventory-test-helpers.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,advanceTime,encode,decode} from '../engine.js';
import {cropFor,workField,advanceCrops,changeCropSeason} from '../agriculture.js';
import {assignWorkplace} from '../management.js';
import {syncCitizens} from '../workforce.js';
const field=s=>s.buildings.find(b=>b.type==='field');
test('barley needs actual spring labour; summer grows only seeded area with canal water',()=>{
 const s=createGame({start:'established'}),b=field(s),crop=cropFor(s,b);assert.equal(crop.sown,0);s.season=1;advanceCrops(s,45);assert.equal(crop.growth,0);
 s.season=0;crop.seedStock=4;workField(s,b,12);assert.equal(crop.sown,1);s.season=1;advanceCrops(s,45);assert.equal(crop.growth,0);
 s.buildings.push({type:'canal',x:12,y:7,level:1});advanceCrops(s,45);assert.equal(crop.growth,1);
});
test('harvest is finite, goes into worker cargo only in autumn, and uncollected barley spoils',()=>{
 const s=createGame({start:'established'}),b=field(s),crop=cropFor(s,b);crop.sown=1;crop.growth=1;s.season=2;changeCropSeason(s,1);
 const before=s.resources.food;assert.equal(workField(s,b,4),0);assert.equal(crop.sheaves,7);assert.equal(workField(s,b,4),7);assert.equal(s.resources.food,before);const left=crop.remaining;
 s.season=3;changeCropSeason(s,2);assert.equal(crop.remaining,0);assert.equal(crop.spoiled,left);assert.equal(workField(s,b,4),0);
});
test('workers can be pinned to a building; children cannot; pin survives saving and construction competition',()=>{
 const s=createGame({start:'established'}),b=field(s),c=s.citizens.find(c=>c.age>=16);assert.ok(assignWorkplace(s,c.id,`${b.x},${b.y}`).ok);syncCitizens(s);assert.equal(c.work,`${b.x},${b.y}`);
 assert.equal(assignWorkplace(s,s.citizens.find(c=>c.age<16).id,`${b.x},${b.y}`).ok,false);const saved=decode(encode(s));assert.ok(saved);assert.equal(saved.citizens.find(v=>v.id===c.id).workplace,c.workplace);
});
test('legacy migration retains people, carried goods and pantry; crop state survives deterministic reload',()=>{
 const s=createGame({start:'established'});s.version=11;for(const b of s.buildings)delete b.crop;const people=structuredClone(s.citizens),resources={...s.resources};const loaded=decode(encode(s));assert.ok(loaded);assert.equal(loaded.version,36);assert.deepEqual(loaded.citizens,people);assert.deepEqual(loaded.resources,resources);assert.ok(field(loaded).crop);
 const next=decode(encode(loaded));assert.deepEqual(next,loaded);
});
test('cats and mice inhabit storage yards, move and rest without entering water or buildings',async()=>{
 const {miracle}=await import('../engine.js');const {advancePests}=await import('../pests.js');const {animalsFor}=await import('../fauna.js'),{isDryPoint}=await import('../world.js');const s=createGame({start:'established'}),actions=new Set(),positions=new Set();miracle(s,'cat');advanceMiracleCelebration(s,60);
 for(let t=0;t<60;t+=.5){s.simTime=t;advancePests(s,.5);for(const a of animalsFor(s).filter(a=>['cat','mouse'].includes(a.kind))){assert.ok(isDryPoint(s,a.x,a.y));assert.ok(!s.buildings.some(b=>Math.abs(b.x-a.x)<.48&&Math.abs(b.y-a.y)<.48));actions.add(a.behavior);positions.add(`${a.id}:${a.x.toFixed(2)}`);}}
 assert.ok(actions.has('resting'));assert.ok(actions.has('wandering'));assert.ok(actions.has('hunting'));assert.ok(positions.size>20);
});
test('actual residents sow, harvest once and deliver finite autumn crop to storage',async()=>{
 const {build}=await import('../engine.js');const s=createGame({start:'established'}),b=field(s);assert.ok(build(s,'canal',12,7).ok);assignWorkplace(s,0,'12,8');assignWorkplace(s,1,'12,8');
 const run=n=>{for(let i=0;i<n*10;i++){s.event=null;advanceMiracleCelebration(s,60);advanceTime(s,.1);}};run(44);assert.equal(b.crop.sown,1);assert.equal(s.delivered.food,0);run(46);assert.equal(s.season,2);assert.ok(b.crop.remaining>0);const total=b.crop.total;
 run(44);assert.ok(s.delivered.food>0);assert.ok(b.crop.harvested<=total);assert.ok(decode(encode(s)));const carried=s.citizens.reduce((n,c)=>n+(c.work==='12,8'||s.district.jobs.some(q=>q.id===c.districtJob&&q.source==='12,8')?c.cargo.food||0:0),0),onsite=b.workshopStock.output.food||0;assert.ok(Math.abs(b.crop.harvested-s.delivered.food-carried-onsite-b.crop.sheaves)<1e-6);
 const copy=decode(encode(s));run(6);for(let i=0;i<60;i++){copy.event=null;advanceMiracleCelebration(copy,60);advanceTime(copy,.1);}assert.deepEqual(copy,s);
});
test('an empty workforce never seeds a field; unharvested crop spoils on winter boundary',()=>{
 const s=createGame({start:'established'}),b=field(s);for(const c of s.citizens)if(c.age>=16)c.role='builder';syncCitizens(s);
 for(let i=0;i<450;i++){s.event=null;advanceTime(s,.1);}assert.equal(b.crop.sown,0);
 b.crop.sown=1;b.crop.seedUsed=4;b.crop.growth=1;s.season=2;s.tick=2;s.simTime=90;s.seasonElapsed=0;changeCropSeason(s,1);const total=b.crop.total;advanceTime(s,45);assert.equal(b.crop.remaining,0);assert.equal(b.crop.spoiled,total);assert.equal(s.delivered.food,0);assert.ok(decode(encode(s)));
});
test('pins wait for carried cargo, survive clinic trips and cannot exceed building capacity',async()=>{
 const {build}=await import('../engine.js');const s=createGame({start:'established'}),b=field(s);s.buildings.push({type:'fishing',x:11,y:10,level:1});syncCitizens(s);
 const c=s.citizens.find(c=>c.work==='7,7');c.phase='toStore';c.cargo={clay:3};const previous=c.work;assert.ok(assignWorkplace(s,c.id,'11,10').ok);assert.equal(c.work,previous);assert.deepEqual(c.cargo,{clay:3});
 assert.ok(decode(encode(s)));for(let i=0;i<200;i++){s.event=null;advanceTime(s,.1);}assert.equal(c.work,'11,10');assert.ok((s.delivered.clay||0)>=3);
 const adults=s.citizens.filter(v=>v.age>=16&&v.id!==c.id);assignWorkplace(s,adults[0].id,'12,8');assignWorkplace(s,adults[1].id,'12,8');assert.equal(assignWorkplace(s,adults[2].id,'12,8').ok,false);
 assert.ok(build(s,'house',10,9).ok);syncCitizens(s);assert.equal(c.site,null);assert.equal(c.work,'11,10');assert.ok(decode(encode(s)));
});
test('actual v11 autumn city retains in-flight loads and home food, grants transitional harvest only once',async()=>{
 const {readFileSync}=await import('node:fs');const old=JSON.parse(readFileSync(new URL('./fixtures/legacy-v11-autumn.json',import.meta.url))),s=decode(JSON.stringify(old));assert.ok(s);assert.equal(old.version,11);assert.equal(s.season,2);assert.ok(old.citizens.some(c=>Object.values(c.cargo).some(n=>n>0)));
 assert.deepEqual(Object.fromEntries(Object.keys(old.resources).map(k=>[k,s.resources[k]])),old.resources);assert.deepEqual(s.citizens.map((c,i)=>Object.fromEntries(Object.keys(old.citizens[i]).map(k=>[k,c[k]]))),old.citizens);assert.deepEqual(projectLegacy(s.buildings,old.buildings),old.buildings);assert.ok(field(s).crop.remaining>0);
 const total=field(s).crop.remaining;workField(s,field(s),4);assert.equal(field(s).crop.remaining,total-7);const copy=decode(encode(s));assert.deepEqual(copy,s);
 for(let i=0;i<1600&&s.year===1;i++){s.event=null;advanceTime(s,.1);}assert.equal(s.year,2);assert.equal(field(s).crop.sown,0);assert.equal(field(s).crop.legacyYear,undefined);assert.ok(decode(encode(s)));
});
test('automatic sowers move to other jobs immediately even when advancing a long time step',()=>{
 const s=createGame({start:'established'});s.buildings=s.buildings.filter(b=>['house','field'].includes(b.type));for(const b of s.buildings.filter(b=>b.type==='house')){b.pantry=100;b.pantryDelivered=100;}syncCitizens(s);advanceTime(s,20);assert.equal(field(s).crop.sown,1);assert.ok(s.citizens.every(c=>c.work!=='12,8'));
});

test('managed sickles wear only when cutting, and delivered ceramic stock restores them',async()=>{
 const {strictScenario}=await import('../scenario-profiles.js');
 const {finishConstruction,workRequired}=await import('../construction.js');
 const {putBuildingInput}=await import('../building-inventory.js');
 const {build}=await import('../engine.js');
 const s=createGame({start:'established',mode:'mature',scenario:strictScenario()});
 assert.ok(build(s,'field',12,7).ok);
 const b=s.buildings.at(-1),q=b.construction;
 q.delivered={...q.required};q.remaining=Object.fromEntries(Object.keys(q.required).map(k=>[k,0]));q.sources={};q.work=workRequired(b);
 assert.ok(finishConstruction(s));
 assert.equal(b.sickle.edge,42);
 const crop=cropFor(s,b);
 s.season=2;Object.assign(crop,{remaining:84,total:84});
 for(let i=0;i<6;i++){workField(s,b,4);assert.equal(workField(s,b,4),7);}
 assert.equal(b.sickle.edge,0);
 workField(s,b,4);
 assert.equal(workField(s,b,4),3.5);
 assert.equal(putBuildingInput(s,b,'pottery',2),1);
 const remaining=crop.remaining;
 workField(s,b,4);
 assert.equal(crop.remaining,remaining);
 assert.equal(b.sickle.edge,42);
 assert.equal(b.sickle.pottery,0);
 workField(s,b,4);
 assert.equal(crop.remaining,remaining-7);
 assert.equal(b.sickle.edge,35);
});

test('field replacement arrives as district cargo and the load survives saving',async()=>{
 const {strictScenario}=await import('../scenario-profiles.js');
 const {enableAutumnCrops}=await import('../agriculture.js');
 const {initializeBuildingInventory}=await import('../building-inventory.js');
 const {putStock,validateInventory}=await import('../inventory.js');
 let s=createGame({start:'established',mode:'mature',scenario:strictScenario()});
 assert.ok(enableAutumnCrops(s));
 assert.equal(s.season,0);
 const b=field(s),key=`${b.x},${b.y}`;
 b.sickle={edge:0,pottery:0};
 Object.assign(b.crop,{remaining:84,total:84,harvested:0,spoiled:0,sheaves:0,threshed:0});
 for(const h of s.buildings.filter(b=>b.type==='house'))h.householdStock.pottery=2;
 initializeBuildingInventory(s);
 putStock(s,'9,8','pottery',1);
 assert.ok(assignWorkplace(s,0,key).ok);
 let carried=false,replaced=false;
 for(let i=0;i<700&&!replaced;i++){
  s.event=null;
  advanceTime(s,.1);
  if(!carried&&s.citizens.some(c=>c.cargo.pottery===1&&s.district.jobs.some(q=>q.id===c.districtJob&&q.target===key))){
   const raw=encode(s);
   s=decode(raw);
   assert.ok(s);
   assert.equal(encode(s),raw);
   carried=true;
  }
  replaced=field(s).sickle.edge>0;
 }
 assert.ok(carried&&replaced);
 assert.equal(field(s).sickle.pottery,0);
 assert.equal(s.resources.pottery,0);
 assert.ok(validateInventory(s));
});

test('a well-stocked town cuts ripe barley before threshing; seed reserves cannot cover dinner',async()=>{
 const {shouldThresh}=await import('../agriculture.js');
 const s=createGame({start:'established'}),b=field(s),crop=cropFor(s,b);
 s.calendarDaysPerMonth=1;s.season=2;s.earthDiscovery={};s.resources.food=100;
 Object.assign(crop,{remaining:28,total:28,sheaves:0,harvested:0,threshed:0,fertilityYield:true});
 assert.equal(workField(s,b,4),0);
 const firstHuman=crop.humanSheaves;
 assert.equal(shouldThresh(s,b),false);
 assert.equal(workField(s,b,4),0);
 assert.equal(crop.sheaves,14);
 assert.equal(crop.humanSheaves,2*firstHuman);
 s.resources.food=s.population*1.2+1;
 s.foodPlan={protectSeeds:true};
 assert.equal(shouldThresh(s,b),true);
 assert.equal(workField(s,b,4),7);
 assert.equal(crop.remaining,14);
 s.season=3;s.resources.food=100;
 assert.equal(workField(s,b,4),7);
 assert.equal(crop.sheaves,0);
 assert.equal(crop.threshed,14);
});

test('cutting barley can continue beside a full grain store until the standing crop is safe',async()=>{
 const {productionOutputFits,outputCapacity}=await import('../building-inventory.js');
 const s=createGame({start:'established'}),b=field(s),crop=cropFor(s,b);
 s.calendarDaysPerMonth=1;s.season=2;s.resources.food=0;
 b.workshopStock.output.food=outputCapacity(b);
 Object.assign(crop,{remaining:7,total:14,sheaves:7,harvested:7,threshed:0});
 assert.equal(productionOutputFits(s,b),true);
 assert.equal(workField(s,b,4,undefined,0),0);
 assert.deepEqual([crop.remaining,crop.sheaves,crop.threshed],[0,14,0]);
 assert.equal(productionOutputFits(s,b),false);
});

test('a complete batch fits without a seed count and threshing reuses only the seed target',async()=>{
 const {productionOutputFits}=await import('../building-inventory.js');
 const {shouldThresh}=await import('../agriculture.js');
 let rosterReads=0;
 const b={type:'field',level:1,crop:{remaining:14,total:21,sheaves:7}};
 const s={buildings:[b],year:1,season:2,population:10,calendarDaysPerMonth:1,
  resources:{food:14},get citizens(){rosterReads++;return [];}};
 assert.equal(productionOutputFits(s,b),true);
 assert.equal(rosterReads,0);
 const pass={};
 assert.equal(shouldThresh(s,b,24,pass),true);
 s.resources.food=20;
 assert.equal(shouldThresh(s,b,24,pass),false);
 assert.equal(rosterReads,1);
});

test('sowing uses delivered seed while last season’s sheaves wait, and threshing resumes after sowing',async()=>{
 const {shouldThresh}=await import('../agriculture.js');
 const s=createGame({start:'established'}),b=field(s),c=cropFor(s,b);
 s.calendarDaysPerMonth=1;s.season=0;s.resources.food=0;
 Object.assign(c,{sown:0,sheaves:21,seedStock:0,seedUsed:0});
 assert.equal(shouldThresh(s,b),true);
 c.seedStock=4;
 assert.equal(shouldThresh(s,b),false);
 workField(s,b,100);
 assert.equal(c.sown,1);
 assert.equal(c.seedStock,0);
 assert.equal(c.sheaves,21);
 assert.equal(workField(s,b,4),7);
});

test('a delivered sickle replacement can be fitted between harvests beside a full store',async()=>{
 const {fieldActive}=await import('../agriculture.js');
 const {productionOutputFits}=await import('../building-inventory.js');
 const s=createGame({start:'established'}),b=field(s);
 s.calendarDaysPerMonth=1;s.season=1;
 b.sickle={edge:0,pottery:1};
 Object.assign(cropFor(s,b),{sheaves:20,remaining:0});
 b.workshopStock.output.food=24;
 assert.ok(productionOutputFits(s,b));
 assert.equal(workField(s,b,4,null,0),0);
 assert.deepEqual(b.sickle,{edge:42,pottery:0});
 assert.equal(b.crop.sheaves,20);
 assert.equal(productionOutputFits(s,b),false);
 b.crop.sheaves=0;
 b.sickle={edge:0,pottery:1};
 assert.ok(fieldActive(s,b));
 workField(s,b,4,null,0);
 assert.equal(fieldActive(s,b),false);
});

test('threshing sizes the batch to free floor space and preserves the remaining sheaves',async()=>{
 const {productionOutputFits}=await import('../building-inventory.js');
 const s=createGame({start:'established'}),b=field(s);
 s.calendarDaysPerMonth=1;s.season=1;
 Object.assign(cropFor(s,b),{sheaves:20,remaining:0,threshed:0});
 b.workshopStock.output.food=21.5;
 assert.ok(productionOutputFits(s,b));
 assert.equal(workField(s,b,4,null,2.5),2.5);
 assert.equal(b.crop.sheaves,17.5);
 assert.equal(b.crop.threshed,2.5);
 assert.equal(workField(s,b,4,null,0),0);
 assert.equal(b.crop.sheaves,17.5);
});

test('order one spare before the last full cut without discarding the remaining edge',async()=>{
 const {inputNeeds,putBuildingInput}=await import('../building-inventory.js');
 const s=createGame({start:'established'}),b=field(s);
 s.season=2;b.sickle={edge:8,pottery:0};
 assert.equal(inputNeeds(b).pottery,0);
 b.sickle.edge=7;
 assert.equal(inputNeeds(b).pottery,1);
 assert.equal(putBuildingInput(s,b,'pottery',1),1);
 assert.equal(inputNeeds(b).pottery,0);
 Object.assign(cropFor(s,b),{remaining:14,total:14,sheaves:0});
 assert.equal(workField(s,b,4),0);
 assert.deepEqual(b.sickle,{edge:0,pottery:1});
 assert.equal(b.crop.sheaves,7);
});

test('a full output buffer cannot block the spring seed trip',async()=>{
 const {useOneDayCalendar}=await import('../calendar.js');
 const s=useOneDayCalendar(createGame({start:'established'})),b=field(s);
 for(const c of s.citizens)if(c.age>=16)c.role='production';
 for(const h of s.buildings.filter(t=>t.type==='house'))h.pantry=h.pantryDelivered=60;
 assert.ok(assignWorkplace(s,0,'12,8').ok);
 b.workshopStock.output.food=24;
 Object.assign(cropFor(s,b),{sown:0,seedStock:0,seedUsed:0,sheaves:20});
 for(let i=0;i<1200&&!b.crop.seedUsed;i++)advanceTime(s,.1);
 assert.equal(b.workshopStock.output.food,24);
 assert.ok(b.crop.seedUsed>0);
 assert.equal(b.crop.sheaves,20);
});
