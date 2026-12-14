import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,decode,encode} from '../engine.js';
import {useOneDayCalendar} from '../calendar.js';
import {initializeBuildingInventory,putProductionOutput} from '../building-inventory.js';
import {districtPickup,indexDistrictJobs,requestTransfer,syncDistrictJobs,validateDistricts} from '../district-logistics.js';
import {syncInventory} from '../inventory.js';
import {strictScenario} from '../scenario-profiles.js';

function settlement(type='fishing'){
 const s=useOneDayCalendar(createGame({start:'established'}));
 const source={type,x:11,y:9,level:1};
 s.buildings.push(source,{type:'granary',x:10,y:9,level:1});
 initializeBuildingInventory(s);syncInventory(s);
 return {s,source};
}
const from='11,9',to='10,9';
const routes=s=>s.district.jobs.filter(q=>q.source===from&&q.target===to);
function scan(s){s.district.lastScan=-1;syncDistrictJobs(s);}

test('successive catches fill one automatic order and one carrier can take their total',()=>{
 const {s,source}=settlement();
 const stock=s.resources.food;
 assert.ok(putProductionOutput(s,source,{food:5}));
 scan(s);
 const [order]=routes(s);
 assert.ok(order);
 assert.ok(putProductionOutput(s,source,{food:3}));
 scan(s);
 assert.deepEqual(routes(s).map(q=>[q.id,q.amount,q.remaining]),[[order.id,8,8]]);
 assert.equal(source.workshopStock.output.food,8);
 assert.equal(s.resources.food,stock);

 const carrier=s.citizens.find(c=>c.age>=16);
 Object.assign(carrier,{districtJob:order.id,work:null,site:null,phase:'home'});
 assert.equal(districtPickup(s,carrier),8);
 carrier.phase='toDistrictStore';
 assert.equal(carrier.cargo.food,8);
 assert.equal(source.workshopStock.output.food,0);
 assert.equal(s.resources.food,stock);
 assert.equal(indexDistrictJobs(s).carried.get(order.id),8);
 const raw=encode(s);
 const restored=decode(raw);
 assert.ok(restored);
 assert.equal(encode(restored),raw);
});

test('the scan joins only untouched duplicate meal reservations and keeps owned and manual IDs',()=>{
 const {s,source}=settlement();
 assert.ok(putProductionOutput(s,source,{food:18}));
 const add=(amount,automatic)=>requestTransfer(s,from,to,'food',amount,{automatic});
 const first=add(5,true),remainder=add(3,true),owned=add(4,true),manual=add(5,false),civic=add(1,true);
 assert.ok([first,remainder,owned,manual,civic].every(q=>q.ok));
 s.civicOrder={case:{aid:civic.id},history:[]};
 const carrier=s.citizens.find(c=>c.age>=16);
 Object.assign(carrier,{districtJob:owned.id,work:null,site:null,phase:'home',store:from});
 scan(s);
 assert.deepEqual(routes(s).map(q=>[q.id,q.amount,q.remaining]),[[first.id,8,8],[owned.id,4,4],[manual.id,5,5],[civic.id,1,1]]);
 assert.equal(carrier.districtJob,owned.id);
 assert.equal(source.workshopStock.output.food,18);
 assert.equal(indexDistrictJobs(s).queued.get(from+':food'),18);
 assert.ok(validateDistricts(s));
});

test('milk batches share their own route and marked harvest stays in its original requests',()=>{
 const {s,source}=settlement('cowshed');
 assert.ok(putProductionOutput(s,source,{milk:3}));
 scan(s);
 assert.ok(putProductionOutput(s,source,{milk:3}));
 scan(s);
 assert.deepEqual(routes(s).filter(q=>q.resource==='milk').map(q=>q.amount),[6]);

 const marked=settlement('field');
 marked.source.grainFieldId=1;
 assert.ok(putProductionOutput(marked.s,marked.source,{food:7}));
 scan(marked.s);
 assert.ok(putProductionOutput(marked.s,marked.source,{food:7}));
 scan(marked.s);
 assert.deepEqual(routes(marked.s).map(q=>q.amount),[7,7]);
});

