import {advanceMiracleCelebration} from '../miracle-celebration.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createGame,miracle} from '../engine.js';
import {pestActors} from '../pests.js';
import {animalsFor} from '../fauna.js';
import {isDryPoint,onBridge,bridgeSpan} from '../world.js';
import {stageResidentRigs,createGameActors,actorAnimation,residentVisual,actorViewCitizens,actorViewFrame,residentMotion,residentViewPositions} from '../game3d/actors.js';
const sandbox={exports:{},module:{exports:{}},console,setTimeout,clearTimeout,performance,window:{addEventListener(){},removeEventListener(){}},navigator:{userAgent:'node'}};
vm.runInNewContext(readFileSync(new URL('../assets/vendor/babylon-9.31.0.js',import.meta.url),'utf8'),sandbox);
const B=sandbox.exports.NullEngine?sandbox.exports:sandbox.module.exports;
sandbox.BABYLON=B;sandbox.exports=undefined;sandbox.module=undefined;sandbox.TextDecoder=TextDecoder;sandbox.TextEncoder=TextEncoder;sandbox.URL=URL;sandbox.Blob=Blob;
vm.runInNewContext(readFileSync(new URL('../assets/vendor/babylonjs-loaders-9.31.0.min.js',import.meta.url),'utf8'),sandbox);

test('presentation preserves IDs, ages, occupation, clothing and funeral participants without changing state',()=>{
 const s=createGame({start:'established'}),c=s.citizens.find(c=>c.age>=16);c.phase='home';c.clothing=12;c.role='healer';
 s.funeral={style:'desert',scope:'family',stage:'returning',timer:0,boundary:{x:0,y:1},gather:{x:1,y:1},coffin:{x:1,y:1},deceased:[],actors:[{id:c.id}]};
 const before=JSON.stringify(s),p=actorViewCitizens(s).find(p=>p.id===c.id);
 assert.ok(p);assert.equal(p.phase,'mourning');assert.equal(p.carrying,false);
 assert.equal(residentVisual(p,s).wear,'ragged');assert.equal(residentVisual({...p,age:5},s).scale,.67);
 assert.equal(residentVisual({...p,age:40},s).scale,1);assert.equal(JSON.stringify(s),before);
});

test('individual calling and future vocation remain visible without a global inspiration buff',()=>{
 const state={buildings:[],buffs:{inspiration:0}},base={age:30,clothing:80,role:'carrier',calling:'auto'};
 assert.equal(residentVisual(base,state).inspired,false);
 assert.equal(residentVisual({...base,calling:'builder'},state).inspired,true);
 assert.equal(residentVisual({...base,futureRole:'tailor'},state).inspired,true);
 assert.equal(residentVisual({...base,futureRole:'auto'},state).inspired,false);
 assert.equal(residentVisual({...base,calling:''},state).inspired,false);
});

test('animation decisions use actual movement and activity rather than an invented route',()=>{
 assert.equal(actorAnimation({walking:true,phase:'toStore'},0).clip,'Idle_Loop');
 assert.equal(actorAnimation({walking:true,phase:'toStore'},.1).clip,'Walk_Loop');
 assert.equal(actorAnimation({playing:true},0).pose,'play');
 assert.equal(actorAnimation({phase:'working'},0).pose,'work');
 assert.equal(actorAnimation({carrying:true,phase:'toStore'},.1).pose,'carry');
 assert.equal(actorAnimation({phase:'working',activity:{kind:'logging',stage:'approach'}},.1).pose,'idle');
 assert.equal(actorAnimation({kind:'sheep',behavior:'grazing'},0).clip,'Graze');
 assert.equal(actorAnimation({kind:'sheep',behavior:'resting'},0).clip,'Idle');
});

function mockContainer(scene,name){
 const root=new B.TransformNode(`source-${name}`,scene),mesh=B.MeshBuilder.CreateBox(`source-${name}-mesh`,{width:.4,height:name==='resident'?1.7:.8},scene);mesh.position.y=name==='resident'?.85:.4;mesh.parent=root;
 mesh.material=new B.PBRMaterial(name==='resident'?'Undyed wool':'SheepFleece',scene);
 const container=new B.AssetContainer(scene);container.rootNodes=[root];container.meshes=[mesh];container.transformNodes=[root];container.materials=[mesh.material];container.removeAllFromScene();
 for(const clip of name==='resident'?['Walk_Loop','Idle_Loop']:['Walk','Graze','Idle']){
  const group=new B.AnimationGroup(clip,scene),animation=new B.Animation(`${clip}-breath`,'position.y',30,B.Animation.ANIMATIONTYPE_FLOAT,B.Animation.ANIMATIONLOOPMODE_CYCLE);animation.setKeys([{frame:0,value:mesh.position.y},{frame:30,value:mesh.position.y+.01}]);group.addTargetedAnimation(animation,mesh);container.animationGroups.push(group);scene.removeAnimationGroup(group);
 }
 return container;
}

test('hidden resident rigs warm one per frame and are reused when a crowd leaves home',async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),original=B.SceneLoader.LoadAssetContainerAsync;
 B.SceneLoader.LoadAssetContainerAsync=async()=>mockContainer(scene,'resident');let view;
 try{
  scene.activeCamera=new B.FreeCamera('warmup-camera',new B.Vector3(0,5,-10),scene);
  // The compact WebGL game bundle exposes Mesh and TransformNode, but omits AbstractMesh.
  const gameRuntime=Object.create(B,{AbstractMesh:{value:undefined}});
  view=await createGameActors(gameRuntime,scene,{}, {includeFauna:false,warmHiddenResidents:true});
  const s=createGame({start:'established'}),base=s.citizens.find(c=>c.age>=16);
  s.citizens=Array.from({length:8},(_,i)=>({...base,id:1000+i,phase:'home',age:30,cargo:{},buildCargo:{}}));s.population=8;s.simTime=35;
  assert.equal(actorViewCitizens(s).length,0);const before=JSON.stringify(s);
  const disposeObservers=scene.onDisposeObservable.observers.length;
  view.update(s,1/60);assert.equal(s.citizens.filter(c=>view.rootFor({citizenId:c.id})).length,1);
  const sleeper=view.rootFor({citizenId:s.citizens[0].id});
  assert.ok(sleeper.getChildMeshes().every(m=>!scene.meshes.includes(m)&&!view.meshes.includes(m)),'prepared sleepers stay outside scene and actor candidate lists');
  for(let i=1;i<8;i++){view.update(s,1/60);scene.render();}
  const roots=s.citizens.map(c=>view.rootFor({citizenId:c.id})),byId=new Map(s.citizens.map((c,i)=>[c.id,roots[i]]));assert.ok(roots.every(r=>r&&!r.isEnabled()));assert.equal(JSON.stringify(s),before);
  s.citizens.shift();s.population--;
  for(const c of s.citizens)c.phase='toStore';view.update(s,1/60);scene.render();
  assert.ok(sleeper.isDisposed(),'a resident removed before first emergence releases its prepared rig');
  assert.ok(roots[1].getChildMeshes().every(m=>scene.meshes.includes(m)&&view.meshes.includes(m)),'emerging residents join the scene without recloning');
  const positions=residentViewPositions(s,actorViewCitizens(s));
  for(const c of s.citizens){const root=byId.get(c.id);assert.equal(view.rootFor({citizenId:c.id}),root);assert.ok(root.isEnabled());assert.equal(root.position.x,positions.get(c.id).x*6);}
  const activeCounts=[scene.meshes.length,scene.transformNodes.length,scene.animationGroups.length,view.meshes.length];
  const ownedMeshes=roots[1].getChildMeshes(),idle=scene.animationGroups.find(g=>g.name.includes('citizen-1001-Idle_Loop'));
  assert.ok(idle.animatables.some(track=>scene.animatables.includes(track)));
  for(const c of s.citizens)c.phase='home';
  view.update(s,1/60);scene.render();
  assert.ok(ownedMeshes.every(m=>!scene.meshes.includes(m)&&!view.meshes.includes(m)),'returning home parks a previously visible rig');
  assert.ok(idle.animatables.every(track=>!scene.animatables.includes(track)),'Babylon no longer ticks a sleeping resident');
  const enable=roots[1].setEnabled;let repeatDisables=0;
  roots[1].setEnabled=function(on){if(!on)repeatDisables++;return enable.call(this,on);};
  for(let i=0;i<6;i++){view.update(s,1/60);scene.render();}
  assert.equal(repeatDisables,0,'sleepers are left untouched on subsequent hidden frames');
  for(const c of s.citizens)c.phase='toStore';
  view.update(s,1/60,{paused:true,speed:4});scene.render();
  assert.equal(idle.speedRatio,0);assert.equal(view.rootFor({citizenId:1001}),roots[1]);
  view.update(s,1/60,{speed:4});scene.render();
  assert.equal(idle.speedRatio,4);assert.ok(idle.animatables.every(track=>scene.animatables.includes(track)));
  assert.deepEqual([scene.meshes.length,scene.transformNodes.length,scene.animationGroups.length,view.meshes.length],activeCounts);
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.equal(scene.onDisposeObservable.observers.length,disposeObservers,'woken or removed rigs retain no temporary container observers');
 }finally{view?.dispose();B.SceneLoader.LoadAssetContainerAsync=original;scene.dispose();engine.dispose();}
});

