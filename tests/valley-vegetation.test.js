import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createGame} from '../engine.js';
import {createValleyVegetation,loadValleyPlantSources,valleyVegetationPlan,vegetationBankDistance,VEGETATION_BUDGETS,VALLEY_PLANT_ASSETS} from '../game3d/valley-vegetation.js';
import {landscapePlan} from '../game3d/landscape.js';
import {sceneryClear,siltLensesGeometry} from '../game3d/nature.js';
import {lakeDistance,visualSurfaceElevation} from '../game3d/lake-shore.js';
import {surfaceElevation} from '../district3d/terrain.js';

const distance=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t);};
test('imported plants follow visible wet/dry bands and avoid full farm/workplace/road footprints read-only',()=>{
 const s=createGame({start:'established'});s.buildings.push({type:'farm',x:4,y:5,footprint:3},{type:'logging',x:20,y:8,footprint:2});const roads=landscapePlan(s).roads,before=JSON.stringify(s),a=valleyVegetationPlan(s,roads);
 assert.deepEqual(a,valleyVegetationPlan(s,roads));assert.ok(a.grass.length>100);assert.ok(a.reed.length>10);assert.ok(a.greenGrass.length>20);assert.ok(a.grass.every(p=>p.scale>=1.3));
 const dry=a.grass.filter(p=>p.dryland);assert.ok(dry.length>15);assert.ok(dry.every(p=>dry.some(q=>p!==q&&Math.hypot(p.x-q.x,p.y-q.y)<1.25)));
 for(const [kind,points]of Object.entries(a))for(const p of points){const d=vegetationBankDistance(p.x,p.y,s);assert.ok(d>.1);assert.ok(lakeDistance(p.x,p.y,s)>.1);assert.ok(sceneryClear(s,p,.05));assert.ok(roads.every(r=>distance(p,r.a,r.b)>.33));if(p.settlement)assert.ok(d>.55&&(d<6||surfaceElevation(p.x,p.y,s)<.35));else if(kind==='grass')assert.ok(p.dryland?d>6:d>=.83&&d<6);else if(kind==='greenGrass')assert.ok(d>=.83&&d<2.5);}
 assert.equal(JSON.stringify(s),before);
 const low=valleyVegetationPlan(s,roads,'low'),high=valleyVegetationPlan(s,roads,'high');assert.deepEqual(low.grass,high.grass.slice(0,low.grass.length));for(const tier of ['low','balanced','high']){const p=valleyVegetationPlan(s,roads,tier);const dry=p.grass.filter(g=>g.dryland);assert.equal(new Set(dry.map(g=>`${g.x},${g.y}`)).size,dry.length);assert.ok(p.grass.length<=VEGETATION_BUDGETS[tier].grass);assert.ok(p.reed.length<=VEGETATION_BUDGETS[tier].reed+90);}
 s.buildings.push({type:'house',x:a.grass[0].x,y:a.grass[0].y});const next=valleyVegetationPlan(s,roads);assert.ok(!next.grass.some(p=>p.x===a.grass[0].x&&p.y===a.grass[0].y));
});
test('original alluvial plants form distinct colonies and silt bars fit the real bank',()=>{
 const s=createGame({start:'established',seed:137}),before=JSON.stringify(s),roads=landscapePlan(s).roads;
 const plants=valleyVegetationPlan(s,roads,'high');
 for(const [kind,index] of [['grass',3],['greenGrass',3],['reed',3],['reed',4]]){
  const uri=new URL('../assets/art-courtyard/models/'+VALLEY_PLANT_ASSETS[kind][index],import.meta.url);
  const raw=readFileSync(uri),g=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)));
  assert.equal(g.meshes.length,1);assert.equal(g.materials.length,1);assert.equal(g.materials[0].alphaMode,'MASK');
  assert.ok(g.images[0].bufferView>=0&&g.accessors[g.meshes[0].primitives[0].indices].count>1000);
  assert.ok(plants[kind].some(p=>p.variant===index));
 }
 const bars=siltLensesGeometry(s,roads);
 assert.ok(bars.indices.length>100);assert.equal(bars.colors.length,bars.positions.length/3*4);
 assert.ok(bars.colors.some((v,i)=>i%4===3&&v===0));
 assert.ok(bars.colors.some((v,i)=>i%4===3&&v>.46));
 for(let i=0;i<bars.positions.length;i+=3){
  const x=bars.positions[i]/6,y=bars.positions[i+2]/6,above=bars.positions[i+1]-visualSurfaceElevation(x,y,s);
  assert.ok(above>=.020&&above<.10);
 }
 assert.equal(JSON.stringify(s),before);
});
test('settlement and wet access clumps fill open pockets without taking extra instance budget',()=>{
 const s=createGame({start:'established',seed:137});s.buildings.push({type:'canal',x:12,y:9,level:1});const roads=landscapePlan(s).roads;
 const plan=valleyVegetationPlan(s,roads,'high'),points=[...plan.grass,...plan.greenGrass].filter(p=>p.settlement);
 assert.ok(points.length>=12);
 for(const p of points){
  assert.ok(sceneryClear(s,p,.38));
  assert.ok(roads.every(r=>distance(p,r.a,r.b)>.66));
  const bank=vegetationBankDistance(p.x,p.y,s);assert.ok(bank>.55&&(bank<6||surfaceElevation(p.x,p.y,s)<.35));
  assert.ok(!s.world.deposits.some(d=>Math.abs(d.x-p.x)<.64&&Math.abs(d.y-p.y)<.64));
 }
 assert.ok(plan.greenGrass.some(p=>p.settlement&&p.scaleY<p.scale));
 assert.ok(plan.grass.length<=VEGETATION_BUDGETS.high.grass&&plan.greenGrass.length<=VEGETATION_BUDGETS.high.greenGrass);
 const point=points[0];s.buildings.push({type:'canal',x:Math.round(point.x),y:Math.round(point.y),level:1});
 const next=valleyVegetationPlan(s,roads,'high');
 assert.ok(![...next.grass,...next.greenGrass].some(p=>p.x===point.x&&p.y===point.y));
});
const sandbox={console,setTimeout,clearTimeout,performance,window:{addEventListener(){},removeEventListener(){}},navigator:{userAgent:'node'}};vm.runInNewContext(readFileSync(new URL('../assets/vendor/babylon-9.31.0.js',import.meta.url),'utf8'),sandbox);const B=sandbox.BABYLON;
test('material layers stay together per variant; cached instances are grounded, bounded and disposed',async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),original=B.SceneLoader.LoadAssetContainerAsync;let loads=0,view;
 const expectedLoads=['grass','greenGrass','reed'].reduce((n,kind)=>n+VALLEY_PLANT_ASSETS[kind].length,0);
 B.SceneLoader.LoadAssetContainerAsync=async(root,file)=>{loads++;const c=new B.AssetContainer(scene),reflection=new B.TransformNode('reflection',scene);reflection.scaling.z=-1;c.transformNodes.push(reflection);
  for(let i=0;i<2;i++){const m=B.MeshBuilder.CreatePlane(`${file}-layer-${i}`,{size:1},scene);m.position.y=.5;m.parent=reflection;m.material=new B.PBRMaterial(`${file}-mat-${i}`,scene);m.material.transparencyMode=B.Material.MATERIAL_ALPHATEST;c.materials.push(m.material);c.meshes.push(m);}c.removeAllFromScene();return c;};
 try{const s=createGame({start:'established'}),roads=landscapePlan(s).roads,before=JSON.stringify(s);view=await createValleyVegetation(B,scene,{tier:'low'});assert.equal(loads,expectedLoads);view.update(s,roads,'initial');const live=view.meshes,batches=live.filter(m=>m.thinInstanceCount>0),first=batches[0],copies=batches.reduce((n,m)=>n+m.thinInstanceCount,0);assert.ok(first,'GPU batches must exist');assert.equal(copies,(view.plan.grass.length+view.plan.greenGrass.length+view.plan.reed.length)*2,'both alpha material layers at every selected variant');assert.ok(batches.length<copies/2,'spatial batches reduce scene objects without reducing vegetation');
  for(const m of batches){const source=view.sources[m.metadata.valleyBatch.kind].find(src=>src.material===m.material);assert.ok(source,'materials remain shared with the selected source');assert.notEqual(m.geometry,source.geometry);assert.equal(source.getVertexBuffer('world0'),undefined,'sources must never receive regional matrix attributes');for(const kind of [B.VertexBuffer.PositionKind,B.VertexBuffer.NormalKind])assert.deepEqual(Array.from(m.getVerticesData(kind)),Array.from(source.getVerticesData(kind)));for(let column=0;column<4;column++)assert.equal(m.getVertexBuffer('world'+column).getBuffer(),m._thinInstanceDataStorage.matrixBuffer.getBuffer(),'each region must bind its own GPU matrix buffer');const points=m.metadata.valleyBatch.points,matrices=m.thinInstanceGetWorldMatrices();assert.equal(points.length,matrices.length);for(let i=0;i<points.length;i++){const p=points[i],matrix=matrices[i];assert.ok(Math.abs(matrix.m[12]-p.x*6)<1e-4);assert.ok(Math.abs(matrix.m[14]-p.y*6)<1e-4);assert.ok(Math.abs(matrix.m[13]-visualSurfaceElevation(p.x,p.y,s))<1e-5);assert.ok(matrix.determinant()>0);}assert.ok(m.material.needAlphaTesting());assert.equal(m.material.twoSidedLighting,true,'back-facing leaf cards must receive light on the visible side');assert.equal(m.overrideMaterialSideOrientation,B.Material.CounterClockWiseSideOrientation);assert.equal(m.isEnabled(),true);}
  const count=scene.meshes.length;view.update(s,roads,'initial');assert.ok(live.includes(first));assert.equal(scene.meshes.length,count);assert.equal(loads,expectedLoads);assert.equal(JSON.stringify(s),before);
  view.setQuality('high');view.update(s,roads,'initial');assert.ok(first.isDisposed());assert.ok(view.meshes.reduce((n,m)=>n+(m.thinInstanceCount||0),0)>copies);assert.equal(loads,expectedLoads);for(const m of view.meshes.filter(m=>m.metadata?.valleyBatch))for(let column=0;column<4;column++)assert.equal(m.getVertexBuffer('world'+column).getBuffer(),m._thinInstanceDataStorage.matrixBuffer.getBuffer());for(const sources of Object.values(view.sources))for(const src of sources)assert.ok(scene.materials.includes(src.material),'tier changes retain source materials');view.dispose();view.dispose();assert.equal(live.length,0);assert.equal(scene.meshes.length,0);assert.equal(JSON.stringify(s),before);
 }finally{B.SceneLoader.LoadAssetContainerAsync=original;view?.dispose();scene.dispose();engine.dispose();}
});
test('unavailable plant files preserve a working empty optional layer and dispose cleanly',async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),original=B.SceneLoader.LoadAssetContainerAsync;let view;B.SceneLoader.LoadAssetContainerAsync=async()=>{throw Error('offline');};
 try{view=await createValleyVegetation(B,scene);view.update(createGame({start:'established'}),[],'offline');assert.equal(view.sources.grass.length,0);assert.equal(view.sources.reed.length,0);assert.equal(view.meshes.length,0);view.dispose();assert.equal(scene.meshes.length,0);}finally{B.SceneLoader.LoadAssetContainerAsync=original;view?.dispose();scene.dispose();engine.dispose();}
});

