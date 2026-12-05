import {applyEdits,createRecorder} from './city-state-delta.js?v=worker-commands-20261204';
import {captureWorkforceRuntime,restoreWorkforceRuntime} from './workforce.js';
import {invalidateDistrictJobLookup} from './district-logistics.js';
import {invalidateFootpathIndexes} from './footpaths.js';
import {markRoadTopologyChanged} from './road-revisions.js';
import {lifeArchiveRevision} from './life-analytics.js';

// Only a committed frame belongs to the city. Handlers and saves always see
// that frame, even when the next one is already running on another thread.
export function createCitySimulation({enabled,advance,trackLifeArchive=false,makeWorker=()=>new Worker(new URL('./game-worker/city-simulation-worker.js?v=supply-inputs-and-save-recovery-20261205',import.meta.url),{type:'module'}),timeout=20000,startupTimeout=120000}){
 let worker,mirror,owner,incoming=[],sentInputPaths=0,ticket,retry,waiting,watchdog;
 let ready=false,startupWatchdog,lastPlan;
 // Game archive writers advance a revision. Other callers may freely edit
 // nested JSON while a step is in flight, so their mirror scans every field.
 let checkpoints=0;
 const archiveRevision=trackLifeArchive?archive=>lifeArchiveRevision(archive)+checkpoints:undefined;
 const conflictSections={};
 let conflictPaths=[];
 let replays=0,maxReplayMs=0;
 let generation=0,sequence=0,applied=0,discarded=0,fallbacks=0,conflicts=0,lastError='';
 function wake(){
  clearTimeout(watchdog);
  const callback=waiting;
  waiting=undefined;
  callback?.();
 }
 function resetReplica(){
  generation++;
  owner=undefined;
  mirror=undefined;
  incoming=[];
  sentInputPaths=0;
  lastPlan=undefined;
 }
 function abandon(keepTime){
  if(ticket){
   discarded++;
   if(keepTime)retry={state:ticket.state,dt:ticket.dt,speed:ticket.speed};
   ticket=undefined;
  }
  if(!keepTime)retry=undefined;
  if(owner)resetReplica();
  wake();
 }
 function fail(error){
  if(!enabled)return;
  enabled=false;
  ready=false;
  clearTimeout(startupWatchdog);
  fallbacks++;
  lastError=error?.message||String(error);
  worker?.terminate();
  worker=undefined;
  abandon(true);
 }
 function openWorker(){
  const current=makeWorker();
  worker=current;
  current.onmessage=({data})=>{
   if(current!==worker)return;
   if(data.type==='ready'){
    clearTimeout(startupWatchdog);
    ready=true;
    return;
   }
   if(!ticket||data.generation!==generation||data.id!==ticket.id)return;
   if(data.type==='error'){fail(Error(data.message));return;}
   if(data.type!=='step'||!Array.isArray(data.paths)||!Array.isArray(data.edits)||data.edits.length%2){fail(Error('Invalid simulation reply'));return;}
   ticket.result=data;
   wake();
  };
  current.onerror=event=>{if(current===worker)fail(Error(event.message||'Simulation worker error'));};
  current.onmessageerror=()=>{if(current===worker)fail(Error('Unreadable simulation reply'));};
 }
 function submit(state,dt,speed,fresh,checkpoint){
  if(ticket||!(dt>0))return;
  const id=++sequence;
  ticket={id,state,dt,speed};
  try{
   const message={type:'step',id,dt,speed};
   if(!fresh||owner!==state){
    resetReplica();
    owner=state;
    mirror=createRecorder(state,{archiveRevision});
    message.state=state;
    message.workforce=captureWorkforceRuntime(state);
   }else if(checkpoint){
    // A caller-supplied checkpoint may also write ordinary archived JSON.
    // Reconcile those writes even if it did not call a game archive hook.
    checkpoints++;
    const edits=mirror.capture(state);
    if(edits.length){
     message.checkpoint={edits,paths:mirror.paths.slice(sentInputPaths)};
     sentInputPaths=mirror.paths.length;
    }
   }
   message.generation=generation;
   watchdog=setTimeout(()=>fail(Error('Simulation worker timed out')),timeout);
   worker.postMessage(message);
  }catch(error){fail(error);}
 }
 // Worker edits preserve the arrays held by panels and resident cards. Drop
 // their old lookup tables before a command or a local step reads the arrays.
 function invalidateLookups(state){
  invalidateDistrictJobLookup(state);
  invalidateFootpathIndexes(state);
 }
 function replay(state,dt,speed){
  const before=performance.now();
  invalidateLookups(state);
  advance(state,dt,speed);
  replays++;
  maxReplayMs=Math.max(maxReplayMs,performance.now()-before);
 }
 function commit(state){
  if(retry){
   const step=retry;
   retry=undefined;
   if(step.state===state)replay(state,step.dt,step.speed);
  }
  if(!ticket?.result)return;
  const {result,dt,speed,state:source}=ticket;
  ticket=undefined;
  if(source!==state){discarded++;resetReplica();return;}
  // Presentation callbacks and asynchronous commands can also write state.
  // Replaying the interval from the edited city preserves their effects.
  const lateEdits=mirror.capture(state);
  if(lateEdits.length){
   const sections=new Set(),paths=new Set();
   for(let i=0;i<lateEdits.length;i+=2){
    const id=lateEdits[i],path=mirror.paths[id<0?~id:id];
    sections.add(path[0]);
    if(paths.size<12)paths.add(path.map(key=>/^\d+$/.test(key)?'*':key).join('.'));
   }
   for(const name of sections)conflictSections[name]=(conflictSections[name]||0)+1;
   conflictPaths=[...paths];
   discarded++;
   conflicts++;
   resetReplica();
   replay(state,dt,speed);
   return;
  }
  // Validate edits against the private copy before touching the committed city.
  try{
   for(const path of result.paths)incoming.push(path);
   mirror.acknowledge(incoming,result.edits);
  }catch(error){
   discarded++;
   fail(error);
   replay(state,dt,speed);
   return;
  }
  applyEdits(state,incoming,result.edits);
  invalidateLookups(state);
  if(result.roadsChanged)markRoadTopologyChanged(state);
  applied++;
  const runtime=result.workforce;
  if(runtime?.plan)lastPlan=runtime;
  try{
   restoreWorkforceRuntime(state,runtime);
  }catch(error){
   // A screen can rebuild its local street network between two worker frames.
   if(!runtime?.plan&&runtime?.revision===lastPlan?.revision&&lastPlan){
    try{restoreWorkforceRuntime(state,{...runtime,plan:lastPlan.plan});}
    catch(recoveryError){fail(recoveryError);return;}
   }else{fail(error);return;}
  }
  return true;
 }
 // Fetch the module graph while the city and its renderer are loading. Until
 // the handshake, ordinary simulation and drawing continue on the main thread.
 if(enabled){
  try{
   startupWatchdog=setTimeout(()=>fail(Error('Simulation worker did not load')),startupTimeout);
   openWorker();
  }catch(error){fail(error);}
 }
 return {
  get enabled(){return enabled;},
  get active(){return enabled||!!retry;},
  get generation(){return generation;},
  get calculating(){return !!ticket&&!ticket.result;},
  get status(){return {enabled,ready,pending:!!ticket,applied,discarded,fallbacks,conflicts,replays,maxReplayMs,conflictSections:{...conflictSections},conflictPaths:[...conflictPaths],generation,lastError};},
  // Pause/load remove pending time as well. A command in a running city
  // instead retries that interval from the city *after* the command.
  cancel(){if(owner||ticket||retry)abandon(false);},
  command(){if(owner||ticket)abandon(true);},
  step(state,dt,speed,checkpoint){
   // No application code can intervene between accepting the previous state
   // and starting the next interval. Its replica already has every field.
   const fresh=commit(state);
   if(!enabled||!ready){
    if(dt>0)advance(state,dt,speed);
    checkpoint?.();
    return;
   }
   // Saving reconciles inventory and updates the family archive. Carry that
   // exact committed change into the worker before it advances again.
   checkpoint?.();
   if((!state.lost||state.funeral)&&(!state.event||state.godhood?.namelessEndingAt!==undefined)){
    submit(state,dt,speed,fresh,checkpoint);
   }
  },
  whenReady(callback){
   if(ticket&&!ticket.result)waiting=callback;
   else callback();
  }
 };
}