test('GLB clones track exact simulation positions, pause, release vanished IDs, and keep live shadow list',async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),originalLoader=B.SceneLoader.LoadAssetContainerAsync,loaded=[];
 B.SceneLoader.LoadAssetContainerAsync=async(path,file)=>{loaded.push(path+file);return mockContainer(scene,/^(resident|sumer-child|sumer-adolescent)/.test(file)?'resident':'sheep');};
 let view;
 try{
  view=await createGameActors(B,scene,{});const live=view.meshes,s=createGame({start:'established'}),c=s.citizens.find(c=>c.age>=16);s.citizens=[c];c.phase='toStore';c.cargo={clay:2};
  c.calling='builder';c.role='builder';const before=JSON.stringify(s);view.update(s,1/60);assert.equal(JSON.stringify(s),before);assert.ok(loaded.some(p=>p.includes('resident.glb')));assert.ok(loaded.some(p=>p.includes('sheep.glb')));
  const root=view.rootFor({citizenId:c.id});assert.ok(root);assert.equal(root.position.x,c.x*6);assert.equal(root.position.z,c.y*6);
  assert.ok(!root.getChildMeshes().some(m=>m.name==='builder-tool-blade'),'a worker carrying cargo has no loose tool');
  const marker=root.getChildMeshes().find(m=>m.name.endsWith('-inspired'));assert.ok(marker.isEnabled());
  assert.ok(root.getChildMeshes().some(m=>m.name.includes('cargo')));assert.ok(live.includes(root.getChildMeshes()[0]));
  const owned=root.getChildMeshes().find(m=>m.material?.name.includes('citizen-cloth'));assert.ok(owned,'clothing gets a per-person material');
  const group=scene.animationGroups.find(g=>g.name.includes(`citizen-${c.id}`)&&g.name.includes('Walk_Loop'));assert.ok(group);
  c.x+=.1;view.update(s,1/60);assert.equal(root.position.x,c.x*6);assert.ok(root.rotation.y>0&&root.rotation.y<Math.PI/2);assert.ok(group.isPlaying);
  assert.ok(group.animatables.length>0&&group.animatables.every(channel=>!scene.animatables.includes(channel)),'distance-sampled tracks bypass the global scheduler');
  view.update(s,1/60,{paused:true,speed:4});assert.equal(group.speedRatio,0);const yaw=root.rotation.y,markerY=marker.position.y,markerScale=marker.scaling.x;
  view.update(s,1/60,{paused:true,speed:4});assert.equal(root.rotation.y,yaw);assert.equal(group.speedRatio,0);assert.equal(marker.position.y,markerY);assert.equal(marker.scaling.x,markerScale);
  s.buildings.push({id:'test-fold',type:'sheepfold',level:1,x:c.x,y:c.y});view.update(s,1/60);
  const flock=animalsFor(s).filter(a=>a.kind==='sheep');assert.ok(flock.length);
  assert.equal(scene.transformNodes.filter(n=>n.metadata?.animalKind==='sheep').length,flock.length,'licensed sheep must not overlap procedural copies');
  const animalRoot=view.rootFor({animalId:flock[0].id});assert.ok(animalRoot);assert.equal(animalRoot.position.x,flock[0].x*6);
  s.buildings.pop();view.update(s,1/60);assert.ok(animalRoot.isDisposed());
  c.cargo={};view.update(s,1/60);assert.equal(root.getChildMeshes().filter(m=>m.name.includes('cargo')).length,0);
  c.phase='home';view.update(s,1/60);assert.equal(root.isEnabled(),false);
  const oldMeshes=root.getChildMeshes();s.citizens=[];view.update(s,1/60);assert.ok(root.isDisposed());assert.ok(owned.material===null||owned.isDisposed());assert.ok(oldMeshes.every(m=>!live.includes(m)));assert.equal(view.meshes,live);
  s.externalGuest={name:'Лу-Уту',phase:'arriving',x:c.x,y:c.y,route:['2,2','3,2'],routeIndex:1};
  view.update(s,1/60);const guest=actorViewCitizens(s).find(p=>p.visitor),guestRoot=view.rootFor({citizenId:guest.id});
  assert.ok(guestRoot&&!guestRoot.isDisposed());s.externalGuest.x+=.1;view.update(s,1/60);
  assert.equal(view.rootFor({citizenId:guest.id}),guestRoot);
  s.externalGuest.phase='departed';view.update(s,1/60);assert.ok(guestRoot.isDisposed());
  view.dispose();assert.equal(live.length,0);
 }finally{view?.dispose();B.SceneLoader.LoadAssetContainerAsync=originalLoader;scene.dispose();engine.dispose();}
});


test('real resident GLB retains skeleton clips, independent clothing and a frozen working arm pose',async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),originalLoader=B.SceneLoader.LoadAssetContainerAsync;
 const data=new Uint8Array(readFileSync(new URL('../assets/art-courtyard/models/resident.glb',import.meta.url)));
 B.SceneLoader.LoadAssetContainerAsync=async(path,file)=>/^(resident|sumer-child|sumer-adolescent)/.test(file)?originalLoader.call(B.SceneLoader,'',data,scene,undefined,'.glb'):mockContainer(scene,'sheep');
 let view;
 try{
  scene.activeCamera=new B.FreeCamera('camera',new B.Vector3(0,5,-10),scene);
  view=await createGameActors(B,scene,{});const s=createGame({start:'established'}),c=s.citizens.find(c=>c.age>=16);c.phase='working';c.clothing=100;
  const other={...c,id:c.id+1000,role:'tailor',clothing:10};s.citizens=[c,other];view.update(s,1/60);scene.render();
  const root=view.rootFor({citizenId:c.id}),otherRoot=view.rootFor({citizenId:other.id});
  assert.ok(root.getChildMeshes().some(m=>m.skeleton?.bones.length===53));
  const cloth=root.getChildMeshes().find(m=>m.material?.name.startsWith('citizen-cloth')).material;
  const otherCloth=otherRoot.getChildMeshes().find(m=>m.material?.name.startsWith('citizen-cloth')).material;
  assert.notEqual(cloth,otherCloth);assert.notDeepEqual(cloth.albedoColor.asArray(),otherCloth.albedoColor.asArray());
  const arm=root.getChildTransformNodes().find(n=>/upperarm_r$/.test(n.name));assert.ok(arm.rotationQuaternion);
  const pose=arm.rotationQuaternion.asArray();view.update(s,1/60,{paused:true});for(let i=0;i<3;i++)scene.render();
  assert.deepEqual(arm.rotationQuaternion.asArray(),pose,'paused skeleton must retain the task gesture after animation sampling');
  c.clothing=5;view.update(s,1/60,{paused:true});assert.deepEqual(otherCloth.albedoColor.asArray(),B.Color3.FromHexString('#9b927b').toLinearSpace().asArray());
 }finally{view?.dispose();B.SceneLoader.LoadAssetContainerAsync=originalLoader;scene.dispose();engine.dispose();}
});

test('stable visual lanes separate neighbours without moving simulation people, entering water or leaving bridges',()=>{
 const state=createGame({start:'established'}),citizens=Array.from({length:16},(_,id)=>({id,x:7,y:10,cargo:{wood:2}})),before=JSON.stringify(citizens);
 const positions=residentViewPositions(state,citizens),again=residentViewPositions(state,[...citizens].reverse());
 assert.equal(JSON.stringify(citizens),before);assert.deepEqual(positions,again);
 const points=[...positions.values()];assert.ok(points.every(p=>isDryPoint(state,p.x,p.y)&&Math.hypot(p.x-7,p.y-10)<=.281));for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++)assert.ok(Math.hypot(points[i].x-points[j].x,points[i].y-points[j].y)>.095);
 const span=bridgeSpan(8),bridgeState={...state,buildings:[{type:'bridge',x:13,y:8}]},crowd=Array.from({length:4},(_,id)=>({id,x:(span.left+span.right)/2,y:span.y}));
 for(const p of residentViewPositions(bridgeState,crowd).values())assert.ok(onBridge(bridgeState.buildings,p.x,p.y));
 const a=residentMotion(1),b=residentMotion(2);assert.notEqual(a.phase,b.phase);assert.notEqual(a.width,b.width);assert.notEqual(a.gait,b.gait);assert.deepEqual(residentMotion(1),a);
});

test('real articulated palms touch cargo and hold role tools; casts, petting and disposal preserve state',async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),originalLoader=B.SceneLoader.LoadAssetContainerAsync;
 const data=new Uint8Array(readFileSync(new URL('../assets/art-courtyard/models/resident.glb',import.meta.url)));
 B.SceneLoader.LoadAssetContainerAsync=async(path,file)=>/^(resident|sumer-child|sumer-adolescent)/.test(file)?originalLoader.call(B.SceneLoader,'',data,scene,undefined,'.glb'):mockContainer(scene,'sheep');
 let view;
 try{
  scene.activeCamera=new B.FreeCamera('camera',new B.Vector3(0,5,-10),scene);view=await createGameActors(B,scene,{});
  const s=createGame({start:'established'}),c=s.citizens.find(c=>c.age>=16);s.citizens=[c];c.phase='toStore';c.carrying=true;c.cargo={wood:3};
  const before=JSON.stringify(s);view.update(s,1/60);scene.render();assert.equal(JSON.stringify(s),before);
  const root=view.rootFor({citizenId:c.id}),inverse=root.computeWorldMatrix(true).clone().invert();
  for(const side of ['l','r']){const hand=root.getChildTransformNodes().find(n=>n.name.endsWith(`-hand_${side}`));hand.computeWorldMatrix(true);
   const local=B.Vector3.TransformCoordinates(hand.getAbsolutePosition(),inverse),expected=new B.Vector3(side==='l'?-.21:.21,1.01,.34);
   assert.ok(B.Vector3.Distance(local,expected)<.12,`${side} palm must reach cargo: ${local.asArray()}`);
   const elbow=root.getChildTransformNodes().find(n=>n.name.endsWith(`-lowerarm_${side}`));elbow.computeWorldMatrix(true);const elbowLocal=B.Vector3.TransformCoordinates(elbow.getAbsolutePosition(),inverse);assert.ok(side==='l'?elbowLocal.x<local.x:elbowLocal.x>local.x,'cargo elbows bend outward without crossing the torso');assert.ok(elbowLocal.y>.85&&elbowLocal.y<1.45,'elbows stay between the shoulder and the supported load');
  }
  c.phase='working';c.carrying=false;c.cargo={};
  for(const [kind,meshName]of [['logging','logging-axe-head'],['quarry','quarry-pick-head'],['hunting','hunter-bow'],['fishing','fishing-rod']]){
   c.activity={kind,target:{x:c.x+.2,y:c.y+.2},progress:.4,stage:'working'};view.update(s,1/60);scene.render();
   const mesh=root.getChildMeshes().find(m=>m.name===meshName);assert.ok(mesh,`${kind} has the right implement`);assert.match(mesh.parent.parent.name,kind==='hunting'?/hand_l$/:/hand_r$/,'implement grip is a real skeletal palm');
   assert.equal(root.getChildMeshes().filter(m=>['logging-axe-head','quarry-pick-head','hunter-bow','fishing-rod'].includes(m.name)).length,1,'old tool disposed on task switch');
  }
  const line=scene.getMeshByName('fishing-line');assert.ok(line);c.activity={kind:'petting',target:{x:c.x+.1,y:c.y+.1}};view.update(s,1/60);scene.render();assert.ok(line.isDisposed());
  const petPalm=root.getChildTransformNodes().find(n=>n.name.endsWith('-hand_r'));petPalm.computeWorldMatrix(true);const petHead=new B.Vector3(c.activity.target.x*6,root.position.y+.58,c.activity.target.y*6);assert.ok(B.Vector3.Distance(petPalm.getAbsolutePosition(),petHead)<.17,'petting palm reaches the actual cat head');
  assert.equal(actorAnimation(c).pose,'petting');const model=root.getChildTransformNodes().find(n=>n.name.endsWith('-model'));assert.ok(model.rotation.x>.4);
  const arm=root.getChildTransformNodes().find(n=>n.name.endsWith('-upperarm_r')),pose=arm.rotationQuaternion.asArray();view.update(s,1/60,{paused:true});scene.render();assert.deepEqual(arm.rotationQuaternion.asArray(),pose);
  c.activity={kind:'hunting',target:{x:c.x+.65,y:c.y+.10},progress:.89,stage:'strike'};view.update(s,1/60);scene.render();
  const shot=root.getChildTransformNodes().find(n=>n.name==='hunter-shot'),tool=root.getChildTransformNodes().find(n=>n.name.endsWith('-tool')),end=new B.Vector3(c.activity.target.x*6,root.position.y+.95,c.activity.target.y*6);
  assert.ok(shot.isEnabled());const first=shot.getAbsolutePosition().clone(),distanceBefore=B.Vector3.Distance(first,end),meshCount=scene.meshes.length;
  assert.ok(B.Vector3.Dot(tool.getDirection(B.Axis.Z).normalize(),end.subtract(tool.getAbsolutePosition()).normalize())>.97,'held bow aims at the actual animal');
  c.activity.progress=.97;view.update(s,1/60);scene.render();assert.equal(scene.meshes.length,meshCount,'flight reuses its mesh');assert.ok(B.Vector3.Distance(shot.getAbsolutePosition(),end)<distanceBefore*.4,'arrow travels toward this prey');
  const frozen=shot.position.asArray();view.update(s,1/60,{paused:true});scene.render();assert.deepEqual(shot.position.asArray(),frozen,'flight freezes with the task on pause');
  c.activity.progress=.2;c.activity.stage='working';view.update(s,1/60);scene.render();assert.equal(shot.isEnabled(),false,'the next working cycle has a nocked arrow again');assert.equal(scene.meshes.length,meshCount);
  c.activity=null;c.phase='toStore';c.carrying=true;c.cargo={food:2};const source={id:'cargo-work',type:'fishing',x:7,y:10};s.buildings.push(source);c.work=source.id;
  view.update(s,1/60);scene.render();assert.ok(root.getChildMeshes().some(m=>m.name==='cargo-fish'));
  source.type='hunting';view.update(s,1/60);scene.render();assert.ok(root.getChildMeshes().some(m=>m.name==='cargo-game-bundle'));assert.ok(!root.getChildMeshes().some(m=>m.name==='cargo-fish'));
  assert.deepEqual(c.cargo,{food:2},'fish/game styling never converts real food cargo');
  view.dispose();assert.equal(view.meshes.length,0);assert.ok(root.isDisposed());
 }finally{view?.dispose();B.SceneLoader.LoadAssetContainerAsync=originalLoader;scene.dispose();engine.dispose();}
});


