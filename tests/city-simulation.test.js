import test from 'node:test';
import assert from 'node:assert/strict';
import {createCitySimulation} from '../city-simulation.js';
import {recordLifeBirth} from '../life-analytics.js';

function setup(options={},ready=true){
 const messages=[],worker={postMessage:message=>messages.push(structuredClone(message)),terminate(){}};
 const city={simTime:10,stock:4},advance=(s,dt,speed)=>{s.simTime+=dt*speed;s.stock++;};
 const sim=createCitySimulation({enabled:true,advance,makeWorker:()=>worker,...options});
 if(ready)worker.onmessage({data:{type:'ready'}});
 function deliver(n){
  const message=messages[n],base=message.state;
  const step={type:'step',id:message.id,generation:message.generation,paths:[['simTime'],['stock']],edits:[0,base.simTime+message.dt*message.speed,1,base.stock+1]};
  worker.onmessage({data:step});
 }
 return {sim,worker,messages,city,deliver};
}

test('a command during a worker step runs once before the retained interval',()=>{
 const {sim,city,messages,deliver}=setup();
 sim.step(city,.25,4);
 let wakes=0;
 sim.whenReady(()=>wakes++);
 assert.equal(wakes,0);
 city.stock-=2;
 sim.command();
 assert.equal(wakes,1);
 const saved=JSON.stringify(city);
 deliver(0);
 sim.step(city,.1,4);
 assert.deepEqual(JSON.parse(saved),{simTime:10,stock:2});
 assert.deepEqual(city,{simTime:11,stock:3});
 assert.deepEqual(messages[1].state,city);
 deliver(0);
 assert.equal(sim.status.pending,true);
 deliver(1);
 sim.step(city,0,4);
 assert.deepEqual(city,{simTime:11.4,stock:4});
 assert.equal(sim.status.applied,1);
 assert.equal(sim.status.discarded,1);
});

test('an asynchronous edit to a delivered, uncommitted frame survives',()=>{
 const {sim,city,deliver}=setup();
 sim.step(city,.25,4);
 deliver(0);
 city.stock+=20;
 sim.step(city,0,4);
 assert.deepEqual(city,{simTime:11,stock:25});
 assert.equal(sim.status.conflicts,1);
 assert.equal(sim.status.applied,0);
});

test('ordinary clients retain direct nested archive edits made during an outstanding step',()=>{
 const {sim,city,deliver}=setup();
 city.lifeAnalytics={people:[{id:7,history:{birth:1}}]};
 sim.step(city,.25,4);
 city.lifeAnalytics.people[0].history.birth=2;
 deliver(0);
 sim.step(city,0,4);
 assert.equal(sim.status.conflicts,1);
 assert.equal(city.lifeAnalytics.people[0].history.birth,2);
 assert.equal(city.simTime,11);
});

test('tracked game archives see a real late birth and transfer direct edits from the checkpoint',()=>{
 const {sim,city,messages,deliver}=setup({trackLifeArchive:true});
 city.lifeAnalytics={people:[],history:[]};
 sim.step(city,.25,4);
 recordLifeBirth(city,{id:7,age:0});
 deliver(0);
 sim.step(city,.1,4);
 assert.equal(sim.status.conflicts,1);
 assert.equal(messages[1].state.lifeAnalytics.people[0].bornTick,0);
 deliver(1);
 sim.step(city,.1,4,()=>{city.lifeAnalytics.people[0].name='Новое имя';});
 assert.equal(messages[2].generation,messages[1].generation);
 assert.deepEqual(messages[2].checkpoint,{paths:[['lifeAnalytics','people','0','name']],edits:[0,'Новое имя']});
 sim.cancel();
});

