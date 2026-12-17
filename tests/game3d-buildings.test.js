import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createGameBuildings,gameBuildingSignature} from '../game3d/buildings.js';
import {organicHousePoint,organicHouseVariant,fieldWorldPoint,FIELD_SHORE_BUFFER} from '../game3d/field-shore.js';
import {renderedShoreDistance} from '../game3d/shore-profile.js';
import {BUILDINGS} from '../definitions.js';
const sandbox={module:{exports:{}},console,setTimeout,clearTimeout,performance,self:{}};
vm.runInNewContext(readFileSync(new URL('../assets/vendor/babylon-9.31.0.js',import.meta.url),'utf8'),sandbox);
const B=sandbox.BABYLON;
// Decode the actual local, uncompressed static GLB geometry for NullEngine. This
// avoids browser-only image decoding while testing its real node transforms.
function loadGeometry(scene,file='adobe-courtyard.glb',directory='assets/art-courtyard/models/'){
 const bytes=readFileSync(new URL('../'+directory+file,import.meta.url));
 const jsonSize=bytes.readUInt32LE(12),g=JSON.parse(bytes.subarray(20,20+jsonSize)),binary=bytes.subarray(28+jsonSize);
 const container=new B.AssetContainer(scene),root=new B.TransformNode('gltf-reflection',scene);root.scaling.z=-1;container.transformNodes.push(root);
 const mats=g.materials.map(m=>new B.PBRMaterial(m.name,scene));container.materials.push(...mats);
 function data(i){
  const a=g.accessors[i],view=g.bufferViews[a.bufferView],n=({SCALAR:1,VEC2:2,VEC3:3,VEC4:4})[a.type],offset=(view.byteOffset||0)+(a.byteOffset||0),size=({5126:4,5125:4,5123:2,5121:1})[a.componentType],out=[];
  for(let k=0;k<a.count;k++)for(let j=0;j<n;j++){
   const p=offset+k*(view.byteStride||n*size)+j*size;
   out.push(a.componentType===5126?binary.readFloatLE(p):a.componentType===5125?binary.readUInt32LE(p):a.componentType===5123?binary.readUInt16LE(p):binary.readUInt8(p));
  }return a.normalized ? out.map(value=>value/(a.componentType===5121?255:65535)) : out;
 }
 for(const node of g.nodes){
  if(node.mesh===undefined)continue;
  for(const p of g.meshes[node.mesh].primitives){
   const mesh=new B.Mesh(node.name,scene),v=new B.VertexData();v.positions=data(p.attributes.POSITION);v.normals=data(p.attributes.NORMAL);v.indices=data(p.indices);if(p.attributes.COLOR_0!==undefined)v.colors=data(p.attributes.COLOR_0);if(p.attributes.TEXCOORD_0!==undefined)v.uvs=data(p.attributes.TEXCOORD_0);v.applyToMesh(mesh);
   mesh.position.set(...(node.translation||[0,0,0]));mesh.scaling.set(...(node.scale||[1,1,1]));if(node.rotation)mesh.rotationQuaternion=new B.Quaternion(...node.rotation);
   mesh.parent=root;mesh.material=mats[p.material];container.meshes.push(mesh);
  }
 }container.removeAllFromScene();return container;
}
async function setup(configure){
 const engine=new B.NullEngine(),scene=new B.Scene(engine),materials=Object.fromEntries(['plaster','brick','wood','linen','reed','terracotta','soil','grass','stone'].map(name=>[name,new B.PBRMaterial(name,scene)]));
 configure?.(B,scene,materials);
 const previous=B.SceneLoader.LoadAssetContainerAsync;let loads=0;
 B.SceneLoader.LoadAssetContainerAsync=async(_root,file)=>{loads++;assert.equal(file,'assets/art-courtyard/models/adobe-courtyard.glb');return loadGeometry(scene);};
 const layer=await createGameBuildings(B,scene,materials);B.SceneLoader.LoadAssetContainerAsync=previous;
 return {layer,scene,materials,loads,dispose(){layer.dispose();scene.dispose();engine.dispose();}};
}
const house=(level=1,x=3,y=4,id='home')=>({id,type:'house',level,x,y});
test('potter turntables follow actual forming labour independently and survive pause, reload and removal',async()=>{
 const t=await setup();try{
  const artisan={stage:'forming',elapsed:.2,ready:0,clay:0,reed:0,water:0,food:0,pottery:0,vesselUses:0};
  const state={buildings:[{id:'pot-a',type:'pottery',x:4,y:4,level:1,rotation:1,artisan:{...artisan}},{id:'pot-b',type:'pottery',x:8,y:4,level:1,artisan:{...artisan,elapsed:.4}}],citizens:[],simTime:12};
  const before=structuredClone(state);t.layer.sync(state);
  const wheels=t.layer.meshes.filter(m=>m.metadata.potterWheel);assert.equal(wheels.length,2,'each workshop has its own turntable');
  const [a,b]=wheels,initial=a.rotation.y;assert.notEqual(initial,b.rotation.y);
  assert.deepEqual(state,before,'rendering never edits production or saved state');
  const meshCount=t.scene.meshes.length;state.simTime+=20;t.layer.sync(state);assert.equal(a.rotation.y,initial,'elapsed work, not global clock, drives rotation');
  state.buildings[0].artisan.elapsed=.3;t.layer.sync(state);assert.notEqual(a.rotation.y,initial);const angle=a.rotation.y;
  for(let i=0;i<12;i++)t.layer.sync(state);assert.equal(a.rotation.y,angle,'unchanged/paused production stays still');assert.equal(t.scene.meshes.length,meshCount);
  const saved=JSON.parse(JSON.stringify(state));t.layer.sync(saved);assert.equal(a.rotation.y,angle,'reload restores the same angle');
  for(const stage of ['drying','firing','cooling','ready','idle']){saved.buildings[0].artisan={...artisan,stage,elapsed:0,ready:stage==='ready'?2:0};t.layer.sync(saved);const frozen=a.rotation.y;saved.simTime++;t.layer.sync(saved);assert.equal(a.rotation.y,frozen);assert.ok(!t.layer.meshes.find(m=>m.metadata.buildingKey==='pot-a'&&m.metadata.formingClay).isVisible);}
  saved.buildings=[];t.layer.sync(saved);assert.ok(a.isDisposed());assert.equal(t.layer.meshes.length,0);
 }finally{t.dispose();}
});
function bounds(meshes){let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity,maxY=0;for(const m of meshes){m.computeWorldMatrix(true);const b=m.getBoundingInfo().boundingBox;minX=Math.min(minX,b.minimumWorld.x);maxX=Math.max(maxX,b.maximumWorld.x);minZ=Math.min(minZ,b.minimumWorld.z);maxZ=Math.max(maxZ,b.maximumWorld.z);maxY=Math.max(maxY,b.maximumWorld.y);}return {minX,maxX,minZ,maxZ,maxY};}