test('petting pairs use visible child positions once and the matching cat receives its affectionate pose',async()=>{
 const s=createGame({start:'established'});miracle(s,'cat');advanceMiracleCelebration(s,60);s.pests.sites[0].mice=0;s.simTime=0;
 const cat=pestActors(s).find(a=>a.kind==='cat'),child=s.citizens.find(c=>c.age>=3&&c.age<16);
 child.phase='home';child.x=cat.x;child.y=cat.y;
 const frame=actorViewFrame(s),visible=frame.citizens.find(c=>c.id===child.id);
 assert.ok(Math.hypot(visible.x-cat.x,visible.y-cat.y)>.5);assert.notEqual(visible.activity?.kind,'petting','canonical proximity cannot make a distant visible child stroke a cat');
 const adult=s.citizens.find(c=>c.age>=16);Object.assign(adult,{guardPost:'9,8',work:'9,8',phase:'working',x:cat.x,y:cat.y,cargo:{},buildCargo:{}});
 const before=JSON.stringify(s),paired=actorViewFrame(s);assert.equal(JSON.stringify(s),before);
 assert.equal(paired.pettingPairs.length,1);assert.equal(paired.pettingPairs[0].citizenId,adult.id);assert.equal(paired.citizens.find(c=>c.id===adult.id).activity.kind,'petting');
 const engine=new B.NullEngine(),scene=new B.Scene(engine),originalLoader=B.SceneLoader.LoadAssetContainerAsync;let view;
 B.SceneLoader.LoadAssetContainerAsync=async(path,file)=>{if(file.startsWith('cat-'))throw Error('exercise legacy cat fallback');return mockContainer(scene,/^(resident|sumer-child|sumer-adolescent)/.test(file)?'resident':'sheep');};
 try{view=await createGameActors(B,scene,{});view.update(s,1/60);const root=view.rootFor({animalId:cat.id}),tail=root.getChildTransformNodes().find(n=>n.name===`${cat.id}-tail`);assert.equal(tail.rotation.x,-1.25,'the exact paired cat gets the petting pose');assert.equal(JSON.stringify(s),before);}
 finally{view?.dispose();B.SceneLoader.LoadAssetContainerAsync=originalLoader;scene.dispose();engine.dispose();}
});

// Measure the shipped skeleton, so changing clips cannot silently invalidate cadence.
test('authored planted foot travel agrees with the two-stride GLB distance calibration',async()=>{
 const {RESIDENT_WALK}=await import('../game3d/resident-motion.js');
 const engine=new B.NullEngine(),scene=new B.Scene(engine);
 try{
  scene.activeCamera=new B.FreeCamera('camera',new B.Vector3(0,5,-10),scene);
  const data=new Uint8Array(readFileSync(new URL('../assets/art-courtyard/models/resident.glb',import.meta.url)));
  const asset=await B.SceneLoader.LoadAssetContainerAsync('',data,scene,undefined,'.glb');asset.addAllToScene();
  const clip=asset.animationGroups.find(g=>g.name==='Walk_Loop');assert.ok(Math.abs(clip.to-RESIDENT_WALK.frames)<.001);assert.equal(clip.targetedAnimations[0].animation.framePerSecond,RESIDENT_WALK.fps);
  clip.start(true,1);clip.speedRatio=0;const foot=scene.getTransformNodeByName('foot_l');
  const sample=frame=>{scene.render();clip.goToFrame(frame);foot.computeWorldMatrix(true);return foot.getAbsolutePosition().clone();};
  const start=sample(30),end=sample(48),groundTravel=RESIDENT_WALK.authoredMetres*18/RESIDENT_WALK.frames;
  assert.ok(Math.abs(start.z-end.z-groundTravel)<.065,'planted ankle should counter the calibrated ground travel within 6.5cm');
  assert.ok(Math.abs(start.y-end.y)<.035,'sample is a planted stance, not the swinging foot');
  const repeat=sample(82);assert.ok(B.Vector3.Distance(start,repeat)<.01,'the 104-frame clip repeats its gait after 52 frames');
 }finally{scene.dispose();engine.dispose();}
});

test('walk phase follows rendered metres for adults, children and smoothed lanes and freezes on pause',async()=>{
 const {residentWalkPhase}=await import('../game3d/resident-motion.js');
 const engine=new B.NullEngine(),scene=new B.Scene(engine),originalLoader=B.SceneLoader.LoadAssetContainerAsync;
 const data=new Uint8Array(readFileSync(new URL('../assets/art-courtyard/models/resident.glb',import.meta.url)));let view;
 B.SceneLoader.LoadAssetContainerAsync=async(path,file)=>/^(resident|sumer-child|sumer-adolescent)/.test(file)?originalLoader.call(B.SceneLoader,'',data,scene,undefined,'.glb'):mockContainer(scene,'sheep');
 try{
  scene.activeCamera=new B.FreeCamera('camera',new B.Vector3(0,5,-10),scene);view=await createGameActors(B,scene,{});
  const s=createGame({start:'established'}),adult={...s.citizens.find(c=>c.age>=16),id:10001,phase:'toStore',x:7,y:10,cargo:{},carrying:false},child={...adult,id:10002,age:7,x:8};s.citizens=[adult,child];
  view.update(s,1/60);scene.render();
  for(const c of [adult,child]){
   const root=view.rootFor({citizenId:c.id}),model=root.getChildTransformNodes().find(n=>n.name.endsWith('-model')),g=scene.animationGroups.find(g=>g.name===`citizen-${c.id}-Walk_Loop`);
   let phase=residentMotion(c.id).phase/(Math.PI*2);
   // Same physical route and same frame cadence, regardless of selected simulation speed.
   for(const speed of [1,4,2]){c.y+=.02;view.update(s,1/60,{speed});scene.render();phase=residentWalkPhase(phase,.12,model.scaling.z*root.scaling.z);
    assert.ok(Math.abs(g.animatables[0].masterFrame-(g.from+phase*(g.to-g.from)))<.001,`${c.id} ${speed} actual=${g.animatables[0].masterFrame} expected=${phase*(g.to-g.from)} root=${root.position.asArray()}`);assert.equal(g.speedRatio,0);
   }
   const frame=g.animatables[0].masterFrame,foot=root.getChildTransformNodes().find(n=>n.name.endsWith('-foot_l'));foot.computeWorldMatrix(true);const sole=foot.getAbsolutePosition().clone();
   view.update(s,1/60,{paused:true,speed:4});for(let n=0;n<3;n++)scene.render();foot.computeWorldMatrix(true);
   assert.equal(g.animatables[0].masterFrame,frame);assert.ok(B.Vector3.Distance(sole,foot.getAbsolutePosition())<1e-6,'pause holds the rendered foot as well as the clip frame');
  }
  // Give a later ID a lane offset, then remove its neighbour: smoothing itself moves the figure.
  adult.x=child.x=7;adult.y=child.y=10;view.update(s,1/60);scene.render();view.update(s,1/60);scene.render();const root=view.rootFor({citizenId:child.id}),model=root.getChildTransformNodes().find(n=>n.name.endsWith('-model')),g=scene.animationGroups.find(g=>g.name===`citizen-${child.id}-Walk_Loop`);
  const before=root.position.clone(),frame=g.animatables[0].masterFrame;s.citizens=[child];view.update(s,1/60);scene.render();
  const metres=B.Vector3.Distance(before,root.position),expected=residentWalkPhase((frame-g.from)/(g.to-g.from),metres,model.scaling.z*root.scaling.z);
  assert.ok(metres>.001);assert.ok(Math.abs(g.animatables[0].masterFrame-(g.from+expected*(g.to-g.from)))<.001,'smoothed visible offset advances feet by the actual rendered distance');
 }finally{view?.dispose();B.SceneLoader.LoadAssetContainerAsync=originalLoader;scene.dispose();engine.dispose();}
});

