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

test('city batches retain transforms, pick identities, occlusion and independent shadows across blocks',()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),view=createDistantResidents(B,scene);
 const look={scale:1,motion:{width:1,height:1},identity:{cloth:2,skin:1},wear:'new'},a={id:81},b={id:82},c={id:83};
 const show=(c,x,scaled=look,yaw=.65)=>view.update(c,scaled,x,.4,3,yaw,false,true);
 const hit=x=>scene.pickWithRay(new B.Ray(new B.Vector3(x,1.2,-4),new B.Vector3(0,0,1)),m=>m.isEnabled()&&m.isPickable&&!!pickedEntity(m));
 const at=x=>{const h=hit(x);return h.hit?pickedEntity(h.pickedMesh,h.thinInstanceIndex):null;};
 try{
  scene.activeCamera=new B.FreeCamera('cam',new B.Vector3(4,1,-5),scene);
  view.beginFrame();const ar=show(a,4);show(c,5.5);show(b,123,{...look,scale:.7});view.endFrame();scene.render();
  assert.equal(ar.getAbsolutePosition().x,4);assert.equal(ar.rotation.y,.65);
  assert.deepEqual([at(4),at(5.5),at(123)].map(p=>p?.citizenId),[81,83,82]);
  assert.equal(at(0),null);
  const shadows=view.shadowMeshes();assert.equal(shadows.length,2);
  assert.notEqual(shadows[0].geometry,shadows[1].geometry,'slot matrices cannot overwrite the other block');
  assert.equal(shadows.reduce((n,m)=>n+m.thinInstanceCount,0),3);
  assert.ok(shadows.every(m=>m.metadata.distantResident==='robe'));
  view.beginFrame();show(c,7);show(a,112);show(b,131);view.endFrame();scene.render();
  assert.deepEqual([at(4),at(5.5),at(123)],[null,null,null]);
  assert.deepEqual([at(7),at(112),at(131)].map(p=>p?.citizenId),[83,81,82]);
  const occluder=B.MeshBuilder.CreateBox('building',{size:2},scene);occluder.position.set(112,1,1);occluder.metadata={tile:{x:1,y:2}};occluder.computeWorldMatrix(true);
  assert.deepEqual(at(112),occluder.metadata);
  view.remove(a.id);view.remove(b.id);view.beginFrame();show(c,7);view.endFrame();scene.render();
  assert.ok(ar.isDisposed());assert.equal(at(131),null);assert.equal(at(7).citizenId,83);assert.equal(view.shadowMeshes().length,1);occluder.dispose();
 }finally{view.dispose();assert.equal(scene.meshes.length,0);scene.dispose();engine.dispose();}
});

test('rotating camera may see a member at the edge of a block while origin is outside and shadows keep offscreen population', async()=>{
 const {createRenderableMeshCandidates}=await import('../game3d/renderable-mesh-candidates.js');
 const engine=new B.NullEngine(),scene=new B.Scene(engine),view=createDistantResidents(B,scene);
 const camera=scene.activeCamera=new B.FreeCamera('cam',new B.Vector3(85,1,-7),scene);
 const look={scale:1,motion:{width:1,height:1},identity:{cloth:2,skin:1},wear:'new'};
 scene.getActiveMeshCandidates=createRenderableMeshCandidates(scene);
 try{
  view.beginFrame();const one=view.update({id:9},look,6,0,3,.8,false,true);
  view.update({id:11},look,85,0,3,.45,false,true);
  view.update({id:12},look,200,0,3,.1,false,true);view.endFrame();
  let writes=0;for(const m of scene.meshes)if(m.hasThinInstances){
   const update=m.thinInstanceBufferUpdated.bind(m);
   m.thinInstanceBufferUpdated=(...args)=>{writes++;return update(...args);};
  }
  for(const x of [6,85,200,85,6]){
   camera.position.x=x;camera.setTarget(new B.Vector3(x,1,3));scene.render();
   const active=scene.getActiveMeshes();
   const robes=active.data.slice(0,active.length).filter(m=>m.metadata?.distantResident==='robe');
   const expected=x===6?9:x===85?11:12;
   assert.ok(robes.some(batch=>batch.metadata.thinResidentIds.includes(expected)), 'resident visible at '+x);
   const hit=scene.pickWithRay(new B.Ray(new B.Vector3(x,1,-4),new B.Vector3(0,0,1)),m=>m.isEnabled()&&m.isPickable&&!!pickedEntity(m));
   assert.deepEqual(pickedEntity(hit.pickedMesh,hit.thinInstanceIndex),{citizenId:expected});
   assert.deepEqual(view.shadowMeshes().flatMap(m=>m.metadata.thinResidentIds).sort((a,b)=>a-b),[9,11,12]);
  }
  assert.equal(writes,0,'five camera frames reuse GPU matrix buffers');
  view.beginFrame();assert.equal(view.update({id:9},null,8,0,3,null,false,true),one);view.endFrame();
  assert.equal(one.metadata.citizenId,9);assert.equal(view.shadowMeshes().length,1);assert.ok(writes>0);
 }finally{view.dispose();scene.dispose();engine.dispose();}
});

test('reserved crowd meshes stay hidden without IDs or shadows until first flush',()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),view=createDistantResidents(B,scene);
 const look={scale:1,motion:{width:1,height:1},identity:{cloth:2,skin:1},wear:'new'},c={id:81};
 try{
  view.reserve(c,look,4,3);
  view.reserve(c,look,4,3);
  const blocks=scene.meshes.filter(m=>m.name.startsWith('distant-block-'));
  assert.equal(blocks.length,2);
  assert.ok(blocks.every(m=>!m.isEnabled()&&!m.metadata.thinResidentIds.length));
  assert.equal(view.shadowMeshes().length,0);
  assert.equal(view.people.size,0);
  view.beginFrame();view.update(c,look,4,.4,3,.65,false,true);view.endFrame();
  assert.ok(blocks.every(m=>m.isEnabled()&&m.metadata.thinResidentIds[0]===81));
  assert.equal(view.shadowMeshes().length,1);
 }finally{view.dispose();scene.dispose();engine.dispose();}
});