test('actual renewed houses stay centered in one tile, tiers differ and outward winding survives merge',async()=>{
 const t=await setup();try{
  let previousHeight=0;
  for(const level of [1,2,3]){
   t.layer.sync({buildings:[house(level)],citizens:[]});const b=bounds(t.layer.meshes);
   assert.ok(b.minX>=15.2&&b.maxX<=20.8,JSON.stringify(b));assert.ok(b.minZ>=21.2&&b.maxZ<=26.8,JSON.stringify(b));
   assert.ok(Math.abs((b.minX+b.maxX)/2-18)<.25);assert.ok(Math.abs((b.minZ+b.maxZ)/2-24)<.25);
   assert.ok(b.maxY>previousHeight);previousHeight=b.maxY;
   const glb=t.layer.meshes.filter(m=>m.name.includes('game-courtyard'));
   assert.equal(glb.length,0);assert.ok(t.layer.meshes.some(m=>m.name.includes(`game-house-courtyard-${level}`)));for(const m of t.layer.meshes.filter(m=>m.name.includes('game-house-courtyard')))assert.equal(m.sourceMesh.overrideMaterialSideOrientation,B.Material.CounterClockWiseSideOrientation);
   for(const m of t.layer.meshes){assert.equal(m.metadata.buildingKey,'home');assert.deepEqual(m.metadata.tile,{x:3,y:4});assert.equal(m.checkCollisions,false);assert.equal(m.isPickable,true);}
   if(level===2)assert.ok(t.layer.meshes.some(m=>m.material.name.startsWith('game-home-plaster-2')));
   if(level===3)assert.ok(t.layer.meshes.some(m=>m.material.name.startsWith('game-home-plaster-3')));
  }
 }finally{t.dispose();}
});

test('sync is read only, shares geometry and creates no meshes for unchanged frames; live shadow list follows removal',async()=>{
 const t=await setup();try{
  const state={buildings:[house(),house(1,8,4,'second')],citizens:[{home:'home'}],tick:1,simTime:2};
  const before=structuredClone(state);Object.freeze(state.buildings[0]);Object.freeze(state.buildings[1]);Object.freeze(state.buildings);Object.freeze(state);
  const live=t.layer.meshes;t.layer.sync(state);assert.deepEqual(state,before);
  const count=t.scene.meshes.length,first=live[0],firstSource=first.sourceMesh;
  assert.ok(firstSource.instances.length===2);for(let i=0;i<30;i++)t.layer.sync(state);
  assert.equal(t.scene.meshes.length,count);assert.equal(live[0],first);assert.equal(t.layer.meshes,live);
  assert.equal(live.find(m=>m.metadata.buildingKey==='home'&&m.metadata.homeLamp).material.name,'game-occupied-home');
  assert.equal(live.find(m=>m.metadata.buildingKey==='second'&&m.metadata.homeLamp).material.name,'game-door-shadow');
  const dark=live.filter(m=>m.metadata.homeLamp&&m.material.name==='game-door-shadow');
  assert.equal(dark.length,7);assert.ok(dark[0].sourceMesh);assert.ok(dark.every(m=>m.sourceMesh===dark[0].sourceMesh));
  t.layer.sync({buildings:[house(1,8,4,'second')],citizens:[]});assert.ok(first.isDisposed());assert.ok(live.every(m=>m.metadata.buildingKey==='second'));
  t.layer.sync({buildings:[]});assert.equal(live.length,0);assert.ok(firstSource.isDisposed());
  t.layer.dispose();assert.equal(t.scene.meshes.length,0);t.layer.dispose();
 }finally{t.dispose();}
});

test('all defined buildings produce visible pickable architecture; construction and upgrades progress without changing source',async()=>{
 const t=await setup();try{
  for(const type of Object.keys(BUILDINGS)){
   const b={type,x:3,y:4,id:type,level:1};t.layer.sync({buildings:[b],citizens:[]});if(type==='canal'){assert.equal(t.layer.meshes.length,0,'landscape owns canals');continue;}assert.ok(t.layer.meshes.length,type);
   const bb=bounds(t.layer.meshes);assert.ok(Number.isFinite(bb.maxY),type);
   if(type!=='bridge'){const halfWidth=type==='ishtarGate'?3.91:2.9;assert.ok(bb.minX>=18-halfWidth&&bb.maxX<=18+halfWidth,`${type} ${JSON.stringify(bb)}`);assert.ok(bb.minZ>=(type==='levee'?20.99:21.1)&&bb.maxZ<=(type==='levee'?27.01:26.9),`${type} ${JSON.stringify(bb)}`);if(type==='ishtarGate')assert.ok(Math.abs(bb.maxX-bb.minX-7.8)<.03,'legacy gate is explicitly 7.8m wide');}
  }
  const b={...house(),construction:{kind:'new',target:1,required:{clay:10},delivered:{clay:0},work:0}},state={buildings:[b],citizens:[]};
  const signature=gameBuildingSignature(b);t.layer.sync(state);assert.ok(!t.layer.meshes.some(m=>m.name.includes('game-house-courtyard')));const old=t.layer.meshes[0];
  b.construction.delivered.clay=10;b.construction.work=10;assert.notEqual(gameBuildingSignature(b),signature);t.layer.sync(state);assert.ok(old.isDisposed());
  b.construction={kind:'upgrade',target:2,required:{},delivered:{},work:0};t.layer.sync(state);assert.ok(t.layer.meshes.some(m=>m.name.includes('game-house-courtyard')));assert.ok(t.layer.meshes.some(m=>m.name.includes('game-raw-brick-facing')));
  delete b.construction;t.layer.sync(state);assert.ok(!t.layer.meshes.some(m=>m.name.includes('game-raw-brick-facing')));
 }finally{t.dispose();}
});
test('three-cell gate adapter keeps its 15.6m fallback inside the reserved area without moving saved buildings',async()=>{
 const t=await setup();try{const b={type:'ishtarGate',id:'new-gate',x:3,y:4,level:1,footprint:3},state={buildings:[b],citizens:[]},before=structuredClone(state);t.layer.sync(state);const bb=bounds(t.layer.meshes),gate=bounds(t.layer.meshes.filter(m=>m.name.includes('game-ishtar-procedural')));assert.deepEqual(state,before);assert.ok(Math.abs(gate.maxX-gate.minX-15.6)<.03);assert.ok(Math.abs((gate.minX+gate.maxX)/2-24)<.03);assert.ok(bb.minX>=15&&bb.maxX<=33&&bb.minZ>=21&&bb.maxZ<=39,JSON.stringify(bb));}finally{t.dispose();}
});