test('resident identities are stable, visibly varied and respect age/sex without mutating source materials',async()=>{
 const {residentIdentity}=await import('../game3d/resident-motion.js');const identities=Array.from({length:32},(_,id)=>residentIdentity(id));
 for(const key of ['hair','beard','skin','cloth'])assert.ok(new Set(identities.map(i=>i[key])).size>=4,key);
 assert.deepEqual(residentIdentity(37),residentIdentity(37));assert.ok(Math.max(...identities.map((_,id)=>residentMotion(id).height))-Math.min(...identities.map((_,id)=>residentMotion(id).height))>.18);
 const engine=new B.NullEngine(),scene=new B.Scene(engine),originalLoader=B.SceneLoader.LoadAssetContainerAsync;
 const data=new Uint8Array(readFileSync(new URL('../assets/art-courtyard/models/resident.glb',import.meta.url)));let view,source;
 B.SceneLoader.LoadAssetContainerAsync=async(path,file)=>/^(resident|sumer-child|sumer-adolescent)/.test(file)?(source=await originalLoader.call(B.SceneLoader,'',data,scene,undefined,'.glb')):mockContainer(scene,'sheep');
 try{
  view=await createGameActors(B,scene,{});const sourceSkin=source.materials.find(m=>/skin/i.test(m.name)),original=sourceSkin.albedoColor.asArray(),s=createGame({start:'established'}),base=s.citizens.find(c=>c.age>=16);
  s.citizens=Array.from({length:16},(_,id)=>({...base,id,age:id===0?8:30,sex:id===1?'f':'m',phase:'toStore',x:7+id*.2,y:10,clothing:100}));view.update(s,1/60);
  const skins=new Set(),robes=new Set(),hair=new Set();
  for(const c of s.citizens){const root=view.rootFor({citizenId:c.id}),meshes=root.getChildMeshes();skins.add(meshes.find(m=>m.material?.name.startsWith('citizen-skin')).material.albedoColor.toHexString());robes.add(meshes.find(m=>m.material?.name.startsWith('citizen-cloth')).material.albedoColor.toHexString());hair.add(meshes.find(m=>/scalp hair/i.test(m.name)).isVisible);
   if(c.age<16||c.sex==='f')assert.ok(meshes.filter(m=>/beard/i.test(m.name)).every(m=>!m.isEnabled()||!m.isVisible));
   const head=root.getChildTransformNodes().find(n=>n.name.endsWith('-head'));head.computeWorldMatrix(true);const inverse=head.getWorldMatrix().clone().invert();
   const localBounds=mesh=>{mesh.computeWorldMatrix(true);const p=mesh.getBoundingInfo().boundingBox.vectorsWorld.map(v=>B.Vector3.TransformCoordinates(v,inverse));return {min:[0,1,2].map(k=>Math.min(...p.map(v=>v.asArray()[k]))),max:[0,1,2].map(k=>Math.max(...p.map(v=>v.asArray()[k])))};};
   const cap=meshes.find(m=>/scalp hair/i.test(m.name)),bun=meshes.find(m=>m.name.endsWith('-hair-bun')),beard=meshes.find(m=>m.name.endsWith('-full-beard')),scalp=bun.metadata.attachmentBounds,jaw=beard.metadata.attachmentBounds,capBox=localBounds(cap),bunBox=localBounds(bun),beardBox=localBounds(beard);
   const scalpWidth=scalp.max[0]-scalp.min[0],scalpDepth=scalp.max[2]-scalp.min[2];
   assert.ok(capBox.max[0]-capBox.min[0]<scalpWidth*1.04,'cap hugs the actual GLB scalp width');
   assert.ok(Math.abs((bunBox.min[0]+bunBox.max[0])*.5-(scalp.min[0]+scalp.max[0])*.5)<.001,'one bun is centred behind the skull, never beside it');
   assert.ok(bunBox.min[2]<scalp.min[2]&&bunBox.max[2]>scalp.min[2],'compact bun intersects the measured rear scalp');
   assert.ok(scalp.min[2]-bunBox.min[2]<scalpDepth*.14,'bun protrusion stays below 14 percent of scalp depth');
   assert.ok(beardBox.max[1]<=jaw.max[1]+.001,'beard starts below the measured jaw top, not across the face');

  }
  assert.ok(skins.size>=4);assert.ok(robes.size>=5);assert.equal(hair.size,2);assert.deepEqual(sourceSkin.albedoColor.asArray(),original);
 }finally{view?.dispose();B.SceneLoader.LoadAssetContainerAsync=originalLoader;scene.dispose();engine.dispose();}
});

test('workplace activities follow real construction, crop and craft phases instead of a generic work label',()=>{
 const s=createGame({start:'established'}),c=s.citizens.find(c=>c.age>=16);s.citizens=[c];
 const site={type:'house',x:7,y:9,construction:{target:1,required:{clay:2},delivered:{clay:2},work:3}};s.buildings.push(site);
 Object.assign(c,{phase:'constructing',site:'7,9',siteDuty:'builder',cargo:{},buildCargo:{},work:null});
 let p=actorViewCitizens(s)[0];assert.equal(p.activity?.kind,'building');assert.equal(actorAnimation(p).pose,'building');
 site.construction.delivered.clay=0;assert.equal(actorViewCitizens(s)[0].activity?.stage,'waiting');assert.equal(actorAnimation(actorViewCitizens(s)[0]).pose,'idle');
 const field={type:'field',x:7,y:8,level:1,crop:{sown:.2,seedStock:2,sheaves:0,remaining:0}};s.buildings.push(field);Object.assign(c,{phase:'working',site:null,siteDuty:null,work:'7,8'});s.season=0;
 p=actorViewCitizens(s)[0];assert.equal(p.activity?.kind,'farming');assert.equal(p.activity?.task,'sowing');assert.equal(actorAnimation(p).pose,'farming');
 s.season=1;assert.equal(actorAnimation(actorViewCitizens(s)[0]).pose,'idle');s.season=2;field.crop.remaining=4;assert.equal(actorViewCitizens(s)[0].activity?.task,'harvesting');
 const pot={type:'pottery',x:8,y:8,level:1,artisan:{stage:'forming',elapsed:1}};s.buildings.push(pot);c.work='8,8';assert.equal(actorViewCitizens(s)[0].activity?.kind,'pottery');
 pot.artisan.stage='drying';assert.equal(actorAnimation(actorViewCitizens(s)[0]).pose,'idle');c.phase='toStore';assert.equal(actorViewCitizens(s)[0].activity,null);
});

test('real GLB gently narrows hip translation while preserving authored ankle stride and sole height',async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),originalLoader=B.SceneLoader.LoadAssetContainerAsync;
 const data=new Uint8Array(readFileSync(new URL('../assets/art-courtyard/models/resident.glb',import.meta.url)));let view;
 B.SceneLoader.LoadAssetContainerAsync=async(path,file)=>/^(resident|sumer-child|sumer-adolescent)/.test(file)?originalLoader.call(B.SceneLoader,'',data,scene,undefined,'.glb'):mockContainer(scene,'sheep');
 try{
  scene.activeCamera=new B.FreeCamera('camera',new B.Vector3(0,5,-10),scene);view=await createGameActors(B,scene,{});
  const s=createGame({start:'established'}),c={...s.citizens.find(c=>c.age>=16),id:433,phase:'toStore',x:7,y:10,cargo:{},buildCargo:{}};s.citizens=[c];view.update(s,1/60);scene.render();
  c.y+=.02;view.update(s,1/60);scene.render();
  const root=view.rootFor({citizenId:c.id}),inverse=root.computeWorldMatrix(true).clone().invert(),group=scene.animationGroups.find(g=>g.name===`citizen-${c.id}-Walk_Loop`),feet=['l','r'].map(side=>root.getChildTransformNodes().find(n=>n.name.endsWith(`-foot_${side}`)));
  const sample=()=>feet.map(n=>{n.computeWorldMatrix(true);return B.Vector3.TransformCoordinates(n.getAbsolutePosition(),inverse);});
  const hipPoints=()=>['l','r'].map(side=>{const n=root.getChildTransformNodes().find(n=>n.name.endsWith(`-thigh_${side}`));n.computeWorldMatrix(true);return B.Vector3.TransformCoordinates(n.getAbsolutePosition(),inverse);});
  const narrow=sample(),narrowHips=hipPoints();group.goToFrame(group.animatables[0].masterFrame);const authored=sample(),authoredHips=hipPoints();
  for(let i=0;i<2;i++){
   assert.ok(Math.abs(narrow[i].x-authored[i].x)<.025,'modest hip translation moves each whole leg by under 2.5cm');
   assert.ok(Math.abs(narrow[i].z-authored[i].z)<.008,'forward ankle track retains its calibrated ground travel');
   assert.ok(Math.abs(narrow[i].y-authored[i].y)<.008,'planted/swinging sole height retained');
  }
  assert.ok(Math.abs(B.Vector3.Distance(narrowHips[0],narrowHips[1])/B.Vector3.Distance(authoredHips[0],authoredHips[1])-.84)<.003,'hip width is gently reduced16percent without deforming lower limbs');
  const reduction=Math.abs(authored[0].x-authored[1].x)-Math.abs(narrow[0].x-narrow[1].x);assert.ok(reduction>.012&&reduction<.05,'stance narrows by a few centimetres rather than forced40percent ankle compression');
 }finally{view?.dispose();B.SceneLoader.LoadAssetContainerAsync=originalLoader;scene.dispose();engine.dispose();}
});

test('real workplace joints visibly cycle by trade, freeze on pause and children handle local clay toys',async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),originalLoader=B.SceneLoader.LoadAssetContainerAsync;
 const data=new Uint8Array(readFileSync(new URL('../assets/art-courtyard/models/resident.glb',import.meta.url)));let view;
 B.SceneLoader.LoadAssetContainerAsync=async(path,file)=>/^(resident|sumer-child|sumer-adolescent)/.test(file)?originalLoader.call(B.SceneLoader,'',data,scene,undefined,'.glb'):mockContainer(scene,'sheep');
 try{
  scene.activeCamera=new B.FreeCamera('camera',new B.Vector3(0,5,-10),scene);view=await createGameActors(B,scene,{});
  const s=createGame({start:'established'}),c={...s.citizens.find(c=>c.age>=16),id:434,phase:'working',x:7,y:10,cargo:{},buildCargo:{}};s.citizens=[c];
  c.activity={kind:'pottery',stage:'working',target:{x:7,y:9}};
  view.update(s,.1,{paused:true});scene.render();
  const firstRoot=view.rootFor({citizenId:c.id});
  const initialYaw=firstRoot.rotation.y;
  assert.ok(Math.cos(initialYaw)<-.99,'a resident loaded on pause already faces the work');
  c.activity.target={x:8,y:10};
  view.update(s,.1,{paused:true});scene.render();
  assert.equal(firstRoot.rotation.y,initialYaw,'a paused pose keeps its existing orientation');
  const poses=[];
  for(const kind of ['building','farming','pottery','weaving','brewing','healing']){
   c.activity={kind,task:'sowing',stage:'working',target:{x:7,y:9}};view.update(s,.1);scene.render();
   const root=view.rootFor({citizenId:c.id}),arm=root.getChildTransformNodes().find(n=>n.name.endsWith('-upperarm_r')),spine=root.getChildTransformNodes().find(n=>n.name.endsWith('-spine_01'));
   const first=arm.rotationQuaternion.asArray();for(let i=0;i<5;i++){view.update(s,.1);scene.render();}
   assert.notDeepEqual(arm.rotationQuaternion.asArray(),first,`${kind} moves real skeletal arms`);poses.push(arm.rotationQuaternion.asArray().map(n=>n.toFixed(2)).join(','));
   const frozen=[arm.rotationQuaternion.asArray(),spine.rotationQuaternion.asArray()];view.update(s,.1,{paused:true});scene.render();scene.render();assert.deepEqual([arm.rotationQuaternion.asArray(),spine.rotationQuaternion.asArray()],frozen);
   if(kind==='building')assert.ok(root.getChildMeshes().some(m=>m.name==='builder-tool-blade'));
   if(kind==='farming')assert.ok(root.getChildMeshes().some(m=>m.name==='field-hoe-blade'));
  }
  assert.equal(new Set(poses).size,6,'trades do not share a generic arm pose');
  const child={...s.citizens[0],id:435,age:7,phase:'home',activity:undefined,work:null};[child.x,child.y]=child.home.split(',').map(Number);s.citizens=[child];let playing;
  for(let t=0;t<20;t+=.2){s.simTime=t;playing=actorViewCitizens(s)[0];if(playing&&!playing.walking)break;}
  assert.ok(playing?.playing&&!playing.walking);const before=JSON.stringify(s);view.update(s,.1);scene.render();assert.equal(JSON.stringify(s),before);
  const root=view.rootFor({citizenId:child.id});const toy=root.getChildMeshes().find(m=>m.name==='child-clay-ram-body');assert.ok(toy?.isEnabled());assert.match(toy.parent.parent.name,/hand_r$/,'clay animal is held and moved by the actual articulated hand');assert.ok(root.getChildMeshes().some(m=>m.name==='child-play-counter'&&m.isEnabled()));
  assert.ok(Math.hypot(root.position.x/6-child.x,root.position.z/6-child.y)<1.5,'toys remain on the existing safe home play route');
  const arm=root.getChildTransformNodes().find(n=>n.name.endsWith('-upperarm_r')),pose=arm.rotationQuaternion.asArray();view.update(s,.1,{paused:true});scene.render();assert.deepEqual(arm.rotationQuaternion.asArray(),pose);
  s.simTime=35;view.update(s,.1);assert.equal(root.isEnabled(),false,'night removes the child and outdoor toy scene together');
  c.phase='resting';c.activity=undefined;s.citizens=[c];s.peaceDiscovery={lastCast:{at:s.simTime,ids:[c.id]},keepsakes:[c.id]};
  const stateBefore=JSON.stringify(s);view.update(s,.1);scene.render();
  const adultRoot=view.rootFor({citizenId:c.id}),keepsake=adultRoot.getChildMeshes().find(m=>m.name==='peace-clay-ram-body');
  assert.ok(keepsake?.isEnabled());assert.match(keepsake.parent.parent.name,/hand_r$/);
  assert.equal(JSON.stringify(s),stateBefore);
  c.phase='toStore';c.cargo={food:2};view.update(s,.1);scene.render();
  assert.equal(keepsake.isEnabled(),false);

 }finally{view?.dispose();B.SceneLoader.LoadAssetContainerAsync=originalLoader;scene.dispose();engine.dispose();}
});

