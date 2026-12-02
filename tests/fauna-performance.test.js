import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../engine.js';
import {animalsFor,naturalAnimalsFor,naturalFishFor} from '../fauna.js';
test('habitats are reused between animation frames and invalidated by occupied tiles',()=>{
 const s=createGame({start:'established'});let reads=0;for(const lake of s.world.lakes){const cells=lake.cells;Object.defineProperty(lake,'cells',{get(){reads++;return cells;}});}
 const first=animalsFor(s),cold=reads;reads=0;s.simTime+=.1;const next=animalsFor(s);
 assert.ok(reads<cold/4,`warm habitat reads ${reads}, cold ${cold}`);
 assert.deepEqual(next.map(a=>a.id),first.map(a=>a.id));assert.notDeepEqual(next,first);
 const a=next[0],x=Math.round(a.x),y=Math.round(a.y);s.buildings.push({type:'house',x,y});
 assert.ok(animalsFor(s).every(a=>Math.round(a.x)!==x||Math.round(a.y)!==y));
 s.buildings.pop();s.simTime-=.1;assert.deepEqual(animalsFor(s),first);
});

test('fishermen find the same river and lake fish as the scene without reading land habitats',()=>{
 for(const s of [createGame({start:'established'}),createGame({centeredStart:true,seed:137})]){
  let habitatReads=0;
  const building=s.buildings[0],rotation=building.rotation;
  Object.defineProperty(building,'rotation',{get(){habitatReads++;return rotation;}});
  for(const time of [0,17.5,46.25]){
   s.simTime=time;
   const expected=naturalAnimalsFor(s).filter(a=>a.kind==='fish');
   assert.ok(expected.length);
   const previous=habitatReads;
   assert.deepEqual(naturalFishFor(s),expected);
   assert.equal(habitatReads,previous);
   assert.deepEqual(naturalFishFor(s,true),naturalAnimalsFor(s,{displayGroups:true}).filter(a=>a.kind==='fish'));
  }
  assert.ok(habitatReads>0);
 }
});