test('masonry variants share uploaded dynamic maps instead of cloning unready textures',async()=>{
 let texture,textureCount;
 const t=await setup((B,scene,materials)=>{
  const canvas={width:16,height:16,getContext(){return {fillRect(){},drawImage(){},clearRect(){}};}};
  texture=new B.DynamicTexture('mudbrick-courses',canvas,scene,false);
  // NullEngine has no GPU upload; model the already uploaded source map explicitly.
  texture._texture.isReady=true;texture.clone=()=>{throw Error('DynamicTexture must be shared, not cloned');};
  materials.brick.albedoTexture=texture;materials.plaster.bumpTexture=texture;textureCount=scene.textures.length;
 });
 try{
  assert.equal(t.scene.textures.length,textureCount,'material variants must not allocate texture copies');
  for(const name of ['game-raw-brick-facing','game-fired-brick-facing']){
   const mat=t.scene.materials.find(m=>m.name===name);assert.equal(mat.albedoTexture,texture);assert.equal(mat.albedoTexture.isReady(),true);
  }
  assert.equal(t.scene.materials.find(m=>m.name==='game-plaster-trim').bumpTexture,texture);
  t.layer.sync({buildings:[house(3)],citizens:[]});assert.equal(t.scene.textures.length,textureCount);
  t.layer.dispose();assert.ok(t.scene.textures.includes(texture),'caller owns the shared texture');assert.equal(texture.isReady(),true);
 }finally{t.dispose();}
});


test('river and saved-lake fields keep their dry portions and clip all crop triangles above the real bank',async()=>{
 const t=await setup();try{
  for(const [x,y,lakes]of [[12,8,[]],[3,4,[{id:'edge-lake',cells:[{x:4,y:4}]}]]]){
   const b={type:'field',id:'field',x,y,level:1,crop:{sown:1,growth:1,total:100,remaining:100}},s={buildings:[b],citizens:[],world:{lakes}},before=structuredClone(s);
   t.layer.sync(s);assert.ok(t.layer.meshes.length>1,'ground and actual standing crops remain');
   const points=[];assert.ok(t.layer.meshes.reduce((n,m)=>n+m.getTotalVertices(),0)<150000,'adaptive shoreline geometry remains bounded');
   for(const mesh of t.layer.meshes){
    const p=mesh.getVerticesData(B.VertexBuffer.PositionKind),indices=mesh.getIndices();
    for(let i=0;i<p.length;i+=3){const world=fieldWorldPoint(b,p[i],p[i+2]),d=renderedShoreDistance(world.x,world.y,s);assert.ok(d>=FIELD_SHORE_BUFFER-1e-6,`wet field vertex ${d}`);points.push([p[i],p[i+2]]);}
    // Interior and edges matter too: testing only vertices misses river-straddling triangles.
    for(let i=0;i<indices.length;i+=3){const a=indices.slice(i,i+3).map(k=>[p[k*3],p[k*3+2]]);for(const weights of [[1/3,1/3,1/3],[.5,.5,0],[0,.5,.5],[.5,0,.5]]){const xx=a.reduce((n,v,j)=>n+v[0]*weights[j],0),zz=a.reduce((n,v,j)=>n+v[1]*weights[j],0);const world=fieldWorldPoint(b,xx,zz);assert.ok(renderedShoreDistance(world.x,world.y,s)>=FIELD_SHORE_BUFFER-.0001);}}
   }
   if(x===12)assert.ok(points.reduce((max,p)=>Math.max(max,p[0]),-Infinity)<2.65,'actual river overlap was clipped');else assert.ok(points.reduce((max,p)=>Math.max(max,p[0]),-Infinity)>2.67,'field beside a rounded lake retains its already dry outer edge');assert.ok(points.reduce((min,p)=>Math.min(min,p[0]),Infinity)<-2.5,'dry field portion retained');
   assert.deepEqual(s,before,'crop yields, growth and saved world unchanged');
   const first=t.layer.meshes[0];t.layer.sync(s);assert.equal(t.layer.meshes[0],first);
   s.world.lakes=[{id:'new',cells:[{x:x+1,y}]}];t.layer.sync(s);assert.ok(first.isDisposed(),'shore cache follows actual saved lakes');
  }
 }finally{t.dispose();}
});

test('level-one homes share three organic variants with coherent non-affine walls and ground contact',async()=>{
 const t=await setup();try{
  const houses=[house(1,3,4,'a'),house(1,8,4,'b'),house(1,4,4,'c')];t.layer.sync({buildings:houses,citizens:[]});
  const a=t.layer.meshes.find(m=>m.metadata.buildingKey==='a'&&m.material.name.startsWith('game-home-plaster-1')),b=t.layer.meshes.find(m=>m.metadata.buildingKey==='b'&&m.material.name.startsWith('game-home-plaster-1')),c=t.layer.meshes.find(m=>m.metadata.buildingKey==='c'&&m.material.name.startsWith('game-home-plaster-1'));
  assert.equal(organicHouseVariant(houses[0]),organicHouseVariant(houses[1]));assert.equal(a.sourceMesh,b.sourceMesh);assert.notEqual(a.sourceMesh.geometry,c.sourceMesh.geometry);
  const left=organicHousePoint(-2,0,1,0),middle=organicHousePoint(0,0,1,0),right=organicHousePoint(2,0,1,0);
  assert.ok(Math.abs(middle[2]-(left[2]+right[2])/2)>.003,'wall outline is curved rather than a rigid skew');
  assert.equal(left[1],0);assert.equal(middle[1],0);assert.equal(right[1],0);
  for(let variant=0;variant<3;variant++)for(let x=-2;x<=2;x+=.5){const p=organicHousePoint(x,2.2,1,variant);assert.ok(Math.abs(p[0]-x)<.25);assert.ok(Math.abs(p[1]-2.2)<.15);}
  assert.notEqual(gameBuildingSignature(houses[0]),gameBuildingSignature(houses[2]));
 }finally{t.dispose();}
});

