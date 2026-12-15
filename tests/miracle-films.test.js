import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {MIRACLES} from '../definitions.js';
import {films,createMiracleCinema,filmSeconds} from '../miracle-films.js';

test('every miracle has a palette and its own English title',()=>{
 assert.deepEqual(Object.keys(films).sort(),Object.keys(MIRACLES).sort());
 assert.equal(new Set(Object.values(films).map(row=>row[3])).size,Object.keys(MIRACLES).length);
});

test('preview, replacement, escape, automatic close and motion preference',t=>{
 const {window}=new JSDOM('<body></body>'),doc=window.document;
 t.after(()=>window.close());
 const frames=new Map();let serial=0,reduced=false;
 for(const [name,value] of Object.entries({
  matchMedia:()=>({matches:reduced}),
  requestAnimationFrame:cb=>{frames.set(++serial,cb);return serial;},
  cancelAnimationFrame:id=>frames.delete(id),
  Path2D:class{constructor(path){assert.doesNotMatch(path,/undefined|NaN|Infinity/);}}
 })){
  const old=Object.getOwnPropertyDescriptor(globalThis,name);
  Object.defineProperty(globalThis,name,{value,configurable:true});
  t.after(()=>{if(old)Object.defineProperty(globalThis,name,old);else delete globalThis[name];});
 }
 window.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
 window.HTMLDialogElement.prototype.close=function(){this.open=false;};
 window.HTMLCanvasElement.prototype.getContext=function(){
  const gradient=()=>({addColorStop(){}});
  return new Proxy({canvas:this,createImageData:()=>({data:[]}),createLinearGradient:gradient,createRadialGradient:gradient},
   {get:(target,key)=>target[key]??(()=>{})});
 };
 const cinema=createMiracleCinema(doc,(ru,en)=>en,()=>false),panel=doc.querySelector('dialog');
 const next=ms=>{const [key,cb]=frames.entries().next().value;frames.delete(key);cb(performance.now()+ms);};
 for(const [id,m] of Object.entries(MIRACLES)){
  cinema.play(id,m.name);
  assert.equal(panel.dataset.film,id);
  assert.equal(panel.getAttribute('aria-label'),films[id][3]);
  for(const time of [800,2600,4100])next(time);
  assert.ok(cinema.active);assert.equal(frames.size,1);
 }
 next(filmSeconds*1000+1);assert.ok(!cinema.active);
 reduced=true;cinema.play('rain','Дождь');assert.ok(!cinema.active);
 cinema.play('rain','Дождь',true);assert.ok(cinema.active);
 panel.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape'}));
 assert.ok(!cinema.active);assert.equal(frames.size,0);
 cinema.play('stars','Звёзды',true);panel.querySelector('button').click();
 assert.ok(!cinema.active);assert.equal(frames.size,0);
});
