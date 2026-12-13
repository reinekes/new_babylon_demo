import {advanceCalendar} from './helpers/calendar-time.js';
import {DAY_SECONDS} from '../city-life.js';
import {projectLegacy} from './inventory-test-helpers.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame,advanceTime,encode,decode,build} from '../engine.js';
import * as trading from '../trading.js';
import {MATERIALS} from '../definitions.js';
const summer=()=>{const s=createGame({start:'established'});assert.ok(build(s,'market',10,9).ok);for(let i=0;i<3000;i++){s.event=null;advanceTime(s,.1);if(s.trade.caravan?.phase==='trading')return s;}throw Error('Caravan did not reach market');};
test('first caravan arrives first summer, leaves physically and returns annually',()=>{const s=createGame({start:'established'});assert.equal(s.trade.silver,40);assert.equal(s.trade.caravan,null);advanceCalendar(s,45);assert.equal(s.trade.caravan.arrived,1);assert.equal(s.trade.nextArrival,5);advanceCalendar(s,45);advanceCalendar(s,45);advanceCalendar(s,.1);assert.equal(s.trade.caravan,null);advanceCalendar(s,44.9);s.event=null;advanceCalendar(s,45);assert.equal(s.trade.visits,2);assert.ok(MATERIALS.every(k=>s.trade.caravan.prices[k].buy>s.trade.caravan.prices[k].sell));});
test('buy and sell exchange exact quantities, silver and finite merchant purse',()=>{const s=summer(),c=s.trade.caravan,before=structuredClone(s);assert.ok(trading.trade(s,'stone','buy',2).ok);assert.equal(s.resources.stone,before.resources.stone);assert.equal(s.trade.deliveries[0].remaining,2);assert.equal(s.trade.silver,40-c.prices.stone.buy*2);assert.equal(c.stock.stone,before.trade.caravan.stock.stone-2);assert.equal(c.silver,before.trade.caravan.silver+c.prices.stone.buy*2);const balance=s.trade.silver;
 // Construction can finish late in the day. The city can resell this purchase once a carrier delivers it.
 for(let i=0;i<600&&s.trade.deliveries[0].delivered<2;i++){s.event=null;advanceTime(s,.1);}
 assert.equal(s.trade.deliveries[0].delivered,2);assert.ok(trading.trade(s,'stone','sell',2).ok);assert.equal(s.trade.silver,balance);
 const sale=s.trade.sales.at(-1);
 for(let i=0;i<DAY_SECONDS*10&&sale.loaded<2;i++){
  s.event=null;advanceCalendar(s,.1);
  assert.equal(s.trade.silver,balance+c.prices.stone.sell*sale.loaded);
 }
 assert.equal(sale.loaded,2);assert.ok(s.trade.silver<40);assert.equal(s.trade.silver,balance+c.prices.stone.sell*2);assert.ok(decode(encode(s)));
});
test('all invalid trade attempts are atomic including capacity, stock, purse and special states',()=>{for(const modify of [s=>{s.trade.silver=0;},s=>{s.trade.caravan.stock.stone=0;},s=>{s.resources.stone=200;},s=>{s.event={id:'festival',title:'x',text:'x'};}]){const s=summer();modify(s);const before=encode(s);assert.equal(trading.trade(s,'stone','buy',1).ok,false);assert.equal(encode(s),before);}for(const amount of [0,-1,.5,NaN,Infinity,'2']){const s=summer(),before=encode(s);assert.equal(trading.trade(s,'food','buy',amount).ok,false);assert.equal(encode(s),before);}const s=summer();s.trade.caravan.silver=0;const before=encode(s);assert.equal(trading.trade(s,'food','sell',1).ok,false);assert.equal(encode(s),before);});
test('partial trades resume identically after save and version three migration adds no old caravan',()=>{const s=summer();trading.trade(s,'stone','buy',1);const copy=decode(encode(s));assert.deepEqual(copy,s);assert.deepEqual(trading.trade(s,'food','sell',3),trading.trade(copy,'food','sell',3));assert.deepEqual(copy,s);const old=structuredClone(s);old.version=3;delete old.trade;const migrated=decode(encode(old));assert.ok(migrated);assert.equal(migrated.trade.silver,40);assert.equal(migrated.trade.caravan,null);assert.equal(migrated.trade.nextArrival,5);const bad=structuredClone(s);bad.trade.caravan.prices.food.sell=bad.trade.caravan.prices.food.buy;assert.equal(decode(encode(bad)),null);});
test('trade saves reject malformed schedules, inventory, purse and missing material prices',()=>{const s=summer();for(const corrupt of [t=>t.silver=-1,t=>t.nextArrival=2,t=>t.caravan.departAt=9,t=>t.caravan.stock.wood=-1,t=>delete t.caravan.prices.hides,t=>t.caravan.silver=Infinity,t=>t.caravan.prices.food.buy=1.5]){const bad=structuredClone(s);corrupt(bad.trade);assert.equal(decode(encode(bad)),null);}const noCaravan=createGame({start:'established'});assert.equal(trading.trade(noCaravan,'food','sell',1).ok,false);});
test('new garden requires dates site while migrated existing gardens remain valid',()=>{const s=createGame({start:'established'});const before=encode(s.resources);assert.equal(build(s,'garden',2,2).ok,false);assert.equal(encode(s.resources),before);const d=s.world.deposits.find(d=>d.kind==='dates'&&!s.buildings.some(b=>b.x===d.x&&b.y===d.y));assert.ok(d);assert.ok(build(s,'garden',d.x,d.y).ok);assert.ok(decode(encode(s)));});
import {readFileSync} from 'node:fs';
test('actual version three engine fixture preserves overflow, order and carried reservations',()=>{const old=JSON.parse(readFileSync(new URL('./fixtures/legacy-v3.json',import.meta.url),'utf8'));assert.equal(old.version,3);assert.equal(old.trade,undefined);const s=decode(JSON.stringify(old));assert.ok(s);assert.equal(s.version,36);assert.deepEqual(Object.fromEntries(Object.keys(old.resources).map(k=>[k,s.resources[k]])),old.resources);assert.deepEqual(projectLegacy(s.buildings,old.buildings),old.buildings);assert.deepEqual(s.citizens.map((c,i)=>Object.fromEntries(Object.keys(old.citizens[i]).map(k=>[k,c[k]]))),old.citizens);assert.equal(s.trade.silver,40);assert.equal(s.trade.caravan,null);assert.ok(decode(encode(s)));});
test('food sale cannot spend protected seed reserve; explicit crisis release allows it',async()=>{const {seedReserve,setSeedProtection}=await import('../food-planning.js');const s=summer();s.event=null;s.resources.food=4;assert.equal(seedReserve(s),4);const before=encode(s);assert.match(trading.trade(s,'food','sell',1).reason,/Семенной резерв/);assert.equal(encode(s),before);assert.ok(setSeedProtection(s,false).ok);assert.ok(trading.trade(s,'food','sell',1).ok);assert.equal(s.resources.food,3);});