test('renewed organic houses have upward roof normals and all authored normals agree with face winding',async()=>{
 const t=await setup();try{for(const x of [3,4,10]){
  t.layer.sync({buildings:[house(1,x,4)],citizens:[]});let upward=0,compared=0;
  for(const instance of t.layer.meshes.filter(m=>m.name.includes('game-house-courtyard'))){const mesh=instance.sourceMesh,p=mesh.getVerticesData(B.VertexBuffer.PositionKind),n=mesh.getVerticesData(B.VertexBuffer.NormalKind),idx=mesh.getIndices();
   for(let i=0;i<n.length;i+=3)if(n[i+1]>.95&&p[i+1]>1.6)upward++;
   for(let i=0;i<idx.length;i+=3){const v=j=>B.Vector3.FromArray(p,idx[i+j]*3),face=B.Vector3.Cross(v(2).subtract(v(0)),v(1).subtract(v(0))).normalize(),normal=B.Vector3.FromArray(n,idx[i]*3).add(B.Vector3.FromArray(n,idx[i+1]*3)).add(B.Vector3.FromArray(n,idx[i+2]*3)).normalize();if(face.length()>.1&&normal.length()>.1){assert.ok(B.Vector3.Dot(face,normal)>-.05,`${mesh.name} triangle${i/3} dot=${B.Vector3.Dot(face,normal)}`);compared++;}}
  }assert.ok(compared>300);assert.ok(upward>30);
 }}finally{t.dispose();}
});

test('main building adapter never duplicates landscape canals with legacy crossbars or scaffolds',async()=>{
 const t=await setup();try{
  const baseline=t.scene.meshes.length,canal={id:'canal',type:'canal',x:12,y:8,level:1};
  for(const construction of [undefined,{kind:'new',target:1,required:{clay:4},delivered:{clay:2},work:3},{kind:'upgrade',target:2,required:{},delivered:{},work:0}]){
   const s={buildings:[{...canal,construction}],citizens:[]},before=structuredClone(s);t.layer.sync(s);
   assert.equal(t.layer.meshes.length,0);assert.equal(t.scene.meshes.length,baseline,'canals create no hidden legacy geometry either');assert.deepEqual(s,before);
  }
  t.layer.sync({buildings:[house(1,12,8,'canal')],citizens:[]});const old=t.layer.meshes[0];
  t.layer.sync({buildings:[canal],citizens:[]});assert.ok(old.isDisposed());assert.equal(t.layer.meshes.length,0);assert.equal(t.scene.meshes.length,baseline);
 }finally{t.dispose();}
});

test('two-tile ziggurat template remains at its saved anchor and warm lamp material follows daylight',async()=>{
 const t=await setup();try{
  const b={id:'grand',type:'ziggurat',x:3,y:4,level:1,footprint:2},state={buildings:[b],citizens:[]},before=structuredClone(state);
  t.layer.sync(state);const bb=bounds(t.layer.meshes);assert.ok(bb.minX>=15.3&&bb.maxX<=26.7&&bb.minZ>=21.3&&bb.maxZ<=32.7,JSON.stringify(bb));assert.ok(bb.maxY>10);assert.ok(t.layer.meshes.every(m=>m.metadata.tile.x===3&&m.metadata.tile.y===4));assert.deepEqual(state,before);
  const material=t.scene.materials.find(m=>m.name==='game-occupied-home');t.layer.light(0);const day=material.emissiveColor.r;t.layer.light(1);assert.ok(material.emissiveColor.r>day*5);assert.ok(material.emissiveColor.r>material.emissiveColor.b*4);const meshes=t.scene.meshes.length;t.layer.light(.5);assert.equal(t.scene.meshes.length,meshes);
  assert.notEqual(gameBuildingSignature(b),gameBuildingSignature({...b,footprint:undefined}));
 }finally{t.dispose();}
});

test('each house tier shares only three deterministic finishes/layouts and family occupancy lights its fraction of windows',async()=>{
 const t=await setup();try{
  for(const level of [1,2,3]){
   const houses=[house(level,3,4,'a'),house(level,8,4,'b'),house(level,4,4,'c')];t.layer.sync({buildings:houses,citizens:[]});
   const facade=id=>t.layer.meshes.find(m=>m.metadata.buildingKey===id&&m.material.name.startsWith(`game-home-plaster-${level}`));
   assert.equal(facade('a').sourceMesh,facade('b').sourceMesh);assert.notEqual(facade('a').material,facade('c').material);assert.notEqual(facade('a').sourceMesh.geometry,facade('c').sourceMesh.geometry);assert.notEqual(gameBuildingSignature(houses[0]),gameBuildingSignature(houses[2]));
   for(const h of houses){const bb=bounds(t.layer.meshes.filter(m=>m.metadata.buildingKey===h.id));assert.ok(bb.minX>=h.x*6-2.8&&bb.maxX<=h.x*6+2.8&&bb.minZ>=h.y*6-2.8&&bb.maxZ<=h.y*6+2.8,JSON.stringify(bb));}
  }
  const b=house(),windows=()=>t.layer.meshes.filter(m=>m.metadata.homeLamp),lit=()=>windows().filter(m=>m.material.name==='game-occupied-home').length;
  const state={buildings:[b],citizens:[]};t.layer.sync(state);assert.equal(windows().length,4);assert.equal(lit(),0);const geometry=windows()[0].geometry;
  for(const [count,expected]of [[1,1],[4,2],[8,4],[0,0]]){state.citizens=Array.from({length:count},()=>({home:'home'}));const before=structuredClone(state);t.layer.sync(state);assert.equal(lit(),expected);assert.equal(windows()[0].geometry,geometry);assert.deepEqual(state,before);}
 }finally{t.dispose();}
});