test('real GLB hoe cycles into soil with grounded feet and building implement strikes forward of the face',async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),originalLoader=B.SceneLoader.LoadAssetContainerAsync;
 const data=new Uint8Array(readFileSync(new URL('../assets/art-courtyard/models/resident.glb',import.meta.url)));let view;
 B.SceneLoader.LoadAssetContainerAsync=async(path,file)=>/^(resident|sumer-child|sumer-adolescent)/.test(file)?originalLoader.call(B.SceneLoader,'',data,scene,undefined,'.glb'):mockContainer(scene,'sheep');
 try{
  scene.activeCamera=new B.FreeCamera('camera',new B.Vector3(0,5,-10),scene);view=await createGameActors(B,scene,{});
  const s=createGame({start:'established'}),c={...s.citizens.find(c=>c.age>=16),id:8102,age:30,phase:'working',x:7,y:10,cargo:{},buildCargo:{},activity:{kind:'farming',task:'sowing',stage:'working',target:{x:7,y:9}}};s.citizens=[c];
  let low=Infinity,high=-Infinity;
  for(let i=0;i<28;i++){
   view.update(s,.1);scene.render();const root=view.rootFor({citizenId:c.id}),blade=root.getChildMeshes().find(m=>m.name==='field-hoe-blade');blade.computeWorldMatrix(true);
   const y=blade.getAbsolutePosition().y-root.position.y;low=Math.min(low,y);high=Math.max(high,y);
   for(const side of ['l','r']){const foot=root.getChildTransformNodes().find(n=>n.name.endsWith(`-foot_${side}`));foot.computeWorldMatrix(true);assert.ok(foot.getAbsolutePosition().y-root.position.y>-.04,'working pose keeps ankles above ground');}
  }
  assert.ok(low<.20,`hoe blade must reach soil, minimum height=${low}`);assert.ok(low>-.04,`hoe must not swing underground, minimum=${low}`);assert.ok(high-low>.20,'a real lift follows the ground stroke');
  c.activity.kind='building';view.update(s,.1);scene.render();const root=view.rootFor({citizenId:c.id}),inverse=root.computeWorldMatrix(true).clone().invert(),blade=root.getChildMeshes().find(m=>m.name==='builder-tool-blade'),hand=root.getChildTransformNodes().find(n=>n.name.endsWith('-hand_r'));
  blade.computeWorldMatrix(true);hand.computeWorldMatrix(true);const tip=B.Vector3.TransformCoordinates(blade.getAbsolutePosition(),inverse),palm=B.Vector3.TransformCoordinates(hand.getAbsolutePosition(),inverse);assert.ok(tip.z-palm.z>.25,'masonry tool head extends toward the work, not up into the face');
 }finally{view?.dispose();B.SceneLoader.LoadAssetContainerAsync=originalLoader;scene.dispose();engine.dispose();}
});

test('stationary colleagues receive stable dry workplace slots rather than identical rendered coordinates',()=>{
 const s=createGame({start:'established'}),base=s.citizens.find(c=>c.age>=16),site={type:'pottery',x:7,y:10,level:1,artisan:{stage:'forming',elapsed:1}};s.buildings.push(site);
 const workers=Array.from({length:6},(_,i)=>({...base,id:9000+i,phase:'working',work:'7,10',x:7,y:10.55,cargo:{},buildCargo:{},activity:{kind:'pottery',stage:'working',target:site}}));
 const before=JSON.stringify(workers),positions=residentViewPositions(s,workers);assert.equal(JSON.stringify(workers),before);assert.deepEqual(positions,residentViewPositions(s,[...workers].reverse()));
 for(const [id,p]of positions){assert.ok(isDryPoint(s,p.x,p.y));assert.ok(Math.hypot(p.x-7,p.y-10.55)<.46,'slots stay on the same workplace apron');for(const [other,q]of positions)if(other!==id)assert.ok(Math.hypot(p.x-q.x,p.y-q.y)*6>=.59,`${id} overlaps ${other}`);}
});

test('real GLB knees stay forward of the hip-ankle line through idle, work, walking and child poses',async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),originalLoader=B.SceneLoader.LoadAssetContainerAsync;
 const data=new Uint8Array(readFileSync(new URL('../assets/art-courtyard/models/resident.glb',import.meta.url)));let view;
 B.SceneLoader.LoadAssetContainerAsync=async(path,file)=>/^(resident|sumer-child|sumer-adolescent)/.test(file)?originalLoader.call(B.SceneLoader,'',data,scene,undefined,'.glb'):mockContainer(scene,'sheep');
 try{
  scene.activeCamera=new B.FreeCamera('camera',new B.Vector3(0,5,-10),scene);view=await createGameActors(B,scene,{});
  const s=createGame({start:'established'}),base=s.citizens.find(c=>c.age>=16),c={...base,id:9100,age:30,phase:'toStore',x:7,y:10,cargo:{},buildCargo:{}};s.citizens=[c];
  for(const kind of ['idle','walk','farming','child']){
   c.age=kind==='child'?7:30;c.activity=kind==='farming'?{kind:'farming',task:'sowing',stage:'working',target:{x:7,y:9}}:null;
   for(let frame=0;frame<24;frame++){
    if(kind==='walk')c.y+=.014;view.update(s,1/30);scene.render();const root=view.rootFor({citizenId:c.id}),inverse=root.computeWorldMatrix(true).clone().invert();
    for(const side of ['l','r']){const point=name=>{const n=root.getChildTransformNodes().find(n=>n.name.endsWith(`-${name}_${side}`));n.computeWorldMatrix(true);return B.Vector3.TransformCoordinates(n.getAbsolutePosition(),inverse);},hip=point('thigh'),knee=point('calf'),ankle=point('foot'),axis=ankle.subtract(hip).normalize(),bend=knee.subtract(hip).subtract(axis.scale(B.Vector3.Dot(knee.subtract(hip),axis)));
     assert.ok(bend.z>=-.005,`${kind} ${side} backward knee=${bend.z}`);assert.ok(ankle.y>-.04,'sole track stays above ground');
    }
   }
  }
 }finally{view?.dispose();B.SceneLoader.LoadAssetContainerAsync=originalLoader;scene.dispose();engine.dispose();}
});

test('real GLB stance adjustment preserves authored knee surface orientation rather than twisting limb meshes',async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),originalLoader=B.SceneLoader.LoadAssetContainerAsync;
 const data=new Uint8Array(readFileSync(new URL('../assets/art-courtyard/models/resident.glb',import.meta.url)));let view;
 B.SceneLoader.LoadAssetContainerAsync=async(path,file)=>/^(resident|sumer-child|sumer-adolescent)/.test(file)?originalLoader.call(B.SceneLoader,'',data,scene,undefined,'.glb'):mockContainer(scene,'sheep');
 try{
  scene.activeCamera=new B.FreeCamera('camera',new B.Vector3(0,5,-10),scene);view=await createGameActors(B,scene,{});
  const s=createGame({start:'established'}),c={...s.citizens.find(c=>c.age>=16),id:9101,age:30,phase:'toStore',x:7,y:10,cargo:{},buildCargo:{}};s.citizens=[c];view.update(s,.03);scene.render();c.y+=.02;view.update(s,.03);scene.render();
  const root=view.rootFor({citizenId:c.id}),clip=scene.animationGroups.find(g=>g.name===`citizen-${c.id}-Walk_Loop`),limbs=root.getChildTransformNodes().filter(n=>/-(thigh|calf)_[lr]$/.test(n.name));
  const normals=()=>limbs.map(n=>{n.computeWorldMatrix(true);return n.getDirection(B.Axis.X).normalize();}),adjusted=normals();clip.goToFrame(clip.animatables[0].masterFrame);const authored=normals();
  for(let i=0;i<limbs.length;i++)assert.ok(B.Vector3.Dot(adjusted[i],authored[i])>.70,`${limbs[i].name} lost authored limb roll, dot=${B.Vector3.Dot(adjusted[i],authored[i])}`);
 }finally{view?.dispose();B.SceneLoader.LoadAssetContainerAsync=originalLoader;scene.dispose();engine.dispose();}
});

