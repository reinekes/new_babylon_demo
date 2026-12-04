// From a checkout containing both revisions:
// node scripts/benchmark-porter-assignments.mjs 81d68c28 WORKTREE
// Optional positional arguments: save file, measured frames, real seconds/frame, warmup frames.
// Only temporary copies are instrumented. This replay measures dispatch counts and physical freight.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const [before,after='WORKTREE',save='roadmap/evidence/2026-12-02/settlement/year202-pop1004.json',
 framesText='180',secondsText=String(1/30),warmText='60']=process.argv.slice(2);
assert.ok(before,'Specify the baseline Git revision, then a candidate revision or WORKTREE');
const frames=Number(framesText),seconds=Number(secondsText),warmup=Number(warmText);
assert.ok(Number.isInteger(frames)&&frames>0&&Number.isInteger(warmup)&&warmup>=0&&Number.isFinite(seconds)&&seconds>0);
const speed=4,raw=readFileSync(resolve(root,save),'utf8');
const sha=str=>createHash('sha256').update(str).digest('hex');
const digest=value=>sha(JSON.stringify(value));
const temp=mkdtempSync(join(tmpdir(),'new-babylon-porters-'));

function git(...args){
 return execFileSync('git',args,{cwd:root,maxBuffer:40*1024*1024});
}
function prepare(revision,target){
 mkdirSync(target);
 const paths=['package.json',':(top,glob)*.js',':(top,glob)game3d/*.js',':(top,glob)district3d/*.js'];
 let source=revision;
 if(revision==='WORKTREE'){
  const files=git('ls-files','-z','--',...paths).toString().split('\0').filter(Boolean);
  for(const name of files){
   mkdirSync(dirname(join(target,name)),{recursive:true});
   copyFileSync(join(root,name),join(target,name));
  }
 }else{
  source=git('rev-parse','--verify','--end-of-options',revision+'^{commit}').toString().trim();
  const archive=git('archive',source,'--',...paths);
  execFileSync('tar',['-xf','-','-C',target],{input:archive});
 }
 const workforceFile=join(target,'workforce.js'),districtFile=join(target,'district-logistics.js');
 let workforce=readFileSync(workforceFile,'utf8'),district=readFileSync(districtFile,'utf8');
 const hashes={workforce:sha(workforce),districtLogistics:sha(district),householdInitiative:sha(readFileSync(join(target,'household-initiative.js')))};
 function replaceOnce(text,marker,replacement){
  assert.equal(text.split(marker).length,2,'Instrumentation marker must occur exactly once: '+marker);
  return text.replace(marker,()=>replacement);
 }
 const sync='export function syncCitizens(s){',globalPass='while(s.citizens.length>s.population)';
 workforce=replaceOnce(workforce,sync,sync+"globalThis.porterReplay.counts.sync++;");
 workforce=replaceOnce(workforce,globalPass,"globalThis.porterReplay.counts.full++;"+globalPass);
 const local='function dispatchReleasedPorters(s,ctx,cache,laborKind,released){';
 if(workforce.includes(local)){
  workforce=replaceOnce(workforce,local,local+`
   const counts=globalThis.porterReplay.counts;counts.attempted++;
   const accepted=replayDispatch(s,ctx,cache,laborKind,released);if(accepted)counts.local++;
   return accepted;
  }
  function replayDispatch(s,ctx,cache,laborKind,released){`);
 }
 const deposit='function deposit(s,c,ctx){';
 workforce=replaceOnce(workforce,deposit,deposit+`
  const order=c.districtJob||0,store=c.store,previous={...c.cargo};
  const result=replayDeposit(s,c,ctx);
  for(const [resource,load] of Object.entries(previous)){
   const delivered=load-(c.cargo[resource]||0);
   if(delivered>0)globalThis.porterReplay.record('deposit',c.id,order,resource,delivered,store);
  }
  return result;
 }
 function replayDeposit(s,c,ctx){`);
 const pickup='export function districtPickup(s,c){';
 district=replaceOnce(district,pickup,pickup+`
  const order=c.districtJob||0,store=c.store,load=replayPickup(s,c);
  if(load>0)globalThis.porterReplay.record('pickup',c.id,order,Object.keys(c.cargo)[0],load,store);
  return load;
 }
 function replayPickup(s,c){`);
 writeFileSync(workforceFile,workforce);
 writeFileSync(districtFile,district);
 return {revision:source,sourceHashes:hashes};
}

