import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
import {createPalmRenderGroups} from '../game3d/palm-render-groups.js';
const sandbox={console,setTimeout,clearTimeout,performance,window:{addEventListener(){},removeEventListener(){}},navigator:{userAgent:'node'}};vm.runInNewContext(readFileSync(new URL('../assets/vendor/babylon-9.31.0.js',import.meta.url),'utf8'),sandbox);const B=sandbox.BABYLON;
function setup(options={regionSize:48}){const engine=new B.NullEngine(),scene=new B.Scene(engine),meshes=[],materials=[new B.StandardMaterial('leaves',scene),new B.StandardMaterial('fruit',scene)],sources=materials.map((mat,i)=>{const m=B.MeshBuilder.CreateBox('palm-source-'+i,{width:1,height:8,depth:1},scene);m.material=mat;m.receiveShadows=true;m.setEnabled(false);return m;}),parts=[];
 for(let p=0;p<3;p++)for(const [i,src]of sources.entries()){const m=src.createInstance('palm-'+p+'-'+i);m.position.set(p===2?100:10+p*3,2,10);m.rotation.y=p*.7;m.scaling.setAll(.8+p*.1);if(!i)m.overrideMaterialSideOrientation=B.Material.CounterClockWiseSideOrientation;m.computeWorldMatrix(true);m.freezeWorldMatrix();parts.push(m);}
 const owner=createPalmRenderGroups(B,scene,meshes,options);return {engine,scene,meshes,materials,sources,parts,owner,dispose(){owner.dispose();scene.dispose();engine.dispose();}};}
