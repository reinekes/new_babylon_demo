import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createDistantResidents} from '../game3d/distant-residents.js';
import {pickedEntity} from '../game3d/renderer.js';
const context={console,setTimeout,clearTimeout,performance,window:{addEventListener(){},removeEventListener(){}},navigator:{userAgent:'node'}};
vm.runInNewContext(readFileSync(new URL('../assets/vendor/babylon-9.31.0.js',import.meta.url),'utf8'),context);
const B=context.BABYLON;
const look={scale:1,motion:{width:1,height:1},identity:{cloth:1,skin:2},wear:'new'};
function setup(){
 const engine=new B.NullEngine(),scene=new B.Scene(engine);engine.getCaps().instancedArrays=true;
 scene.activeCamera=new B.FreeCamera('cam',new B.Vector3(42,1,55),scene);
 const view=createDistantResidents(B,scene),s={simTime:1,buildings:[]},c={id:81,walking:true,phase:'toWork',route:[{x:7,y:10},{x:8,y:10}],routeIndex:1};
 function frame(now,x,paused=false){if(!paused)s.simTime+=.25;view.beginFrame(s,now,paused);const p=view.update(c,look,x,0,60,0,true,true);view.endFrame();scene.render();return p;}
 const at=x=>{const hit=scene.pickWithRay(new B.Ray(new B.Vector3(x,.84,56),new B.Vector3(0,0,1)),m=>m.isPickable&&m.isEnabled());return hit?.hit?pickedEntity(hit.pickedMesh,hit.thinInstanceIndex)?.citizenId:null;};
 return {s,c,view,frame,at,dispose(){view.dispose();scene.dispose();engine.dispose();}};
}
test('stationary camera can pick the visual mid-step, pause shows exactly the confirmed save position',()=>{
 const {s,c,view,frame,at,dispose}=setup();try{
  frame(10,42);const p=frame(110,43.2);assert.equal(p.position.x,42);
  const snapshot=JSON.stringify({s,c});assert.ok(view.interpolate(160,null));assert.ok(Math.abs(p.position.x-42.6)<1e-8);
  assert.equal(at(42.6),81);assert.equal(at(42),null);assert.equal(at(43.2),null);
  assert.equal(view.interpolate(160,null),false);assert.equal(JSON.stringify({s,c}),snapshot);
  frame(175,43.2,true);assert.equal(p.position.x,43.2);
  assert.equal(view.interpolate(191,null),false);assert.equal(at(43.2),81);
  const loaded=setup();try{assert.equal(loaded.frame(200,43.2,true).position.x,p.position.x);assert.equal(loaded.at(43.2),81);}finally{loaded.dispose();}
 }finally{dispose();}
});
test('route corners, obstacle crossings, large jumps and occluded-by-frustum movers produce no intermediate draw',()=>{
 const {s,c,view,frame,dispose}=setup();try{
  frame(10,42);frame(110,42.9);const outside=[{normal:{x:-1,y:0,z:0},d:0}];assert.equal(view.interpolate(160,outside),false);
  c.route.push({x:8,y:11});c.routeIndex=2;const p=frame(210,43.5);assert.equal(p.position.x,43.5);assert.equal(view.interpolate(260,null),false);
  s.buildings.push({type:'house',x:7,y:10});
  frame(310,44.1);assert.equal(view.interpolate(360,null),false);
  s.buildings=[];frame(410,46);assert.equal(view.interpolate(460,null),false);
  c.walking=false;frame(510,46);assert.equal(view.interpolate(560,null),false);
 }finally{dispose();}
});

test('an early confirmation joins the currently presented path without going backwards',()=>{
 const {view,frame,at,dispose}=setup();try{
  frame(10,42);let p=frame(130,42.9);assert.ok(view.interpolate(160,null));const before=p.position.x;
  p=frame(162,43.5);assert.equal(p.position.x,before);
  for(const ms of [164,175,185,194]){const old=p.position.x;assert.ok(view.interpolate(ms,null));assert.ok(p.position.x>old);assert.equal(at(p.position.x),81);}
  assert.equal(p.position.x,43.5);assert.equal(view.interpolate(230,null),false);
 }finally{dispose();}
});

test('explicit main-thread mode and paused frames skip motion sampling',()=>{
 const {s,c,view,dispose}=setup();try{
  Object.defineProperty(c,'route',{get(){throw Error('disabled motion sampled a route');}});
  for(const [now,paused] of [[undefined,false],[100,true]]){
   view.beginFrame(s,now,paused);
   const p=view.update(c,look,43.2,0,60,0,true,true);
   view.endFrame();
   assert.equal(view.interpolate(120,null),false);
   assert.equal(view.motionStats.eligible,0);
   assert.equal(p.position.x,43.2);
  }
 }finally{dispose();}
});

test('a late worker can only ease through the last confirmed step',()=>{
 const {view,frame,dispose}=setup();try{
  frame(10,42);const p=frame(210,43.2);
  let previous=42;
  for(const time of [310,410,610,910,1210]){
   assert.ok(view.interpolate(time,null,true));
   assert.ok(p.position.x>previous&&p.position.x<43.2);
   previous=p.position.x;
  }
  assert.ok(view.interpolate(1230,null,false));
  assert.equal(p.position.x,43.2);
  assert.equal(view.interpolate(1250,null,true),false);
 }finally{dispose();}
});

test('a delayed large city confirmation still needs the same checked edge',()=>{
 const {s,c,view,frame,dispose}=setup();try{
  s.citizens=Array(1006);
  frame(10,42);const p=frame(600,42.6);
  assert.ok(view.interpolate(705,null,true));
  assert.ok(p.position.x>42&&p.position.x<42.6);
  c.routeIndex=2;c.route.push({x:8,y:11});
  frame(1180,43);
  assert.equal(view.interpolate(1270,null,true),false);
  assert.equal(p.position.x,43);
 }finally{dispose();}
});

test('family rites only suspend interpolation for participating residents',()=>{
 const {s,c,view,frame,dispose}=setup();try{
  s.funeral={scope:'family',actors:[{id:72}]};
  frame(10,42);frame(110,42.4);
  assert.ok(view.interpolate(160,null));
  s.funeral.actors.push({id:c.id});
  frame(210,42.8);
  assert.equal(view.interpolate(260,null),false);
  s.funeral={scope:'city',actors:[]};
  frame(310,43.2);frame(410,43.6);
  assert.equal(view.interpolate(460,null),false);
 }finally{dispose();}
});
