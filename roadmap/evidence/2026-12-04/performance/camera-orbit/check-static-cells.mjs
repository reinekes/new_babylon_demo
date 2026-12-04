import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const cwd=process.cwd();
const {createRenderableMeshCandidates}=await import(pathToFileURL(path.resolve(cwd,'game3d/renderable-mesh-candidates.js')));
const sandbox={self:{},console,setTimeout,clearTimeout,performance};
vm.runInNewContext(fs.readFileSync('assets/vendor/babylon-9.31.0.js','utf8'),sandbox);
const B=sandbox.BABYLON;
const e=new B.NullEngine({renderWidth:1440,renderHeight:773});
const s=new B.Scene(e);
const bdata=JSON.parse(fs.readFileSync('roadmap/evidence/2026-12-02/settlement/year202-pop1004.json'));
const c=new B.ArcRotateCamera('orbit',1,.96,55,new B.Vector3(180,0,188.4),s);s.activeCamera=c;
const source=B.MeshBuilder.CreateBox('part',{size:1},s);source.isVisible=false;
for(const b of bdata.buildings){
 for(let i=0;i<5;i++){
  const m=source.createInstance('part-'+i);
  m.position.set(b.x*6+i*.88,i-1,b.y*6-i*.43);
  m.scaling.set(.1+((b.x+i)%5)/2,.1+i*.7,.1+((b.y+i)%11)/2);
  m.rotation.y=i*.4;m.computeWorldMatrix(true);m.freezeWorldMatrix();
  m.metadata={tag:b.x+','+b.y};
 }
}
const fast=createRenderableMeshCandidates(s),exact=createRenderableMeshCandidates(s);let count=0,rebuilt=0,slow=0,checks=0;
for(const m of s.meshes){const func=m.isInFrustum.bind(m);m.isInFrustum=p=>(checks++,func(p));}
const setup=(angle,radius)=>{c.alpha=angle;c.radius=radius;const view=c.getViewMatrix(true),proj=c.getProjectionMatrix(true);s.setTransformMatrix(view,proj);};
setup(0,55);exact();
for(const m of s.meshes)if(m.metadata)m.metadata.buildingKey=m.metadata.tag;
for(const r of [55,35,110]){
 for(let i=0;i<30;i++){
  setup(i*.211,r);
  checks=0;const actual=fast().data.map(m=>m.uniqueId);rebuilt+=checks;
  checks=0;const expected=exact().data.map(m=>m.uniqueId);slow+=checks;
  assert.deepEqual(actual,expected);
  count+=actual.length;
 }
}
console.log(JSON.stringify({model:'NullEngine, 5 proxy parts at each of the 520 original buildings',radii:[55,35,110],views:90,visiblePartsAcrossViews:count,exactChecksAfterGroupRejection:rebuilt,referenceChecks:slow}));
e.dispose();
