import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,advanceFrame} from '../engine.js';
import {strictScenario} from '../scenario-profiles.js';
import {lifeArchiveRevision,recordLifeBirth,recordLifeDeath,recordMedicalRecovery,syncLifeAnalytics,snapshotLifeAnalytics} from '../life-analytics.js';
import {createRecorder,applyEdits} from '../city-state-delta.js';

test('both directions keep survivors and attached cargo across birth, death, demolition and reorder',()=>{
  const state={
    citizens:[{id:1,cargo:{food:2}},{id:2,cargo:{food:4}},{id:3,cargo:{wood:7}}],
    buildings:[{x:1,y:2,type:'house'},{x:2,y:3,type:'store',stock:{wood:2}},{x:4,y:3,type:'field'}],
    arbitrary:{old:3,keep:1}, nested:[[1,2,3], [{name:'one'}]]
  };
  const main=structuredClone(state),worker=structuredClone(state);
  const a=createRecorder(main),b=createRecorder(worker);
  const input=[],output=[];
  function transmit(source,from,target,to,paths){
    const edits=structuredClone(from.capture(source));
    paths.push(...structuredClone(from.paths.slice(paths.length)));
    applyEdits(target,paths,edits);
    to.acknowledge(paths,edits);
    assert.deepEqual(target,source);
    assert.deepEqual(to.capture(target),[]);
  }
  const survivor=main.citizens[2],building=main.buildings[1],cargo=survivor.cargo;
  worker.citizens.shift();
  worker.citizens.reverse();
  worker.citizens.push({id:9,cargo:{stone:3}});
  worker.buildings.splice(0,1);
  worker.buildings.reverse();
  worker.citizens[0].cargo.wood+=6;
  worker.buildings[1].stock.wood-=1;
  transmit(worker,b,main,a,output);
  assert.equal(survivor,main.citizens[0]);
  assert.equal(survivor.cargo,cargo);
  assert.equal(building,main.buildings[1]);
  main.citizens.splice(0,1);
  main.buildings.unshift({x:0,y:0,type:'clay'});
  delete main.arbitrary.old;main.arbitrary.other=4;
  main.nested[0].length=1;main.nested[1].push({name:'two'});
  transmit(main,a,worker,b,input);
  worker.nested[0].length=4;worker.nested[0][3]=12;
  delete worker.arbitrary.other;worker.arbitrary={renamed:{flag:'ok'}};
  transmit(worker,b,main,a,output);
  main.arbitrary={renamed:3,late:[2,4,8]};
  transmit(main,a,worker,b,input);
  main.arbitrary={renamed:{different:true}};
  transmit(main,a,worker,b,input);
});

test('direct updates to the archive and non-default object keys replicate exactly',()=>{
  const city={lifeAnalytics:{people:[{id:3,history:{birth:1}}]},extra:{}},mirror=structuredClone(city),rec=createRecorder(city);
  function check(){const e=rec.capture(city);applyEdits(mirror,rec.paths,structuredClone(e));assert.deepEqual(mirror,city);}
  city.lifeAnalytics.people[0].history.birth=2;check();
  city.extra=JSON.parse('{"__proto__":{"custom":18},"constructor":9}');check();
  delete city.extra.constructor;city.extra.other=5;check();assert.equal(Object.prototype.custom,undefined);
});

test('worker with a tracked archive detects replacement, removal, and an actual archive revision',()=>{
  const a={lifeAnalytics:{people:[{id:1,value:1}]}},mirror=structuredClone(a);
  let revision=0;
  const rec=createRecorder(a,{archiveRevision:()=>revision});
  function check(){const e=rec.capture(a);applyEdits(mirror,rec.paths,structuredClone(e));assert.deepEqual(mirror,a);}
  check();const original=a.lifeAnalytics;delete a.lifeAnalytics;check();a.lifeAnalytics=original;check();
  a.lifeAnalytics.people[0].value=3;revision++;check();
  a.lifeAnalytics={people:[{id:4,value:7}]};check();
});

test('the owning simulation publishes every real life-archive change',()=>{
 const state=createGame({start:'established',mode:'mature',scenario:strictScenario(),seed:188}),mirror=JSON.parse(JSON.stringify(state)),rec=createRecorder(state,{archiveRevision:lifeArchiveRevision});
 const check=()=>{const edits=rec.capture(state);applyEdits(mirror,rec.paths,edits);assert.deepEqual(JSON.parse(JSON.stringify(mirror)),JSON.parse(JSON.stringify(state)));};
 advanceFrame(state,.1,4);check();
 state.citizens[0].age+=1;syncLifeAnalytics(state);check();
 const birth={...state.citizens[0],id:777,age:0};recordLifeBirth(state,birth);check();
 recordLifeDeath(state,state.citizens[0],'oldAge');check();
 recordMedicalRecovery(state,state.citizens[2],state.citizens[1]);check();
 snapshotLifeAnalytics(state);check();
});