test('saved quarter-turns rotate shared architecture around the centre of its reserved footprint',async()=>{
 const t=await setup();try{
  for(const footprint of [undefined,2]){
   const b={id:'monument',type:'ziggurat',x:3,y:4,level:1,...(footprint?{footprint}:{})},state={buildings:[b],citizens:[]};t.layer.sync(state);const first=t.layer.meshes[0],source=first.sourceMesh,baseline=gameBuildingSignature(b),count=t.scene.meshes.length,offset=footprint?3:0;
   for(const rotation of [0,1,2,3,0]){
    b.rotation=rotation;const before=structuredClone(state);t.layer.sync(state);assert.equal(t.layer.meshes[0],first);assert.equal(first.sourceMesh,source);assert.equal(t.scene.meshes.length,count);assert.equal(gameBuildingSignature(b),baseline);assert.deepEqual(state,before);
    const pivot=B.Vector3.TransformCoordinates(new B.Vector3(offset,0,offset),first.parent.getWorldMatrix());assert.ok(Math.abs(pivot.x-(18+offset))<1e-5&&Math.abs(pivot.z-(24+offset))<1e-5);assert.deepEqual(first.metadata.tile,{x:3,y:4});
    const bb=bounds(t.layer.meshes),edge=footprint?8.7:2.9;assert.ok(bb.minX>=18-2.9&&bb.maxX<=18+edge&&bb.minZ>=24-2.9&&bb.maxZ<=24+edge,JSON.stringify(bb));
   }
  }
  assert.notEqual(gameBuildingSignature({type:'field',x:3,y:4,rotation:0}),gameBuildingSignature({type:'field',x:3,y:4,rotation:1}));
 }finally{t.dispose();}
});

test('placement preview uses the exact shared building geometry and pivot with separate reusable transparent materials',async()=>{
 const t=await setup();try{
  const b={id:'grand',type:'ziggurat',x:3,y:4,footprint:2,level:1,rotation:1},state={buildings:[b],citizens:[]},before=structuredClone(state);t.layer.sync(state);
  const originals=t.layer.meshes.map(m=>m.material),baseAlpha=originals.map(m=>m.alpha),actualBounds=bounds(t.layer.meshes),actualCount=t.layer.meshes.length;
  const p=t.layer.preview(b,state,{allowed:true});assert.deepEqual(state,before);assert.equal(p.meshes.length,actualCount);assert.equal(t.layer.meshes.length,actualCount);assert.deepEqual(bounds(p.meshes),actualBounds);
  for(let i=0;i<p.meshes.length;i++){const m=p.meshes[i];assert.equal(m.geometry,t.layer.meshes[i].sourceMesh.geometry);assert.notEqual(m.material,originals[i]);assert.ok(m.material.alpha>=.25&&m.material.alpha<=.4);assert.equal(m.isPickable,false);assert.equal(m.receiveShadows,false);assert.equal(m.checkCollisions,false);assert.ok(!t.layer.meshes.includes(m));}
  t.layer.preview(b,state,{allowed:false});const blocked=p.meshes[0].material;assert.ok(blocked.albedoColor.r>blocked.albedoColor.g);t.layer.preview(b,state,{allowed:true});const sceneCount=t.scene.meshes.length,materialCount=t.scene.materials.length,textureCount=t.scene.textures.length,first=p.meshes[0];
  for(let i=0;i<20;i++){assert.equal(t.layer.preview({...b,rotation:i%4},state,{allowed:i%2===0}).meshes[0],first);t.layer.light(i%2);}
  assert.equal(t.scene.meshes.length,sceneCount);assert.equal(t.scene.materials.length,materialCount);assert.equal(t.scene.textures.length,textureCount);
  assert.deepEqual(t.layer.meshes.map(m=>m.material),originals);assert.deepEqual(originals.map(m=>m.alpha),baseAlpha);t.layer.clearPreview();assert.ok(first.isDisposed());assert.equal(t.layer.meshes.length,actualCount);
  t.layer.dispose();assert.equal(t.scene.meshes.length,0);assert.ok(!t.scene.materials.includes(blocked));
 }finally{t.dispose();}
});

test('house preview is complete, lamp-free, follows its position variant and does not alter a construction order',async()=>{
 const t=await setup();try{
  const b={...house(),rotation:3,construction:{kind:'new',target:1,required:{clay:8},delivered:{clay:0},work:0}},state={buildings:[],citizens:[]},before=structuredClone(b);
  const p=t.layer.preview(b,state,{allowed:true});assert.ok(p.meshes.some(m=>m.name.includes('game-house-courtyard')));assert.ok(p.meshes.every(m=>!m.name.includes('home-lamp')));assert.equal(t.layer.meshes.length,0);assert.deepEqual(b,before);
  const count=t.scene.meshes.length,first=p.meshes[0];for(let i=0;i<20;i++)t.layer.preview({...b,x:8},state,{allowed:true});assert.equal(t.scene.meshes.length,count);assert.equal(t.layer.preview({...b,x:8},state).meshes[0],first);assert.equal(p.root.metadata.tile.x,8);
  t.layer.preview(null,state);assert.ok(first.isDisposed());
 }finally{t.dispose();}
});

test('starter hut templates remain through upgrade, then become ordinary II geometry with no permanent hut cache identity',async()=>{
 const t=await setup();try{
  const b={...house(),starterHut:true},state={buildings:[b],citizens:[]};t.layer.sync(state);
  assert.ok(t.layer.meshes.some(m=>m.name.includes('game-house-hut')));assert.ok(!t.layer.meshes.some(m=>m.name.includes('game-house-courtyard')));
  const count=t.scene.meshes.length,first=t.layer.meshes[0];for(let i=0;i<12;i++)t.layer.sync(state);assert.equal(t.scene.meshes.length,count);assert.equal(t.layer.meshes[0],first);
  b.construction={kind:'upgrade',target:2,required:{clay:8},delivered:{clay:4},work:0};t.layer.sync(state);assert.ok(t.layer.meshes.some(m=>m.name.includes('game-house-hut')));assert.ok(!t.layer.meshes.some(m=>m.name.includes('game-house-courtyard-2')));
  b.level=2;delete b.construction;t.layer.sync(state);assert.ok(t.layer.meshes.some(m=>m.name.includes('game-house-courtyard-2')));assert.ok(!t.layer.meshes.some(m=>m.name.includes('game-house-hut')));assert.equal(gameBuildingSignature(b),gameBuildingSignature({...b,starterHut:undefined}));
 }finally{t.dispose();}
});

