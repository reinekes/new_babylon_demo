// Runs in the page. Count completed Babylon draws, even when a Worker step spans multiple animation callbacks.
export async function measure(seconds,mode,{population,buildings,orbit}) {
  const view=globalThis.cityPerf, r=view.renderer;
  await r.detailsReady;await r.actors.residentDetailsReady();r.home();
  if (r.mode!=='3d'||!view.paused||view.state.population!==population||view.state.buildings.length!==buildings||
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
  if(mode==='main'&&initialStatus?.enabled)throw Error('Explicit main-thread benchmark started a Worker');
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
  const movingSamples=[],scopeCounts=[];
  const motion=r.actors.motionStats,beginMoving=motion?{...motion}:null;
  if(motion){
    const original=r.actors.interpolate;
    r.actors.interpolate=function(...args){
      const changed=original.apply(this,args);
      if(changed){movingSamples.push(motion.lastVisible);scopeCounts.push(motion.eligible);}
      return changed;
    };
    restore.push(()=>{r.actors.interpolate=original;});
  }
  const startAngle=r.camera.alpha,orbitStarted=performance.now();
  let endAngle=startAngle,angleChanges=0;
  if(orbit){
    for(const method of ['draw','drawOrbitFrame']){
     const original=r[method];if(!original)continue;
     r[method]=function(...args){
      const angle=startAngle+2*Math.PI*Math.min(1,(performance.now()-orbitStarted)/(seconds*1000));
      if(angle!==endAngle)angleChanges++;
      r.orbitBy(angle-endAngle);endAngle=angle;
      return original.apply(this,args);
    };
     restore.push(()=>{r[method]=original;});
    }
  }
  timeStage(r,'draw','draw');
  let first,previous,firstSim,previousSim,completed,finish;
  let previousAngle,changedDraws=0,maxAngleJump=0;
  const done=new Promise(resolve=>{finish=resolve;});
  let timer;
  r.scene.render=function(...args){
    const start=performance.now();
    const value=originalRender.apply(this,args);
    const now=performance.now(),sim=view.state.simTime;
    (stages.scene??=[]).push(now-start);
    if(previous!==undefined){
      intervals.push(now-previous);simDeltas.push(sim-previousSim);
      const change=Math.abs(r.camera.alpha-previousAngle);
      if(change>1e-8)changedDraws++;
      maxAngleJump=Math.max(maxAngleJump,change);

    }else{first=now;firstSim=sim;}
    previous=now;previousSim=sim;previousAngle=r.camera.alpha;
    if(now-first>=1000*seconds&&!completed){completed=true;finish();}
    return value;
  };
  try {await Promise.race([done,new Promise((_,no)=>{timer=setTimeout(()=>no(Error('No completed minute of draws')),1000*(seconds+90));})]);}
  finally {clearTimeout(timer);r.scene.render=originalRender;for(const undo of restore.reverse())undo();}
  const elapsed=(previous-first)/1000, simulated=previousSim-firstSim, sorted=[...intervals].sort((a,b)=>a-b);
  const moved=view.state.citizens.filter(c=>{const p=firstPosition.get(c.id);return p&&(c.x!==p[0]||c.y!==p[1]);}).length;
  const status=view.workerStatus();
  const results={mode,gpu,webgl:r.engine.webGLVersion,quality:r.quality,viewport:[innerWidth,innerHeight],radius:r.camera.radius,
    startPopulation:population,startBuildings:buildings,cameraMotion:orbit?{degrees:(r.camera.alpha-startAngle)*180/Math.PI,changedFrames:angleChanges,changedDraws,maxDegreesPerDraw:maxAngleJump*180/Math.PI}:null,
    population:view.state.population,buildings:view.state.buildings.length,frames:intervals.length,intervals,simDeltas,
    fps:intervals.length/elapsed,seconds:elapsed,p50Ms:sorted[Math.ceil(sorted.length*.5)-1],p95Ms:sorted[Math.ceil(sorted.length*.95)-1],
    simulated,startSim:firstSim,endSim:previousSim,baseClockRate:view.baseClockRate,actualSpeed:simulated/elapsed/view.baseClockRate,
    framesWithAdvancedCity:simDeltas.filter(v=>v>0).length,citizensMoved:moved,workerAtStart:initialStatus,worker:status,
    stageMeanMs:Object.fromEntries(Object.entries(stages).map(([name,samples])=>[name,samples.reduce((sum,n)=>sum+n,0)/samples.length])),
    assetErrors:r.detailQueue.errors.map(error=>String(error?.stack||error))};
  if(motion){
    const summarize=v=>{if(!v.length)return null;const xs=[...v].sort((a,b)=>a-b);return {min:xs[0],median:xs[Math.floor(xs.length/2)],max:xs.at(-1)};};
    results.motion={frames:motion.motionFrames-beginMoving.motionFrames,figureMoves:motion.visibleMoves-beginMoving.visibleMoves,visiblePerFrame:summarize(movingSamples),eligiblePerFrame:summarize(scopeCounts)};
  }
  if(mode==='worker'&&(!status?.enabled||status.fallbacks||status.applied<=initialStatus.applied))throw Error('Worker did not complete the run: '+JSON.stringify(status));
  if(view.speed!==4||view.paused||document.hidden||r.detailQueue.errors.length||view.state.event||!moved||simulated<=0)throw Error('Invalid run: '+JSON.stringify({...results,intervals:undefined,simDeltas:undefined}));
  if(orbit&&(changedDraws<intervals.length*.95||Math.abs(r.camera.alpha-startAngle-2*Math.PI)>.02))throw Error('Camera did not complete the orbit: '+JSON.stringify(results.cameraMotion));
  document.getElementById('pause').click();return results;
}