test('real stationary colleagues render clear slots, hold them on pause and return along canonical routes',async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),originalLoader=B.SceneLoader.LoadAssetContainerAsync;
 const data=new Uint8Array(readFileSync(new URL('../assets/art-courtyard/models/resident.glb',import.meta.url)));let view;
 B.SceneLoader.LoadAssetContainerAsync=async(path,file)=>/^(resident|sumer-child|sumer-adolescent)/.test(file)?originalLoader.call(B.SceneLoader,'',data,scene,undefined,'.glb'):mockContainer(scene,'sheep');
 try{
  scene.activeCamera=new B.FreeCamera('camera',new B.Vector3(0,5,-10),scene);view=await createGameActors(B,scene,{});const s=createGame({start:'established'}),base=s.citizens.find(c=>c.age>=16),site={type:'weaver',x:7,y:10,level:1,weaving:{wool:3}};s.buildings.push(site);
  s.citizens=Array.from({length:4},(_,i)=>({...base,id:9300+i,age:30,phase:'working',work:'7,10',x:7,y:10.55,cargo:{},buildCargo:{}}));const before=JSON.stringify(s);view.update(s,.05);scene.render();assert.equal(JSON.stringify(s),before);
  const roots=s.citizens.map(c=>view.rootFor({citizenId:c.id}));for(let i=0;i<roots.length;i++)for(let j=i+1;j<roots.length;j++)assert.ok(B.Vector3.Distance(roots[i].position,roots[j].position)>=.59,'rendered work roots must separate');
  const frozen=roots.map(r=>r.position.asArray());view.update(s,.05,{paused:true,speed:4});scene.render();assert.deepEqual(roots.map(r=>r.position.asArray()),frozen);
  const c=s.citizens[1],root=roots[1];c.phase='toHome';c.y+=.1;for(let i=0;i<50;i++)view.update(s,.05);assert.ok(Math.abs(root.position.x-c.x*6)<.001);assert.ok(Math.abs(root.position.z-c.y*6)<.001);assert.equal(c.id,9301);assert.deepEqual(c.cargo,{});
 }finally{view?.dispose();B.SceneLoader.LoadAssetContainerAsync=originalLoader;scene.dispose();engine.dispose();}
});

test('work pose time follows real unpaused 1x/2x/4x seconds even when the calendar advances at quarter speed',async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),originalLoader=B.SceneLoader.LoadAssetContainerAsync;
 const data=new Uint8Array(readFileSync(new URL('../assets/art-courtyard/models/resident.glb',import.meta.url)));let view;
 B.SceneLoader.LoadAssetContainerAsync=async(path,file)=>/^(resident|sumer-child|sumer-adolescent)/.test(file)?originalLoader.call(B.SceneLoader,'',data,scene,undefined,'.glb'):mockContainer(scene,'sheep');
 try{
  scene.activeCamera=new B.FreeCamera('camera',new B.Vector3(0,5,-10),scene);view=await createGameActors(B,scene,{});const s=createGame({start:'established'}),base=s.citizens.find(c=>c.age>=16),samples=[];let elapsed=0;
  for(const speed of [1,2,4]){
   const c={...base,id:9400,age:30,phase:'working',x:7,y:10,cargo:{},buildCargo:{},activity:{kind:'farming',task:'sowing',stage:'working',target:{x:7,y:9}}};s.citizens=[c];
   // Each run advances 1.25 actual task seconds, regardless of UI speed.
   for(let frame=0;frame<120/speed;frame++){s.simTime+=1/96*speed*.25;elapsed+=1/96*speed;view.update(s,1/96,{speed});scene.render();}
   const root=view.rootFor({citizenId:c.id}),blade=root.getChildMeshes().find(m=>m.name==='field-hoe-blade');blade.computeWorldMatrix(true);samples.push(blade.getAbsolutePosition().y-root.position.y);const motion=residentMotion(c.id),phase=elapsed*motion.gait+motion.phase,expected=(.055+((Math.sin(phase*3.6)+1)*.5)*.34)*root.scaling.y;assert.ok(Math.abs(samples.at(-1)-expected)<.012,`${speed}x expected wall-clock blade height ${expected}, got ${samples.at(-1)}`);
   const hand=root.getChildTransformNodes().find(n=>n.name.endsWith('-hand_r')),frozen=hand.rotationQuaternion.asArray();view.update(s,.1,{paused:true,speed});scene.render();assert.deepEqual(hand.rotationQuaternion.asArray(),frozen);
   s.citizens=[];view.update(s,0); // New render actor, same stable identity.
  }
  // Global task phase advances through 1.25, 2.5 and 3.75 seconds while
  // calendar time advances by only a quarter of those amounts.
  assert.ok(samples.every(n=>n>=0&&n<.5));assert.ok(new Set(samples.map(n=>n.toFixed(2))).size>1,`calendar quarter speed must not freeze motion: ${samples}`);
 }finally{view?.dispose();B.SceneLoader.LoadAssetContainerAsync=originalLoader;scene.dispose();engine.dispose();}
});

test('actual GLB toe axes and leg rotations remain authored through walking turns and cargo poses',async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),originalLoader=B.SceneLoader.LoadAssetContainerAsync;
 const data=new Uint8Array(readFileSync(new URL('../assets/art-courtyard/models/resident.glb',import.meta.url)));let view;
 B.SceneLoader.LoadAssetContainerAsync=async(path,file)=>/^(resident|sumer-child|sumer-adolescent)/.test(file)?originalLoader.call(B.SceneLoader,'',data,scene,undefined,'.glb'):mockContainer(scene,'sheep');
 try{
  scene.activeCamera=new B.FreeCamera('camera',new B.Vector3(0,5,-10),scene);view=await createGameActors(B,scene,{});const s=createGame({start:'established'}),c={...s.citizens.find(c=>c.age>=16),id:9500,age:30,phase:'toStore',x:7,y:10,cargo:{},buildCargo:{}};s.citizens=[c];view.update(s,.02);scene.render();
  const root=view.rootFor({citizenId:c.id});
  for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2])for(const mode of ['idle','walk','cargo'])for(let frame=0;frame<8;frame++){
   if(mode!=='idle'){c.x+=Math.sin(yaw)*.02;c.y+=Math.cos(yaw)*.02;}c.cargo=mode==='cargo'?{wood:2}:{};view.update(s,.02);root.rotation.y=yaw;scene.render();
   const clip=scene.animationGroups.find(g=>g.name===`citizen-${c.id}-${mode==='idle'?'Idle_Loop':'Walk_Loop'}`),inverse=root.computeWorldMatrix(true).clone().invert();
   const point=name=>{const n=root.getChildTransformNodes().find(n=>n.name.endsWith(`-${name}`));n.computeWorldMatrix(true);return B.Vector3.TransformCoordinates(n.getAbsolutePosition(),inverse);};
   const toes=['l','r'].map(side=>point(`ball_${side}`).subtract(point(`foot_${side}`)).normalize()),legs=root.getChildTransformNodes().filter(n=>/-(thigh|calf|foot|ball)_[lr]$/.test(n.name)),rotations=legs.map(n=>n.rotationQuaternion.clone());
   clip.goToFrame(clip.animatables[0].masterFrame);
   for(const [i,side]of ['l','r'].entries()){const authored=point(`ball_${side}`).subtract(point(`foot_${side}`)).normalize();assert.ok(B.Vector3.Dot(toes[i],authored)>.995,`${yaw} ${side} toe changed direction: dot=${B.Vector3.Dot(toes[i],authored)}`);}
   for(let i=0;i<legs.length;i++)assert.ok(Math.abs(B.Quaternion.Dot(rotations[i],legs[i].rotationQuaternion))>.9999,`${legs[i].name} is procedurally rotated away from its authored anatomical gait`);
  }
 }finally{view?.dispose();B.SceneLoader.LoadAssetContainerAsync=originalLoader;scene.dispose();engine.dispose();}
});

test('inspiration remains a tiny glow and worn clothing changes the actual garment without detached patches',async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),originalLoader=B.SceneLoader.LoadAssetContainerAsync;
 B.SceneLoader.LoadAssetContainerAsync=async(path,file)=>mockContainer(scene,/^(resident|sumer-child|sumer-adolescent)/.test(file)?'resident':'sheep');let view;
 try{
  view=await createGameActors(B,scene,{});const s=createGame({start:'established'}),c={...s.citizens.find(c=>c.age>=16),age:30,phase:'toStore',clothing:100,calling:'builder',cargo:{},buildCargo:{}};s.citizens=[c];
  for(let i=0;i<12;i++){view.update(s,.05);const root=view.rootFor({citizenId:c.id}),marker=root.getChildMeshes().find(m=>m.name.endsWith('-inspired'));assert.ok(marker.scaling.x<=.08&&marker.scaling.y<=.12,'persistent inspiration must never inflate into a large sphere');}
  const root=view.rootFor({citizenId:c.id}),cloth=root.getChildMeshes().find(m=>m.material?.name.startsWith('citizen-cloth')).material,clean=cloth.albedoColor.asArray();c.clothing=8;view.update(s,.05);assert.notDeepEqual(cloth.albedoColor.asArray(),clean);assert.equal(root.getChildMeshes().some(m=>m.name==='clothing-patch'),false,'wear belongs to the skinned material, never a floating rectangle');
 }finally{view?.dispose();B.SceneLoader.LoadAssetContainerAsync=originalLoader;scene.dispose();engine.dispose();}
});

test('adapted Sumerian civilian is the default city resident and retains work, cargo, pause and identity',async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),originalLoader=B.SceneLoader.LoadAssetContainerAsync,loaded=[];
 B.SceneLoader.LoadAssetContainerAsync=async(path,file)=>{loaded.push(file);return file.startsWith('sumer-people')?originalLoader.call(B.SceneLoader,'',new Uint8Array(readFileSync(new URL('../assets/art-courtyard/models/sumer-people.glb',import.meta.url))),scene,undefined,'.glb'):mockContainer(scene,'sheep');};
 let view;try{scene.activeCamera=new B.FreeCamera('camera',new B.Vector3(0,5,-10),scene);view=await createGameActors(B,scene,{});const s=createGame({start:'established'}),c=s.citizens.find(c=>c.age>=16);s.citizens=[c];c.phase='working';c.role='builder';const before=JSON.stringify(s);view.update(s,.05);scene.render();assert.equal(JSON.stringify(s),before);assert.ok(loaded.some(f=>f.startsWith('sumer-people')),'new civilian must load by default');const root=view.rootFor({citizenId:c.id});assert.ok(root.getChildMeshes().some(m=>m.skeleton?.bones.length===53));assert.ok(root.getChildMeshes().some(m=>/Sumer|civilian/i.test(m.name)));c.cargo={wood:3};c.phase='toStore';c.x+=.015;view.update(s,.05);scene.render();assert.ok(root.getChildMeshes().some(m=>m.name.includes('cargo')));const arm=root.getChildTransformNodes().find(n=>/upperarm_r$/.test(n.name));view.update(s,.05,{paused:true});const frozen=arm.rotationQuaternion.asArray();scene.render();assert.deepEqual(arm.rotationQuaternion.asArray(),frozen);assert.equal(root.metadata.citizenId,c.id);
 }finally{view?.dispose();B.SceneLoader.LoadAssetContainerAsync=originalLoader;scene.dispose();engine.dispose();}
});