test('unloaded food at a producer can be dispatched to a hungry home with empty warehouses',()=>{
 const {s,source}=settlement();
 for(const b of s.buildings){if(b.stock)b.stock.food=0;if(b.pantry)b.pantry=0;}
 s.resources.food=0;
 syncInventory(s);
 const home=s.buildings.find(b=>s.citizens.some(c=>c.home===`${b.x},${b.y}`));
 assert.ok(home);
 assert.ok(putProductionOutput(s,source,{food:18}));
 const warehouse=requestTransfer(s,from,to,'food',18,{automatic:true});
 assert.ok(warehouse.ok);
 scan(s);
 const direct=s.district.jobs.find(q=>q.source===from&&q.target===`${home.x},${home.y}`&&q.targetKind==='input');
 assert.ok(direct?.remaining>0);
 assert.equal(source.workshopStock.output.food,18);
 assert.ok(validateDistricts(s));
});

test('a porter collecting a small household order fills the load while honoring another reservation',()=>{
 const {s,source}=settlement();
 assert.ok(putProductionOutput(s,source,{food:18}));
 assert.ok(requestTransfer(s,from,to,'food',5).ok);
 const order=requestTransfer(s,from,'8,8','food',1,{automatic:true,targetKind:'input'});
 assert.ok(order.ok);
 const carrier=s.citizens.find(c=>c.age>=16);
 Object.assign(carrier,{districtJob:order.id,work:null,site:null,phase:'home'});
 assert.equal(districtPickup(s,carrier),13);
 carrier.phase='toDistrictStore';
 assert.equal(source.workshopStock.output.food,5);
 assert.ok(decode(encode(s)));
});

test('a household pantry holds fifteen full family dinners in the one-day calendar',async()=>{
 const {homeStockCapacity}=await import('../building-inventory.js');
 const {mealRation}=await import('../wellbeing.js');
 const {pantryRestockTarget}=await import('../households.js');
 const {s}=settlement(),home=s.buildings.find(b=>b.x===8&&b.y===8);
 const dinner=s.citizens.filter(c=>c.home==='8,8').reduce((n,c)=>n+mealRation(c),0);
 assert.ok(Math.abs(homeStockCapacity(s,home,'food')-15*dinner)<1e-7);
 s.resources.food=0;
 assert.ok(Math.abs(homeStockCapacity(s,home,'food')-15*dinner)<1e-7);
 assert.equal(pantryRestockTarget(s,dinner),dinner);
});

test('food freight uses larger physical loads on foot, with a basket and with a cart',()=>{
 for(const [equipment,expected] of [[{},18.75],[{basketCondition:1},25],[{freightCart:'10,9'},37.5]]){
  const s=useOneDayCalendar(createGame({start:'established',scenario:strictScenario()}));
  s.buildings.push({type:'depot',x:10,y:9,level:1});
  syncInventory(s);
  const order=requestTransfer(s,'9,8','10,9','food',40);
  assert.ok(order.ok);
  const carrier=s.citizens[0];
  Object.assign(carrier,{role:'carrier',districtJob:order.id,work:null,site:null},equipment);
  const before=s.resources.food;
  assert.equal(districtPickup(s,carrier),expected);
  carrier.phase='toDistrictStore';
  assert.equal(s.resources.food+carrier.cargo.food,before);
  const restored=decode(encode(s));
  assert.ok(restored);
  assert.equal(restored.citizens[0].cargo.food,expected);
  assert.equal(restored.district.jobs.find(q=>q.id===order.id).remaining,40-expected);
 }
});

function emptyStores(s){
 for(const b of s.buildings)if(b.stock)b.stock.food=0;
 s.resources.food=0;syncInventory(s);
}

