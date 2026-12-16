import test from 'node:test';
import assert from 'node:assert/strict';
import {MIRACLES} from '../definitions.js';
import {inks,trail,showSign} from '../game3d/miracle-signs.js';

test('each miracle has a distinct, finite three-dimensional trajectory',()=>{
 assert.deepEqual(Object.keys(inks).sort(),Object.keys(MIRACLES).sort());
 const paths=new Set();
 for(const id of Object.keys(MIRACLES)){
  const samples=[];
  for(let i=0;i<32;i++)for(let k=0;k<=20;k++){
   const point=trail(id,i,k/20);
   assert.equal(point.length,3);
   assert.ok(point.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));
   samples.push(point);
  }
  paths.add(JSON.stringify(samples));
 }
 assert.equal(paths.size,17);
});

test('canvas fallback and non-miracle actions leave the renderer alone',()=>{
 assert.doesNotThrow(()=>showSign({},'rain'));
 assert.doesNotThrow(()=>showSign({scene:{}},'festival'));
});

test('a delayed frame cannot skip the sign, replacement and expiry release resources',t=>{
 let now=0;
 t.mock.method(performance,'now',()=>now);
 const oldPath=globalThis.Path2D;
 globalThis.Path2D=class {};
 t.after(()=>{if(oldPath)globalThis.Path2D=oldPath;else delete globalThis.Path2D;});
 const listeners=new Set(),resources=new Set();
 class Resource{
  constructor(){resources.add(this);}
  dispose(){resources.delete(this);}
 }
 const context=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(target,key)=>target[key]??(()=>{})});
 class Texture extends Resource{getContext(){return context;}update(){}}
 class Vector3{set(){}}
 const mesh=()=>Object.assign(new Resource(),{position:new Vector3(),scaling:{setAll(){}}});
 const B={DynamicTexture:Texture,Texture:{},StandardMaterial:Resource,Color3:{White(){},FromHexString:()=>({})},
  Color4:class {},Vector3,Mesh:{},MeshBuilder:{CreatePlane:mesh,CreateLineSystem:(_,o)=>o.instance||mesh()}};
 const scene={onBeforeRenderObservable:{add(fn){listeners.add(fn);return fn;},remove(fn){listeners.delete(fn);}}};
 const renderer={B,scene,camera:{radius:30,target:{x:12,z:12}}};
 function step(ms){now+=ms;for(const fn of listeners)fn();}
 for(const id of Object.keys(MIRACLES)){
  showSign(renderer,id);
  step(7000);
  assert.equal(renderer.sign.id,id);
  assert.equal(resources.size,4);
  assert.equal(listeners.size,1);
 }
 for(let i=0;i<50;i++)step(120);
 assert.equal(renderer.sign,null);
 assert.equal(resources.size+listeners.size,0);
});
