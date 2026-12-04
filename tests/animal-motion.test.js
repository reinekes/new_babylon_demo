import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';import {createAmbientFauna,AMBIENT_MODELS,ambientDryPoint,ambientClearSegment} from '../game3d/ambient-fauna.js';import {createGame} from '../engine.js';import {WATER_HEIGHT,waterDepth} from '../game3d/water.js';import {surfaceElevation} from '../district3d/terrain.js';
const box={exports:{},module:{exports:{}},console,setTimeout,clearTimeout,performance,window:{addEventListener(){},removeEventListener(){}},navigator:{userAgent:'node'},TextDecoder,TextEncoder,URL,Blob};vm.runInNewContext(readFileSync(new URL('../assets/vendor/babylon-9.31.0.js',import.meta.url),'utf8'),box);const B=box.exports.NullEngine?box.exports:box.module.exports;box.BABYLON=B;box.exports=undefined;box.module=undefined;vm.runInNewContext(readFileSync(new URL('../assets/vendor/babylonjs-loaders-9.31.0.min.js',import.meta.url),'utf8'),box);
const skin=r=>r.getChildMeshes().filter(m=>m.getTotalVertices()>0).flatMap(m=>Array.from(m.getPositionData(true,true)||[]));
const packed=new Set(['fox','boar','lioness']);
const snap=r=>JSON.stringify([r,...r.getDescendants()].map(n=>[n.position?.asArray(),n.rotation?.asArray(),n.rotationQuaternion?.asArray(),n.scaling?.asArray(),n.morphTargetManager&&Array.from({length:n.morphTargetManager.numTargets},(_,i)=>n.morphTargetManager.getTarget(i).influence)]));
test('real GLBs parse, every terrestrial species walks with deforming skin, pause and dry routes hold at 4×',async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine);scene.activeCamera=new B.FreeCamera('camera',new B.Vector3(0,3,-6),scene);const state=createGame({start:'established'}),saved=JSON.stringify(state),meshes=[];let view;
 try{
  view=await createAmbientFauna(B,scene,meshes,{warn:(...a)=>{throw Error(a.join(' '));},includeRestrictedBirds:false,includeShoreBirds:true,includeYardPig:true,loadAsset:async file=>{B.SceneLoader.OnPluginActivatedObservable.addOnce(p=>{p.skipMaterials=true;});return B.SceneLoader.LoadAssetContainerAsync('',new Uint8Array(readFileSync(new URL(`../assets/art-courtyard/models/${file}`,import.meta.url))),scene,undefined,'.glb');}});
  view.update(state,.05,{speed:4});for(const m of meshes)m.alwaysSelectAsActiveMesh=true;scene.render();const roots=view.roots().filter(r=>AMBIENT_MODELS[r.metadata.ambientSpecies]);assert.equal(roots.length,16);
  assert.ok(!view.roots().some(r=>r.metadata.ambientSpecies==='kingfisher'));
  const pig=view.roots().find(r=>r.metadata.ambientSpecies==='yard-pig');
  assert.ok(view.hasYardPig&&pig.isEnabled());
  const companion=view.roots().find(r=>r.metadata.ambientId==='ambient-yard-pig-1');
  assert.ok(companion.isEnabled()&&ambientDryPoint(state,companion.position.x/6,companion.position.z/6));
  assert.ok(B.Vector3.Distance(pig.position,companion.position)>1.8);
  assert.equal(companion.metadata.clip,'Animation');
  assert.equal(pig.metadata.pigBehavior,'walking');
  assert.equal(pig.metadata.clip,'Walk');
  const pigClips=new Map(scene.animationGroups.filter(g=>g.name.startsWith(pig.name+'-')).map(g=>[g.name.slice(pig.name.length+1),g]));
  const usedPigClips=new Set([pig.metadata.clip]);
  assert.ok(ambientDryPoint(state,pig.position.x/6,pig.position.z/6));
  const pigPositions=new Set([pig.position.asArray().join(',')]),pigPose=snap(pig);
  const mallard=view.roots().find(r=>r.metadata.ambientSpecies==='mallard');
  assert.equal(mallard.metadata.clip,'Walk');
  assert.ok(mallard.isEnabled()&&ambientDryPoint(state,mallard.position.x/6,mallard.position.z/6));
  const female=view.roots().find(r=>r.metadata.ambientSpecies==='mallard-female');
  assert.equal(female?.metadata.shoreRole,'female');
  assert.equal(female.metadata.clip,'Walk');
  assert.ok(female.isEnabled()&&ambientDryPoint(state,female.position.x/6,female.position.z/6));
  assert.ok(B.Vector3.Distance(female.position,mallard.position)>.8);
  const femaleSkin=skin(female),pair=[mallard,female],shorePhases=pair.map(()=>new Set()),returned=new Set(),dipped=new Set(),ripples=new Set();
  for(const bird of pair){
   const mesh=bird.getChildMeshes().find(m=>m.skeleton),vertices=mesh.getPositionData(true,true),matrix=mesh.computeWorldMatrix(true);
   let low=Infinity,high=-Infinity;
   for(let i=0;i<vertices.length;i+=3){
    const point=B.Vector3.TransformCoordinates(B.Vector3.FromArray(vertices,i),matrix);
    low=Math.min(low,point.y);high=Math.max(high,point.y);
   }
   assert.ok(Math.abs(low-bird.position.y)<.04,bird.name+' must be grounded');
   assert.ok(high-low>.28&&high-low<.5,bird.name+' must be duck-sized');
  }
  const seagull=view.roots().find(r=>r.metadata.ambientSpecies==='seagull');
  assert.equal(seagull.metadata.shoreRole,'female');
  assert.equal(seagull.metadata.clip,'flap');
  const firstFlight=seagull.position.clone();const start=new Map(roots.map(r=>[r,snap(r)])),positions=new Map(roots.map(r=>[r,skin(r)])),skinChanged=new Set(),moving=new Set(),deforming=new Set();
  // The land checks still use the short motion sample; the new shore circuit
  // takes well over a minute so follow it until both ducks return to land.
  for(let i=0;i<800;i++){
   const before=i<290?new Map(roots.map(r=>[r,{x:r.position.x/6,y:r.position.z/6}])):null;view.update(state,before ? .05 : .1,{speed:4});scene.render();
   for(const [index,bird] of pair.entries()){
    const phase=bird.metadata.shorePhase;
    if(phase==='walking'&&shorePhases[index].has('swimming'))returned.add(bird);
    shorePhases[index].add(phase);
    if(phase==='scanning')assert.ok(waterDepth(bird.position.x/6,bird.position.z/6,state)<.001);
    if(phase==='feeding'){
     const beak=bird.getChildTransformNodes().find(n=>/duck Mouth|Beak_nub/.test(n.name));
     beak.computeWorldMatrix(true);
     if(beak.getAbsolutePosition().y<=WATER_HEIGHT+.025)dipped.add(bird);
    }
    const ripple=scene.getMeshByName(bird.name+'-feeding-ripple-0');
    if(ripple.isEnabled()&&ripple.material.alpha>0){
     assert.ok(dipped.has(bird));
     assert.ok(Math.abs(ripple.position.y-WATER_HEIGHT)<.02);
     ripples.add(bird);
    }
    if(phase==='swimming'||phase==='feeding'){
     assert.ok(waterDepth(bird.position.x/6,bird.position.z/6,state)>.15);
     assert.ok(bird.position.y<WATER_HEIGHT-.08);
    }
   }
   assert.ok(B.Vector3.Distance(mallard.position,female.position)>.52);
   if(!before){if(returned.size===2&&dipped.size===2&&ripples.size===2&&shorePhases.every(phases=>phases.has('scanning')))break;continue;}
   pigPositions.add(pig.position.asArray().join(','));
   const expectedPigClip=pig.metadata.pigBehavior==='walking'?'Walk':'Animation';
   assert.equal(pig.metadata.clip,expectedPigClip);
   usedPigClips.add(expectedPigClip);
   assert.equal(pigClips.get(expectedPigClip).isStarted,true);
   assert.equal(Boolean(pigClips.get(expectedPigClip==='Walk'?'Animation':'Walk').isStarted),false);
   assert.ok(ambientDryPoint(state,pig.position.x/6,pig.position.z/6));
   if(i===20||i===60)for(const r of roots){const now=skin(r),before=positions.get(r);if(now.some((v,j)=>Math.abs(v-before[j])>.0005))skinChanged.add(r.metadata.ambientSpecies);}
   for(const r of roots){const p={x:r.position.x/6,y:r.position.z/6};assert.ok(ambientDryPoint(state,p.x,p.y));assert.ok(ambientClearSegment(state,before.get(r),p));if(r.metadata.clip==='Walk')moving.add(r.metadata.ambientSpecies);if(snap(r)!==start.get(r))deforming.add(r.metadata.ambientSpecies);}
  }
  assert.deepEqual([...usedPigClips].sort(),['Animation','Walk']);
  assert.ok(pigPositions.size>1);
  assert.notEqual(snap(pig),pigPose);
  assert.equal(returned.size,2);
  assert.equal(dipped.size,2);
  assert.equal(ripples.size,2);
  for(const phases of shorePhases)for(const phase of ['walking','wading','feeding','swimming','scanning'])assert.ok(phases.has(phase),phase);
  assert.ok(skin(female).some((value,index)=>Math.abs(value-femaleSkin[index])>.001));
  assert.ok(B.Vector3.Distance(seagull.position,firstFlight)>1);
  for(const species of new Set(roots.map(r=>r.metadata.ambientSpecies))){assert.ok(moving.has(species),species+' must select Walk');assert.ok(deforming.has(species),species+' skin must change');assert.ok(skinChanged.has(species),species+' actual CPU skinned/morphed vertex positions must change independent of root translation');}
  for(const r of roots){let bottom=Infinity;for(const m of r.getChildMeshes()){if(!m.getTotalVertices())continue;const p=m.getPositionData(true,true),world=m.computeWorldMatrix(true);for(let j=0;j<p.length;j+=3){const v=B.Vector3.TransformCoordinates(new B.Vector3(p[j],p[j+1],p[j+2]),world);bottom=Math.min(bottom,v.y);}}const ground=surfaceElevation(r.position.x/6,r.position.z/6,state);assert.ok(Math.abs(bottom-ground)<.025,r.metadata.ambientSpecies+' must be grounded, got '+(bottom-ground));}
  const visible=[...roots,mallard,female,seagull],frozen=visible.map(snap);for(let i=0;i<8;i++){view.update(state,.05,{paused:true,speed:4});scene.render();}assert.deepEqual(visible.map(snap),frozen);assert.equal(JSON.stringify(state),saved);
  const ducks=roots.filter(r=>r.metadata.ambientSpecies==='duck');assert.notEqual(ducks[0].getChildMeshes().find(m=>m.skeleton).skeleton,ducks[1].getChildMeshes().find(m=>m.skeleton).skeleton);
  for(const r of roots){assert.equal(r.metadata.animalId,undefined);assert.ok(r.getChildMeshes().every(m=>!m.isPickable));const species=r.metadata.ambientSpecies;if(packed.has(species)){const m=r.getChildMeshes().find(m=>m.morphTargetManager);assert.ok(m);assert.ok(m.morphTargetManager.numTargets>=5);const p=m.getVerticesData('position'),target=m.morphTargetManager.getTarget(0).getPositions();assert.ok(target.some((v,i)=>Math.abs(v-p[i])>.001),species+' morph must move actual vertices');}}
  view.dispose();assert.equal(meshes.length,0);assert.equal(scene.meshes.length,0);
 }finally{view?.dispose();scene.dispose();engine.dispose();}
});