test('load and pause invalidate old replies, including a retry after a command',()=>{
 const {sim,city,messages,deliver}=setup();
 sim.step(city,.25,4);
 sim.command();
 sim.cancel();
 const loaded={simTime:400,stock:98};
 sim.step(loaded,.25,1);
 assert.equal(messages[1].state.simTime,400);
 deliver(0);
 assert.equal(sim.status.pending,true);
 deliver(1);
 sim.cancel();
 sim.step(loaded,0,1);
 assert.deepEqual(loaded,{simTime:400,stock:98});
 assert.deepEqual(city,{simTime:10,stock:4});
 assert.equal(sim.status.applied,0);
});

test('a new interval starts from the committed worker copy without another city snapshot',()=>{
 const {sim,city,messages,deliver}=setup();
 sim.step(city,.25,4);
 deliver(0);
 sim.step(city,.125,4);
 assert.equal(sim.status.applied,1);
 assert.equal(messages[0].generation,messages[1].generation);
 assert.deepEqual(Object.keys(messages[1]).sort(),['dt','generation','id','speed','type']);
 sim.cancel();
});

test('a failed worker retries once on the main thread and wakes the animation loop',()=>{
 const {sim,worker,city,deliver}=setup();
 sim.step(city,.25,4);
 let wakes=0;
 sim.whenReady(()=>wakes++);
 worker.onerror({message:'worker script unavailable'});
 assert.equal(wakes,1);
 assert.equal(sim.active,true);
 assert.equal(sim.enabled,false);
 assert.equal(sim.status.lastError,'worker script unavailable');
 deliver(0);
 sim.step(city,.1,4);
 assert.equal(sim.active,false);
 assert.deepEqual(city,{simTime:11.4,stock:6});
 assert.equal(sim.status.fallbacks,1);
});

test('a silent worker times out and pausing suppresses its queued fallback',async()=>{
 const {sim,city}=setup({timeout:10});
 sim.step(city,.25,4);
 await new Promise(resolve=>sim.whenReady(resolve));
 assert.equal(sim.status.fallbacks,1);
 assert.match(sim.status.lastError,/timed out/);
 sim.cancel();
 assert.equal(sim.active,false);
 assert.deepEqual(city,{simTime:10,stock:4});
});

test('the game keeps advancing while a cold worker loads its modules',()=>{
 const {sim,worker,city,messages}=setup({},false);
 sim.step(city,.25,4);
 assert.equal(sim.status.pending,false);
 assert.equal(sim.status.ready,false);
 assert.deepEqual(city,{simTime:11,stock:5});
 worker.onmessage({data:{type:'ready'}});
 sim.step(city,.25,4);
 assert.deepEqual(messages[0].state,city);
 assert.equal(sim.status.ready,true);
 sim.cancel();
});

test('failure to load the worker leaves the running main city untouched',async()=>{
 const {sim,city}=setup({startupTimeout:5},false);
 sim.step(city,.25,4);
 await new Promise(resolve=>setTimeout(resolve,15));
 assert.equal(sim.active,false);
 assert.equal(sim.status.fallbacks,1);
 assert.deepEqual(city,{simTime:11,stock:5});
});

test('autosave normalization travels with the next interval and keeps the active replica',()=>{
 const {sim,city,messages,deliver}=setup();
 sim.step(city,.25,4);
 deliver(0);
 sim.step(city,.125,4,()=>{city.archive={person:17};});
 assert.equal(messages[0].generation,messages[1].generation);
 assert.deepEqual(messages[1].checkpoint,{paths:[['archive']],edits:[0,{person:17}]});
 assert.equal(sim.status.conflicts,0);
 assert.equal(sim.status.applied,1);
 sim.cancel();
});

test('invalid edit paths leave the committed city intact and reuse the interval once',()=>{
 const {sim,worker,city,messages}=setup();
 sim.step(city,.25,4);
 const {generation,id}=messages[0];
 worker.onmessage({data:{type:'step',generation,id,paths:[['stock']],edits:[0,999,44,5]}});
 sim.step(city,0,4);
 assert.deepEqual(city,{stock:5,simTime:11});
 assert.equal(sim.status.fallbacks,1);
 assert.equal(sim.status.discarded,1);
});