test('a full freight queue can still top up an existing emergency route without taking a new slot',async()=>{
 const {putStock}=await import('../inventory.js');
 const {s,source}=settlement();emptyStores(s);
 assert.ok(putProductionOutput(s,source,{food:18}));
 const home=s.buildings.find(b=>b.x===8&&b.y===8);home.pantry=0;
 const own=requestTransfer(s,from,'8,8','food',1,{automatic:true,targetKind:'input'});
 assert.ok(own.ok);
 putStock(s,'9,8','wood',140);
 for(let i=0;i<127;i++)assert.ok(requestTransfer(s,'9,8',to,'wood',1).ok);
 assert.equal(indexDistrictJobs(s).active,128);
 scan(s);
 assert.ok(s.district.jobs.find(q=>q.id===own.id).remaining>1);
 assert.equal(indexDistrictJobs(s).active,128);
 assert.equal(s.district.jobs.filter(q=>!q.automatic&&q.remaining===1).length,127);
 assert.equal(source.workshopStock.output.food,18);assert.ok(validateDistricts(s));
});

test('a family courier can top up from loose food at a producer while the central stores are empty',async()=>{
 const {mealRation}=await import('../wellbeing.js');
 const {s,source}=settlement();emptyStores(s);
 const home=s.buildings.find(b=>b.x===8&&b.y===8);home.pantry=0;
 assert.ok(putProductionOutput(s,source,{food:18}));
 assert.ok(requestTransfer(s,from,to,'food',5).ok);
 const other=requestTransfer(s,from,'9,9','food',3,{automatic:true,targetKind:'input'});
 const own=requestTransfer(s,from,'8,8','food',1,{automatic:true,targetKind:'input'});
 const c=s.citizens.find(c=>c.age>=16);Object.assign(c,{districtJob:own.id,work:null,site:null,phase:'home'});
 const dinner=s.citizens.filter(c=>c.home==='8,8').reduce((n,c)=>n+mealRation(c),0);
 const load=districtPickup(s,c);c.phase='toDistrictStore';
 assert.ok(Math.abs(load-Math.min(10,3*dinner))<1e-7);
 assert.equal(load+source.workshopStock.output.food,18);assert.equal(home.pantry,0);
 assert.equal(s.district.jobs.find(q=>q.id===other.id).remaining,3);
 assert.ok(decode(encode(s)));
});

test('a hungry family can order its next dinner from a producer while warehouses still have food',async()=>{
 const {mealRation}=await import('../wellbeing.js');
 const {s,source}=settlement();
 const home=s.buildings.find(b=>b.x===8&&b.y===8),family=s.citizens.filter(c=>c.home==='8,8');
 const dinner=family.reduce((n,c)=>n+mealRation(c),0);
 home.pantry=0;family[0].missedMeals=1;
 assert.ok(s.resources.food>=.8*s.population);
 assert.ok(putProductionOutput(s,source,{food:18}));
 const manual=requestTransfer(s,from,to,'food',5);
 assert.ok(manual.ok);
 scan(s);
 const local=s.district.jobs.filter(q=>q.source===from&&q.target==='8,8'&&q.targetKind==='input');
 assert.equal(local.length,1);
 assert.ok(Math.abs(local[0].amount-dinner)<1e-7);
 const first=local[0].amount;
 scan(s);
 assert.equal(local[0].amount,first);
 assert.equal(s.district.jobs.filter(q=>q.source===from&&q.target==='8,8'&&q.targetKind==='input').length,1);
 assert.equal(s.district.jobs.find(q=>q.id===manual.id).remaining,5);
 assert.equal(source.workshopStock.output.food,18);
 assert.equal(home.pantry,0);
 assert.ok(validateDistricts(s));
});

