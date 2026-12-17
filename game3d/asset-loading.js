import {MODEL_VERSIONS} from './model-versions.js';
// Optional detail loading never owns or advances the simulation.
export function createBackgroundQueue(limit=2,{onError=()=>{}}={}){
 const waiting=[],errors=[],listeners=[];let active=0,disposed=false,scheduled=false;
 const settle=()=>{if(!active&&!waiting.length)for(const resolve of listeners.splice(0))resolve();};
 function pump(){scheduled=false;if(disposed){settle();return;}while(active<limit&&waiting.length){const job=waiting.shift();active++;Promise.resolve().then(job.load).then(value=>{if(disposed)value?.dispose?.();else job.replace(value);}).catch(error=>{errors.push(error);onError(error);}).finally(()=>{active--;pump();settle();});}settle();}
 return {errors,add(load,replace){if(disposed)return;waiting.push({load,replace});if(!scheduled){scheduled=true;setTimeout(pump,0);}},idle(){return !active&&!waiting.length?Promise.resolve():new Promise(r=>listeners.push(r));},dispose(){disposed=true;waiting.length=0;settle();}};
}
export function createLazyFeature(load,{required=()=>true,onError=()=>{}}={}){
 let feature=null,promise=null,disposed=false,lastUpdate=null,shows=[];
 function start(){if(promise||disposed)return;promise=Promise.resolve().then(load).then(value=>{if(disposed){value?.dispose?.();return;}feature=value;if(lastUpdate)feature.update?.(...lastUpdate);for(const args of shows)feature.show?.(...args);shows=[];}).catch(onError);}
 return {get meshes(){return feature?.meshes||[];},get ready(){return promise;},update(...args){lastUpdate=args;if(feature)feature.update?.(...args);else if(required(...args))start();},show(...args){if(feature)return feature.show?.(...args);shows.push(args);start();},clear(){shows=[];feature?.clear?.();},setQuality(...args){feature?.setQuality?.(...args);},light(...args){feature?.light?.(...args);},dispose(){disposed=true;shows=[];feature?.dispose?.();feature=null;}};
}
const modelQueues=new WeakMap();
function modelQueue(scene){
 let q=modelQueues.get(scene);
 if(!q){
  q={pending:[],running:new Set(),ready:new Set(),loaded:0,failed:[],slow:[],total:0};
  modelQueues.set(scene,q);
 }
 return q;
}
// Share one frame between cheap container deliveries. Rig batches and
// terrain phases own a whole frame, including their promise continuations.
export function bindDetailFrames(scene,{
 frame=run=>requestAnimationFrame(()=>{
  const start=performance.now();
  setTimeout(()=>run(performance.now()-start),0);
 }),
 task=run=>setTimeout(run,0),now=()=>performance.now()
}={}){
 const q=modelQueue(scene),phases=[],models=[];
 let scheduled=false,closed=false,heavyCount=0,yielded=false;
 function schedule(){
  if(scheduled||closed||!(phases.length||models.length))return;
  scheduled=true;
  frame((drawMs=0)=>{
   if(closed)return;
   // A shadow refresh or actor handoff can already fill this frame.
   // Defer at most once so a slow device still completes the queue.
   if(drawMs>48&&!yielded){
    yielded=true;
    scheduled=false;
    schedule();
    return;
   }
   yielded=false;
   if(phases.length&&(heavyCount<3||!models.length)){
    heavyCount++;
    phases.shift()();
    scheduled=false;
    schedule();
    return;
   }
   heavyCount=0;
   const deadline=now()+8;
   let remaining=3;
   function deliver(){
    if(closed)return;
    models.shift()();
    // Check the budget after consumers have run their promise continuations.
    task(()=>{
     if(models.length&&--remaining&&now()<deadline)deliver();
     else{scheduled=false;schedule();}
    });
   }
   deliver();
  });
 }
 function wait(heavy=true){
  if(closed)return Promise.resolve();
  return new Promise(resolve=>{(heavy?phases:models).push(resolve);schedule();});
 }
 q.wait=wait;
 scene.onDisposeObservable?.addOnce(()=>{
  closed=true;
  for(const resolve of [...phases,...models])resolve();
  phases.length=models.length=0;
 });
 return wait;
}
export function detailFrameFor(scene){return modelQueues.get(scene)?.wait;}
// Count actual container requests, including on-demand layers and retries.
// Files requested twice can have separate Babylon containers and decode costs.
export function modelProgress(scene){
 const q=modelQueue(scene),now=performance.now();
 return {total:q.total,loaded:q.loaded,failed:q.failed.slice(),queued:q.pending.length+q.ready.size,
  percent:q.total?Math.floor(100*q.loaded/q.total):0,slow:q.slow.slice(),
  active:Array.from(q.running,j=>({name:j.name,ms:Math.round(now-j.start)}))};
}
// The main map supplies the current city. Studios and headless renderers
// without a camera retain FIFO. Never abort a download on a camera turn.
export function bindModelView(scene,readState){
 modelQueue(scene).readState=readState;
}
export function inCamera(planes,point,radius=2){
 if(!planes?.length||!point)return false;
 return planes.every(({normal,d})=>normal.x*point.x*6+normal.y*radius+normal.z*point.y*6+d>=-radius);
}
function takeNext(scene,q){
 if(scene.isDisposed===true||!q.readState||q.pending.length===1||!scene.frustumPlanes?.length)return q.pending.shift();
 // Even continuous camera movement must let older background jobs finish.
 if(q.bypasses>=8){q.bypasses=0;return q.pending.shift();}
 const state=q.readState(),seen=(p,r)=>inCamera(scene.frustumPlanes,p,r);
 let best=-1,index=0;
 for(const [i,job] of q.pending.entries()){
  const score=job.priority?.(state,seen)??1;
  if(score>best){best=score;index=i;}
 }
 q.bypasses=index?(q.bypasses||0)+1:0;
 return q.pending.splice(index,1)[0];
}
function pumpModels(scene,q){
 while(q.running.size<3&&q.pending.length){
  const job=takeNext(scene,q);
  if(scene.isDisposed===true){q.failed.push(job.name);job.reject(Error('Scene disposed'));continue;}
  job.start=performance.now();q.running.add(job);
  Promise.resolve().then(()=>job.loader(...job.args)).then(async value=>{
   q.running.delete(job);
   if(q.wait){
    q.ready.add(job);
    pumpModels(scene,q);
    await q.wait(false);
    q.ready.delete(job);
   }
   if(q.wait&&scene.isDisposed===true){
    q.failed.push(job.name);job.reject(Error('Scene disposed'));
    pumpModels(scene,q);value?.dispose?.();return;
   }
   q.loaded++;
   q.slow.push({name:job.name,ms:Math.round(performance.now()-job.start),wait:Math.round(job.start-job.enqueued)});
   q.slow.sort((a,b)=>b.ms-a.ms);q.slow.length=Math.min(3,q.slow.length);
   job.resolve(value);pumpModels(scene,q);
  },error=>{
   q.running.delete(job);q.failed.push(job.name);job.reject(error);pumpModels(scene,q);
  });
 }
}
export function loadModel(B,scene,...args){
 return loadViewModel(B,scene,null,...args);
}
export function loadViewModel(B,scene,priority,...args){
 const path=String(args[1]||'').split('?')[0],name=path.split('/').pop(),hash=MODEL_VERSIONS[name];
 if(hash)args[1]=path+'?v='+hash;
 const q=modelQueue(scene),loader=B.SceneLoader.LoadAssetContainerAsync.bind(B.SceneLoader);
 return new Promise((resolve,reject)=>{
  q.total++;q.pending.push({resolve,reject,args,loader,name,priority,enqueued:performance.now()});
  // Rank the first synchronous batch together, before occupying all slots.
  if(!q.readState)return pumpModels(scene,q);
  if(!q.scheduled){
   q.scheduled=true;
   queueMicrotask(()=>{q.scheduled=false;pumpModels(scene,q);});
  }
 });
}
