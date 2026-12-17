import test from 'node:test';import assert from 'node:assert/strict';
import {bindDetailFrames,createBackgroundQueue,createLazyFeature,loadModel,modelProgress,loadViewModel,bindModelView} from '../game3d/asset-loading.js';
const turn=()=>new Promise(r=>setTimeout(r,0));
test('background queue does not block startup, caps concurrent loads, and retains light layer on failure',async()=>{const q=createBackgroundQueue(2),pending=[],started=[],completed=[];for(let i=0;i<4;i++)q.add(()=>new Promise((resolve,reject)=>{started.push(i);pending.push(i===2?()=>reject(Error('offline')):()=>resolve(i));}),v=>completed.push(v));assert.equal(started.length,0);await turn();assert.equal(started.length,2);pending.shift()();await turn();assert.equal(started.length,3);pending.shift()();await turn();assert.equal(started.length,4);for(const finish of pending)finish();await q.idle();assert.deepEqual(completed,[0,1,3]);assert.equal(q.errors.length,1);q.dispose();});
test('disposed background replacement releases late assets instead of swapping them into a dead city',async()=>{const q=createBackgroundQueue(1);let finish,swaps=0,disposed=0;q.add(()=>new Promise(r=>finish=r),()=>swaps++);await turn();q.dispose();finish({dispose(){disposed++;}});await q.idle();assert.equal(swaps,0);assert.equal(disposed,1);});
test('caravan-like optional feature loads only on demand and replays latest state without mutating it',async()=>{let loads=0,resolve,cleared=0,shown=[];const f=createLazyFeature(()=>{loads++;return new Promise(r=>resolve=r);},{required:(_s,c)=>!!c});const s={simTime:1};f.update(s,null,1);assert.equal(loads,0);f.update(s,{id:1},2);await turn();assert.equal(loads,1);f.update(s,{id:2},3);resolve({update(...args){shown.push(args);},dispose(){cleared++;}});await turn();assert.equal(shown[0][1].id,2);assert.deepEqual(s,{simTime:1});f.dispose();assert.equal(cleared,1);});
test('queued miracle is cleared if a new game starts before its assets finish',async()=>{let resolve,shows=0;const f=createLazyFeature(()=>new Promise(r=>resolve=r));f.show({x:1,y:2},2);f.clear();await turn();resolve({show(){shows++;},update(){},dispose(){}});await turn();assert.equal(shows,0);f.dispose();});
test('a synchronous optional loader failure reaches fallback error handling without escaping the game update',async()=>{
 const errors=[],f=createLazyFeature(()=>{throw Error('decode failed');},{onError:error=>errors.push(error.message)});
 assert.doesNotThrow(()=>f.show({x:1,y:2},2));await f.ready;assert.deepEqual(errors,['decode failed']);assert.equal(f.meshes.length,0);f.dispose();
});
test('GLB semaphore caps active loads across independent layer requests and rejects queued work after scene disposal',async()=>{
 const scene={isDisposed:false},started=[],pending=[],B={SceneLoader:{LoadAssetContainerAsync(...args){started.push(args[1]);return new Promise(resolve=>pending.push(resolve));}}};
 const jobs=Array.from({length:8},(_,i)=>loadModel(B,scene,'models/',`test-${i}.glb`,scene));const settled=Promise.allSettled(jobs);
 await turn();assert.deepEqual(started,['test-0.glb','test-1.glb','test-2.glb']);pending.shift()({id:0});await turn();assert.equal(started.length,4);
 scene.isDisposed=true;for(const resolve of pending)resolve({id:1});const result=await settled;assert.equal(started.length,4);assert.equal(result.filter(r=>r.status==='fulfilled').length,4);assert.equal(result.filter(r=>r.status==='rejected').length,4);
 for(const r of result.filter(r=>r.status==='rejected'))assert.match(r.reason.message,/disposed/i);
});

test('model progress separates queued, in-flight, failed and late requests by scene',async()=>{
 const pending=[],scene={},B={SceneLoader:{LoadAssetContainerAsync:()=>new Promise((resolve,reject)=>pending.push({resolve,reject}))}};
 const request=i=>loadModel(B,scene,'models/',i+'.glb',scene);
 const all=Promise.allSettled([1,2,3,4].map(request));
 await turn();
 assert.equal(modelProgress(scene).queued,1);
 assert.equal(modelProgress(scene).active.length,3);
 assert.equal(modelProgress({}).total,0);
 pending[0].resolve({});await turn();
 assert.equal(modelProgress(scene).percent,25);
 assert.equal(modelProgress(scene).queued,0);
 pending[1].reject(Error('missing'));pending[2].resolve({});pending[3].resolve({});
 await all;
 const result=modelProgress(scene);
 assert.deepEqual(result.failed,['2.glb']);assert.equal(result.loaded,3);assert.equal(result.percent,75);
 assert.equal(result.active.length,0);assert.equal(result.slow.length,3);
 const late=request(5);await turn();assert.equal(modelProgress(scene).percent,60);
 pending[4].resolve({});await late;assert.equal(modelProgress(scene).percent,80);
});

