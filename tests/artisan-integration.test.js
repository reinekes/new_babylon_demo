import test from 'node:test';import assert from 'node:assert/strict';
import {createGame,advanceTime,decode,encode,build} from '../engine.js';
import {initializeArtisans} from '../artisan.js';import {putStock,syncInventory} from '../inventory.js';
import {syncCitizens,recoverCitizenCargo} from '../workforce.js';import {assignWorkplace,setCitizenRole,canDemolish,demolish} from '../management.js';import {seedReserve} from '../food-planning.js';
const fixture=type=>{const s=createGame({start:'established'});s.buildings.push({type,x:10,y:9,level:1});initializeArtisans(s);syncCitizens(s);assignWorkplace(s,0,'10,9');assignWorkplace(s,1,'10,9');return s;};
const inputLoad=(s,c,key='10,9')=>{if(c.craftSite===key)return {resource:c.craftMaterial,amount:c.craftAmount||0,phase:c.phase};const q=s.district?.jobs.find(q=>q.id===c.districtJob&&q.target===key&&q.targetKind==='input');return q?{resource:q.resource,amount:c.cargo?.[q.resource]||0,phase:c.phase}:null;};
const inputCourier=(s,k=null,loaded=true)=>s.citizens.find(c=>{const load=inputLoad(s,c);return load&&(!k||load.resource===k)&&(loaded?load.amount>0:['toCraftSupply','toDistrictSupply'].includes(c.phase)&&load.amount===0);});
test('both new buildings can be ordered and v22 strictly roundtrips resources and artisan state',()=>{for(const type of ['pottery','brewery']){const s=createGame({start:'established'});assert.ok(build(s,type,10,9).ok);assert.ok(decode(encode(s)));assert.equal(s.version,36);const raw=JSON.parse(encode(s));raw.buildings.at(-1).artisan.ready=100;assert.equal(decode(JSON.stringify(raw)),null);delete raw.buildings.at(-1).artisan;assert.equal(decode(JSON.stringify(raw)),null);}});
test('pottery materials and finished goods travel as real cargo and save through every stage',()=>{const s=fixture('pottery'),b=s.buildings.at(-1);let clay=false,reed=false,water=false,cargo=false;const stages=new Set();for(let i=0;i<3600;i++){s.event=null;advanceTime(s,.1);clay||=!!inputCourier(s,'clay');reed||=!!inputCourier(s,'reed');water||=s.citizens.some(c=>c.waterTrip?.target==='10,9'&&c.waterTrip.load>0);cargo||=s.citizens.some(c=>c.cargo.pottery>0);stages.add(b.artisan.stage);if(i%40===0)assert.ok(decode(encode(s)),`save ${i} ${b.artisan.stage}`);if(s.resources.pottery>=2)break;}assert.ok(clay&&reed&&water&&cargo);assert.ok(stages.has('drying')&&stages.has('firing')&&stages.has('cooling'));assert.equal(s.resources.pottery,2);});
test('brewer leaves protected seed food in stock',()=>{const s=fixture('brewery'),b=s.buildings.at(-1);s.foodPlan.protectSeeds=true;for(const c of s.citizens)if(c.age>=16&&c.id>1)setCitizenRole(s,c.id,'carrier');s.resources.food=4;syncInventory(s);assert.equal(seedReserve(s),4);Object.assign(b.artisan,{water:3,pottery:1});for(let i=0;i<300;i++){s.event=null;advanceTime(s,.1);}assert.equal(b.artisan.food,0);assert.equal(s.resources.beer,0);});
test('interrupted delivery recovers original ingredients once and hot artisan blocks demolition',()=>{const s=fixture('pottery'),b=s.buildings.at(-1);let c;for(let i=0;i<800;i++){advanceTime(s,.1);c=inputCourier(s);if(c)break;}assert.ok(c);const {resource:material,amount:n}=inputLoad(s,c),before=s.resources[material];recoverCitizenCargo(s,c.id);assert.equal(s.resources[material],before+n);recoverCitizenCargo(s,c.id);assert.equal(s.resources[material],before+n);b.artisan={clay:0,reed:0,water:0,food:0,pottery:0,vesselUses:0,stage:'firing',elapsed:0,ready:0};assert.match(canDemolish(s,b),/партии/);assert.ok(decode(encode(s)));});
test('v21 migration preserves people and paid orders, adds only missing resources and caravan price slots',()=>{const s=createGame({start:'established'});build(s,'house',11,9);const old=JSON.parse(encode(s));old.version=21;for(const r of [old.resources,old.delivered,...old.buildings.map(b=>b.stock)])if(r){delete r.pottery;delete r.beer;}const restored=decode(JSON.stringify(old));assert.ok(restored);assert.deepEqual(restored.citizens,old.citizens);assert.deepEqual(restored.buildings.at(-1).construction,old.buildings.at(-1).construction);assert.equal(restored.resources.pottery,0);assert.ok(decode(encode(restored)));});
test('brewer physically picks food and a vessel, works and delivers beer with valid saves',()=>{
 const s=fixture('brewery'),b=s.buildings.at(-1);putStock(s,'9,8','pottery',1);let food=false,vessel=false,water=false,working=false,cargo=false,firstParty=false;
 for(let i=0;i<3600;i++){
  s.event=null;advanceTime(s,.1);food||=!!inputCourier(s,'food');vessel||=!!inputCourier(s,'pottery');water||=s.citizens.some(c=>c.waterTrip?.target==='10,9'&&c.waterTrip.load>0);working||=b.artisan.stage==='brewing';cargo||=s.citizens.some(c=>c.cargo.beer>0);
  if(s.festival?.stage==='celebrating'){
   firstParty=true;assert.equal(b.artisan.vesselUses,3,'the first brewed batch consumes one use; the paused party consumes none');
   assert.equal(b.artisan.stage,'idle','ordinary brewing waits while the first-cup ceremony runs');
  }
  if(i%20===0)assert.ok(decode(encode(s)),`beer save ${i}`);if(s.delivered.beer>=2&&s.firstBeerFeast.status==='done')break;
 }
 assert.ok(food&&vessel&&water&&working&&cargo&&firstParty);
 const beer=s.resources.beer+s.buildings.reduce((n,b)=>n+(b.workshopStock?.output?.beer||0)+(b.householdStock?.beer||0)+(b.type==='brewery'?b.artisan.ready:0),0)+s.citizens.reduce((n,c)=>n+(c.cargo.beer||0),0)+(s.firstBeerFeast.status==='done'?1:0)+(s.festival?.occasion==='firstBeer'&&!s.festival.consumed?1:0);
 assert.equal(beer,3,'three actual drinks remain accounted for, including the served first cup');assert.equal(s.firstBeerFeast.status,'done');assert.ok(s.delivered.beer>=2,'the remaining two drinks travel as real cargo');
 assert.equal(b.productionHistory.reduce((n,row)=>n+(row.resources.beer||0),0),3,'only the first batch has completed');
 // The second grain delivery and the last outgoing beer travel independently.
 for(let i=0;i<1200&&b.artisan.stage!=='brewing';i++){s.event=null;advanceTime(s,.1);}
 assert.equal(b.artisan.stage,'brewing','a resupplied brewer starts the second batch after the party');assert.ok(b.artisan.elapsed>0&&b.artisan.elapsed<15);
 assert.equal(b.artisan.vesselUses,2,'starting that second actual batch consumes exactly the second use');assert.ok(decode(encode(s)));
 const beerProduced=()=>b.productionHistory.reduce((n,row)=>n+(row.resources.beer||0),0);
 for(let i=0;i<1200&&beerProduced()<6;i++){s.event=null;advanceTime(s,.1);}
 assert.equal(beerProduced(),6,'two completed batches are recorded');
 assert.equal(b.artisan.vesselUses,2,'finishing a batch does not consume another use');
 assert.ok(decode(encode(s)));
});
test('a full warehouse keeps completed pottery in the workshop until storage is freed',()=>{const s=fixture('pottery'),b=s.buildings.at(-1);for(const c of s.citizens)if(c.age>=16)setCitizenRole(s,c.id,'carrier');for(const h of s.buildings.filter(b=>b.type==='house'))h.householdStock.pottery=2;putStock(s,'9,8','pottery',200);Object.assign(b.artisan,{stage:'ready',ready:2});for(let i=0;i<300;i++){s.event=null;advanceTime(s,.1);}assert.equal(s.resources.pottery,200);assert.equal(b.workshopStock.output.pottery,2);assert.ok(decode(encode(s)));s.resources.pottery-=2;syncInventory(s);for(let i=0;i<1000&&s.resources.pottery<200;i++){s.event=null;advanceTime(s,.1);}assert.equal(s.resources.pottery,200);assert.ok(decode(encode(s)));});
test('demolition refunds buffered food and an unused vessel; cancellation refunds only paid build materials',async()=>{const {cancelConstruction}=await import('../management.js');const s=fixture('brewery'),b=s.buildings.at(-1);Object.assign(b.artisan,{food:2,pottery:1});const food=s.resources.food,pottery=s.resources.pottery;assert.ok(demolish(s,10,9).ok);assert.equal(s.resources.food,food+2);assert.equal(s.resources.pottery,pottery+1);assert.ok(decode(encode(s)));const before={...s.resources};assert.ok(build(s,'pottery',10,9).ok);assert.ok(cancelConstruction(s,10,9).ok);assert.deepEqual(s.resources,before);assert.ok(decode(encode(s)));});
test('reassigning an ingredient courier waits for its load and does not reset accumulated labor',()=>{const s=fixture('brewery'),b=s.buildings.at(-1);let c;for(let i=0;i<800;i++){s.event=null;advanceTime(s,.1);c=inputCourier(s);if(c)break;}assert.ok(c);assert.ok(setCitizenRole(s,c.id,'builder').ok);assert.equal(c.pendingRole,'builder');assert.ok(decode(encode(s)));const before=s.resources.food,n=inputLoad(s,c).amount;recoverCitizenCargo(s,c.id);assert.equal(s.resources.food,before+n);for(const p of s.citizens)if(p.age>=16){recoverCitizenCargo(s,p.id);setCitizenRole(s,p.id,'carrier');}Object.assign(b.artisan,{food:0,water:0,pottery:0,stage:'brewing',elapsed:7,vesselUses:3});advanceTime(s,5);assert.equal(b.artisan.elapsed,7);assert.ok(decode(encode(s)));});
test('new goods in an isolated warehouse cannot be used across the river',()=>{const s=createGame({start:'established'});s.buildings.push({type:'brewery',x:20,y:8,level:1},{type:'granary',x:21,y:8,level:1},{type:'house',x:22,y:8,level:1});initializeArtisans(s);syncCitizens(s);putStock(s,'9,8','pottery',5);for(const c of s.citizens)if(c.age>=16)setCitizenRole(s,c.id,'builder');const c=s.citizens[0];c.role='production';c.home='22,8';c.x=22.5;c.y=8.5;c.phase='home';c.work=null;syncCitizens(s);assignWorkplace(s,c.id,'20,8');for(let i=0;i<250;i++){s.event=null;advanceTime(s,.1);}assert.equal(s.resources.beer,0);assert.equal(s.buildings.find(b=>b.type==='brewery').artisan.pottery,0);assert.equal(s.resources.pottery,5);});
test('forecast reports artisan inputs, vessel wear and output only with local supplies',async()=>{const {seasonBalance}=await import('../season-balance.js');const s=fixture('brewery'),b=s.buildings.at(-1);assert.equal(seasonBalance(s).beer?.income,0);Object.assign(b.artisan,{water:3,pottery:1,food:4});const before=encode(s),r=seasonBalance(s);assert.ok(r.beer.income>0);assert.equal(encode(s),before);assert.equal(r.pottery.outgo,0);});
test('food protection is rechecked on arrival at a store after the supply trip has begun',()=>{const s=fixture('brewery');for(const c of s.citizens)if(c.age>=16&&c.id>1)setCitizenRole(s,c.id,'carrier');let courier;for(let i=0;i<200;i++){advanceTime(s,.1);courier=inputCourier(s,'food',false);if(courier)break;}assert.ok(courier);s.resources.food=4;syncInventory(s);for(let i=0;i<50;i++)advanceTime(s,.1);assert.equal(s.buildings.at(-1).artisan.food,0);assert.ok(s.citizens.every(c=>inputLoad(s,c)?.resource!=='food'||!inputLoad(s,c)?.amount));assert.equal(seedReserve(s),s.resources.food);assert.ok(seedReserve(s)>3);});
test('natural death during an ingredient trip recovers that cargo once and retains the artisan state',async()=>{const {advanceGenerations}=await import('../demography.js');const s=fixture('pottery'),b=s.buildings.at(-1);let courier;for(let i=0;i<500;i++){advanceTime(s,.1);courier=inputCourier(s);if(courier)break;}assert.ok(courier);const {resource:material,amount:n}=inputLoad(s,courier),before=s.resources[material],state=structuredClone(b.artisan);courier.age=85;advanceGenerations(s,id=>recoverCitizenCargo(s,id));assert.equal(s.resources[material],before+n);assert.ok(!s.citizens.some(c=>c.id===courier.id));assert.deepEqual(b.artisan,state);syncCitizens(s);assert.ok(decode(encode(s)));});
test('v21 caravan migration preserves paid trade, prices and carried cargo without new charges',async()=>{const {readFileSync}=await import('node:fs');const base=decode(readFileSync(new URL('./fixtures/legacy-v16-textiles.json',import.meta.url),'utf8'));assert.ok(base.trade.caravan);const old=JSON.parse(encode(base));old.version=21;for(const r of [old.resources,old.delivered,...old.buildings.map(b=>b.stock),old.trade.caravan.stock,old.trade.caravan.prices])if(r){delete r.pottery;delete r.beer;}const s=decode(JSON.stringify(old));assert.ok(s);assert.deepEqual(s.citizens,old.citizens);assert.deepEqual(s.trade.sales,old.trade.sales);assert.deepEqual(s.trade.deliveries,old.trade.deliveries);for(const k of Object.keys(old.trade.caravan.prices))assert.deepEqual(s.trade.caravan.prices[k],old.trade.caravan.prices[k]);assert.equal(s.trade.caravan.stock.beer,0);assert.deepEqual(s.trade.caravan.prices.pottery,{buy:16,sell:14});});
test('strict save validation rejects extra vessels in transit and duplicated recipe buffers',()=>{const s=fixture('brewery');putStock(s,'9,8','pottery',1);let c;for(let i=0;i<1500;i++){s.event=null;advanceTime(s,.1);c=inputCourier(s,'pottery');if(c)break;}assert.ok(c);assert.ok(decode(encode(s)));const raw=JSON.parse(encode(s));if(c.craftSite)raw.citizens.find(p=>p.id===c.id).craftAmount=2;else raw.citizens.find(p=>p.id===c.id).cargo.pottery=2;assert.equal(decode(JSON.stringify(raw)),null);const dup=JSON.parse(encode(s));dup.buildings.at(-1).artisan.pottery=1;assert.equal(decode(JSON.stringify(dup)),null);});
test('all clay and reed remain accounted for across buffers, active batch, finished stock and hands',()=>{const s=fixture('pottery'),b=s.buildings.at(-1);for(const c of s.citizens)if(c.age>=16&&c.id>1)setCitizenRole(s,c.id,'carrier');const original={clay:s.resources.clay,reed:s.resources.reed};for(let i=0;i<1200;i++){s.event=null;advanceTime(s,.1);const active=!['idle','ready'].includes(b.artisan.stage)?2:0,outputs=s.resources.pottery+(b.workshopStock?.output?.pottery||0)+s.buildings.reduce((n,b)=>n+(b.householdStock?.pottery||0),0)+b.artisan.ready+active+s.citizens.reduce((n,c)=>n+(c.cargo.pottery||0),0);for(const [k,ratio]of [['clay',2],['reed',1]]){const hands=s.citizens.reduce((n,c)=>n+(c.craftMaterial===k?c.craftAmount||0:0)+(c.cargo?.[k]||0),0);assert.ok(Math.abs(s.resources[k]+b.artisan[k]+hands+outputs*ratio-original[k])<1e-6,`${k} at ${i}`);}}assert.ok(s.delivered.pottery>=2,'finished goods were physically delivered before being distributed to home stores');});
test('Southern Sumer builds a common oven and delivers bread after both stages of work',async()=>{
 const {strictScenario}=await import('../scenario-profiles.js');
 const {finishConstruction,workRequired}=await import('../construction.js');
 const s=createGame({start:'established',scenario:strictScenario()});
 assert.equal(build(createGame({start:'established'}),'bakery',10,9).ok,false);
 putStock(s,'9,8','stone',8);
 const result=build(s,'bakery',10,9);assert.ok(result.ok,result.reason);
 const b=s.buildings.at(-1);
 b.construction.delivered={...b.construction.required};
 for(const k of Object.keys(b.construction.remaining))b.construction.remaining[k]=0;
 b.construction.work=workRequired(b);
 assert.ok(finishConstruction(s));syncCitizens(s);
 assert.ok(assignWorkplace(s,0,'10,9').ok);
 assert.ok(assignWorkplace(s,1,'10,9').ok);
 const stages=new Set();let food=false,reed=false,water=false,cargo=false;
 for(let i=0;i<3600;i++){
  s.event=null;advanceTime(s,.1);stages.add(b.artisan.stage);
  food||=!!inputCourier(s,'food');reed||=!!inputCourier(s,'reed');
  water||=s.citizens.some(c=>c.waterTrip?.target==='10,9'&&c.waterTrip.load>0);
  cargo||=s.citizens.some(c=>c.cargo.food>0&&s.district.jobs.some(q=>q.id===c.districtJob&&q.source==='10,9'));
  if(i%20===0)assert.ok(decode(encode(s)),`bakery save ${i} ${b.artisan.stage}`);
  if(cargo&&s.district.jobs.some(q=>q.source==='10,9'&&q.resource==='food'&&q.delivered>=5))break;
 }
 assert.ok(food&&reed&&water,[food,reed,water]);
 assert.ok(stages.has('milling')&&stages.has('baking'),[...stages]);
 assert.ok(b.productionHistory.some(row=>row.resources.food>=5));
 assert.ok(cargo);
 assert.ok(s.district.jobs.some(q=>q.source==='10,9'&&q.resource==='food'&&q.delivered>=5));
 assert.ok(decode(encode(s)));
});

