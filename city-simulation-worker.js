import {advanceFrame} from './engine.js';
import {applyEdits,createRecorder} from './city-state-delta.js?v=worker-commands-20261204';
import {lifeArchiveRevision} from './life-analytics.js';
import {captureWorkforceRuntime,restoreWorkforceRuntime} from './workforce.js';
import {roadTopologyRevision} from './road-revisions.js';

let generation,state,mirror,sentPaths,lastId,lastPlan,inputPaths;
self.onmessage=({data})=>{
 const {id,dt,speed}=data;
 try{
  if(data.state){
   generation=data.generation;
   state=data.state;
   restoreWorkforceRuntime(state,data.workforce);
   lastPlan=undefined;
   mirror=createRecorder(state,{archiveRevision:lifeArchiveRevision});
   sentPaths=0;
   inputPaths=[];
  }else if(data.generation!==generation||id!==lastId+1){
   throw Error('Simulation inputs are out of sequence');
  }
  if(data.checkpoint){
   for(const path of data.checkpoint.paths)inputPaths.push(path);
   applyEdits(state,inputPaths,data.checkpoint.edits);
   mirror.acknowledge(inputPaths,data.checkpoint.edits);
  }
  lastId=id;
  const previousRoads=roadTopologyRevision(state);
  advanceFrame(state,dt,speed);
  const edits=mirror.capture(state),paths=mirror.paths.slice(sentPaths);
  sentPaths=mirror.paths.length;
  const roadsChanged=previousRoads!==roadTopologyRevision(state);
  const workforce=captureWorkforceRuntime(state,roadsChanged?undefined:lastPlan);
  lastPlan=workforce.revision;
  self.postMessage({type:'step',generation,id,edits,paths,roadsChanged,workforce});
 }catch(error){
  self.postMessage({type:'error',generation:data.generation,id,message:error.message||String(error)});
 }
};

self.postMessage({type:'ready'});