test('reed camp renders a distinct pickable shelter without house lamps',async()=>{
 const t=await setup();try{
  const shelter={...house(1,8,8,'shelter'),reedCamp:true};
  t.layer.sync({buildings:[shelter],citizens:[]});
  const parts=t.layer.meshes.filter(mesh=>mesh.metadata.buildingKey==='shelter');
  const roofs=parts.filter(mesh=>mesh.name.endsWith('camp-woven-roof')&&mesh.isPickable);
  assert.equal(roofs.length,1);
  const bounds=roofs[0].getBoundingInfo().boundingBox;
  assert.ok(bounds.minimum.x< -1.66&&bounds.maximum.x>1.66&&bounds.maximum.y>=1.55,'both eaves and ridge span a single shelter');
  assert.ok(roofs[0].getTotalIndices()<=144,'roof keeps a small shared surface');
  assert.ok(parts.every(mesh=>!mesh.metadata.homeLamp));
 }finally{t.dispose();}
});

test('completed reed camps fall back to shared SF3D after a catalogue error and retain salvage and save data',async()=>{
 const t=await setup();
 const previous=B.SceneLoader.LoadAssetContainerAsync,loads=[];
 B.SceneLoader.LoadAssetContainerAsync=async(_root,file)=>{
  loads.push(file.split('?')[0]);
  if(file.startsWith('reedCamp.'))throw Error('Catalogue unavailable');
  return loadGeometry(t.scene,'reed-camp-sf3d.glb');
 };
 try{
  const camp={...house(1,8,8,'camp'),reedCamp:true};
  const second={...camp,id:'second',x:9,rotation:1};
  const salvage={...camp,id:'salvage',x:10,campSalvage:{reed:4}};
  const state={buildings:[camp,second,salvage],citizens:[]},before=structuredClone(state);
  t.layer.sync(state);
  assert.ok(t.layer.meshes.some(m=>m.name.endsWith('camp-woven-roof')));
  await t.layer.sacredReady();
  t.layer.sync(state);
  assert.deepEqual(loads,['reedCamp.glb','reed-camp-sf3d.glb']);
  const model=t.layer.meshes.filter(m=>m.name.includes('camp-sf3d'));
  assert.equal(model.length,2);
  assert.equal(model[0].sourceMesh,model[1].sourceMesh);
  assert.equal(model[1].parent.rotation.y,Math.PI/2);
  for(const campMesh of model){
   const local=campMesh.sourceMesh.getVerticesData(B.VertexBuffer.PositionKind);
   const world=campMesh.computeWorldMatrix(true),contacts=new Set();
   for(let i=0;i<local.length;i+=3){
    const {x,y,z}=B.Vector3.TransformCoordinates(B.Vector3.FromArray(local,i),world);
    if(Math.abs(y)<.05)contacts.add((x>campMesh.parent.position.x?1:0)+(z>campMesh.parent.position.z?2:0));
   }
   assert.equal(contacts.size,4,'all four quarters reach the ground, including after building rotation');
  }
  assert.ok(model.every(m=>m.isPickable&&!m.metadata.homeLamp));
  assert.ok(t.layer.meshes.some(m=>m.name.endsWith('camp-reed-bundle')));
  assert.deepEqual(state,before);
 }finally{B.SceneLoader.LoadAssetContainerAsync=previous;t.dispose();}
});

test('fortification templates connect straight runs, corners and gate wings without covering the passage',async()=>{
 const t=await setup();try{
  const gate={type:'cityGate',x:8,y:8,level:1,footprint:2,rotation:0};
  const corner={type:'cityWall',x:8,y:7,level:1};
  const west={type:'cityWall',x:7,y:7,level:1};
  const north={type:'cityWall',x:8,y:6,level:1};
  const state={buildings:[gate,corner,west,north],citizens:[]};
  const signature=gameBuildingSignature(corner,state);
  t.layer.sync(state);
  const top=(x,z)=>{
   const ray=new B.Ray(new B.Vector3(x,8,z),new B.Vector3(0,-1,0),9);
   return (t.scene.multiPickWithRay(ray,m=>t.layer.meshes.includes(m))||[]).filter(h=>h.hit).map(h=>h.pickedPoint.y);
  };
  assert.ok(top(45,42).some(y=>y>1.8),'wall-to-wall edge is covered');
  assert.ok(top(48,39).some(y=>y>1.8),'T extends north');
  assert.ok(top(48,45).some(y=>y>1.8),'wall meets gate wing on the south edge');
  assert.ok(top(48,46.3).some(y=>y>1.8),'gate wing extends into its own footprint');
  assert.ok(top(50,41).every(y=>y<1),'the corner leaves room beside the wall');
  const pass=new B.Ray(new B.Vector3(41,1,51),new B.Vector3(1,0,0),20);
  assert.ok(!(t.scene.multiPickWithRay(pass,m=>m.metadata?.type==='cityGate')||[]).some(hit=>hit.hit));
  assert.ok(top(51,51).some(y=>y>2.3),'the open passage has a lintel');
  state.buildings=state.buildings.filter(b=>b!==north);
  assert.notEqual(gameBuildingSignature(corner,state),signature,'the neighbor changes the visual template');
  t.layer.sync(state);
  assert.ok(top(48,39).every(y=>y<1),'demolishing a segment removes its connecting arm');
  state.buildings=[{...gate,rotation:1},{type:'cityWall',x:7,y:9,level:1},{type:'cityWall',x:10,y:8,level:1}];
  t.layer.sync(state);
  assert.ok(top(45,54).some(y=>y>1.8),'rotated west wall meets the correct gate lane');
  assert.ok(top(57,48).some(y=>y>1.8),'rotated east wall meets the correct gate lane');
  assert.ok(top(46.3,54).some(y=>y>1.8),'rotated gate wing extends into its own footprint');
  const turned=new B.Ray(new B.Vector3(51,1,41),new B.Vector3(0,0,1),20);
  assert.ok(!(t.scene.multiPickWithRay(turned,m=>m.metadata?.type==='cityGate')||[]).some(hit=>hit.hit));
  const spans=t.layer.meshes.filter(m=>m.metadata.type==='cityGate').map(m=>m.getBoundingInfo().boundingBox);
  assert.ok(Math.max(...spans.map(b=>b.maximumWorld.y))<3.3,'the compact gate fits the village scale');
  state.buildings=[{type:'cityGate',x:8,y:8,level:1},{type:'cityWall',x:8,y:7,level:1},{type:'cityWall',x:8,y:9,level:1}];
  t.layer.sync(state);
  assert.ok(top(48,45.1).some(y=>y>1.8)&&top(48,50.9).some(y=>y>1.8),'legacy one-tile gate joins its walls');
 }finally{t.dispose();}
});

