import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createArchitecture,ARCHITECTURE_TYPES} from '../game3d/architecture.js';
import {BUILDINGS} from '../definitions.js';
import {strictScenario,legacyScenario} from '../scenario-profiles.js';
import {riverLeveeCell,worldFromRiver} from '../world.js';
import {raisedBankLayout} from '../raised-bank.js';
import {TILE,alluvialColor} from '../district3d/terrain.js';
import {applyWorkshopArchitecture} from '../game3d/workshop-architecture.js';
const sandbox={console,setTimeout,clearTimeout,performance,self:{}};
vm.runInNewContext(readFileSync(new URL('../assets/vendor/babylon-9.31.0.js',import.meta.url),'utf8'),sandbox);
const B=sandbox.BABYLON;
function setup(){const engine=new B.NullEngine(),scene=new B.Scene(engine),m=Object.fromEntries(['warm','raw','fired','shade','trim','plaster','brick','wood','linen','reed','terracotta','soil','grass','stone'].map(k=>[k,new B.PBRMaterial(k,scene)]));return{scene,m,dispose(){scene.dispose();engine.dispose();}};}
function extent(meshes){const out={x0:Infinity,x1:-Infinity,z0:Infinity,z1:-Infinity,h:0};for(const mesh of meshes){mesh.computeWorldMatrix(true);const b=mesh.getBoundingInfo().boundingBox;out.x0=Math.min(out.x0,b.minimumWorld.x);out.x1=Math.max(out.x1,b.maximumWorld.x);out.z0=Math.min(out.z0,b.minimumWorld.z);out.z1=Math.max(out.z1,b.maximumWorld.z);out.h=Math.max(out.h,b.maximumWorld.y);}return out;}
test('raised soil follows the actual shore across diagonal tiles, with continuous grain and room for barley',()=>{
 const t=setup();
 try{
  for(const axis of ['x','y']){
   const state={world:{river:{axis,offset:15,slope:.38,frequency:.35,phase:.1,amplitude:.62}},buildings:[]};
   const a={type:'levee',...worldFromRiver(20,19,state),rotation:1};
   const b={type:'levee',...worldFromRiver(21,20,state),rotation:3};
   state.buildings.push(a,b);
   assert.ok([a,b].every(v=>riverLeveeCell(v.x,v.y,state)));
   assert.deepEqual(raisedBankLayout(a,state).joins,[false,true]);
   const rows=[a,b].map(section=>{
    const meshes=createArchitecture(B,t.scene,section,t.m,state);
    applyWorkshopArchitecture(B,t.scene,section,state,t.m,meshes,null);
    assert.equal(meshes.length,1);
    const mesh=meshes[0];
    assert.equal(mesh.material,t.m.soil);
    const positions=mesh.getVerticesData(B.VertexBuffer.PositionKind),uv=mesh.getVerticesData(B.VertexBuffer.UVKind);
    const colors=mesh.getVerticesData(B.VertexBuffer.ColorKind),normals=mesh.getVerticesData(B.VertexBuffer.NormalKind);
    const angle=section.rotation*Math.PI/2,c=Math.cos(angle),s=Math.sin(angle),rows=new Map();
    for(let i=0;i<positions.length;i+=3){
     const x=section.x*TILE+c*positions[i]+s*positions[i+2],z=section.y*TILE-s*positions[i]+c*positions[i+2];
     const along=axis==='x'?x:z;
     const row=Math.round(along*1e4);
     if(!rows.has(row))rows.set(row,[]);
     rows.get(row).push([x,positions[i+1],z]);
     assert.ok(positions[i+1]<.35&&normals[i+1]>.5);
     assert.ok(Math.abs(uv[i/3*2]-(.93*x+.37*z)/3.4)<1e-4);
     assert.ok(Math.abs(colors[i/3*4]-alluvialColor(x/TILE,z/TILE,state)[0])<1e-5);
    }
    assert.ok(Math.max(...[...rows.values()].flat().map(p=>p[1]))>.05);
    return rows;
   });
   const seam=Math.round(19.5*TILE*1e4),left=rows[0].get(seam),right=rows[1].get(seam);
   assert.ok(left?.length&&left.length===right?.length);
   left.forEach((v,i)=>assert.ok(v.every((n,k)=>Math.abs(n-right[i][k])<1e-5)));
   b.construction={kind:'new'};
   assert.deepEqual(raisedBankLayout(a,state).joins,[false,false]);
  }
 }finally{t.dispose();}
});
test('first Sumerian shrine has structural reed walls and roof, while masonry upgrades and legacy temples remain',()=>{
 const t=setup();try{
  for(const [scenario,level,reedHut]of [[strictScenario(),1,true],[strictScenario(),2,false],[strictScenario(),3,false],[legacyScenario(),1,false]]){
   const b={type:'shrine',x:2,y:4,level},state={scenario},before=structuredClone(b),meshes=createArchitecture(B,t.scene,b,t.m,state),reeds=meshes.filter(m=>m.material===t.m.reed),bb=extent(meshes);
   if(reedHut){assert.ok(reeds.length,'reeds form the shrine rather than merely neighbouring scenery');const r=extent(reeds);assert.ok(r.h>2&&r.h<3.1);assert.ok(r.x1-r.x0>3&&r.z1-r.z0>3);assert.ok(meshes.every(m=>m.material!==t.m.plaster),'no plaster masquerading as reeds');assert.ok(bb.h<3.1);}
   else{assert.equal(reeds.length,0);assert.ok(bb.h>3.2,'existing masonry silhouette remains');}
   assert.ok(bb.x0>=-2.9&&bb.x1<=2.9&&bb.z0>=-2.9&&bb.z1<=2.9);assert.deepEqual(b,before);for(const mesh of meshes)mesh.dispose();
  }
 }finally{t.dispose();}
});
test('the watch tower rises above the guardroom on one tile and both court approaches stay open',()=>{
 const t=setup();
 try{
  const building={type:'watchHouse',x:8,y:8,level:1},s={scenario:strictScenario()},before=JSON.stringify(building);
  const meshes=createArchitecture(B,t.scene,building,t.m,s),bounds=extent(meshes);
  assert.ok(bounds.x0>=-2.9&&bounds.x1<=2.9&&bounds.z0>=-2.9&&bounds.z1<=2.9);
  const heightAt=(x,z)=>{
   const ray=new B.Ray(new B.Vector3(x,6,z),new B.Vector3(0,-1,0),8);
   return Math.max(...meshes.map(mesh=>ray.intersectsMesh(mesh)).filter(hit=>hit.hit).map(hit=>hit.pickedPoint.y));
  };
  assert.ok(bounds.h>4&&bounds.h<4.7);
  assert.ok(heightAt(-1.34,-1.21)>heightAt(.95,-1.29)+1.6,'raised watch platform overlooks the guardroom');
  assert.ok(meshes.some(m=>m.material===t.m.reed));
  assert.ok(meshes.some(m=>m.material===t.m.raw));
  for(const x of [-1.25,1.25]){
   const ray=new B.Ray(new B.Vector3(x,1,2.85),new B.Vector3(0,0,-1),1.6);
   assert.ok(!meshes.some(mesh=>ray.intersectsMesh(mesh).hit),`approach ${x} is blocked`);
  }
  assert.equal(JSON.stringify(building),before);
 }finally{t.dispose();}
});
test('every nonlandscape special building has its own bounded geometry, shared materials and no fallback workshop',()=>{
 const t=setup();try{const signatures=new Set();assert.deepEqual([...ARCHITECTURE_TYPES].sort(),Object.keys(BUILDINGS).filter(k=>!['house','field','bridge','canal'].includes(k)).sort());
 for(const type of ARCHITECTURE_TYPES){const b={type,x:2,y:4,level:1},before=structuredClone(b),meshes=createArchitecture(B,t.scene,b,t.m);assert.deepEqual(b,before);const moving=meshes.filter(m=>m.metadata?.potterWheel||m.metadata?.formingClay);assert.ok(meshes.length-moving.length<=10,`${type}: too many static material draws`);assert.ok(moving.length<=(type==='pottery'?2:0),'only the turntable and forming clay stay separate');const bb=extent(meshes),halfWidth=type==='ishtarGate'?3.91:2.9,halfLength=type==='levee'?3.01:2.9;assert.ok(bb.x0>=-halfWidth&&bb.x1<=halfWidth&&bb.z0>=-halfLength&&bb.z1<=halfLength,`${type}: ${JSON.stringify(bb)}`);if(type==='ishtarGate')assert.ok(Math.abs(bb.x1-bb.x0-7.8)<.03,'legacy gate is explicitly 7.8m wide');const hash=createHash('sha256');for(const mesh of meshes){hash.update(JSON.stringify(Array.from(mesh.getVerticesData(B.VertexBuffer.PositionKind))));assert.ok(mesh.getVerticesData(B.VertexBuffer.NormalKind).every(Number.isFinite));}const signature=hash.digest('hex');assert.ok(!signatures.has(signature),`${type} duplicates another silhouette`);signatures.add(signature);for(const mesh of meshes)mesh.dispose();}
 }finally{t.dispose();}
});
test('new gate fallback is 15.6m wide and centred inside its nine reserved cells; old gates remain 7.8m',()=>{
 const t=setup();try{for(const [footprint,width,center]of [[undefined,7.8,0],[3,15.6,6]]){const b={type:'ishtarGate',level:1,...(footprint?{footprint}:{})},before=structuredClone(b),meshes=createArchitecture(B,t.scene,b,t.m),bb=extent(meshes);assert.deepEqual(b,before);assert.ok(Math.abs(bb.x1-bb.x0-width)<.03);assert.ok(Math.abs((bb.x0+bb.x1)/2-center)<.03);assert.ok(Math.abs((bb.z0+bb.z1)/2-center)<.03);if(footprint)assert.ok(bb.x0>=-3&&bb.x1<=15&&bb.z0>=-3&&bb.z1<=15);for(const m of meshes)m.dispose();}}finally{t.dispose();}
});
test('new ziggurat occupies exactly its four reserved tiles and rises above the old monument without rewriting it',()=>{
 const t=setup();try{const legacy=createArchitecture(B,t.scene,{type:'ziggurat',level:1},t.m),newSite={type:'ziggurat',level:1,footprint:2},before=structuredClone(newSite),large=createArchitecture(B,t.scene,newSite,t.m),a=extent(legacy),b=extent(large);assert.deepEqual(newSite,before);assert.ok(a.x0>=-2.9&&a.x1<=2.9);assert.ok(b.x0>=-2.7&&b.x1<=8.7&&b.z0>=-2.7&&b.z1<=8.7,JSON.stringify(b));assert.ok(b.h>=10&&b.h>a.h*2);assert.ok(b.x1-b.x0>10);assert.ok(Math.abs((b.x0+b.x1)/2-3)<.1);}finally{t.dispose();}
});
test('handmade bevelled walls have outward side normals and upward roof normals',()=>{
 const t=setup();try{const meshes=createArchitecture(B,t.scene,{type:'depot',level:1},t.m);const mesh=meshes.find(m=>m.material===t.m.plaster),p=mesh.getVerticesData(B.VertexBuffer.PositionKind),n=mesh.getVerticesData(B.VertexBuffer.NormalKind);
 // First block is the back wall of the first room. Its centre is(-1.55,1.225,-2.4).
 let top=0,side=0;for(let i=0;i<192;i+=3){if(Math.abs(p[i+1]-2.45)<.002&&n[i+1]>.4)top++;if(p[i+2]<-2.4&&n[i+2]<-.1)side++;}assert.ok(top>0,'roof normal faces daylight');assert.ok(side>0,'back wall faces outwards');}finally{t.dispose();}
});