test('city hides rejected legacy land birds and rodents while preserving real fauna and pest state',async()=>{const {cityAnimalVisible}=await import('../game3d/actors.js');const s=createGame({start:'established'});miracle(s,'cat');const before=JSON.stringify(s),all=animalsFor(s);for(const kind of ['bird','mouse','rat'])assert.equal(cityAnimalVisible({kind}),false);for(const kind of ['cat','goat','gazelle','fish','sheep','jackal'])assert.equal(cityAnimalVisible({kind}),true);assert.ok(all.some(a=>a.kind==='bird'));assert.ok(all.some(a=>a.kind==='mouse'||a.kind==='rat'));assert.equal(JSON.stringify(s),before);});

test('real shipped Sumerian GLB palms meet each funeral rail, flame layers freeze and a bier exists per deceased',async()=>{
 const {startFuneral,advanceFuneral,funeralView}=await import('../funerals.js'),{surfaceElevation}=await import('../district3d/terrain.js');
 const engine=new B.NullEngine(),scene=new B.Scene(engine),originalLoader=B.SceneLoader.LoadAssetContainerAsync;
 const data=new Uint8Array(readFileSync(new URL('../assets/art-courtyard/models/sumer-people.glb',import.meta.url)));let view;
 B.SceneLoader.LoadAssetContainerAsync=async(path,file)=>/^(sumer-people|resident|sumer-child|sumer-adolescent)/.test(file)?originalLoader.call(B.SceneLoader,'',data,scene,undefined,'.glb'):mockContainer(scene,'sheep');
 try{
  scene.activeCamera=new B.FreeCamera('camera',new B.Vector3(0,5,-10),scene);view=await createGameActors(B,scene,{}, {includeFauna:false});const s=createGame({start:'established'});
  s.citizens.forEach(c=>{c.age=30;c.cargo={};c.buildCargo={};});startFuneral(s,[{id:100,name:'Один',x:8,y:8},{id:101,name:'Два',x:8,y:8}]);
  while(s.funeral.stage!=='procession')advanceFuneral(s,.2);advanceFuneral(s,2);view.update(s,.1);scene.render();
  const f=funeralView(s);assert.equal(scene.transformNodes.filter(n=>n.metadata?.funeralBier).length,2);
  let contactCount=0;for(const b of f.biers)for(const c of b.carriers)for(const [side,key]of [['l','left'],['r','right']]){const root=view.rootFor({citizenId:c.id}),hand=root.getChildTransformNodes().find(n=>n.name.endsWith(`-hand_${side}`));hand.computeWorldMatrix(true);const target=c.hands[key],expected=new B.Vector3(target.x*6,surfaceElevation(target.x,target.y,s)+target.height,target.y*6),error=B.Vector3.Distance(hand.getAbsolutePosition(),expected);assert.ok(error<.05,`${c.id} ${side} palm ${error.toFixed(3)}m from rail`);contactCount++;}
  assert.ok(contactCount>=4);
  let maxPalmError=0;for(const seconds of [.2,.5,1,2,3,4]){advanceFuneral(s,seconds);if(s.funeral.stage!=='procession')break;view.update(s,.1);scene.render();for(const b of funeralView(s).biers)for(const c of b.carriers)for(const [side,key]of [['l','left'],['r','right']]){const root=view.rootFor({citizenId:c.id}),hand=root.getChildTransformNodes().find(n=>n.name.endsWith(`-hand_${side}`)),target=c.hands[key];hand.computeWorldMatrix(true);const error=B.Vector3.Distance(hand.getAbsolutePosition(),new B.Vector3(target.x*6,surfaceElevation(target.x,target.y,s)+target.height,target.y*6));maxPalmError=Math.max(maxPalmError,error);assert.ok(error<.05,`moving ${c.id} ${side} palm ${error.toFixed(3)}m from rail`);}}
  console.log(`Funeral actual GLB moving palm maximum: ${(maxPalmError*100).toFixed(2)}cm`);
  const fire=scene.transformNodes.find(n=>n.name.startsWith('funeral-fire-'));assert.ok(fire);assert.ok(scene.meshes.some(m=>m.name==='torch-outer-flame'));assert.ok(!scene.meshes.some(m=>m.name==='torch-flame'));assert.ok(scene.lights.filter(l=>l.name.startsWith('funeral-fire-light')).length<=3);
  const frozen=fire.scaling.asArray();view.update(s,.1,{paused:true,speed:4});scene.render();assert.deepEqual(fire.scaling.asArray(),frozen);
  for(let i=0;i<3;i++){view.update(s,.1,{speed:4});scene.render();}assert.notDeepEqual(fire.scaling.asArray(),frozen);
 }finally{view?.dispose();B.SceneLoader.LoadAssetContainerAsync=originalLoader;scene.dispose();engine.dispose();}
});

test('mass funeral retains every deceased using two shared geometry sources and releases all props',async()=>{
 const {createFuneralRitual}=await import('../game3d/funeral-ritual.js'),engine=new B.NullEngine(),scene=new B.Scene(engine),meshes=[],rite=createFuneralRitual(B,scene,meshes),state=createGame({start:'established'});
 try{const biers=Array.from({length:1000},(_,i)=>({id:`bier-${i}`,deceasedId:i,x:2+Math.floor(i/60)*.4,y:1+(i%60)*.4,yaw:0,height:.16,carriers:[]}));rite.update({biers,participants:[],jackals:[]},state,0);assert.equal(meshes.length,2000);assert.equal(new Set(meshes.map(m=>m.sourceMesh)).size,2);assert.equal(scene.transformNodes.filter(n=>n.metadata?.funeralBier).length,1000);rite.update(null,state,0);assert.equal(meshes.length,0);}finally{rite.dispose();assert.equal(scene.meshes.length,0);scene.dispose();engine.dispose();}
});

test('legacy saved desert funerals retain adult palm-held torches and exclude children without state mutation',async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),originalLoader=B.SceneLoader.LoadAssetContainerAsync,data=new Uint8Array(readFileSync(new URL('../assets/art-courtyard/models/sumer-people.glb',import.meta.url)));let view;
 B.SceneLoader.LoadAssetContainerAsync=async(path,file)=>/^(sumer-people|resident|sumer-child|sumer-adolescent)/.test(file)?originalLoader.call(B.SceneLoader,'',data,scene,undefined,'.glb'):mockContainer(scene,'sheep');
 try{scene.activeCamera=new B.FreeCamera('camera',new B.Vector3(0,5,-10),scene);view=await createGameActors(B,scene,{},{includeFauna:false});const s=createGame({start:'established'}),base=s.citizens[0];s.citizens=[{...base,id:870,age:30,x:8,y:7},{...base,id:871,age:8,x:8,y:7.3}];s.funeral={style:'desert',scope:'family',stage:'procession',timer:1,gather:{x:9,y:8},boundary:{x:0,y:8},coffin:{x:6,y:8},deceased:[{id:900,name:'Покойный',x:8,y:8}],actors:s.citizens.map(c=>({id:c.id}))};const before=JSON.stringify(s);view.update(s,.1);scene.render();const torch=scene.transformNodes.find(n=>n.name==='funeral-torch-870');assert.ok(torch,'legacy adult receives the new flame prop');assert.ok(!scene.transformNodes.some(n=>n.name==='funeral-torch-871'),'children never carry torches');const root=view.rootFor({citizenId:870}),hand=root.getChildTransformNodes().find(n=>n.name.endsWith('-hand_r'));hand.computeWorldMatrix(true);assert.ok(B.Vector3.Distance(torch.position,hand.getAbsolutePosition())<.001);assert.equal(JSON.stringify(s),before);}finally{view?.dispose();B.SceneLoader.LoadAssetContainerAsync=originalLoader;scene.dispose();engine.dispose();}
});

test('distant pose/shadow LOD preserves live root motion, IDs and cargo and restores inspected detail',async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),originalLoader=B.SceneLoader.LoadAssetContainerAsync;
 const data=new Uint8Array(readFileSync(new URL('../assets/art-courtyard/models/resident.glb',import.meta.url)));let view;
 B.SceneLoader.LoadAssetContainerAsync=async(path,file)=>/^(resident|sumer-child|sumer-adolescent)/.test(file)?originalLoader.call(B.SceneLoader,'',data,scene,undefined,'.glb'):mockContainer(scene,'sheep');
 try{
  scene.activeCamera=new B.FreeCamera('camera',new B.Vector3(0,5,-10),scene);view=await createGameActors(B,scene,{}, {includeFauna:false});
  const s=createGame({start:'established'}),c={...s.citizens.find(c=>c.age>=16),id:10001,phase:'toStore',walking:true,x:7,y:10,cargo:{clay:2},carrying:true};s.citizens=[c];
  const camera={position:{x:0,y:0,z:-400},fov:.8},options={camera,viewportHeight:720,speed:4};
  const before=JSON.stringify(s);view.update(s,1/60,options);scene.render();assert.equal(JSON.stringify(s),before);
  const root=view.rootFor({citizenId:c.id});assert.equal(root.simplifiedShadow,true);
  const proxy=root.getChildMeshes().find(m=>m.shadowProxy);assert.ok(proxy);assert.equal(proxy.layerMask,0);assert.equal(proxy.isPickable,false);assert.ok(view.shadowMeshes().includes(proxy));
  let frames=0;const walk=scene.animationGroups.find(g=>g.name===`citizen-${c.id}-Walk_Loop`),sample=walk.goToFrame.bind(walk);walk.goToFrame=f=>{frames++;return sample(f);};
  for(let i=0;i<60;i++){c.x+=.001;const snapshot=JSON.stringify(s);view.update(s,1/60,options);scene.render();assert.equal(root.position.x,c.x*6);assert.equal(JSON.stringify(s),snapshot);}
  assert.ok(frames<25,`${frames} bone samples for a sub-12px person, not 60`);
  c.x+=.001;view.update(s,1/60,{...options,focusId:c.id});scene.render();assert.equal(root.simplifiedShadow,false);assert.ok(!view.shadowMeshes().includes(proxy));
  const pose=walk.animatables[0].masterFrame;view.update(s,1/60,{...options,focusId:c.id,paused:true});scene.render();assert.equal(walk.animatables[0].masterFrame,pose);
 }finally{view?.dispose();B.SceneLoader.LoadAssetContainerAsync=originalLoader;scene.dispose();engine.dispose();}
});

