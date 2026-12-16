import test from 'node:test';
import assert from 'node:assert/strict';
import {streetLife} from '../game3d/street-life.js';

const target={x:0,z:0};
const pair=[1,2].map(id=>Object.freeze({id,x:id*.22,y:0,age:22,walking:true}));
const scenes=(people,caravan)=>streetLife(people,new Map(),target,caravan);
test('passers take complementary turns without moving or reusing a neighbour',()=>{
 const s=scenes([...pair,{...pair[1],id:3}]);
 assert.equal(s.size,2);
 assert.equal(s.get(1).peer,pair[1]);
 assert.equal(s.get(2).second,true);
 assert.equal(s.get(1).kind,'chat');
});
test('children clap only when both stop to play within reach of the same view',()=>{
 const children=pair.map(c=>({...c,age:9,playing:true,walking:false}));
 assert.equal(scenes(children).get(1).kind,'clap');
 assert.equal(streetLife(children,new Map([[2,{x:2,y:0}]]),target).size,0);
 children[1].walking=true;
 assert.equal(scenes(children).size,0);
});
test('loaded hands, obligations and existing scenes have priority',()=>{
 for(const key of ['activity','carrying','freightHandoff','controlled','miracleContact','waterTrip','freightCart','herding','festivalContact']){
  assert.equal(scenes([pair[0],{...pair[1],[key]:true}]).size,0,key);
 }
 assert.equal(streetLife(pair,new Map(),null).size,0);
});
test('trade needs a nearby visiting land merchant and rest needs a vacant bench role',()=>{
 const merchant={phase:'trading',x:0,y:0};
 assert.equal(scenes(pair,merchant).get(1).kind,'trade');
 assert.equal(scenes(pair,{...merchant,phase:'leaving'}).get(1).kind,'chat');
 const seated={...pair[0],walking:false,homeVisit:{stage:'bench'}};
 assert.equal(scenes([seated]).get(1).kind,'rest');
 seated.homeVisit.activity='weave';
 assert.equal(scenes([seated]).size,0);
});
test('morning stretches stay outside the doorway',()=>{
 const resident={...pair[0],walking:false,homeVisit:{morning:true,stage:'courtyard'}};
 assert.equal(scenes([resident]).get(1).kind,'stretch');
 resident.homeVisit.stage='threshold';
 assert.equal(scenes([resident]).size,0);
});