test('a flax yard processes delivered flax and water into cloth for the warehouse',async()=>{
 const {strictScenario}=await import('../scenario-profiles.js');
 const {finishConstruction,workRequired}=await import('../construction.js');
 const s=createGame({start:'established',scenario:strictScenario()});
 putStock(s,'9,8','flax',3);
 const result=build(s,'linenYard',10,9);assert.ok(result.ok,result.reason);
 const b=s.buildings.at(-1);
 b.construction.delivered={...b.construction.required};
 for(const k of Object.keys(b.construction.remaining))b.construction.remaining[k]=0;
 b.construction.work=workRequired(b);
 assert.ok(finishConstruction(s));syncCitizens(s);
 assert.ok(assignWorkplace(s,0,'10,9').ok);
 assert.ok(assignWorkplace(s,1,'10,9').ok);
 const stages=new Set();
 for(let i=0;i<3600&&s.resources.cloth<2;i++){
  s.event=null;advanceTime(s,.1);stages.add(b.artisan.stage);
  if(i%20===0)assert.ok(decode(encode(s)),`linen save ${i} ${b.artisan.stage}`);
 }
 assert.ok(stages.has('preparingFiber')&&stages.has('weavingLinen'));
 assert.equal(s.resources.flax,0);
 assert.equal(s.resources.cloth,2);
 assert.ok(s.district.jobs.some(q=>q.source==='10,9'&&q.resource==='cloth'&&q.delivered===2));
});