test('queued assets use the current camera and city when a slot opens',async()=>{
 const starts=[],release=[],scene={frustumPlanes:[{normal:{x:1,y:0,z:0},d:-30}]};
 const B={SceneLoader:{LoadAssetContainerAsync(_path,file){
  starts.push(file);return new Promise(resolve=>release.push(resolve));
 }}};
 let state={sites:{left:{x:1,y:1},right:{x:9,y:1}}};
 bindModelView(scene,()=>state);
 const jobs=['a','b','c'].map(name=>loadModel(B,scene,'',name));
 await turn();
 const add=name=>loadViewModel(B,scene,(city,seen)=>seen(city.sites[name])?5:0,'',name);
 jobs.push(add('left'),loadModel(B,scene,'','background'),add('right'));
 await turn();assert.deepEqual(starts,['a','b','c']);
 release.shift()();await turn();assert.equal(starts.at(-1),'right');
 scene.frustumPlanes=[{normal:{x:-1,y:0,z:0},d:30}];
 release.shift()();await turn();assert.equal(starts.at(-1),'left');
 release.shift()();await turn();assert.equal(starts.at(-1),'background');
 for(const finish of release)finish();
 await Promise.all(jobs);assert.equal(modelProgress(scene).percent,100);
});

test('a stream of priority loads cannot starve the oldest background model',async()=>{
 const scene={frustumPlanes:[{normal:{x:0,y:1,z:0},d:0}]},starts=[];
 bindModelView(scene,()=>({}));
 const B={SceneLoader:{async LoadAssetContainerAsync(_path,file){starts.push(file);}}};
 const jobs=['a','b','c'].map(name=>loadModel(B,scene,'',name));
 await turn();jobs.push(loadModel(B,scene,'','background'));
 for(let n=0;n<20;n++)jobs.push(loadViewModel(B,scene,()=>5,'','near-'+n));
 await Promise.all(jobs);
 assert.equal(starts.indexOf('background'),11);
 assert.equal(starts.length,24);
});

test('initial camera priority applies before three offscreen requests start',async()=>{
 const starts=[],scene={frustumPlanes:[{normal:{x:1,y:0,z:0},d:-30}]};
 bindModelView(scene,()=>({}));
 const B={SceneLoader:{async LoadAssetContainerAsync(_path,file){starts.push(file);}}};
 await Promise.all([0,1,2,9].map(x=>loadViewModel(B,scene,(_,seen)=>seen({x,y:1})?5:0,'',String(x))));
 assert.deepEqual(starts,['9','0','1','2']);
});

test('resident and terrain phases stay separate from model batches and respect elapsed work',async()=>{
 const frames=[],tasks=[],log=[];
 let time=0;
 const wait=bindDetailFrames({},{
  frame:f=>frames.push(f),task:f=>tasks.push(f),now:()=>time
 });
 const jobs=[wait().then(()=>log.push('rig')),wait().then(()=>log.push('terrain')),
  wait(false).then(()=>{log.push('a');time+=10;}),wait(false).then(()=>log.push('b'))];
 for(const next of ['rig','terrain','a','b']){
  assert.equal(frames.length,1);
  frames.shift()();await Promise.resolve();
  while(tasks.length){tasks.shift()();await Promise.resolve();}
  assert.equal(log.at(-1),next);
 }
 await Promise.all(jobs);
 assert.deepEqual(log,['rig','terrain','a','b']);
});

test('completed downloads free slots but stay queued until delivery and dispose on close',async()=>{
 let close,disposed=0,started=0;
 const scene={onDisposeObservable:{addOnce(fn){close=fn;}}};
 const wait=bindDetailFrames(scene,{frame:()=>{}});
 const B={SceneLoader:{async LoadAssetContainerAsync(){
  started++;return {dispose(){disposed++;}};
 }}};
 const phase=wait();
 const jobs=Promise.allSettled([1,2,3,4].map(id=>loadModel(B,scene,'',String(id))));
 await turn();
 assert.equal(started,4);
 assert.equal(modelProgress(scene).queued,4);
 assert.equal(modelProgress(scene).loaded,0);
 scene.isDisposed=true;close();await phase;
 assert.ok((await jobs).every(result=>result.status==='rejected'));
 assert.equal(disposed,4);
 assert.equal(modelProgress(scene).queued,0);
});

test('model delivery gets a turn during continuous geometry work and batches at most three',async()=>{
 const frames=[],tasks=[],log=[];
 const wait=bindDetailFrames({},{frame:f=>frames.push(f),task:f=>tasks.push(f),now:()=>0});
 const jobs=['A','B','C','D','1','2','3','4'].map(id=>wait(id>='A').then(()=>log.push(id)));
 const batches=[];
 while(frames.length){
  frames.shift()();await Promise.resolve();
  while(tasks.length){tasks.shift()();await Promise.resolve();}
  batches.push(log.splice(0).join(''));
 }
 assert.deepEqual(batches,['A','B','C','123','D','4']);
 await Promise.all(jobs);
});

test('busy shadow frames defer work once without starving the detail queue',async()=>{
 const frames=[],log=[];
 const wait=bindDetailFrames({},{frame:f=>frames.push(f)});
 const jobs=[wait().then(()=>log.push(1)),wait().then(()=>log.push(2))];
 for(const [ms,count] of [[85,0],[90,1],[72,1],[6,2]]){
  frames.shift()(ms);
  await Promise.resolve();
  assert.equal(log.length,count);
 }
 await Promise.all(jobs);
 assert.deepEqual(log,[1,2]);
 assert.equal(frames.length,0);
});