test('paused Idle zoom and unsampled distant Walk keep their last rendered clip frames',async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),originalLoader=B.SceneLoader.LoadAssetContainerAsync;
 const data=new Uint8Array(readFileSync(new URL('../assets/art-courtyard/models/resident.glb',import.meta.url)));let view;
 B.SceneLoader.LoadAssetContainerAsync=async(path,file)=>/^(resident|sumer-child|sumer-adolescent)/.test(file)?originalLoader.call(B.SceneLoader,'',data,scene,undefined,'.glb'):mockContainer(scene,'sheep');
 try{
  scene.activeCamera=new B.FreeCamera('camera',new B.Vector3(0,5,-10),scene);view=await createGameActors(B,scene,{}, {includeFauna:false});
  const s=createGame({start:'established'}),c={...s.citizens.find(c=>c.age>=16),id:10001,phase:'waiting',x:7,y:10,cargo:{},carrying:false,walking:false};s.citizens=[c];
  const near={position:{x:42,y:5,z:50},fov:.8},far={position:{x:0,y:0,z:-400},fov:.8},options={camera:near,viewportHeight:720};
  view.update(s,.05,options);scene.render();const idle=scene.animationGroups.find(g=>g.name===`citizen-${c.id}-Idle_Loop`);idle.goToFrame(idle.from+(idle.to-idle.from)*.31);
  view.update(s,.05,{...options,paused:true});scene.render();const frozenIdle=idle.animatables[0].masterFrame;
  view.update(s,.05,{...options,camera:far,paused:true});scene.render();assert.equal(idle.animatables[0].masterFrame,frozenIdle,'paused near→far must not change Idle timebase');
  assert.ok(idle.animatables.every(channel=>!scene.animatables.includes(channel)),'manually sampled distant idle does not tick Babylon’s scheduler');
  view.update(s,.05,{...options,paused:true});scene.render();assert.equal(idle.animatables[0].masterFrame,frozenIdle,'paused zoom back retains authored frame');
  assert.ok(idle.animatables.every(channel=>scene.animatables.includes(channel)),'near idle restores authored clock animation');
  c.phase='toStore';c.walking=true;c.carrying=true;c.cargo={clay:2};c.x+=.01;view.update(s,.05,{...options,camera:far});scene.render();const walk=scene.animationGroups.find(g=>g.name===`citizen-${c.id}-Walk_Loop`),frozenWalk=walk.animatables[0].masterFrame;
  c.x+=.001;view.update(s,.000001,{...options,camera:far});scene.render();assert.equal(walk.animatables[0].masterFrame,frozenWalk,'tiny elapsed time stays between LOD samples');
  view.update(s,.01,{...options,camera:far,paused:true});scene.render();assert.equal(walk.animatables[0].masterFrame,frozenWalk,'pause must hold the rendered frame, not the newer unsampled walk phase');
 }finally{view?.dispose();B.SceneLoader.LoadAssetContainerAsync=originalLoader;scene.dispose();engine.dispose();}
});

test('overview keeps each resident selectable, parks their individual rig and restores it on approach or selection',async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),original=B.SceneLoader.LoadAssetContainerAsync;
 B.SceneLoader.LoadAssetContainerAsync=async()=>mockContainer(scene,'resident');let actors;
 try{
  actors=await createGameActors(B,scene,{}, {includeFauna:false});const state=createGame({start:'established'}),c=state.citizens.find(c=>c.age>=16);
  Object.assign(c,{phase:'toHome',x:8,y:10});const initial=JSON.stringify(state),options={paused:false,viewportHeight:720,camera:{fov:.8,position:{x:48,y:10,z:32}}};
  actors.update(state,.1,options);const detailed=actors.rootFor({citizenId:c.id});assert.ok(detailed?.isEnabled());
  options.camera.position.z=-900;actors.update(state,.1,options);const distant=actors.rootFor({citizenId:c.id});assert.equal(distant.metadata.distantResident,'robe');assert.equal(distant.metadata.citizenId,c.id);assert.equal(distant.isPickable,true);assert.equal(detailed.isEnabled(),false);
  actors.update(state,.1,{...options,focusId:c.id});assert.equal(actors.rootFor({citizenId:c.id}),detailed);assert.ok(detailed.isEnabled());assert.ok(distant.isDisposed());
  actors.update(state,.1,options);options.camera.position.z=32;actors.update(state,.1,options);assert.equal(actors.rootFor({citizenId:c.id}),detailed);assert.ok(detailed.isEnabled());assert.equal(JSON.stringify(state),initial);
 }finally{actors?.dispose();B.SceneLoader.LoadAssetContainerAsync=original;scene.dispose();engine.dispose();}
});

test('a large city spreads distant resident appearance across frames while feet, picking and inspection stay current',async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),original=B.SceneLoader.LoadAssetContainerAsync;
 B.SceneLoader.LoadAssetContainerAsync=async()=>mockContainer(scene,'resident');let actors;
 try{
  actors=await createGameActors(B,scene,{}, {includeFauna:false});
  const state=createGame({start:'established'}),base=state.citizens[0];
  state.citizens=Array.from({length:500},(_,i)=>({...base,id:3000+i,age:i<4?30:0,phase:i<4?'blocked':'home',
   x:7+i%4,y:10,work:null,workplace:null,role:'auto',calling:'auto',siteDuty:null,route:[],cargo:{},buildCargo:{}}));
  state.population=500;
  const far={camera:{position:{x:50,y:15,z:-900},fov:.8},viewportHeight:720,speed:4};
  const visible=state.citizens.slice(0,4),root=c=>actors.rootFor({citizenId:c.id});
  actors.update(state,.05,far);
  for(const c of visible){assert.equal(root(c).metadata.distantResident,'robe');c.siteDuty='builder';}
  for(let n=1;n<=4;n++){
   for(const c of visible)c.x+=.015;
   actors.update(state,.05,far);
   assert.equal(visible.filter(c=>root(c).metadata.workClothing==='builder').length,n);
   for(const c of visible){
    assert.equal(root(c).position.x,c.x*6);
    assert.equal(root(c).metadata.citizenId,c.id);assert.ok(root(c).isPickable);
   }
  }
  const c=visible[0];c.siteDuty='carrier';
  actors.update(state,.05,{...far,focusId:c.id});
  assert.equal(root(c).metadata.distantResident,undefined);
  assert.equal(root(c).metadata.workClothing,'carrier');
 }finally{actors?.dispose();B.SceneLoader.LoadAssetContainerAsync=original;scene.dispose();engine.dispose();}
});

test('215 children can enter at overview distance while selection and approach restore their exact doorway pose',async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),original=B.SceneLoader.LoadAssetContainerAsync;
 B.SceneLoader.LoadAssetContainerAsync=async()=>mockContainer(scene,'resident');let actors;
 try{
  const platform={half:2.95,run:.88,wetDirection:[-1,0],lift:.55};
  actors=await createGameActors(B,scene,{}, {includeFauna:false,homePlatform:()=>platform,floorHeight:()=>.31});
  const s=createGame({start:'established'}),base=s.citizens[0];
  s.citizens=Array.from({length:500},(_,i)=>({...base,id:2000+i,age:i<215?9:0,phase:'home',cargo:{},buildCargo:{}}));
  s.population=s.citizens.length;
  const far={camera:{position:{x:50,y:15,z:-900},fov:.8},viewportHeight:720,weather:'sunny'};
  s.simTime=27.49;actors.update(s,.05,far); // The children are still playing outside.
  s.simTime=27.51;actors.update(s,.05,far);
  const children=s.citizens.slice(0,215),roots=children.map(c=>actors.rootFor({citizenId:c.id}));
  assert.equal(roots.filter(r=>r?.metadata.distantResident==='robe').length,215);
  assert.ok(roots.every(r=>r.metadata.homeVisit.stage==='enter'&&r.isPickable));
  const id=children[0].id,selection={citizenId:id};
  s.simTime=28.4;actors.update(s,.05,far);const farRoot=actors.rootFor(selection);
  assert.equal(farRoot.metadata.homeVisit.deck,platform.lift);
  assert.equal(farRoot.position.y,platform.lift+farRoot.metadata.homeVisit.height);
  const pose=farRoot.position.clone(),yaw=farRoot.rotation.y,before=JSON.stringify(s);
  const childShadows=()=>actors.shadowMeshes().filter(mesh=>mesh.metadata?.distantResident==='robe');
  const casters=childShadows(),ids=casters.flatMap(mesh=>mesh.metadata.thinResidentIds);
  assert.deepEqual(ids.slice().sort((a,b)=>a-b),children.map(c=>c.id));
  const caster=casters.find(mesh=>mesh.metadata.thinResidentIds.includes(id)),slot=caster.metadata.thinResidentIds.indexOf(id);
  const local=caster.thinInstanceGetWorldMatrices()[slot].getTranslation();
  assert.ok(B.Vector3.Distance(B.Vector3.TransformCoordinates(local,caster.getWorldMatrix()),pose)<.0001);
  actors.update(s,.05,{...far,focusId:id,paused:true});
  const detailed=actors.rootFor(selection);
  assert.equal(detailed.metadata.distantResident,undefined);assert.equal(detailed.metadata.citizenId,id);
  assert.equal(detailed.metadata.homeVisit.stage,'enter');
  assert.ok(childShadows().every(mesh=>!mesh.metadata.thinResidentIds.includes(id)));
  assert.ok(detailed.position.equals(pose));assert.equal(detailed.rotation.y,yaw);
  assert.equal(JSON.stringify(s),before);
  s.citizens=[children[0]];s.population=1;
  actors.update(s,.05,far);
  const near={...far,camera:{position:{x:pose.x,y:pose.y+2,z:pose.z-4},fov:.8}};
  actors.update(s,.05,near);assert.equal(actors.rootFor(selection),detailed);assert.ok(detailed.position.equals(pose));
 }finally{actors?.dispose();B.SceneLoader.LoadAssetContainerAsync=original;scene.dispose();engine.dispose();}
});

test('resident preparation yields after its time budget and stops on disposal',async()=>{
 let time=0,closed=false;
 const log=[],jobs=[1,2,3,4,5].map(id=>()=>{time+=7;log.push(id);});
 await stageResidentRigs(jobs,()=>closed,async()=>{
  log.push('frame');
  if(time>=28)closed=true;
 },()=>time);
 assert.deepEqual(log,[1,2,'frame',3,4,'frame']);
});

test('prepared residents stay hidden until activation and use current positions and IDs',async t=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine);
 t.mock.method(B.SceneLoader,'LoadAssetContainerAsync',async(path,file)=>mockContainer(scene,file.startsWith('sheep')?'sheep':'resident'));
 const raf=globalThis.requestAnimationFrame;
 globalThis.requestAnimationFrame=fn=>setTimeout(fn,0);
 let view;
 try{
  view=await createGameActors(B,scene,{},{includeFauna:false});
  const state=createGame({start:'established'}),[a,b]=state.citizens.filter(c=>c.age>=16);
  state.citizens=[a,b];
  a.phase=b.phase='toStore';
  const before=JSON.stringify(state);
  await view.prepareResidents(state,{speed:4,paused:true},()=>false);
  assert.equal(JSON.stringify(state),before);
  const root=view.rootFor({citizenId:a.id});
  assert.equal(root.isEnabled(),false);
  a.x+=.125;state.citizens=[a];
  view.update(state,0,{speed:4,paused:true});
  assert.equal(view.rootFor({citizenId:a.id}),root);
  assert.equal(root.isEnabled(),true);
  assert.equal(root.position.x,a.x*6);
  assert.ok(!view.rootFor({citizenId:b.id}));
 }finally{
  if(raf)globalThis.requestAnimationFrame=raf;else delete globalThis.requestAnimationFrame;
  view?.dispose();scene.dispose();engine.dispose();
 }
});
