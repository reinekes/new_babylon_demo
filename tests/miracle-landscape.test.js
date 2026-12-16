import test from 'node:test';
import assert from 'node:assert/strict';
import {MIRACLES} from '../definitions.js';
import {paintLand,sites,miracleSite,startLandscape} from '../game3d/miracle-landscape.js';
import {riverLocal} from '../world.js';
import {riverProfileCenter} from '../district3d/river-profile.js';

test('fields and the actual river guide the camera on either river axis',()=>{
 for(const axis of ['x','y']){
  const s={world:{river:{axis}},buildings:[{x:6,y:9,type:'field'},{x:8,y:4,type:'fishing'}]};
  const point={x:7,y:8};
  assert.deepEqual(miracleSite(s,'fertility',point),{x:6,y:9});
  for(const id of ['richCatch','stars','relicAwakening']){
   const p=miracleSite(s,id,point),r=riverLocal(p.x,p.y,s);
   assert.equal(r.across,riverProfileCenter(r.along,s));
  }
 }
});

test('each miracle animates distinct finite world geometry inside its draw budget',()=>{
 assert.deepEqual(Object.keys(sites).sort(),Object.keys(MIRACLES).sort());
 const unique=new Set();
 for(const id in sites){
  const city={id,ground:()=>0,actors:[],groundPoints:[[1,1,0],[4,2,0]],plots:Array.from({length:7},(_,i)=>[i,0,Array(272).fill(0)])};
  const samples=[];
  for(const t of [.18,.43,.78]){
   let hash=0;
   const batch=()=>{
    const b={n:0,tri(a,c,d){
     b.n+=3;
     for(const p of [a,c,d])for(const v of p){
      if(!Number.isFinite(v))throw Error(id);
      hash=(Math.imul(hash,31)+Math.round(v*1000))|0;
     }
    }};
    return b;
   };
   const solid=batch(),air=batch();
   paintLand(city,t,solid,air);
   assert.ok(solid.n<=57000&&air.n<=18000&&solid.n+air.n>0,id);
   samples.push(hash);
  }
  assert.ok(new Set(samples).size>1,id);
  unique.add(samples.join(','));
 }
 assert.equal(unique.size,17);
});

test('canvas fallback and non-miracle actions leave the renderer alone',()=>{
 assert.doesNotThrow(()=>startLandscape({},'rain'));
 assert.doesNotThrow(()=>startLandscape({scene:{}},'festival'));
});

test('a placable scene avoids the whole footprint of a nearby market',()=>{
 const s={buildings:[{x:3,y:4,type:'granary'},{x:2,y:5,type:'market',footprint:2}]};
 const p=miracleSite(s,'cat',{x:3,y:5});
 assert.ok(p.x<2||p.x>3||p.y<5||p.y>6);
});

test('fish leave the river and return to it, keeping their bodies within the channel',()=>{
 const heights=[];
 for(let i=0;i<80;i++){
  const points=[];
  paintLand({id:'richCatch'},i/80,{tri(a,b,c){if(points.length<96)points.push(a,b,c);}},{tri(){}});
  assert.ok(points.every(p=>Math.abs(p[0])<6));
  heights.push(Math.max(...points.map(p=>p[1])));
 }
 assert.ok(Math.max(...heights)>1.5&&Math.min(...heights)<.4);
});

test('growth follows the selected plots and does not spill onto neighbouring streets',()=>{
 const points=[];
 const site={id:'fertility',plots:[[0,0,Array(272).fill(.05)]]};
 for(const t of [.01,.54]){
  const h=[];
  paintLand(site,t,{tri(a,b,c){for(const [x,y,z] of [a,b,c]){
   assert.ok(Math.abs(x)<3&&Math.abs(z)<3);
   h.push(y);
  }}},{tri(){}});
  points.push(Math.max(0,...h));
 }
 assert.ok(points[1]>points[0]+.6);
});
