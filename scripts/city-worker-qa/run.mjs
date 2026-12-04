import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {fixture,openChrome,seedCity,serveGame} from '../city-worker-performance/host.mjs';
import {observeApp,installProbe} from './browser.mjs';

const [destination,...modes]=process.argv.slice(2);
if(!destination||!modes.length||modes.some(m=>!['main','worker'].includes(m))){
  throw Error('node scripts/city-worker-qa/run.mjs OUTPUT_DIRECTORY main worker');
}
await fs.mkdir(destination,{recursive:true});
const host=await serveGame({appendToApp:observeApp,overlay:process.env.NB_GAME_MODULES});
try{for(const mode of modes)await run(mode);}finally{host.close();}

async function run(mode){
  const browser=await openChrome();
  const {evaluate,waitFor,send}=browser;
  const checks=[];
  const pass=(name,detail={})=>{checks.push({name,...detail});console.log(mode,name);};
  const snapshot=()=>evaluate('workerQA.state()');
  const roster=id=>evaluate('workerQA.roster('+JSON.stringify(id??null)+')');
  async function click(selector){
    const quoted=JSON.stringify(selector);
    await waitFor(`!!document.querySelector(${quoted}) && !document.querySelector(${quoted}).disabled`,20);
    const point=await evaluate(`(()=>{const e=document.querySelector(${quoted});e.scrollIntoView({block:'center',inline:'nearest'});
      const b=e.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2;
      if(!b.width||!b.height||!e.contains(document.elementFromPoint(x,y)))throw Error('Control obscured: '+${quoted}+' by '+document.elementFromPoint(x,y)?.outerHTML.slice(0,200));
      return {x,y};})()`);
    for(const type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,button:'left',clickCount:1,...point});
  }
  async function screenshot(name){
    const {data}=await send('Page.captureScreenshot',{format:'webp',quality:80,fromSurface:true});
    await fs.writeFile(path.join(destination,name+'.webp'),Buffer.from(data,'base64'));
  }
  async function saves(){
    if(await evaluate("document.body.dataset.urukPanel!=='menu'"))await click('[data-uruk-action="menu"]');
    await click('#open-save-library');
    await waitFor('!!document.querySelector(\'[data-save-form="create"] button:not(:disabled)\')');
  }
  async function createNamed(name){
    await click('[data-save-form="create"] input');
    await evaluate('document.activeElement.select()');
    await send('Input.insertText',{text:name});
    await click('[data-save-form="create"] button');
    await waitFor(`[...document.querySelectorAll('.save-card h3')].some(n=>n.textContent===${JSON.stringify(name)}) && !document.querySelector('[data-save-form="create"] button')?.disabled`);
    return (await evaluate('workerQA.list()')).find(e=>e.name===name).id;
  }
  async function load(id){
    await click(`[data-save-action="load"][data-id="${id}"]`);
    await waitFor('workerQA.state().modalKind!=="saves"&&!workerQA.state().switchingCity');
  }
  async function runTime(){
    await click('[data-speed="4"]');assert.equal((await snapshot()).speed,4);
    const before=(await snapshot()).time;
    await click('#pause');
    await waitFor(`!workerQA.state().paused && workerQA.state().time>${before}`,60);
  }
  async function hold(){
    if(mode!=='worker')return;
    const healthy='(()=>{const s=workerQA.status();if(!s?.enabled||s.fallbacks)throw Error(JSON.stringify(s));return true;})()';
    await waitFor(healthy+'&&workerQA.status().applied>0',150);
    await evaluate('workerQAGate.hold()');
    await waitFor(healthy+'&&workerQAGate.stats().queued>0',60);
  }
  async function release(){
    if(mode!=='worker')return;
    assert.ok(await evaluate('workerQAGate.release()'));
  }
  async function verifyStill(before){
    await delay(350);
    const after=await snapshot();
    assert.deepEqual(after,before);
  }
  try{
    await send('Page.enable');
    await send('Page.addScriptToEvaluateOnNewDocument',{source:`(${installProbe.toString()})()`});
    await seedCity(browser,host.origin);
    const b=await evaluate(`(async()=>{
      const raw=await(await fetch(${JSON.stringify(fixture)})).json();raw.trade.silver+=421;
      const {createSaveLibrary}=await import('/save-library.js');
      return (await createSaveLibrary().create(JSON.stringify(raw),'QA B')).id;
    })()`);
    const url=host.origin+'/'+(mode==='worker'?'?simulation=worker':'');
    await send('Page.navigate',{url});
    await waitFor('globalThis.workerQA?.state().loaded&&workerQA.state().people===1004');
    const original=await snapshot();
    assert.equal(original.paused,true);assert.ok(original.cargo.length>0);
    pass('load original autosave',{people:original.people,buildings:original.buildings,carriers:original.cargo.length});
    await runTime();await hold();
    await click('#pause');
    assert.equal((await snapshot()).paused,true);
    const pausedAt=await snapshot();
    await release();await verifyStill(pausedAt);
    pass('4× and pause during step',{time:pausedAt.time});

    await runTime();await hold();
    await click('[data-uruk-action="people"]');
    await waitFor('!!document.querySelector("[data-city-inspect]")');
    const ids=await evaluate('[...document.querySelectorAll("[data-city-inspect]")].map(e=>Number(e.dataset.cityInspect))');
    let id;
    for(const candidate of ids){
      await click(`[data-city-inspect="${candidate}"]`);
      if(await evaluate(`!!document.querySelector('[data-city-inspire="${candidate}"]:not(:disabled)')`)){id=candidate;break;}
    }
    assert.ok(id,'No eligible resident on the first register page');
    await click(`[data-city-person-disclosure="${id}"] summary`);
    const person=sid=>evaluate(`workerQA.person(${sid})`);
    const p0=await person(id),beforeFaith=(await snapshot()).faith,cost=2**p0.attempts;
    await click(`[data-city-inspire="${id}"]`);
    const p1=await person(id);
    assert.equal(p1.attempts,p0.attempts+1);assert.equal((await snapshot()).faith,beforeFaith-cost);
    const afterInspiration=await snapshot();
    await screenshot('resident-inspiration');
    await release();await verifyStill(afterInspiration);
    await click(`[data-city-citizen="${id}"]`);
    assert.equal((await snapshot()).inspectedPerson,id);
    pass('one inspiration, one debit, selected resident',{id,faithCost:cost,before:p0,after:p1});

    await saves();
    const savedPerson=await person(id);
    assert.equal(savedPerson.attempts,p1.attempts);
    const a=await createNamed('QA A after inspiration');
    await screenshot('named-saves');
    await click(`[data-save-action="delete"][data-id="${a}"]`);
    await click('[data-save-action="cancel"]');
    assert.ok((await evaluate('workerQA.list()')).some(e=>e.id===a));
    const disposable=await createNamed('QA disposable');
    await click(`[data-save-action="delete"][data-id="${disposable}"]`);
    await click(`[data-save-action="confirm-delete"][data-id="${disposable}"]`);
    await waitFor(`![...document.querySelectorAll('[data-save-action="load"]')].some(e=>e.dataset.id===${JSON.stringify(disposable)}) && !!document.querySelector('[data-save-form="create"] button:not(:disabled)')`);
    assert.ok(!(await evaluate('workerQA.list()')).some(e=>e.id===disposable));
    await click('[data-save-action="close"]');
    pass('named snapshot, cancel deletion, confirm deletion');
    const savedA=await evaluate(`workerQA.read(${JSON.stringify(a)})`),savedB=await evaluate(`workerQA.read(${JSON.stringify(b)})`);
    const expectedRosterA=await roster(a),expectedRosterB=await roster(b);
    await fs.writeFile(path.join(destination,mode+'-roster-normalization.json'),JSON.stringify({normalizedField:'work',rawIdentityFields:12,cityA:expectedRosterA.changed,cityB:expectedRosterB.changed},null,2)+'\n');
    assert.notEqual(savedA.silver,savedB.silver);

    await runTime();await hold();await saves();await load(b);
    const loadedB=await snapshot();
    assert.equal(loadedB.paused,true);assert.equal(loadedB.speed,1);assert.equal(loadedB.inspectedPerson,null);
    const rosterB=assertRoster((await roster()).rows,expectedRosterB.rows);
    assertStored(loadedB,savedB);assert.equal((await person(id)).attempts,p0.attempts);
    await release();await verifyStill(loadedB);
    const gateBeforeReload=await evaluate('workerQAGate.stats()');
    const originalRuntime=await evaluate('workerQA.status()');
    if(mode==='worker'){
      assert.ok(gateBeforeReload.released>=3);
      assert.ok(originalRuntime.applied>0);
      assert.ok(originalRuntime.discarded>=3);
      assert.equal(originalRuntime.fallbacks,0);
      console.log('before reload',JSON.stringify(originalRuntime));
    }
    pass(mode==='worker'?'load B while A step in flight, reject late A reply':'load B after A runs at 4×',{silver:loadedB.silver,cargoOwners:loadedB.cargo.length,roster:rosterB,worker:gateBeforeReload,runtime:originalRuntime,startup:mode==='worker'?await evaluate('workerQAGate.startup()'):undefined});
    await runTime();await click('#pause');
    await saves();await load(a);
    const restored=await snapshot();assertStored(restored,savedA);assert.deepEqual(await person(id),savedPerson);
    const archives=(await evaluate('workerQA.list()')).filter(e=>e.kind==='archive');
    assert.equal(archives.length,2);
    const rosterA=assertRoster((await roster()).rows,expectedRosterA.rows);
    pass('return to A from B; both archived, identity and cargo restored',{archives:archives.length,cargoOwners:restored.cargo.length,roster:rosterA});
    await send('Page.navigate',{url});
    await waitFor('globalThis.workerQA?.state().loaded&&workerQA.state().people===1004');
    const rosterAfterReload=assertRoster((await roster()).rows,expectedRosterA.rows);
    assertStored(await snapshot(),savedA);assert.deepEqual(await person(id),savedPerson);
    await runTime();
    if(mode==='worker')await waitFor('workerQA.status().applied>0',150);
    await click('#pause');
    assert.equal((await person(id)).attempts,p1.attempts);
    pass('reload browser, resume saved city at 4×',{roster:rosterAfterReload});
    assert.deepEqual(browser.errors,[]);
    const stats=await evaluate('workerQAGate.stats()'),status=await evaluate('workerQA.status()');
    if(mode==='worker'){assert.ok(status.enabled);assert.ok(status.applied>0);assert.equal(status.fallbacks,0);}
    else assert.equal(stats.created,0);
    await fs.writeFile(path.join(destination,mode+'.json'),JSON.stringify({mode,fixture,checks,status,worker:stats,errors:browser.errors},null,2)+'\n');
  }catch(e){
    let state,html,worker;
    try{state=await snapshot();worker=await evaluate('({status:workerQA.status(),transport:workerQAGate.stats()})');html=await evaluate('document.querySelector("dialog[open] h2")?.textContent');}catch{}
    console.error(mode,'failed after',checks.map(c=>c.name),{state:state&&{...state,cargo:state.cargo.length,freight:state.freight.length},dialog:html});
    await fs.writeFile(path.join(destination,mode+'-failure.json'),JSON.stringify({error:e.message,checks,worker,dialog:html},null,2)+'\n');
    throw e;
  }finally{await browser.close();}
}
function assertStored(live,expected){
  for(const key of ['population','seed','silver','time','faith','cargo','freight','people','buildings'])assert.deepEqual(live[key],expected[key],key);
}

function assertRoster(current,saved){
  assert.equal(current.length,saved.length);
  current.forEach((resident,i)=>assert.deepEqual(resident,saved[i],'saved identity, kinship and assignment at row '+i));
  return {count:current.length,sha256:createHash('sha256').update(JSON.stringify(current)).digest('hex')};
}
