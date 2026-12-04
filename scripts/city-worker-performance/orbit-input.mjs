import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {openChrome, seedCity, serveGame} from './host.mjs';

const [directory, mode='worker'] = process.argv.slice(2);
if (!directory || !['main','worker'].includes(mode)) throw Error('Usage: node scripts/city-worker-performance/orbit-input.mjs OUTPUT_DIRECTORY [main|worker]');
const fixture = process.env.NB_CITY_FIXTURE || '/roadmap/evidence/2026-12-04/performance/camera-orbit/year165-pop500.json';
const source = JSON.parse(await fs.readFile(path.join(process.cwd(), fixture), 'utf8'));
await fs.mkdir(directory, {recursive:true});

// Inspect the normal app and IndexedDB. All input goes through Chrome's input dispatch.
const observe = `globalThis.orbitQA={
 renderer,get state(){return state},get paused(){return paused},get speed(){return speed},
 get loaded(){return loaded},get selected(){return inspectedPerson},
 get worker(){return citySimulation.status},read:()=>saveLibrary.readAutosave()
};`;
const server = await serveGame({appendToApp:observe, overlay:process.env.NB_GAME_MODULES});
try {
 const browser = await openChrome();
 try { await exercise(browser); } finally { await browser.close(); }
} finally { server.close(); }

async function exercise({send, evaluate, waitFor, errors}) {
 const observer='globalThis.orbitQA';
 const untilFrame=()=>evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))');
 const angle=()=>evaluate('({alpha:orbitQA.renderer.camera.alpha,beta:orbitQA.renderer.camera.beta,radius:orbitQA.renderer.camera.radius})');
 async function input(type, point, button, buttons) {
  await send('Input.dispatchMouseEvent',{type, x:point.x, y:point.y, button, buttons, clickCount:1, pointerType:'mouse'});
 }
 async function clickAt(p) {
  await input('mouseMoved',p,'none',0);
  await input('mousePressed',p,'left',1);
  await input('mouseReleased',p,'left',0);
 }
 async function clickControl(selector) {
  const point=await evaluate(`(()=>{
   const el=[...document.querySelectorAll(${JSON.stringify(selector)})].find(e=>{
    const b=e.getBoundingClientRect();
    return !e.disabled&&b.width&&b.height&&e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
   });
   if(!el)throw Error('Control obscured: '+${JSON.stringify(selector)});
   const b=el.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2};
  })()`);
  await clickAt(point);
 }
 async function drag(dx,dy) {
  const p=await evaluate(`(()=>{
   const c=orbitQA.renderer.canvas,b=c.getBoundingClientRect();
   for(const [x,y] of [[.5,.48],[.42,.53],[.58,.45]]){
    const start={x:Math.round(b.x+b.width*x),y:Math.round(b.y+b.height*y)};
    if(document.elementFromPoint(start.x,start.y)===c&&document.elementFromPoint(start.x+${dx},start.y+${dy})===c)return start;
   }throw Error('No clear route for middle drag');
  })()`);
  const before=await angle();
  await input('mouseMoved',p,'none',0);await input('mousePressed',p,'middle',4);
  for(let i=1;i<=5;i++)await input('mouseMoved',{x:p.x+Math.round(dx*i/5),y:p.y+Math.round(dy*i/5)},'none',4);
  await input('mouseReleased',{x:p.x+dx,y:p.y+dy},'middle',0);
  await untilFrame();
  const after=await angle();
  const error=after.alpha-before.alpha+dx*.006;
  assert.ok(Math.abs(Math.atan2(Math.sin(error),Math.cos(error)))<.015, 'Unexpected orbit '+JSON.stringify({dx,dy,before,after}));
  assert.equal(after.radius,before.radius);
  return {dx,dy,before,after};
 }
 await seedCity({send,evaluate,waitFor},server.origin,fixture);
 await send('Page.navigate',{url:server.origin+'/'+(mode==='worker'?'?simulation=worker':'')});
 await waitFor(`${observer}?.loaded && orbitQA.renderer.layersReady && orbitQA.renderer.mode==='3d'`);
 assert.deepEqual(await evaluate('[orbitQA.state.citizens.length,orbitQA.state.buildings.length,orbitQA.paused]'),
   [source.citizens.length,source.buildings.length,true]);
 await evaluate('(async()=>{const r=orbitQA.renderer;await r.detailsReady;await r.actors.residentDetailsReady();await r.scene.whenReadyAsync();})()');
 if(mode==='worker')await waitFor('orbitQA.worker?.ready && orbitQA.worker.enabled',150);
 await clickControl('[data-speed="4"]');await clickControl('#pause');
 await waitFor(`!orbitQA.paused && orbitQA.speed===4 && orbitQA.state.simTime>${source.simTime}`);
 const playing=await drag(90,14);
 await clickControl('#pause');await waitFor('orbitQA.paused');
 // The pause button writes the current autosave asynchronously. Wait for that
 // write to finish, then compare both stored bytes and the complete live state.
 await waitFor('(async()=>{const raw=await orbitQA.read();return !!raw && JSON.parse(raw).simTime===orbitQA.state.simTime;})()');
 const before=await evaluate('('+fingerprints.toString()+')()');
 const pausedTurns=[];
 for(const [x,y] of [[200,30],[-325,-38],[235,15]])pausedTurns.push(await drag(x,y));
 const after=await evaluate('('+fingerprints.toString()+')()');
 assert.deepEqual(after,before,'Rotating the paused city changed the game state or IndexedDB autosave');
 const target=await evaluate('('+residentPoint.toString()+')()');
 await clickAt(target);
 await waitFor(`orbitQA.selected===${target.id} && document.querySelector('[data-map-card="resident"]')?.dataset.residentId==='${target.id}' && !document.getElementById('tile-detail').hidden`,20);
 const result=await evaluate('({id:orbitQA.selected,cardId:document.querySelector(\'[data-map-card="resident"]\').dataset.residentId,paused:orbitQA.paused,time:orbitQA.state.simTime,worker:orbitQA.worker})');
 assert.equal(result.time,after.simTime);
 if(mode==='worker')assert.ok(result.worker.enabled&&result.worker.applied>0&&!result.worker.fallbacks,'Expected a working separate simulation thread');
 assert.deepEqual(errors,[]);
 const label='mouse-orbit-'+source.citizens.length+'-'+mode;
 const screenshot=await send('Page.captureScreenshot',{format:'webp',quality:78,fromSurface:true});
 await fs.writeFile(path.join(directory,label+'.webp'),Buffer.from(screenshot.data,'base64'));
 await fs.writeFile(path.join(directory,label+'.json'),JSON.stringify({
  fixture,mode,startingPopulation:source.citizens.length,startingBuildings:source.buildings.length,
  speed:4,playing,pausedTurns,before,after,target,result
 },null,2)+'\n');
 console.log(label,'verified',pausedTurns.length,'paused drags, selected resident',result.id);
}