test('dairy stores turn delivered fresh milk and a vessel into food for the warehouse',async()=>{
 const {strictScenario}=await import('../scenario-profiles.js');
 const {finishConstruction,workRequired}=await import('../construction.js');
 const s=createGame({start:'established',scenario:strictScenario()});
 putStock(s,'9,8','milk',6);putStock(s,'9,8','pottery',1);
 const result=build(s,'dairyStore',10,9);assert.ok(result.ok,result.reason);
 const b=s.buildings.at(-1);
 b.construction.delivered={...b.construction.required};
 for(const k of Object.keys(b.construction.remaining))b.construction.remaining[k]=0;
 b.construction.work=workRequired(b);
 assert.ok(finishConstruction(s));syncCitizens(s);
 assert.ok(assignWorkplace(s,0,'10,9').ok);
 assert.ok(assignWorkplace(s,1,'10,9').ok);
 let work=false,delivered=false;
 for(let i=0;i<3600&&!delivered;i++){
  s.event=null;advanceTime(s,.1);
  work||=b.artisan.stage==='preservingMilk';
  delivered=s.district.jobs.some(q=>q.source==='10,9'&&q.resource==='food'&&q.delivered>=3);
  if(i%20===0)assert.ok(decode(encode(s)),`dairy save ${i} ${b.artisan.stage}`);
 }
 assert.ok(work&&delivered);
 assert.equal(s.resources.pottery,0);
 assert.equal(b.productionHistory[0].resources.food,3);
});

test('demolition preview rejects buffered ingredients without a reachable store',()=>{
 const s=fixture('brewery'),brewery=s.buildings.at(-1);
 Object.assign(brewery,{x:20,y:9});
 Object.assign(brewery.artisan,{food:2,pottery:1});
 const before=encode(s);
 const reason=canDemolish(s,brewery);
 assert.match(reason,/доступный склад/);
 assert.deepEqual(demolish(s,brewery.x,brewery.y),{ok:false,reason});
 assert.equal(encode(s),before);
});
