import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,advanceTime,encode,decode} from '../engine.js';
import {strictScenario} from '../scenario-profiles.js';
import {buildingKey} from '../definitions.js';
import {syncInventory} from '../inventory.js';

test('field grain passes through mixed stock and a saved ration trip before dinner',()=>{
 let s=createGame({start:'established',scenario:strictScenario(),seed:137});
 const field=s.buildings.find(b=>b.type==='field');
 field.crop.sheaves=30;
 s.resources.food=4;syncInventory(s);
 const progress={output:false,stock:false,pickup:false,arrival:false,dinner:false};
 let firstDinner;
 for(let i=0;i<2200&&!progress.dinner;i++){
  if(s.event)s.event=null;
  advanceTime(s,4/60);
  progress.output ||= !!field.grainOutput;
  progress.stock ||= s.buildings.some(b=>b.grainStock?.some(p=>p.field===buildingKey(field)));
  if(!progress.pickup&&s.citizens.some(c=>c.grainPantry?.length)){
   progress.pickup=true;
   const raw=encode(s);
   const loaded=decode(raw);
   assert.ok(loaded);
   assert.equal(encode(loaded),raw);
   const corrupt=JSON.parse(raw);
   corrupt.citizens.find(c=>c.grainPantry).grainPantry[0].end=100;
   assert.equal(decode(JSON.stringify(corrupt)),null);
   s=loaded;
  }
  progress.arrival ||= s.buildings.some(b=>b.lastRation?.grain?.length&&b.lastRation.source!==buildingKey(field));
  const home=s.buildings.find(b=>b.grainDinner);
  if(home){progress.dinner=true;firstDinner={home:buildingKey(home),...home.grainDinner};}
 }
 assert.equal(firstDinner.fields[0].field,buildingKey(field));
 assert.ok(Object.values(progress).every(Boolean));
 assert.ok(decode(encode(s)));
});

test('fractional grain offsets tolerate accumulated rounding without relaxing physical stock limits',async()=>{
 const {appendGrain,validateGrainOrigin}=await import('../grain-origin.js');
 const store={stock:{food:2},grainStock:[{field:'1,1',amount:1,end:1}]};
 const s={buildings:[store],citizens:[]};
 for(let i=1;i<=5;i++)appendGrain(store,'grainStock',[{field:'2,2',amount:.2,end:.2}],1+(i-1)*.2-i*4e-9);
 assert.ok(validateGrainOrigin(s));
 const last=store.grainStock.at(-1);
 assert.ok(last.end-last.amount>=1-1e-8);
 store.grainStock=[store.grainStock[0],{field:'2,2',amount:1,end:2-1.38e-8}];
 assert.ok(validateGrainOrigin(s));
 store.grainStock[1].end=2-1e-5;
 assert.equal(validateGrainOrigin(s),false);
 store.grainStock[1].end=2+2e-8;
 assert.equal(validateGrainOrigin(s),false);
});

test('sub-EPS inventory deductions move provenance and legacy overhangs repair once',async()=>{
 const {takeGrain,recoverGrainOffsets,validateGrainOrigin}=await import('../grain-origin.js');
 const store={stock:{food:200},grainStock:[{field:'33,26',amount:2,end:200}]};
 const s={buildings:[store],citizens:[]};
 for(let i=0;i<10;i++){
  takeGrain(store,'grainStock',2e-9,store.stock.food);
  store.stock.food-=2e-9;
 }
 assert.equal(store.grainStock[0].end,store.stock.food);
 store.grainStock[0].end=200;
 const food=store.stock.food;
 assert.equal(validateGrainOrigin(s),false);
 recoverGrainOffsets(s);
 assert.equal(store.stock.food,food);
 assert.equal(store.grainStock[0].end,food);
 assert.equal(store.grainStock[0].amount,food-198);
 assert.ok(validateGrainOrigin(s));
 const repaired=JSON.stringify(s);
 recoverGrainOffsets(s);
 assert.equal(JSON.stringify(s),repaired);
 store.grainStock[0].end+=.001;
 recoverGrainOffsets(s);
 assert.equal(validateGrainOrigin(s),false);
});
