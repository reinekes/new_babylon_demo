import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,decode,encode} from '../engine.js';

test('loading recovers only an empty abandoned pantry flag at home without discarding food or provenance',()=>{
 const s=createGame({start:'established'}),c=s.citizens[0];
 Object.assign(c,{phase:'home',route:[],routeIndex:0,work:null,site:null,sitePort:null,siteDuty:null,store:null,cargo:{},buildCargo:{},pantryTrip:true,pantryFood:0});
 const loaded=decode(encode(s));assert.ok(loaded);
 const restored=loaded.citizens.find(p=>p.id===c.id);
 assert.equal(restored.pantryTrip,undefined);assert.equal(restored.pantryFood,undefined);
 assert.equal(restored.home,c.home);assert.deepEqual(loaded.resources,s.resources);
 assert.deepEqual(decode(encode(loaded)),loaded);
 const food=structuredClone(s);food.citizens[0].pantryFood=.8;assert.equal(decode(encode(food)),null);
 const provenance=structuredClone(s);provenance.citizens[0].pantryOrigin='9,8';assert.equal(decode(encode(provenance)),null);
});
