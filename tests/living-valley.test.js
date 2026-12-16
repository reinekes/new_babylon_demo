import test from 'node:test';
import assert from 'node:assert/strict';
import {valleySites,valleyAir,paintValley} from '../game3d/living-valley.js';
import {riverPoint} from '../world.js';
import {celestialAt} from '../game3d/sky-horizon.js';

test('banks follow both river orientations, keep bridge clearance and never edit a save',()=>{
 for(const axis of ['x','y']){
  const s={world:{river:{axis}},buildings:[]};
  const p=riverPoint(8,s);
  s.buildings.push({...p,type:'bridge'},{...p,type:'house',construction:{kind:'new'}});
  const before=JSON.stringify(s),sites=valleySites(s,{x:p.x*6,z:p.y*6});
  assert.equal(sites.roofs.length,0);
  assert.ok(sites.pools.length>0);
  for(const a of sites.pools)assert.ok(Math.abs((axis==='x'?a.x:a.z)/6-8)>=1.4);
  assert.equal(JSON.stringify(s),before);
 }
});

test('twilight mist and weather transitions are continuous',()=>{
 const dawn={hour:6.1,warm:.55,night:.28};
 const calm=valleyAir(dawn,{type:'sunny'}),mix=valleyAir(dawn,{previous:'wind',type:'rain',blend:.5});
 assert.equal(calm.mist,1);assert.equal(mix.wind,.5);assert.equal(mix.rain,.5);
 assert.ok(mix.mist<calm.mist);
 assert.equal(valleyAir(celestialAt(0,'night'),{type:'wind'}).dust,0);
});

test('finite near-view geometry stays within two fixed buffers and freezes on pause',()=>{
 const group=n=>Array.from({length:n},(_,key)=>({key,x:0,y:0,z:0}));
 const sites={roofs:group(5),flowers:group(6),pools:group(8)};
 function frame(time,night,type){
  let hash=0;
  function stream(){
   const out={count:0};
   out.tri=out.fan=(a,b,c)=>{
    out.count+=3;
    for(const p of [a,b,c])for(const v of p){
     if(!Number.isFinite(v))throw Error('Non-finite vertex');
     hash=(Math.imul(hash,31)+Math.round(v*1000))|0;
    }
   };
   return out;
  }
  const clock={hour:6.1,night,warm:.55},solid=stream(),air=stream();
  const stats=paintValley(sites,time,clock,valleyAir(clock,{type,start:0}),solid,air,{x:0,z:0});
  assert.ok(solid.count<=7800&&air.count<=3600);
  return {stats,hash};
 }
 for(let i=0;i<32;i++)frame(i*.15,0,'rain');
 assert.deepEqual(frame(2,0,'wind'),frame(2,0,'wind'));
 assert.notEqual(frame(2,0,'wind').hash,frame(2.2,0,'wind').hash);
 assert.equal(frame(1,1,'sunny').stats.birds,0);
 assert.equal(frame(1,0,'rain').stats.butterflies,0);
 assert.equal(frame(1,0,'sunny').stats.butterflies,18);
});

test('the sunset preset keeps the sun visible above the horizon',()=>{
 const dusk=celestialAt(0,'sunset');
 assert.ok(dusk.warm>.8&&dusk.sun.y>0&&dusk.sun.y<.2);
});

test('night lamps use fishing-yard seats and follow rotation',()=>{
 const s={buildings:[{x:6,y:5,type:'fishing',rotation:1}]};
 const {wharves}=valleySites(s,{x:36,z:30});
 assert.equal(wharves.length,1);
 assert.ok(Math.abs(wharves[0].x-36.94)<.001);
 assert.ok(Math.abs(wharves[0].z-30.3)<.001);
 const empty={tri(){},fan(){}},sites={wharves,roofs:[],flowers:[],pools:[]};
 const sample=night=>paintValley(sites,2,{night},{},empty,empty,{});
 assert.equal(sample(1).lamps,1);
 assert.equal(sample(0).lamps,undefined);
});

test('the shipping Babylon build sends lamp positions and clears their energy in daylight',async()=>{
 const {GameRenderer3D}=await import('../game3d/renderer.js');
 const {readFileSync}=await import('node:fs'),vm=await import('node:vm');
 const sandbox={console,setTimeout,clearTimeout,performance,self:{}};
 vm.runInNewContext(readFileSync(new URL('../assets/vendor/babylon-runtime-9.31.0.js',import.meta.url),'utf8'),sandbox);
 const B=sandbox.BABYLON,values={};
 const waterMaterial={setFloat:(name,v)=>values[name]=v,setColor4:(name,v)=>values[name]=v.asArray()};
 const renderer=Object.assign(Object.create(GameRenderer3D.prototype),{
  B,lightMode:'night',scene:{},camera:{radius:20},sun:{},fill:{},buildings:{},lamps:new Map(),
  landscape:{waterMaterial,light(){}},houseLights:{update(){}},
  valleyLife:{update(){},wharves:[{x:106,y:.65,z:81}]}
 });
 renderer.updateLight({simTime:3},false,{type:'sunny'});
 assert.deepEqual([...values.bankLamp0],[106,.65,81,1.35]);
 renderer.lightMode='day';
 renderer.updateLight({simTime:3},false,{type:'sunny'});
 assert.deepEqual([...values.bankLamp0],[0,0,0,0]);
});

test('reduced motion never suspends fish or butterflies in the air',()=>{
 const p={key:0,x:0,y:0,z:0};
 const stream={tri(){},fan(){}};
 const stats=paintValley({flowers:[p],pools:[p],roofs:[p]},0,{night:0},{reduced:true,rain:0},stream,stream,p);
 assert.equal(stats.fish+stats.butterflies+stats.rings,0);
 assert.equal(stats.birds,1);
});