test('leaf lighting flips double-sided normals without changing source atlas, alpha cutoff or opaque bark',async()=>{
 const engine=new B.NullEngine(),scene=new B.Scene(engine),original=B.SceneLoader.LoadAssetContainerAsync,meshes=[],containers=[],mats=[];
 B.SceneLoader.LoadAssetContainerAsync=async()=>{const c=new B.AssetContainer(scene),root=new B.TransformNode('gltf-reflection',scene);root.scaling.z=-1;c.transformNodes.push(root);
  for(const [i,name]of ['leaf-card','double-sided-leaf-geometry','opaque-bark'].entries()){const m=B.MeshBuilder.CreatePlane(name,{size:1},scene),mat=new B.PBRMaterial(name,scene);mat.backFaceCulling=i===2;mat.twoSidedLighting=false;mat.alphaCutOff=.215;mat.albedoColor.set(.2,.5,.15);if(i===0)mat.transparencyMode=B.Material.MATERIAL_ALPHATEST;mat.albedoTexture=B.RawTexture.CreateRGBATexture(new Uint8Array([60,130,35,200]),1,1,scene);mat.albedoTexture.hasAlpha=i===0;c.textures.push(mat.albedoTexture);m.material=mat;m.parent=root;c.materials.push(mat);c.meshes.push(m);mats.push({mat,texture:mat.albedoTexture});}c.removeAllFromScene();return c;};
 try{const sources=await loadValleyPlantSources(B,scene,['test.glb'],meshes,containers,'palm');assert.equal(sources.length,3);
  for(const [i,{mat,texture}]of mats.entries()){assert.equal(mat.twoSidedLighting,i!==2);assert.equal(mat.backFaceCulling,i===2);assert.equal(mat.alphaCutOff,.215,'retain source alpha coverage');assert.equal(mat.albedoTexture,texture);assert.equal(mat.albedoColor.g,.5);assert.equal(mat.emissiveColor.r,0,'correct normals instead of painting emissive leaves');assert.equal(mat.emissiveColor.g,0);assert.equal(mat.unlit,false);assert.equal(mat.subSurface.isTranslucencyEnabled,i===0,'only alpha leaf cards transmit sunlight');if(i===0){assert.equal(mat.subSurface.translucencyIntensity,.2);assert.equal(mat.subSurface.translucencyColor.r,.08);assert.equal(mat.subSurface.translucencyColor.g,.13);assert.equal(mat.subSurface.translucencyColor.b,.025);assert.equal(mat.subSurface.useAlbedoToTintTranslucency,true);assert.equal(mat.subSurface.minimumThickness,0);assert.equal(mat.subSurface.maximumThickness,.03);}}
  for(const m of sources){m.computeWorldMatrix(true);assert.ok(m.getWorldMatrix().determinant()>0);assert.equal(m.overrideMaterialSideOrientation,B.Material.CounterClockWiseSideOrientation);}
 }finally{B.SceneLoader.LoadAssetContainerAsync=original;for(const m of meshes)m.dispose();for(const c of containers)c.dispose();scene.dispose();engine.dispose();}
});