test('imported fortifications join at tile edges and keep the gate axis clear',async()=>{
 const t=await setup(),previous=B.SceneLoader.LoadAssetContainerAsync,loads=[];
 B.SceneLoader.LoadAssetContainerAsync=async(_root,file)=>{
  const name=file.split('?')[0];loads.push(name);return loadGeometry(t.scene,name);
 };
 try{
  const g={type:'cityGate',x:8,y:8,level:1,footprint:2};
  const w=(x,y)=>({type:'cityWall',x,y,level:1});
  const state={buildings:[g,w(8,7),w(7,7),w(6,7)],citizens:[]},before=structuredClone(state);
  t.layer.sync(state); await t.layer.sacredReady(); t.layer.sync(state);
  assert.deepEqual(loads.toSorted(),['uruk-city-gate.glb','uruk-city-wall.glb']);
  const hits=(x,z,y=9,dir=new B.Vector3(0,-1,0))=>t.scene.multiPickWithRay(new B.Ray(new B.Vector3(x,y,z),dir,20),m=>t.layer.meshes.includes(m)).filter(h=>h.hit);
  for(const [x,z] of [[39,42],[45,42],[48,42],[48,45],[48,46.3]])assert.ok(hits(x,z).some(h=>h.pickedPoint.y>1.8),`seam at ${x},${z}`);
  for(const z of [50.55,51,51.45])assert.ok(!hits(41,z,1.3,new B.Vector3(1,0,0)).some(h=>h.pickedMesh.metadata.type==='cityGate'));
  assert.ok(hits(51,51).some(h=>h.pickedPoint.y>2.3));
  assert.deepEqual(state,before);
  state.buildings=[{...g,rotation:1},w(7,9)];
  t.layer.sync(state);
  for(const x of [50.55,51,51.45])assert.ok(!hits(x,41,1.3,new B.Vector3(0,0,1)).some(h=>h.pickedMesh.metadata.type==='cityGate'));
  assert.ok(hits(45,54).some(h=>h.pickedPoint.y>1.8));

  const {footprint,...legacyGate}=g;
  state.buildings=[legacyGate,w(8,7),w(8,9)];
  t.layer.sync(state);
  assert.ok(t.layer.meshes.some(m=>m.name.includes('uruk-city-gate')));
  for(const z of [45,51])assert.ok(hits(48,z).some(h=>h.pickedPoint.y>1.8));
  for(const z of [47.55,48,48.45])assert.ok(!hits(41,z,1.3,new B.Vector3(1,0,0)).some(h=>h.pickedMesh.metadata.type==='cityGate'));
 }finally{B.SceneLoader.LoadAssetContainerAsync=previous;t.dispose();}
});


test('ordinary homes share the loaded earth model until the effective level changes',async()=>{
 const t=await setup(), original=B.SceneLoader.LoadAssetContainerAsync, requested=[];
 B.SceneLoader.LoadAssetContainerAsync=async(directory,file)=>{
  const path=(directory+file).split('?')[0];
  requested.push(path);
  assert.equal(directory,'assets/3d/sumer-buildings/');
  return loadGeometry(t.scene,file.split('?')[0],directory);
 };
 try{
  const home=house(1,3,4,'family-a'),neighbor=house(1,8,4,'family-b');
  neighbor.rotation=1;
  const hut={...house(1,6,2,'founder'),starterHut:true};
  const site={...house(1,5,2,'site'),construction:{kind:'new',target:1,required:{clay:8},delivered:{clay:2},work:0}};
  const camp={...house(1,12,4,'reed-shelter'),reedCamp:true};
  const state={buildings:[home,neighbor,hut,site,camp],citizens:[{id:1,home:'family-a',name:'Нинда',cargo:{food:2}}]};
  const snapshot=structuredClone(state);
  const earthFor=id=>t.layer.meshes.filter(mesh=>mesh.metadata.buildingKey===id&&mesh.name.includes('game-house-earth-1-'));
  t.layer.sync(state);
  await t.layer.sacredReady();
  t.layer.sync(state);
  assert.deepEqual(requested.sort(),['house','reedCamp','starterHut'].map(file=>'assets/3d/sumer-buildings/'+file+'.glb'));
  assert.ok(t.layer.meshes.some(m=>m.metadata.buildingKey===hut.id&&m.name.includes('game-house-earth-hut-')));
  assert.ok(t.layer.meshes.some(m=>m.metadata.buildingKey===camp.id&&m.name.includes('game-camp-earth-')));
  assert.ok(!t.layer.meshes.some(m=>(m.metadata.buildingKey===hut.id||m.metadata.buildingKey===camp.id)&&m.name.includes('roof-access')));
  const a=earthFor('family-a'),b=earthFor('family-b');
  assert.ok(a.length>0);assert.equal(a.length,b.length);
  assert.ok(a.every((mesh,i)=>mesh.sourceMesh.geometry===b[i].sourceMesh.geometry));
  assert.ok(a.every(mesh=>mesh.isVerticesDataPresent(B.VertexBuffer.ColorKind)&&mesh.isVerticesDataPresent(B.VertexBuffer.UVKind)));
  assert.ok(a.every(mesh=>mesh.sourceMesh.overrideMaterialSideOrientation===B.Material.ClockWiseSideOrientation),
   'authored glTF surfaces keep their lit face after the tile adapter removes the loader reflection');
  assert.ok(b.every(mesh=>mesh.parent.rotation.y===Math.PI/2&&mesh.isPickable));
  assert.equal(earthFor('founder').length,0);assert.equal(earthFor('site').length,0);
  assert.deepEqual(state,snapshot);
  const ghost=t.layer.preview(home,state);
  assert.ok(ghost.meshes.some(mesh=>mesh.name.includes('game-house-earth-1-')&&!mesh.isPickable));
  t.layer.clearPreview();
  home.construction={kind:'upgrade',target:2,required:{clay:8},delivered:{clay:2},work:0};
  t.layer.sync(state);assert.equal(earthFor(home.id).length,a.length);
  delete home.construction;home.level=2;
  t.layer.sync(state);assert.equal(earthFor(home.id).length,0);
  assert.ok(t.layer.meshes.some(mesh=>mesh.metadata.buildingKey===home.id&&mesh.name.includes('game-house-courtyard-2')));
  for(const level of [2,3]){
   home.level=level;t.layer.sync(state);await t.layer.sacredReady();t.layer.sync(state);
   const key='game-house-earth-'+level+'-';
   const parts=t.layer.meshes.filter(m=>m.metadata.buildingKey===home.id);
   assert.equal(parts.filter(m=>m.name.includes(key)).length,6);
   assert.ok(parts.every(m=>!m.name.includes('roof-access')),'ladder and stairs are in the GLB');
   assert.equal(requested.filter(path=>path.endsWith('/house-'+level+'.glb')).length,1);
  }
  assert.equal(earthFor(neighbor.id)[0],b[0]);
 }finally{B.SceneLoader.LoadAssetContainerAsync=original;t.dispose();}
});

