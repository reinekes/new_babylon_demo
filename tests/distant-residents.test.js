import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createDistantResidents,useDistantResident} from '../game3d/distant-residents.js';
import {pickedEntity} from '../game3d/renderer.js';
import {reuseSampledResidentPose} from '../game3d/resident-constant-tracks.js';
const context={console,setTimeout,clearTimeout,performance,window:{addEventListener(){},removeEventListener(){}},navigator:{userAgent:'node'}};
vm.runInNewContext(readFileSync(new URL('../assets/vendor/babylon-9.31.0.js',import.meta.url),'utf8'),context);
const B=context.BABYLON;

test('distant residents share geometry and shaders, keep real pickable identities, colour, height and route',()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),view=createDistantResidents(B,scene);
 const look={scale:1,motion:{width:1,height:1},identity:{cloth:2,skin:1},wear:'new'},c={id:18},other={id:19};
 try{
  const a=view.update(c,look,1,.4,2),b=view.update(other,{...look,scale:.65},1.4,.6,2);
  assert.equal(a.sourceMesh,b.sourceMesh);assert.equal(a.getChildMeshes()[0].sourceMesh,b.getChildMeshes()[0].sourceMesh);
  assert.equal(a.getChildMeshes()[0].isPickable,true);assert.equal(pickedEntity(a.getChildMeshes()[0]).citizenId,18);assert.equal(pickedEntity(b).citizenId,19);
  assert.equal(b.scaling.y,.65);assert.deepEqual(Array.from(a.position.asArray()),[1,.4,2]);
  a.computeWorldMatrix(true);
  view.update(c,look,1,.4,2);
  assert.equal(a.position._isDirty,false);assert.equal(a.rotation._isDirty,false);assert.equal(a.scaling._isDirty,false);
  assert.equal(view.update(c,look,2,.45,2),a);assert.equal(a.rotation.y,Math.PI/2);
  const red=view.update(c,{...look,profession:{color:'#a04030'}},2,.45,2);assert.notEqual(red.sourceMesh,b.sourceMesh);assert.equal(red.metadata.citizenId,c.id);
  assert.ok(a.isDisposed());assert.deepEqual(view.shadowMeshes().map(m=>m.metadata.citizenId).sort(),[18,19]);
  assert.ok(view.remove(c.id).root.isDisposed());assert.equal(view.people.has(18),false);assert.equal(b.isEnabled(),true);
 }finally{view.dispose();assert.equal(scene.meshes.length,0);scene.dispose();engine.dispose();}
});
test('a focused resident immediately regains the detailed rig and the zoom threshold has hysteresis',()=>{
 assert.equal(useDistantResident(2.99,false,false),true);assert.equal(useDistantResident(3.2,true,false),true);assert.equal(useDistantResident(3.2,false,false),false);
 assert.equal(useDistantResident(4,true,false),false);assert.equal(useDistantResident(1,true,true),false);
 const planes=[{normal:{x:1,y:0,z:0},d:0}];assert.equal(useDistantResident(12,false,false,planes,-20,0,0),true);assert.equal(useDistantResident(12,true,false,planes,-9,0,0),false);assert.equal(useDistantResident(12,false,true,planes,-80,0,0),false);assert.equal(useDistantResident(Infinity,false,false),false);
});
test('large crowds switch to shared figures at city scale and maintain detail on close or focused residents',()=>{
 const shared=(pixels,previous=false,focused=false)=>useDistantResident(pixels,previous,focused,null,0,0,0,true);
 assert.equal(shared(35),true);
 assert.equal(shared(39),false);
 assert.equal(shared(39,true),true);
 assert.equal(shared(42,true),false);
 assert.equal(shared(20,true,true),false);
 assert.equal(useDistantResident(35,false,false),false);
});
test('held manual poses reuse prepared skin; new clip, forced, dirty and mesh-specific matrices always refresh',()=>{
 let calls=0;const rig={poseSample:true,sampledChannels:[{}],clip:'Idle_Loop'},skin={_transformMatrices:new Float32Array(16),prepare(){calls++;}};
 reuseSampledResidentPose(skin,rig);skin.prepare();rig.poseSample=false;skin.prepare();assert.equal(calls,1);
 skin.prepare(true);rig.clip='Walk_Loop';skin.prepare();skin._isDirty=true;skin.prepare();skin._isDirty=false;skin.needInitialSkinMatrix=true;skin.prepare();skin.needInitialSkinMatrix=false;rig.sampledChannels=null;skin.prepare();assert.equal(calls,6);
});