test('actual dry-grass upward canopy normals stay up on both faces, while real reed normals keep two-sided lighting',async()=>{
 Object.assign(sandbox,{TextDecoder,TextEncoder,URL,Blob});vm.runInNewContext(readFileSync(new URL('../assets/vendor/babylonjs-loaders-9.31.0.min.js',import.meta.url),'utf8'),sandbox);
 const engine=new B.NullEngine(),scene=new B.Scene(engine),original=B.SceneLoader.LoadAssetContainerAsync,meshes=[],containers=[];
 B.SceneLoader.LoadAssetContainerAsync=async(root,file)=>{
  B.SceneLoader.OnPluginActivatedObservable.addOnce(p=>p.skipMaterials=true);
  const raw=readFileSync(new URL(`../assets/art-courtyard/models/${file}`,import.meta.url));
  const gltf=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)));
  const c=await original.call(B.SceneLoader,'',new Uint8Array(raw),scene,undefined,'.glb');
  for(const m of c.meshes)if(m.getTotalVertices()>0){
   const materialName=file.startsWith('valley-dry-grass')?gltf.materials[0].name:m.name+'-test';
   const mat=new B.PBRMaterial(materialName,scene);mat.backFaceCulling=false;mat.transparencyMode=B.Material.MATERIAL_ALPHATEST;
   mat.useRoughnessFromMetallicTextureGreen=true;mat.useRoughnessFromMetallicTextureAlpha=false;
   m.material=mat;c.materials.push(mat);
  }return c;
 };
 try{const grass=await loadValleyPlantSources(B,scene,['valley-dry-grass-1.glb','valley-dry-grass-2.glb','valley-dry-grass-3.glb'],meshes,containers,'grass'),reed=await loadValleyPlantSources(B,scene,['valley-reed-1.glb'],meshes,containers,'reed');assert.equal(grass.length,3);assert.equal(reed.length,2);
  for(const m of grass){assert.equal(m.metadata.upwardCanopy,true);assert.equal(m.material.twoSidedLighting,false);const normals=m.getVerticesData(B.VertexBuffer.NormalKind);for(let i=1;i<normals.length;i+=3)assert.ok(normals[i]>.999);assert.equal(m.material.unlit,false);assert.equal(m.material.emissiveColor.r,0);}
  for(const m of grass){assert.equal(m.material.useRoughnessFromMetallicTextureGreen,false);assert.equal(m.material.useRoughnessFromMetallicTextureAlpha,false);assert.equal(m.material.roughness,.92);}
  for(const m of reed)assert.equal(m.material.useRoughnessFromMetallicTextureGreen,true);
  for(const m of reed){assert.equal(m.metadata.upwardCanopy,false);assert.equal(m.material.twoSidedLighting,true);}
  // Reflected glTF positions and normals are already baked into left-handed
  // geometry by MergeMeshes. Compare actual winding to a native Babylon box;
  // carrying the source root's CW override across that bake is incorrect.
  const windingDot=m=>{const ps=m.getVerticesData(B.VertexBuffer.PositionKind),ns=m.getVerticesData(B.VertexBuffer.NormalKind),ii=m.getIndices();let dot=0;for(let j=0;j<ii.length;j+=3){const a=B.Vector3.FromArray(ps,ii[j]*3),b=B.Vector3.FromArray(ps,ii[j+1]*3),c=B.Vector3.FromArray(ps,ii[j+2]*3);dot+=B.Vector3.Dot(B.Vector3.Cross(b.subtract(a),c.subtract(a)),B.Vector3.FromArray(ns,ii[j]*3));}return Math.sign(dot);};
  const palm=await loadValleyPlantSources(B,scene,['valley-date-palm.glb'],meshes,containers,'palm'),birch=await loadValleyPlantSources(B,scene,['miracle-birch-1.glb'],meshes,containers,'birch');assert.equal(palm.length,4);assert.equal(birch.length,2);
  const box=B.MeshBuilder.CreateBox('native-reference',{},scene);for(const m of [...reed,...palm,...birch]){assert.equal(windingDot(m),windingDot(box),'actual merged reed/palm/birch normals/winding agree with native LH geometry');assert.equal(m.overrideMaterialSideOrientation,box.overrideMaterialSideOrientation,'baked geometry uses native orientation after removal of reflected root');}assert.equal(box.overrideMaterialSideOrientation,B.Material.CounterClockWiseSideOrientation);box.dispose();
 }finally{B.SceneLoader.LoadAssetContainerAsync=original;for(const m of meshes)m.dispose();for(const c of containers)c.dispose();scene.dispose();engine.dispose();}
});

test('large districts share colony placement independently of house construction order',()=>{
 const s=createGame({start:'established',seed:137});
 const homes=Array.from({length:42},(_,i)=>({type:'house',x:2+i%7*3,y:2+Math.floor(i/7)*3}));
 s.buildings=homes.slice();
 const plants=()=>valleyVegetationPlan(s,[],'low');
 const original=plants();
 assert.deepEqual(s.buildings,homes);
 s.buildings.reverse();
 assert.deepEqual(plants(),original);
 const patches=[...original.grass,...original.greenGrass].filter(p=>p.settlement);
 assert.ok(patches.some(p=>p.y<8)&&patches.some(p=>p.y>12));
});
