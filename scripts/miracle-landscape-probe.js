// Injected only by the local WebGL test server. The game never imports this file.
async function verifyLandscape(){
 const {simulationRate}=await import('./calendar.js');
 const checks=[],scene=renderer.scene;
 const preview=[],snapshot=engine.encode(state);
 for(const id of Object.keys(MIRACLES)){
  const button=document.querySelector('[data-miracle="'+id+'"] .film-preview');
  if(!button)continue;
  button.closest('details').open=true;button.click();
  if(!cinema.active)throw Error('Missing film '+id);
  document.querySelector('#miracle-cinema button').click();
  await raf();
  if(renderer.landGift?.id!==id)throw Error('Missing preview '+id);
  preview.push(id);
 }
 renderer.landGift?.dispose();
 if(engine.encode(state)!==snapshot)throw Error('Preview changed save');
 renderer.focusOn(29,26);
 setSpeed(4);paused=false;last=lastUI=lastSave=performance.now();frameClock.reset();
 let frames=0;
 const observer=scene.onAfterRenderObservable.add(()=>frames++);
 const begin=performance.now(),start=metrics(state);
 for(const id of Object.keys(MIRACLES)){
  const at=performance.now(),before=frames,clock=state.simTime;
  startLandscape(renderer,id,{x:29,y:26});
  const effect=renderer.landGift,meshes=[effect.solid.mesh,effect.air.mesh];
  while(effect.air.mat.alpha<.99&&performance.now()-at<12000)await raf();
  const active=meshes.filter(m=>m.isEnabled()&&scene.getActiveMeshes().contains(m));
  if(!active.length)throw Error('Invisible '+id);
  const positions=active.map(m=>m.getVerticesData('position').slice(0,m.subMeshes[0].indexCount*3));
  const testTime=performance.now();
  while(performance.now()-testTime<600)await raf();
  const moved=active.some((m,k)=>{
   const data=m.getVerticesData('position');
   return positions[k].some((v,i)=>v!==data[i]);
  });
  if(!moved)throw Error('No movement '+id);
  while(renderer.landGift&&performance.now()-at<35000){
   await raf();
   if(speed!==4||paused||gl.isContextLost())throw Error('Interrupted '+id);
  }
  if(!meshes.every(m=>m.isDisposed())||state.simTime<=clock)throw Error('Incomplete '+id);
  checks.push({id,location:effect.at,moved,frames:frames-before,ms:performance.now()-at});
 }
 scene.onAfterRenderObservable.remove(observer);
 const seconds=(performance.now()-begin)/1000,end=metrics(state);
 const leaks=[...scene.meshes,...scene.materials,...scene.lights].filter(o=>o.name?.startsWith('miracle-landscape-')||o.name==='miracle-local');
 if(leaks.length)throw Error('Unreleased geometry or lights');
 const saved=engine.encode(state);
 const result={start,end,checks,preview,previewSaveEqual:true,seconds,frames,speed,fps:frames/seconds,
  effectiveSpeed:(end.time-start.time)/seconds/simulationRate(1),webgl:gl.getParameter(gl.VERSION),
  contextLost:gl.isContextLost(),status:citySimulation.status,reload:engine.encode(engine.decode(saved))===saved,leaks:leaks.length};
 paused=true;
 await send(result);
}
