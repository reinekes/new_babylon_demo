import {terrainInput} from '../district3d/terrain.js';

// Never hold the first frame for a worker download. The original synchronous
// path remains available to both views on timeout, stale results or failure.
export function startTerrainJob(state,WorkerClass=globalThis.Worker){
 if(!WorkerClass||!state?.buildings)return null;
 const input=terrainInput(state),start=performance.now();
 let worker,timer;
 const stats={status:'pending',uses:0};
 const job={key:JSON.stringify(input),stats,cancel:()=>finish('cancelled')};
 function finish(status){
  if(stats.status!=='pending')return;
  stats.status=status;
  stats.elapsedMs=performance.now()-start;
  clearTimeout(timer);
  worker?.terminate();
 }
 try{
  worker=new WorkerClass(new URL('../game-worker/terrain-worker.js?v=terrain-20261217',import.meta.url),{type:'module'});
  worker.onmessage=({data})=>{
   if(stats.status!=='pending')return;
   job.buffers=data.buffers;
   stats.computeMs=data.computeMs;
   finish('ready');
  };
  worker.onerror=event=>{event.preventDefault();finish('failed');};
  worker.onmessageerror=()=>finish('failed');
  timer=setTimeout(()=>finish('timeout'),10000);
  worker.postMessage(input);
 }catch{finish('failed');}
 return job;
}