test('pasture goat retains exact picking, skin and manual clip sampling with distant geometry',async()=>{
 const {cameraAnimalGeometry,attachAnimalGeometry}=await import('../game3d/animal-geometry-lod.js');
 const {stopAnimalTemplate,startAnimalClip,stopAnimalClip}=await import('../game3d/animal-clip-clock.js');
 const engine=new B.NullEngine(),scene=new B.Scene(engine);
 const camera=scene.activeCamera=new B.FreeCamera('camera',new B.Vector3(0,0,-80),scene);
 try{
  B.SceneLoader.OnPluginActivatedObservable.addOnce(loader=>{loader.skipMaterials=true;});
  const file='pasture-goat.glb';
  const source=await B.SceneLoader.LoadAssetContainerAsync('',new Uint8Array(readFileSync(new URL('../assets/art-courtyard/models/'+file,import.meta.url))),scene,undefined,'.glb');
  assert.ok(scene.animatables.length>0);
  stopAnimalTemplate(source);
  const copy=source.instantiateModelsToScene(n=>'fixture-'+n,false,{doNotInstantiate:true});
  const root=new B.TransformNode('herd-member',scene);root.metadata={animalId:'goat'};
  for(const node of copy.rootNodes)node.parent=root;
  for(const g of copy.animationGroups)g.stop();
  const walk=copy.animationGroups.find(g=>g.name.endsWith('Walk'));
  const at=walk.from+(walk.to-walk.from)*.46;
  walk.start(true);walk.pause();walk.goToFrame(at);const before=snap(root);walk.stop();
  startAnimalClip(walk);
  assert.equal(scene.animatables.length,0);
  assert.ok(walk.animatables.length>0);
  walk.goToFrame(at);assert.equal(snap(root),before);
  walk.goToFrame(at+1);assert.notEqual(snap(root),before);
  const meshes=root.getChildMeshes().filter(mesh=>mesh.geometry);
  const {min,max}=root.getHierarchyBoundingVectors(true),mid=min.add(max).scale(.5);
  camera.position.copyFrom(mid);camera.position.z-=100;camera.setTarget(mid);
  const state={citizens:Array(500)};
  const ray=new B.Ray(new B.Vector3(mid.x,mid.y,min.z-60),new B.Vector3(0,0,1));
  const pick=()=>scene.pickWithRay(ray,m=>m.isPickable&&m.isEnabled());
  scene.render();const reference=pick();assert.ok(reference.hit);
  attachAnimalGeometry(source,file,root,meshes,.96);
  cameraAnimalGeometry(scene,state,camera,720,null);
  scene.render();
  const selected=meshes.map(mesh=>mesh.getLOD(camera));
  assert.ok(selected.some((mesh,i)=>mesh!==meshes[i]));
  assert.ok(selected.every((mesh,i)=>mesh.skeleton===meshes[i].skeleton));
  const distantHit=pick();assert.equal(distantHit.pickedMesh,reference.pickedMesh);assert.equal(distantHit.distance,reference.distance);
  camera.position.z=mid.z-3;scene.render();
  assert.ok(meshes.every(mesh=>mesh.getLOD(camera)===mesh));
  camera.position.z=mid.z-100;cameraAnimalGeometry(scene,state,camera,720,'goat');scene.render();
  assert.ok(meshes.every(mesh=>mesh.getLOD(camera)===mesh));
  stopAnimalClip(walk);assert.equal(walk.animatables.length,0);
  copy.dispose();root.dispose();source.dispose();assert.equal(scene.meshes.length,0);
 }finally{scene.dispose();engine.dispose();}
});
