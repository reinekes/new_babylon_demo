import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createFootpathBatch} from '../game3d/footpath-batch.js';

const sandbox={console,setTimeout,clearTimeout,performance,window:{addEventListener(){},removeEventListener(){}},navigator:{userAgent:'node'}};
vm.runInNewContext(readFileSync(new URL('../assets/vendor/babylon-9.31.0.js',import.meta.url),'utf8'),sandbox);
const B=sandbox.BABYLON;

function strip(x,z){
 return {
  origin:{x,z},positions:[0,0,0,1,.09,0,0,.25,1,1,.2,1],
  colors:Array.from({length:16},(_,i)=>i%4===3?.2:.86),uvs:[0,0,1,0,0,1,1,1],
  indices:[0,2,1,1,2,3]
 };
}
// Reference the original single-mesh winding and whole-mesh normal computation.
function whole(parts){
 const positions=[],colors=[],uvs=[],indices=[],normals=[];
 for(const p of parts){
  const first=positions.length/3;
  for(let i=0;i<p.positions.length;i+=3)positions.push(p.positions[i]+p.origin.x,p.positions[i+1],p.positions[i+2]+p.origin.z);
  colors.push(...p.colors);uvs.push(...p.uvs);
  for(const i of p.indices)indices.push(first+i);
 }
 B.VertexData.ComputeNormals(positions,indices,normals);
 if(normals.find((n,i)=>i%3===1&&Math.abs(n)>.01)<0){
  for(let j=0;j<indices.length;j+=3)[indices[j+1],indices[j+2]]=[indices[j+2],indices[j+1]];
  B.VertexData.ComputeNormals(positions,indices,normals);
 }
 return {positions:new Float32Array(positions),colors:new Float32Array(colors),uvs:new Float32Array(uvs),
  indices:new Uint16Array(indices),normals:new Float32Array(normals)};
}

test('changing, fading, reversing and rejoining paths preserves the complete original GPU buffers',()=>{
 const merge=createFootpathBatch(B),a=strip(.1,53.2),b=strip(-12,44.34);
 const flipped={...b,indices:[0,1,2,1,3,2]};
 const empty={origin:{x:0,z:0},positions:[],indices:[],uvs:[],colors:[]};
 for(const parts of [[a,b],[b,a],[b],[empty,b],[flipped,a],[a,flipped],[a,b,b]]){
  const actual=merge(parts);
  for(const [kind,expected]of Object.entries(whole(parts)))assert.deepEqual(actual[kind],expected,kind);
 }
 assert.equal(merge([]),null);
 assert.equal(merge([empty]),null);
});

test('unchanged paths reuse their normals when a nearby path grows or fades',()=>{
 let calculations=0;
 class VertexData extends B.VertexData{
  static ComputeNormals(...args){calculations++;return B.VertexData.ComputeNormals(...args);}
 }
 const merge=createFootpathBatch({VertexData}),a=strip(0,1),b=strip(2,3);
 merge([a,b]);const first=calculations;
 assert.ok(first>=2);
 merge([b,a]);const second=calculations;
 merge([b]);merge([a,b]);
 assert.equal(calculations,second);
 merge([a,b,strip(3,1)]);assert.equal(calculations,second+1);
});

test('paths crossing the 16-bit index boundary retain the last segment',()=>{
 const merge=createFootpathBatch(B),part=strip(4,5),parts=Array(16385).fill(part);
 const large=merge(parts);assert.ok(large.indices instanceof Uint32Array);
 assert.equal(Math.max(...large.indices.slice(-6)),65539);
 const small=merge(parts.slice(1));assert.ok(small.indices instanceof Uint16Array);
 assert.equal(Math.max(...small.indices.slice(-6)),65535);
});