test('a local dinner shortage preserves a freight order already assigned to a carrier',()=>{
 const {s,source}=settlement();
 const home=s.buildings.find(b=>b.x===8&&b.y===8),member=s.citizens.find(c=>c.home==='8,8');
 home.pantry=0;member.hunger=40;
 assert.ok(putProductionOutput(s,source,{food:18}));
 const booked=requestTransfer(s,from,to,'food',18,{automatic:true});
 assert.ok(booked.ok);
 const courier=s.citizens.find(c=>c!==member&&c.age>=16);
 courier.districtJob=booked.id;
 scan(s);
 const order=s.district.jobs.find(q=>q.id===booked.id);
 assert.equal(order.remaining,18);
 assert.equal(order.cancelled,0);
 assert.equal(source.workshopStock.output.food,18);
 assert.equal(s.district.jobs.some(q=>q.source===from&&q.target==='8,8'),false);
});

test('a family carrying its next dinner home does not also reserve that dinner at a producer',async()=>{
 const {mealRation}=await import('../wellbeing.js');
 const {s,source}=settlement(),home=s.buildings.find(b=>b.x===8&&b.y===8);
 const family=s.citizens.filter(c=>c.home==='8,8'),courier=family[0];
 home.pantry=0;courier.missedMeals=1;
 Object.assign(courier,{pantryTrip:true,pantryFood:family.reduce((n,c)=>n+mealRation(c),0)});
 assert.ok(putProductionOutput(s,source,{food:18}));
 scan(s);
 assert.equal(s.district.jobs.some(q=>q.source===from&&q.target==='8,8'),false);
 assert.equal(source.workshopStock.output.food,18);
});

test('fresh field grain takes a single trip to a nearby pantry and respects pending freight',()=>{
 const {s,source}=settlement('field');
 source.crop={sheaves:20};
 const pantry=s.buildings.find(b=>b.x===8&&b.y===8);
 for(const b of s.buildings.filter(b=>b.type==='house'))b.pantry=100;
 pantry.pantry=0;
 const before=s.resources.food;
 assert.ok(putProductionOutput(s,source,{food:14}));
 const held=requestTransfer(s,from,to,'food',4);
 assert.ok(held.ok);
 scan(s);scan(s);
 const direct=s.district.jobs.filter(q=>q.source===from&&q.target==='8,8');
 assert.equal(direct.length,1);
 assert.equal(direct[0].remaining,10);
 assert.equal(s.district.jobs.find(q=>q.id===held.id).remaining,4);
 assert.equal(source.workshopStock.output.food,14);
 assert.equal(s.resources.food,before);
 assert.equal(pantry.pantry,0);
 assert.ok(validateDistricts(s));
});

function grainStores(nearFood,farFood){
 const {s,source}=settlement('field');
 for(const b of s.buildings.filter(b=>b.type==='house'))b.pantry=100;
 const near=s.buildings.find(b=>b.type==='granary'),far=s.buildings.find(b=>b.type==='shrine');
 near.stock.food=nearFood;far.stock.food=farFood;
 s.resources.food=nearFood+farFood;
 syncInventory(s);
 assert.ok(putProductionOutput(s,source,{food:22}));
 return {s,source};
}
test('field freight skips a nearly full store and preserves an existing reservation',()=>{
 const {s,source}=grainStores(130,100);
 const booked=requestTransfer(s,'9,8',to,'food',18);
 assert.ok(booked.ok);
 scan(s);
 const q=s.district.jobs.find(j=>j.source===from);
 assert.equal(q.target,'9,8');
 assert.equal(q.remaining,22);
 assert.equal(s.district.jobs.find(j=>j.id===booked.id).remaining,18);
 assert.equal(source.workshopStock.output.food,22);
 const c=s.citizens[0];
 Object.assign(c,{districtJob:q.id,work:null,site:null,phase:'home'});
 assert.equal(districtPickup(s,c),18.75);
 assert.equal(source.workshopStock.output.food,3.25);
 assert.equal(q.remaining,3.25);
 assert.equal(s.resources.food,230);
});
test('field freight still uses partial room when every store is nearly full',()=>{
 const {s}=grainStores(148,199);
 scan(s);
 assert.equal(routes(s)[0].remaining,2);
});
test('field freight retains the nearest store when both can receive the lot',()=>{
 const {s}=grainStores(100,100);
 scan(s);
 assert.equal(routes(s)[0].remaining,22);
});