test('masonry face UVs preserve nonzero area on sides, bevels and caps',()=>{
 const t=setup();try{
  for(const type of ['ziggurat','shrine','granary','depot','kiln']){
   const meshes=createArchitecture(B,t.scene,{type,level:3,footprint:type==='ziggurat'?2:1},t.m);
   for(const mesh of meshes.filter(m=>[t.m.raw,t.m.fired,t.m.plaster].includes(m.material))){
    const p=mesh.getVerticesData(B.VertexBuffer.PositionKind),uv=mesh.getVerticesData(B.VertexBuffer.UVKind),ix=mesh.getIndices();
    for(let i=0;i<ix.length;i+=3){const [a,b,c]=Array.from(ix.slice(i,i+3)),ab=[0,1,2].map(k=>p[b*3+k]-p[a*3+k]),ac=[0,1,2].map(k=>p[c*3+k]-p[a*3+k]),area3=Math.hypot(ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]);if(area3<1e-8)continue;
     const areaUV=Math.abs((uv[b*2]-uv[a*2])*(uv[c*2+1]-uv[a*2+1])-(uv[b*2+1]-uv[a*2+1])*(uv[c*2]-uv[a*2]));assert.ok(areaUV>1e-10,`${type} masonry triangle ${i/3} has collapsed UVs`);
    }
   }
  }
 }finally{t.dispose();}
});

test('grand ziggurat has supported ascending front and lateral flights joining successive terraces',()=>{
 const t=setup();try{
  const meshes=createArchitecture(B,t.scene,{type:'ziggurat',level:1,footprint:2},t.m);
  const height=(x,z)=>{const ray=new B.Ray(new B.Vector3(x,20,z),new B.Vector3(0,-1,0),30),hits=meshes.map(m=>m.intersects(ray,false)).filter(h=>h.hit);assert.ok(hits.length,`solid stair missing at ${x},${z}`);return Math.max(...hits.map(h=>h.pickedPoint.y));};
  const heights=[height(3,8.2),height(3,7.4),height(3,6.65),height(3,5.94),height(3,4.8),height(3,3.2)];for(let i=1;i<heights.length;i++)assert.ok(heights[i]>heights[i-1],JSON.stringify(heights));assert.ok(Math.abs(heights[3]-3.25)<.05);assert.ok(heights.at(-1)>6);
  assert.ok(height(-1.8,6.02)<height(.5,6.02));assert.ok(height(7.8,6.02)<height(5.5,6.02));
 }finally{t.dispose();}
});
