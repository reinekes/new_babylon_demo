// Runs in the page. Count completed Babylon draws, even when a Worker step spans multiple animation callbacks.
export async function measure(seconds,mode) {
  const view=globalThis.cityPerf, r=view.renderer;
  await r.detailsReady;await r.actors.residentDetailsReady();r.home();
  if (r.mode!=='3d'||!view.paused||view.state.population!==1004||view.state.buildings.length!==520||
      r.quality!=='high'||r.camera.radius!==55||innerWidth!==1440||innerHeight!==773||document.hidden) throw Error('Unexpected starting city or view');
  const next=()=>new Promise(requestAnimationFrame);
  if(mode==='worker'){
    const until=performance.now()+120000;
    while(!view.workerStatus()?.ready){
      if(!view.workerStatus()?.enabled||performance.now()>until)throw Error('Worker startup failed: '+JSON.stringify(view.workerStatus()));
      await next();
    }
  }
  const cityStart=view.state.simTime;
  document.querySelector('[data-speed="4"]').click();document.getElementById('pause').click();
  const deadline=performance.now()+120000;
  while (view.state.simTime-cityStart<12) { if (performance.now()>deadline)throw Error('City did not advance during warm-up');await next(); }
  if(view.speed!==4||view.paused) throw Error('City did not start at 4×');
  const firstPosition=new Map(view.state.citizens.map(c=>[c.id,[c.x,c.y]]));
  const initialStatus=view.workerStatus();
  if(mode==='worker'&&(!initialStatus?.enabled||!initialStatus.applied))throw Error('Worker did not run during warm-up: '+JSON.stringify(initialStatus));
  const gl=r.engine._gl, extension=gl.getExtension('WEBGL_debug_renderer_info');
  const gpu=gl.getParameter(extension?extension.UNMASKED_RENDERER_WEBGL:gl.RENDERER);
  if(r.engine.webGLVersion!==2||/swiftshader|llvmpipe|software renderer/i.test(gpu))throw Error('Hardware WebGL2 required: '+gpu);
  const originalRender=r.scene.render;const intervals=[],simDeltas=[];
  const stages={},restore=[];
  function timeStage(object,name,label){
    const original=object[name],samples=stages[label]=[];
    object[name]=function(...args){
      const start=performance.now();
      try{return original.apply(this,args);}finally{samples.push(performance.now()-start);}
    };
    restore.push(()=>{object[name]=original;});
  }
  timeStage(r.actors,'update','actors');
  timeStage(r.buildings,'sync','buildings');
  timeStage(r.landscape,'update','landscape');
  timeStage(r,'draw','draw');
  let first,previous,firstSim,previousSim,completed,finish;
  const done=new Promise(resolve=>{finish=resolve;});
  let timer;
  r.scene.render=function(...args){
    const start=performance.now();
    const value=originalRender.apply(this,args);
    const now=performance.now(),sim=view.state.simTime;
    (stages.scene??=[]).push(now-start);
    if(previous!==undefined){
      intervals.push(now-previous);simDeltas.push(sim-previousSim);
    }else{first=now;firstSim=sim;}
    previous=now;previousSim=sim;
    if(now-first>=1000*seconds&&!completed){completed=true;finish();}
    return value;
  };
  try {await Promise.race([done,new Promise((_,no)=>{timer=setTimeout(()=>no(Error('No completed minute of draws')),1000*(seconds+90));})]);}
  finally {clearTimeout(timer);r.scene.render=originalRender;for(const undo of restore)undo();}
  const elapsed=(previous-first)/1000, simulated=previousSim-firstSim, sorted=[...intervals].sort((a,b)=>a-b);
  const moved=view.state.citizens.filter(c=>{const p=firstPosition.get(c.id);return p&&(c.x!==p[0]||c.y!==p[1]);}).length;
  const status=view.workerStatus();
  const results={mode,gpu,webgl:r.engine.webGLVersion,quality:r.quality,viewport:[innerWidth,innerHeight],radius:r.camera.radius,
    population:view.state.population,buildings:view.state.buildings.length,frames:intervals.length,intervals,simDeltas,
    fps:intervals.length/elapsed,seconds:elapsed,p50Ms:sorted[Math.ceil(sorted.length*.5)-1],p95Ms:sorted[Math.ceil(sorted.length*.95)-1],
    simulated,startSim:firstSim,endSim:previousSim,baseClockRate:view.baseClockRate,actualSpeed:simulated/elapsed/view.baseClockRate,
    framesWithAdvancedCity:simDeltas.filter(v=>v>0).length,citizensMoved:moved,workerAtStart:initialStatus,worker:status,
    stageMeanMs:Object.fromEntries(Object.entries(stages).map(([name,samples])=>[name,samples.reduce((sum,n)=>sum+n,0)/samples.length])),
    assetErrors:r.detailQueue.errors};
  if(mode==='worker'&&(!status?.enabled||status.fallbacks||status.applied<=initialStatus.applied))throw Error('Worker did not complete the run: '+JSON.stringify(status));
  if(view.speed!==4||view.paused||document.hidden||r.detailQueue.errors.length||view.state.event||!moved||simulated<=0)throw Error('Invalid run: '+JSON.stringify({...results,intervals:undefined,simDeltas:undefined}));
  document.getElementById('pause').click();return results;
}
