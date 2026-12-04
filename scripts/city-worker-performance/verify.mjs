import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {readFile,writeFile} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {isMainThread,parentPort,Worker} from 'node:worker_threads';
import {advanceFrame,decode,encode,setEventAutoPause} from '../../engine.js';
import {inspirationReason,inspireCitizen} from '../../management.js';
import {useOneDayCalendar} from '../../calendar.js';
import {enableCareerRules} from '../../professions.js';
import {syncCitizens} from '../../workforce.js';
import {createCitySimulation} from '../../city-simulation.js';
import {fixture} from './host.mjs';

if(isMainThread)await verify();
else {
  globalThis.self={postMessage:data=>parentPort.postMessage(data)};
  await import('../../game-worker/city-simulation-worker.js');
  parentPort.on('message',data=>self.onmessage({data}));
}

function load(raw){
  const state=enableCareerRules(useOneDayCalendar(decode(raw)));
  syncCitizens(state);
  return state;
}
function firstDifference(a,b,path=''){
  if(a===b)return;
  if(!a||!b||typeof a!=='object'||typeof b!=='object')return {path,expected:a,received:b};
  for(const key of new Set([...Object.keys(a),...Object.keys(b)])){
    const diff=firstDifference(a[key],b[key],path+'/'+key);
    if(diff)return diff;
  }
}
async function verify(){
  const raw=await readFile(new URL('../..'+fixture,import.meta.url),'utf8');
  let reference=load(raw),view=load(raw),thread;
  const simulation=createCitySimulation({enabled:true,advance:advanceFrame,trackLifeArchive:true,makeWorker(){
    thread=new Worker(new URL(import.meta.url));
    const adapter={postMessage:data=>thread.postMessage(data),terminate:()=>thread.terminate()};
    thread.on('message',data=>adapter.onmessage({data}));thread.on('error',err=>adapter.onerror(err));
    return adapter;
  }});
  const fingerprints=[];
  function compare(frame){
    // Saving updates derived ledgers. The observer must not run a save after a step was submitted.
    const expected=JSON.stringify(reference),actual=JSON.stringify(view);
    if(expected!==actual){
      const diff=firstDifference(JSON.parse(expected),JSON.parse(actual));
      if(diff&&process.env.NB_DIVERGENCE){
        writeFileSync(process.env.NB_DIVERGENCE+'-reference.json',expected);
        writeFileSync(process.env.NB_DIVERGENCE+'-view.json',actual);
      }
      assert.ok(!diff,'Frame '+frame+' differs: '+JSON.stringify(diff)?.slice(0,600));
    }
    fingerprints.push(createHash('sha256').update(expected).digest('hex'));
  }
  try{
    assert.equal(simulation.status.ready,false);
    for(let i=0;i<3;i++){
      advanceFrame(reference,.15,4);
      simulation.step(view,.15,4);
      compare('startup '+i);
    }
    const deadline=Date.now()+60000;
    while(!simulation.status.ready){
      if(!simulation.enabled||Date.now()>deadline)throw Error('Worker failed to become ready: '+JSON.stringify(simulation.status));
      await delay(20);
    }
    let step;
    const ready=()=>new Promise(done=>simulation.whenReady(done));
    const actions=[];
    for(let i=0;i<90;i++){
      const dt=[.12,.25,.19,.24][i%4];
      if(i===28){
        // The player toggles an actual game setting while the preceding reply is outstanding.
        assert.ok(setEventAutoPause(reference,false).ok);assert.ok(setEventAutoPause(view,false).ok);
        simulation.command();actions.push({frame:i,action:'setEventAutoPause'});
      }else if(i===43){
        const id=reference.citizens.find(c=>!inspirationReason(reference,c.id,'fisher')).id;
        const outcome=inspireCitizen(reference,id,'fisher');
        assert.ok(outcome.ok);
        assert.deepEqual(inspireCitizen(view,id,'fisher'),outcome);
        simulation.command();actions.push({frame:i,action:'inspire fisher',id});
        compare('inspiration');
      }else if(i===57){
        // A named save is accepted before the departing city's reply is delivered.
        simulation.cancel();reference=load(raw);view=load(raw);step=0;
        actions.push({frame:i,action:'load original city'});
      }else if(step)await ready();
      if(step)advanceFrame(reference,step,4);
      const checkpoint=i%18===12;
      if(checkpoint)encode(reference);
      simulation.step(view,dt,4,checkpoint?()=>encode(view):undefined);
      compare(i);
      step=dt;
    }
    await ready();advanceFrame(reference,step,4);simulation.step(view,0,4);compare(90);
    const status=simulation.status;assert.equal(status.fallbacks,0);assert.ok(status.applied>=86);
    const report={fixture,comparisons:fingerprints.length,actions,status,final: fingerprints.at(-1),fingerprints};
    if(process.argv[2])await writeFile(process.argv[2],JSON.stringify(report)+'\n');
    console.log(report.comparisons,'full states match',status);
  }finally{simulation.cancel();if(thread)await thread.terminate();}
}