test('cloth export pays only after porters physically load the caravan and survives an in-flight save',async()=>{
 const {putStock,validateInventory}=await import('../inventory.js');const s=summer(),caravan=s.trade.caravan;
 assert.equal(putStock(s,'9,8','cloth',2),2);const silver=s.trade.silver,merchantSilver=caravan.silver,stock=caravan.stock.cloth,price=caravan.prices.cloth.sell;
 assert.ok(trading.trade(s,'cloth','sell',2).ok);const order=s.trade.sales.at(-1);assert.equal(s.resources.cloth,0);assert.equal(s.trade.silver,silver);assert.equal(order.loaded,0);
 let carried=false;for(let i=0;i<1000&&order.loaded<2;i++){s.event=null;advanceTime(s,.1);if(s.citizens.some(c=>c.cargo.cloth>0)){carried=true;assert.deepEqual(decode(encode(s)),s);}}
 assert.ok(carried);assert.equal(order.loaded,2);assert.equal(s.trade.silver,silver+2*price);assert.equal(caravan.silver,merchantSilver-2*price);assert.equal(caravan.stock.cloth,stock+2);assert.equal(s.resources.cloth,0);assert.ok(validateInventory(s));assert.ok(decode(encode(s)));
});

test('Southern Sumer merchants sell flax and porters deliver the order after a saved load',async()=>{
 const {strictScenario}=await import('../scenario-profiles.js');
 let s=createGame({start:'established',scenario:strictScenario()});
 assert.ok(build(s,'market',10,9).ok);
 for(let i=0;i<3000&&s.trade.caravan?.phase!=='trading';i++){s.event=null;advanceTime(s,.1);}
 const price=s.trade.caravan.prices.flax.buy;
 assert.ok(trading.trade(s,'flax','buy',3).ok);
 assert.equal(s.resources.flax,0);
 let loaded=false;
 for(let i=0;i<1000&&s.resources.flax<3;i++){
  s.event=null;advanceTime(s,.1);
  if(!loaded&&s.citizens.some(c=>c.tradeJob&&c.cargo.flax>0)){
   const raw=encode(s);s=decode(raw);assert.ok(s);assert.equal(encode(s),raw);loaded=true;
  }
 }
 assert.ok(loaded);
 assert.equal(s.resources.flax,3);
 assert.equal(s.trade.silver,40-3*price);
});