async function replay(revision,dir){
 const source=prepare(revision,dir);
 const zero=()=>({sync:0,full:0,attempted:0,local:0});
 let frame=-warmup;
 const events=[],counts=zero(),checkpoints=[],timeline=[];
 const originalCargo=new Map();
 function record(type,id,order,resource,amount,store){
  events.push([frame,type,id,order,resource,amount,store]);
  if(type!=='deposit')return;
  const owned=originalCargo.get(id);
  if(owned?.order===order&&owned.resource===resource)owned.remaining=Math.max(0,owned.remaining-amount);
 }
 globalThis.porterReplay={counts,record};
 const {decode,encode,advanceFrame,getCityEvent,resolveEvent}=await import(pathToFileURL(join(dir,'engine.js')));
 const {validateDistricts}=await import(pathToFileURL(join(dir,'district-logistics.js')));
 const s=decode(raw);
 assert.ok(s,'The supplied save must load on this revision');
 for(const person of s.citizens){
  if(!person.districtJob)continue;
  const loaded=Object.entries(person.cargo).filter(([,n])=>n>0);
  if(!loaded.length)continue;
  assert.equal(loaded.length,1,'A district order carries one resource');
  const [resource,remaining]=loaded[0];
  originalCargo.set(person.id,{order:person.districtJob,resource,remaining});
 }
 const at=new Set([0,1,5,20,60,120,frames]);
 function step(){
  const event=getCityEvent(s);
  if(event)resolveEvent(s,'skip',event);
  advanceFrame(s,seconds,speed);
  if(!originalCargo.size)return;
  let found=0;
  for(const person of s.citizens){
   const load=originalCargo.get(person.id);
   if(!load||load.remaining<=1e-7)continue;
   found++;
   assert.ok(person.districtJob===load.order&&(person.cargo[load.resource]||0)+1e-7>=load.remaining,
    'Original cargo changed hands before delivery for resident '+person.id+' at frame '+frame);
  }
  const expected=[...originalCargo.values()].filter(load=>load.remaining>1e-7).length;
  assert.equal(found,expected,'A resident vanished with undelivered freight at frame '+frame);
 }
 function sample(){
  const queue=s.district.jobs.map(q=>[q.id,q.resource,q.amount,q.remaining,q.cancelled,q.delivered]);
  const owners=s.citizens.filter(c=>c.districtJob).map(c=>[c.id,c.districtJob,c.cargo]);
  timeline.push([frame,digest(queue),digest(owners),s.deliveries]);
  if(!at.has(frame))return;
  assert.ok(validateDistricts(s),'Freight ledger imbalance at frame '+frame);
  checkpoints.push({frame,simTime:s.simTime,population:s.population,counts:{...counts},
   saveSha256:sha(encode(structuredClone(s))),queueSha256:digest(s.district.jobs),ownersSha256:digest(owners),
   identitiesSha256:digest(s.citizens.map(c=>[c.id,c.home,c.parents,c.partner,c.age,c.name,c.role,c.workplace])),
   assignmentsSha256:digest(s.citizens.map(c=>[c.id,c.work,c.site,c.siteDuty,c.districtJob,c.store,c.saleJob,c.tradeJob])),
   resourcesSha256:digest(s.resources),deliveries:s.deliveries,loaded:owners.filter(([, ,cargo])=>Object.values(cargo).some(n=>n>0)).length});
 }
 for(;frame<0;frame++)step();
 Object.assign(counts,zero());
 sample();
 for(frame=1;frame<=frames;frame++){step();sample();}
 const stillWithOwner=[...originalCargo.values()].filter(load=>load.remaining>1e-7).length;
 const initialLoads={count:originalCargo.size,delivered:originalCargo.size-stillWithOwner,stillWithOwner};
 const transactions={};
 for(const [tick,type,, ,resource,n] of events){
  if(tick<=0)continue;
  const row=transactions[type+'/'+resource]??={count:0,amount:0};
  row.count++;row.amount+=n;
 }
 return {source,checkpoints,initialLoads,transactions,timeline,events};
}

try{
 const a=await replay(before,join(temp,'before')),b=await replay(after,join(temp,'after'));
 const summary=({timeline,events,...report})=>({...report,freightFramesSha256:digest(timeline),
  operations:events.length,measuredOperations:events.filter(([tick])=>tick>0).length,operationsSha256:digest(events)});
 const changedCheckpoints=a.checkpoints.map((c,i)=>({frame:c.frame,changed:Object.keys(c).filter(k=>k!=='counts'&&c[k]!==b.checkpoints[i][k])}));
 console.log(JSON.stringify({fixture:save,fixtureSha256:sha(raw),node:process.version,speed,frames,warmup,realSecondsPerFrame:seconds,
  before:summary(a),after:summary(b),comparison:{identicalFreightFrames:digest(a.timeline)===digest(b.timeline),
  identicalOperations:digest(a.events)===digest(b.events),changedCheckpoints}},null,2));
}finally{
 rmSync(temp,{recursive:true,force:true});
 delete globalThis.porterReplay;
}