test('the communal courtyard preserves its gate, bench and stairs at all four rotations, before and after its GLB loads',async()=>{
 const t=await setup(),original=B.SceneLoader.LoadAssetContainerAsync;
 try{
  const home={type:'communalHouse',x:6,y:11,footprint:2,level:1,rotation:0};
  const state={buildings:[home],citizens:[]};
  B.SceneLoader.LoadAssetContainerAsync=async(directory,file)=>{
   assert.equal(directory,'assets/3d/sumer-buildings/');
   assert.equal(file.split('?')[0],'communalHouse.glb');
   return loadGeometry(t.scene,'communalHouse.glb',directory);
  };
  for(const catalogue of [false,true]){
   if(catalogue)await t.layer.sacredReady();
   for(let rotation=0;rotation<4;rotation++){
    home.rotation=rotation;t.layer.sync(state);
    assert.equal(t.layer.homeCatalogue(home,state),catalogue);
    const yaw=rotation*Math.PI/2,cs=Math.cos(yaw),sn=Math.sin(yaw);
    const sample=(x,y,z)=>new B.Vector3(home.x*6+3+x*cs+z*sn,y,home.y*6+3+z*cs-x*sn);
    const hit=(ray)=>t.scene.pickWithRay(ray,m=>t.layer.meshes.includes(m));
    for(const [name,x,z,height] of [['bench',3.21,1.87,.495],['stair 1',-3.06,3.50,.27],['stair 6',-3.06,2.10,1.295],['stair 12',-3.06,.42,2.525],['roof',-4.12,-.12,2.525]]){
     const surface=hit(new B.Ray(sample(x,height+.3,z),new B.Vector3(0,-1,0),.60));
     assert.ok(surface.hit&&Math.abs(surface.pickedPoint.y-height)<.02,name+' at rotation '+rotation);
    }
    // A standing resident can pass beneath the lintel and into the main hall.
    assert.equal(hit(new B.Ray(sample(0,1.35,5.72),new B.Vector3(-sn,0,-cs),8.4)).hit,false);
   }
  }
  const ghost=t.layer.preview(home,state);
  assert.ok(ghost.meshes.some(m=>m.material.name.includes('mud plaster')));
 }finally{B.SceneLoader.LoadAssetContainerAsync=original;t.dispose();}
});

test('occupied doorways share one night light footprint which follows rotation, eviction and demolition',async()=>{
 const t=await setup();
 try{
  const a=house(1,3,4,'a'),b=house(2,7,3,'b'),empty=house(1,4,5,'empty');
  const state={buildings:[a,b,empty],citizens:[{home:'a'},{home:'a'},{home:'b'}]};
  const sync=night=>{t.layer.sync(state);t.layer.light(night);};
  sync(0);
  assert.equal(t.scene.getMeshByName('occupied-courtyard-light'),null);
  sync(1);
  const pool=t.scene.getMeshByName('occupied-courtyard-light');
  assert.ok(pool.isEnabled());assert.equal(pool.thinInstanceCount,2);
  const matrix=()=>Array.from(pool.thinInstanceGetWorldMatrices()[0].asArray());
  const oldMatrix=matrix();a.rotation=1;sync(1);assert.notDeepEqual(matrix(),oldMatrix);
  const turned=matrix();sync(.45);assert.deepEqual(matrix(),turned);assert.ok(pool.material.alpha<.45);
  state.citizens=state.citizens.filter(c=>c.home!=='a');sync(1);assert.equal(pool.thinInstanceCount,1);
  state.buildings=[a,empty];sync(1);assert.equal(pool.isEnabled(),false);
  state.citizens=[{home:'a'}];sync(1);assert.ok(pool.isEnabled());assert.deepEqual(matrix(),turned);
  sync(0);assert.equal(pool.isEnabled(),false);t.layer.dispose();assert.ok(pool.isDisposed());
 }finally{t.dispose();}
});

test('startup slices preserve building identity across yields and the first regular sync',async()=>{
 const t=await setup();
 try{
  const state={buildings:[house(),house(1,7,4,'second')],citizens:[]};
  const before=structuredClone(state),steps=t.layer.syncSteps(state,0);
  assert.equal(steps.next().done,false);
  assert.equal(steps.next().done,false);
  const first=t.layer.meshes.slice();
  assert.ok(first.length);
  assert.equal(steps.next().done,true);
  const complete=t.layer.meshes.slice();
  assert.ok(complete.length>first.length);
  t.layer.sync(state);
  assert.equal(t.layer.meshes.length,complete.length);
  assert.ok(complete.every((mesh,i)=>mesh===t.layer.meshes[i]));
  assert.deepEqual(state,before);
 }finally{t.dispose();}
});