const close=(a,b)=>{assert.equal(a.length,b.length);for(let i=0;i<a.length;i++)assert.ok(Math.abs(a[i]-b[i])<1e-5,i+':'+a[i]+' != '+b[i]);};
test('palm batches preserve source geometry, material, side orientation and every calm matrix exactly once',()=>{const t=setup();try{const expected=t.parts.map(m=>Array.from(m.getWorldMatrix().m));t.owner.sync(t.parts,2);t.owner.updateWind(0,false);assert.equal(t.meshes.length,4);const seen=new Set();for(const batch of t.meshes){assert.equal(batch.isPickable,false);assert.equal(batch.receiveShadows,true);assert.ok(t.sources.some(s=>s.material===batch.material&&s.getTotalVertices()===batch.getTotalVertices()));const matrices=batch.thinInstanceGetWorldMatrices();for(const [i,id]of batch.metadata.palmBatch.parts.entries()){assert.ok(!seen.has(id));seen.add(id);const index=t.parts.findIndex(m=>m.uniqueId===id);close(Array.from(matrices[i].m),expected[index]);assert.equal(batch.overrideMaterialSideOrientation,t.parts[index].overrideMaterialSideOrientation);}}assert.equal(seen.size,6);assert.ok(t.parts.every(m=>!m.isEnabled()));}finally{t.dispose();}});
test('wind preserves old Euler transform/phase, reuses buffers and returns to calm',()=>{const t=setup();try{t.owner.sync(t.parts,2);const batches=[...t.meshes],buffers=batches.map(m=>m._thinInstanceDataStorage.matrixData);for(const time of [1,7,12,12]){t.owner.updateWind(time,true);for(const batch of batches){const matrices=batch.thinInstanceGetWorldMatrices();for(const [i,id]of batch.metadata.palmBatch.parts.entries()){const index=t.parts.findIndex(m=>m.uniqueId===id),part=t.parts[index],q=B.Quaternion.RotationYawPitchRoll(part.rotation.y,part.rotation.x,Math.sin(time*1.7+Math.floor(index/2))*.008),expected=B.Matrix.Compose(part.scaling,q,part.position);close(Array.from(matrices[i].m),Array.from(expected.m));}}}assert.ok(t.meshes.every((m,i)=>m===batches[i]&&m._thinInstanceDataStorage.matrixData===buffers[i]));t.owner.updateWind(20,false);for(const batch of batches){const matrices=batch.thinInstanceGetWorldMatrices();for(const [i,id]of batch.metadata.palmBatch.parts.entries()){const part=t.parts.find(m=>m.uniqueId===id);close(Array.from(matrices[i].m),Array.from(part.getWorldMatrix().m));}}}finally{t.dispose();}});
test('static batch bounds enclose all source box corners throughout wind',()=>{const t=setup();try{t.owner.sync(t.parts,2);for(let time=0;time<12;time+=.13){t.owner.updateWind(time,true);for(const batch of t.meshes){const box=batch.getBoundingInfo().boundingBox,matrices=batch.thinInstanceGetWorldMatrices(),source=t.sources.find(s=>s.material===batch.material);for(const matrix of matrices)for(const corner of source.getBoundingInfo().boundingBox.vectors){const p=B.Vector3.TransformCoordinates(corner,matrix);for(const axis of ['x','y','z'])assert.ok(p[axis]>=box.minimumWorld[axis]-1e-5&&p[axis]<=box.maximumWorld[axis]+1e-5,JSON.stringify({time,axis,p:p[axis],min:box.minimumWorld[axis],max:box.maximumWorld[axis],source:source.name}));}}}}finally{t.dispose();}});
test('mode changes and removal restore original objects without disposing shared resources',()=>{const t=setup();try{t.owner.sync(t.parts,2);const first=t.meshes[0];t.owner.sync(t.parts,2);assert.equal(t.meshes[0],first);t.owner.sync(t.parts,2,false);assert.ok(t.parts.every(m=>m.isEnabled()));assert.equal(t.meshes.length,0);t.owner.sync(t.parts.slice(0,4),2);assert.equal(t.parts[4].isEnabled(),true);assert.equal(t.parts[5].isEnabled(),true);t.owner.dispose();t.owner.dispose();assert.ok(t.parts.every(m=>m.isEnabled()));assert.ok(t.materials.every(m=>t.scene.materials.includes(m)));}finally{t.dispose();}});
test('a failed thin-instance setup leaves the original palm visible',()=>{const t=setup(),original=t.sources[0].clone;try{t.sources[0].clone=()=>{throw Error('buffer unavailable');};t.owner.sync(t.parts,2);for(let i=0;i<t.parts.length;i+=2)assert.equal(t.parts[i].isEnabled(),true);assert.ok(t.meshes.every(m=>m.material===t.materials[1]));}finally{t.sources[0].clone=original;t.dispose();}});
test('parented, quaternion-driven and alpha-blended parts retain individual rendering',()=>{const t=setup();try{t.parts[0].parent=new B.TransformNode('custom-parent',t.scene);t.parts[1].rotationQuaternion=B.Quaternion.Identity();t.owner.sync(t.parts,2);assert.equal(t.parts[0].isEnabled(),true);assert.equal(t.parts[1].isEnabled(),true);t.materials[0].alpha=.5;t.owner.sync(t.parts,2);for(let i=0;i<t.parts.length;i+=2)assert.equal(t.parts[i].isEnabled(),true);assert.ok(t.meshes.every(m=>m.material!==t.materials[0]));}finally{t.dispose();}});
test('a failure after cloning releases the failed mesh and preserves original drawing',()=>{const t=setup(),original=t.sources[0].clone;try{t.sources[0].clone=function(...args){const mesh=original.apply(this,args);mesh.thinInstanceSetBuffer=()=>{throw Error('GPU buffer failed');};return mesh;};t.owner.sync(t.parts,2);assert.ok(!t.scene.meshes.some(m=>m.name.startsWith('date-palm-batch-')&&m.material===t.materials[0]));for(let i=0;i<t.parts.length;i+=2)assert.equal(t.parts[i].isEnabled(),true);}finally{t.sources[0].clone=original;t.dispose();}});
test('nonuniform or mirrored scaling falls back to preserve normal and face orientation',()=>{const t=setup();try{t.parts[0].scaling.set(1,2,1);t.parts[1].scaling.setAll(-1);t.owner.sync(t.parts,2);assert.equal(t.parts[0].isEnabled(),true);assert.equal(t.parts[1].isEnabled(),true);assert.ok(t.meshes.every(m=>!m.metadata.palmBatch.parts.includes(t.parts[0].uniqueId)&&!m.metadata.palmBatch.parts.includes(t.parts[1].uniqueId)));}finally{t.dispose();}});

test('each region binds its own GPU matrix attributes without changing source geometry',()=>{const t=setup();try{t.owner.sync(t.parts,2);for(const batch of t.meshes){const buffer=batch.getVertexBuffer('world0');assert.equal(buffer.getBuffer(),batch._thinInstanceDataStorage.matrixBuffer.getBuffer(),'region must bind its own instance matrix buffer');}for(const source of t.sources)assert.equal(source.getVertexBuffer('world0'),undefined);}finally{t.dispose();}});

