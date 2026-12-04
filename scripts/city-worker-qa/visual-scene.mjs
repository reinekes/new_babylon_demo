export async function compareFrames(makeDepthReader){
  const game=globalThis.visualGame,r=game.renderer,B=r.B;
  await r.detailsReady;await r.actors.residentDetailsReady();r.home();
  if(!game.paused||game.state.population!==1004||game.state.buildings.length!==520||r.mode!=='3d'||r.quality!=='high'||r.camera.radius!==55)throw Error('Unexpected game or camera');
  const scene=r.scene,gl=r.engine._gl,width=gl.drawingBufferWidth,height=gl.drawingBufferHeight;
  const gpuInfo=gl.getExtension('WEBGL_debug_renderer_info'),gpu=gl.getParameter(gpuInfo?gpuInfo.UNMASKED_RENDERER_WEBGL:gl.RENDERER);
  if(r.engine.webGLVersion!==2||/swiftshader|llvmpipe|software renderer/i.test(gpu))throw Error('Hardware WebGL2 required');
  const blockedAssets=performance.getEntriesByType('resource').filter(e=>e.responseStatus>=400&&/\.glb|\.js(?:\?|$)/.test(e.name)).map(e=>e.name);
  // A loaded GLB may still be compiling its first WebGL effects. Wait until
  // Babylon reports readiness and give queued texture uploads real animation frames.
  await scene.whenReadyAsync();
  for(let i=0;i<8;i++)await new Promise(requestAnimationFrame);
  const map=r.shadow.getShadowMap(),{width:shadowWidth,height:shadowHeight}=map.getSize();
  let unfiltered;
  const originalRender=scene.render;
  try{
    scene.render=function(...args){unfiltered=map.renderList.slice();return originalRender.apply(this,args);};
    r.draw(game.state,null,performance.now(),{paused:true,speed:1});
  }finally{scene.render=originalRender;}
  if(!unfiltered?.length||!r.refreshShadow||!scene.shadowsEnabled)throw Error('No explicit city shadow pass');
  const readDepth=makeDepthReader(gl,map),shadowPasses={total:0};
  const observer=map.onAfterUnbindObservable.add(()=>shadowPasses.total++);
  const cameraMatrix=()=>Array.from(r.camera.getTransformationMatrix?.().asArray()||scene.getTransformMatrix().asArray());
  const gameTime=game.state.simTime,light=r.sun.direction.asArray(),view=cameraMatrix();
  const uiTime=performance.now(),frames=[],probes=[];
  function pick(p){return r.pick(p.x,p.y,true,false)?.citizenId??null;}
  function findPickPoints(){
    const candidates=scene.getActiveMeshCandidates().data.filter(m=>m.metadata?.distantResident==='robe');
    const vp=r.camera.viewport.toGlobal(width,height),rect=r.canvas.getBoundingClientRect();
    for(let i=0;i<candidates.length&&probes.length<5;i++){
      const actor=candidates[i];
      const p=actor.getAbsolutePosition().clone();p.y+=.87*actor.scaling.y;
      const uv=B.Vector3.Project(p,B.Matrix.Identity(),scene.getTransformMatrix(),vp);
      if(uv.z<=0||uv.z>=1||uv.x<4||uv.x>=width-4||uv.y<4||uv.y>=height-4)continue;
      const point={x:rect.left+rect.width*uv.x/width,y:rect.top+rect.height*uv.y/height};
      const id=pick(point);if(id!==actor.metadata.citizenId||probes.some(p=>p.id===id))continue;
      probes.push({...point,id});
    }
  }
  function capture(candidate,keep){
    globalThis.visualCandidate=candidate;
    r.refreshShadow=true;map.refreshRate=1;map.resetRefreshCounter();map.renderList=unfiltered.slice();
    const previous=shadowPasses.total;
    // The game clock and all simulation transforms are fixed for the three draws.
    // Avoid re-running animation sampling while repeating the actual render passes.
    originalRender.call(scene,false,true);
    if(!keep)return;
    const pass=shadowPasses.total-previous;
    const color=new Uint8Array(width*height*4);
    gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,color);
    if(gl.getError()!==gl.NO_ERROR)throw Error('Could not read the city framebuffer');
    const depth=readDepth();
    if(!probes.length)findPickPoints();
    frames.push({candidate,pass,color,depth,pickIds:probes.map(pick),active:globalThis.visualActiveCount,
      casters:map.renderList.length,residentCasters:map.renderList.filter(m=>m.metadata?.distantResident==='robe').length});
  }
  // The barley wind material reads performance.now() at every bind, including
  // on pause. All passes must sample that same instant. Restore the normal clock
  // before yielding the main thread back to the app.
  const priorClock=Object.getOwnPropertyDescriptor(performance,'now');
  Object.defineProperty(performance,'now',{configurable:true,value:()=>uiTime});
  try{
    for(let i=0;i<2;i++){capture(false,false);gl.finish();}
    capture(false,true);capture(true,true);capture(false,true);
  }finally{
    if(priorClock)Object.defineProperty(performance,'now',priorClock);else delete performance.now;
    map.onAfterUnbindObservable.remove(observer);globalThis.visualCandidate=false;
  }
  function compare(a,b){
    const av=new Uint32Array(a.buffer,a.byteOffset,a.byteLength/4),bv=new Uint32Array(b.buffer,b.byteOffset,b.byteLength/4);
    let differing=0;for(let i=0;i<av.length;i++)if(av[i]!==bv[i])differing++;
    return differing;
  }
  const sample=(a)=>{
    const words=new Uint32Array(a.buffer,a.byteOffset,a.byteLength/4),unique=new Set();
    for(let i=0;i<words.length&&unique.size<64;i+=17)unique.add(words[i]);
    return unique.size;
  };
  const mask=field=>({baselineVsCandidate:compare(frames[0][field],frames[1][field]),
    candidateVsBaselineRepeat:compare(frames[1][field],frames[2][field]),controlDrift:compare(frames[0][field],frames[2][field]),
    sampleDistinctAtLeast:sample(frames[0][field])});
  const color=mask('color'),shadow=mask('depth'),picks={points:probes,results:frames.map(f=>f.pickIds)};
  const deltaCounts=[0,0,0,0,0],byTile=new Map();
  for(let i=0;i<frames[0].color.length;i+=4){
    const d=Math.max(...[0,1,2,3].map(k=>Math.abs(frames[0].color[i+k]-frames[2].color[i+k])));
    deltaCounts[d===0?0:d===1?1:d<=8?2:d<=32?3:4]++;
    if(d){
      const x=(i/4)%width,y=height-1-Math.floor(i/4/width),key=Math.floor(x/100)+','+Math.floor(y/100);
      byTile.set(key,(byTile.get(key)||0)+1);
    }
  }
  color.controlDriftBuckets=deltaCounts;color.largestDriftTiles=[...byTile].sort((a,b)=>b[1]-a[1]).slice(0,12);
  const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(v=>v.toString(16).padStart(2,'0')).join('');
  const records=await Promise.all(frames.map(async({color,depth,...meta})=>({...meta,colourHash:await digest(color),shadowHash:await digest(depth)})));
  const checks={
    assets:!blockedAssets.length,threeFreshShadowPasses:records.every(r=>r.pass===1),
    sameColor:color.baselineVsCandidate===0&&color.candidateVsBaselineRepeat===0&&color.sampleDistinctAtLeast>=16,
    sameShadow:shadow.baselineVsCandidate===0&&shadow.candidateVsBaselineRepeat===0&&shadow.sampleDistinctAtLeast>=16,
    sameSelection:probes.length>=3&&frames.every(f=>f.pickIds.every((id,i)=>id===probes[i].id)),
    stableCameraAndSun:JSON.stringify(view)===JSON.stringify(cameraMatrix())&&JSON.stringify(light)===JSON.stringify(r.sun.direction.asArray()),
    imageCandidatesMatch:records.every(f=>f.active===records[0].active),
    shadowFilterExercised:records[1].residentCasters<records[0].residentCasters&&records[0].residentCasters===records[2].residentCasters,
    cityPaused:game.state.simTime===gameTime
  };
  // Serialize the captured, verified framebuffer explicitly; subsequent rAFs may change the live canvas.
  const previewCanvas=document.createElement('canvas');previewCanvas.width=width;previewCanvas.height=height;
  const context=previewCanvas.getContext('2d'),image=context.createImageData(width,height),row=width*4;
  for(let y=0;y<height;y++)image.data.set(frames[1].color.subarray((height-1-y)*row,(height-y)*row),y*row);
  context.putImageData(image,0,0);
  return {gpu,width,height,shadowWidth,shadowHeight,gameTime,light,quality:r.quality,cameraRadius:r.camera.radius,
    unfiltered:unfiltered.length,records,color,shadow,picks,checks,blockedAssets,startedMs:uiTime,preview:previewCanvas.toDataURL('image/webp',.86).split(',')[1]};
}