test('version 30 adds flax slots without changing an active order or any worker',()=>{
 const s=summer();assert.ok(trading.trade(s,'stone','buy',2).ok);
 for(let i=0;i<800&&!s.citizens.some(c=>c.tradeJob&&c.cargo.stone>0);i++){s.event=null;advanceTime(s,.1);}
 assert.ok(s.citizens.some(c=>c.tradeJob&&c.cargo.stone>0));
 const old=structuredClone(s);old.version=30;
 for(const r of [old.resources,old.delivered,old.trade.caravan.stock,old.trade.caravan.prices,...old.buildings.map(b=>b.stock)])if(r)delete r.flax;
 const migrated=decode(encode(old));assert.ok(migrated);
 assert.equal(migrated.resources.flax,0);
 assert.equal(migrated.trade.caravan.stock.flax,0);
 assert.deepEqual(migrated.trade.deliveries,old.trade.deliveries);
 assert.deepEqual(migrated.citizens,old.citizens);
 assert.equal(migrated.trade.silver,old.trade.silver);
});

test('new markets reserve four cells while a legacy market saves and trades in one cell',async()=>{
 const {footprintCells}=await import('../footprints.js');
 const s=summer(),market=s.buildings.find(b=>b.type==='market');
 const cells=[{x:10,y:9},{x:11,y:9},{x:10,y:10},{x:11,y:10}];
 assert.deepEqual(footprintCells(market),cells);
 assert.equal(trading.marketAccess(s,'10,9').market,market);
 const claim=build(s,'house',11,10,0,{instant:true});
 assert.equal(claim.ok,false);
 const current=encode(s);
 assert.equal(encode(decode(current)),current);
 delete market.footprint;
 const legacy=encode(s),restored=decode(legacy);
 assert.ok(restored);
 assert.equal(encode(restored),legacy);
 assert.deepEqual(footprintCells(restored.buildings.find(b=>b.type==='market')),[{x:10,y:9}]);
 assert.ok(trading.trade(restored,'stone','buy',1).ok);
});

test('a whole sale split across fractional stocks survives each payment',async()=>{
 const {initializeBuildingInventory}=await import('../building-inventory.js');
 const {takeStock,putStock,syncInventory}=await import('../inventory.js');
 const s=summer();
 s.buildings.push({type:'granary',x:7,y:10,level:1});
 initializeBuildingInventory(s);
 takeStock(s,'9,8','reed',1e6);
 putStock(s,'9,8','reed',9.5);
 putStock(s,'7,10','reed',.5);
 syncInventory(s);
 const c=s.trade.caravan,stock=c.stock.reed,balance=s.trade.silver;
 assert.ok(decode(encode(s)));
 assert.ok(trading.trade(s,'reed','sell',10).ok);
 const sale=s.trade.sales.at(-1);
 let partial=false;
 for(let i=0;i<1800&&sale.loaded<10;i++){
  s.event=null;
  advanceTime(s,.1);
  if(!partial&&!Number.isInteger(sale.loaded)){
   partial=true;
   const raw=encode(s);
   assert.equal(encode(decode(raw))===raw,true);
   const bad=structuredClone(s);
   bad.trade.sales.at(-1).loaded+=.25;
   assert.equal(decode(encode(bad)),null);
  }
 }
 assert.ok(partial);
 assert.equal(sale.loaded,10);
 assert.equal(c.stock.reed,stock+10);
 assert.equal(s.trade.silver,balance+10*sale.unitPrice);
});