test('default global groups preserve five-style material grouping across distant palms',()=>{const t=setup({});try{t.owner.sync(t.parts,2);assert.equal(t.meshes.length,2);for(const batch of t.meshes){assert.equal(batch.thinInstanceCount,3);const source=t.sources.find(s=>s.uniqueId===batch.metadata.palmBatch.sourceId);assert.notEqual(batch.geometry,source.geometry);for(const kind of ['position','normal'])assert.deepEqual(Array.from(batch.getVerticesData(kind)),Array.from(source.getVerticesData(kind)));assert.deepEqual(Array.from(batch.getIndices()),Array.from(source.getIndices()));}}finally{t.dispose();}});

test('actual valley palm keeps each matrix, material and harvestable location across distance and wind',async()=>{
 Object.assign(sandbox,{TextDecoder,TextEncoder,URL,Blob});
 vm.runInNewContext(readFileSync(new URL('../assets/vendor/babylonjs-loaders-9.31.0.min.js',import.meta.url),'utf8'),sandbox);
 const {loadValleyPlantSources}=await import('../game3d/valley-vegetation.js');
 const engine=new B.NullEngine({renderHeight:773,renderWidth:1440}),scene=new B.Scene(engine);
 const loader=B.SceneLoader.LoadAssetContainerAsync,batches=[],owned=[],containers=[],parts=[];
 const manager=createPalmRenderGroups(B,scene,batches);
 try{
  B.SceneLoader.LoadAssetContainerAsync=async()=>{
   B.SceneLoader.OnPluginActivatedObservable.addOnce(plugin=>plugin.skipMaterials=true);
   const raw=readFileSync(new URL('../assets/art-courtyard/models/valley-date-palm.glb',import.meta.url));
   const gltf=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)));
   const container=await loader.call(B.SceneLoader,'',new Uint8Array(raw),scene,undefined,'.glb');
   for(const mesh of container.meshes.filter(m=>m.getTotalVertices())){
    const asset=gltf.meshes.find(m=>m.name===mesh.name);
    mesh.material=new B.StandardMaterial(gltf.materials[asset.primitives[0].material].name,scene);
    container.materials.push(mesh.material);
   }
   return container;
  };
  const sources=await loadValleyPlantSources(B,scene,['valley-date-palm.glb'],owned,containers,'palm');
  assert.equal(sources.length,4);
  for(const z of [0,150])for(const src of sources){
   const part=src.createInstance('tree');part.setEnabled(true);part.position.z=z;part.isPickable=false;
   part.computeWorldMatrix(true);part.freezeWorldMatrix();parts.push(part);
  }
  manager.sync(parts,4);
  const camera=new B.FreeCamera('test',new B.Vector3(0,0,-12),scene);
  camera.setTarget(new B.Vector3(0,0,50));
  const inspect=()=>{
   const ids=new Map();
   for(const mesh of batches){
    if(!mesh.isEnabled())continue;
    const batch=mesh.metadata.palmBatch,world=mesh.thinInstanceGetWorldMatrices();
    assert.equal(mesh.thinInstanceCount,batch.parts.length);
    assert.equal(mesh.isPickable,false);
    for(const [i,id] of batch.parts.entries()){
     assert.ok(!ids.has(id));
     const part=parts.find(p=>p.uniqueId===id);
     assert.equal(mesh.material,part.material);
     assert.equal(world[i].m[14],part.position.z);
     ids.set(id,!!batch.distant);
    }
   }
   assert.equal(ids.size,parts.length);
   return parts.map(part=>ids.get(part.uniqueId));
  };
  manager.updateWind(0,false,camera);
  assert.deepEqual(inspect(),[false,false,false,false,true,true,true,true]);
  assert.equal(batches.filter(m=>m.metadata.palmBatch.distant).reduce((n,m)=>n+m.getTotalIndices()/3,0),2408);
  manager.updateWind(2,true,camera);
  assert.deepEqual(inspect(),[false,false,false,false,true,true,true,true]);
  camera.position.z=147;camera.setTarget(new B.Vector3(0,0,200));
  manager.updateWind(3,true,camera);
  assert.deepEqual(inspect(),[true,true,true,true,false,false,false,false]);
  manager.updateWind(3,false);
  assert.deepEqual(inspect(),Array(8).fill(false));
 }finally{
  B.SceneLoader.LoadAssetContainerAsync=loader;manager.dispose();
  for(const c of containers)c.dispose();scene.dispose();engine.dispose();
 }
});