async function fingerprints(){
 const hash=async raw=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw))),n=>n.toString(16).padStart(2,'0')).join('');
 const stored=await orbitQA.read(),live=JSON.stringify(orbitQA.state);
 return {simTime:orbitQA.state.simTime,paused:orbitQA.paused,liveSha256:await hash(live),autosaveSha256:await hash(stored)};
}
function residentPoint(){
 const r=orbitQA.renderer,B=r.B,scene=r.scene,canvas=r.canvas,rect=canvas.getBoundingClientRect();
 const w=r.engine.getRenderWidth(),h=r.engine.getRenderHeight(),vp=r.camera.viewport.toGlobal(w,h);
 const matrix=B.Matrix.Identity(),points=[];
 for(const {id} of orbitQA.state.citizens){
  const root=r.actors.rootFor({citizenId:id});
  if(root?.metadata?.distantResident!=='robe'||!root.isEnabled())continue;
  const pos=root.getAbsolutePosition();
  const center=new B.Vector3(pos.x,pos.y+.84*root.scaling.y,pos.z);
  const q=B.Vector3.Project(center,matrix,scene.getTransformMatrix(),vp);
  if(q.z<=0||q.z>=1||q.x<3||q.x>=w-3||q.y<3||q.y>=h-3)continue;
  const x=rect.x+q.x*rect.width/w,y=rect.y+q.y*rect.height/h;
  if(document.elementFromPoint(x,y)===canvas)points.push({x,y,id,distance:Math.hypot(q.x/w-.5,q.y/h-.5)});
 }
 points.sort((a,b)=>a.distance-b.distance);
 for(const {x,y,id} of points){
  // Read the front-most pickable geometry independently of the game's click
  // handler. A building or another resident in front must not be a target.
  const ray=scene.createPickingRay(x-rect.x,y-rect.y,matrix,r.camera);
  const hit=scene.pickWithRay(ray,m=>m.isPickable&&m.isEnabled()&&m.isVisible&&m.visibility>0);
  let picked=hit?.pickedMesh;
  const slot=picked?.metadata?.thinResidentIds?.[hit.thinInstanceIndex];
  while(picked&&picked.metadata?.citizenId===undefined)picked=picked.parent;
  const actual=slot??picked?.metadata?.citizenId;
  if(actual===id && r.pick(x,y,true,false)?.citizenId===id)return {x,y,id};
 }
 throw Error('No unobstructed resident torso found at this angle');
}
