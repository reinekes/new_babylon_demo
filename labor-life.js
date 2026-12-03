import {motionRateFor} from './calendar.js';
import {isWorkplaceOpen} from './work-schedule.js';
import {productionOutputFits} from './building-inventory.js';
import {extractableCourts,extractionKinds,extractionSources,isExtractionCourt} from './extraction-courts.js';
import {availableExtractionSources,extractionStock} from './extraction-stock.js';
import {dressingClaim,dressingSeconds,harvestApron} from './harvest-handling.js';
import {footprintSize} from './footprints.js';
import {toolWorkMultiplier} from './axe-kit.js';
import {advanceReedBeds} from './reed-stock.js';
import {forestOpen} from './forest-stock.js';
import {stoneRemaining} from './mineral-stock.js';
import {fisheryKey,fisheryStock} from './fishery-stock.js';
import {isStrictSumer} from './scenario-profiles.js';
import {fishingWaterTargets,validFishingWaterTarget} from './fishing-water.js';
import {manualGatheringActivity} from './manual-gathering.js';
import {naturalAnimalsFor,naturalFishFor} from './fauna.js';
import {catPettingPairs} from './pests.js';
import {isDryPoint,worldWidth,worldHeight} from './world.js';
import {BUILDINGS,buildingKey,isOperational} from './definitions.js';

export const GATHERING_TYPES=['logging','quarry','hunting','fishing'];
const kindFor={logging:'tree',quarry:'rock'},clamp=n=>Math.max(0,Math.min(1,n));
const localLegs=new WeakMap();
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function initializeGathering(s){s.gathering??={features:[],jobs:[],kills:[]};return s.gathering;}
export function clearGround(s,p,ignoreBuilding=null){return isDryPoint(s,p.x,p.y)&&!s.buildings.some(b=>b!==ignoreBuilding&&!isExtractionCourt(b)&&!['field','garden','canal','bridge'].includes(b.type)&&Math.abs(p.x-b.x)<.43&&Math.abs(p.y-b.y)<.43);}
export function gatheringPathClear(s,a,b,ignoreBuilding=null){const steps=Math.max(1,Math.ceil(distance(a,b)*18));for(let i=0;i<=steps;i++)if(!clearGround(s,{x:a.x+(b.x-a.x)*i/steps,y:a.y+(b.y-a.y)*i/steps},ignoreBuilding))return false;return true;}
function pointNear(s,origin,radius,angle){return {x:origin.x+Math.cos(angle)*radius,y:origin.y+Math.sin(angle)*radius};}
function featureTargets(s,b,origin){
 const g=initializeGathering(s),kind=kindFor[b.type],prefix=`${kind}:${buildingKey(b)}:`;
 let features=g.features.filter(f=>f.id.startsWith(prefix));if(features.length)return features;
 for(let i=0;i<12&&features.length<4;i++){const p=pointNear(s,origin,.32+(i%3)*.15,i*2.399);if(!clearGround(s,p)||!gatheringPathClear(s,origin,p))continue;
  const f={id:prefix+features.length,kind,...p,health:1,felledAt:null,recoverAt:null};g.features.push(f);features.push(f);
 }return features;
}
function stance(s,c,target,reach=.15){const d=distance(c,target)||1,p={x:target.x+(c.x-target.x)/d*reach,y:target.y+(c.y-target.y)/d*reach};return clearGround(s,p)&&gatheringPathClear(s,c,p)?p:null;}
function fishAvailable(state,target){
 if(!isStrictSumer(state))return true;
 const stock=fisheryStock(state,fisheryKey(state,target));
 return !stock.resting&&stock.stock>1e-8;
}
function nearbyFish(state,origin){
 return [...naturalFishFor(state),...fishingWaterTargets(state,origin)]
  .filter(target=>distance(origin,target)<3);
}
function fishingStand(state,from,target,jobs=[]){
 for(let d=.23;d<1.7;d+=.09)for(let i=0;i<12;i++){
  const p=pointNear(state,target,d,i*Math.PI/6);
  // Allow room for both feet on the sloping edge of the bank.
  if(clearGround(state,p)&&[[.13,0],[-.13,0],[0,.13],[0,-.13]].every(([dx,dy])=>isDryPoint(state,p.x+dx,p.y+dy))&&gatheringPathClear(state,from,p)&&jobs.every(j=>distance(j.stand,p)>.18))return p;
 }
 return null;
}
export function fisheryOptions(state,origin){
 if(!origin||!isStrictSumer(state))return [];
 const choices=new Map();
 for(const target of nearbyFish(state,origin)){
  const key=fisheryKey(state,target);
  if(!choices.has(key)&&fishingStand(state,origin,target))choices.set(key,fisheryStock(state,key));
 }
 return [...choices].map(([key,status])=>({key,...status}));
}
function newJob(s,c,b,origin){
 const g=initializeGathering(s),reserved=new Set(g.jobs.filter(j=>j.citizen!==c.id).map(j=>j.target.id));let target=null,stand=null;
 if(isExtractionCourt(b)&&extractableCourts.has(b.type)){
  const sites=availableExtractionSources(s,b);
  // Give each worker an available plot before sharing a plot. Each approach
  // ends inside the open court with room left between the two workers.
  choose:for(const occupied of [false,true])for(const p of sites){
   const inUse=g.jobs.some(j=>j.work===c.work&&j.source?.x===p.x&&j.source?.y===p.y);
   if(inUse!==occupied)continue;
   for(let i=0;i<8;i++){
    const id=`deposit:${p.x},${p.y}:${i}`;
    if(reserved.has(id))continue;
    const q=pointNear(s,p,.31,i*Math.PI/4);
    if(!clearGround(s,q)||!gatheringPathClear(s,c,q)||!gatheringPathClear(s,origin,q))continue;
    target={id,kind:extractionKinds[b.type],x:p.x,y:p.y};stand=q;break choose;
   }
  }
 }else if(kindFor[b.type]){
  const options=featureTargets(s,b,origin).filter(f=>f.health>0&&!reserved.has(f.id)).sort((a,b)=>distance(c,a)-distance(c,b));
  for(const f of options){const p=stance(s,c,f);if(p){target={id:f.id,kind:f.kind,x:f.x,y:f.y};stand=p;break;}}
 }else if(b.type==='hunting'){
  const killed=new Set(g.kills.filter(k=>k.hauler!==undefined||s.simTime<k.respawnAt).map(k=>k.id));
  const prey=naturalAnimalsFor(s).filter(a=>a.kind==='gazelle'&&!reserved.has(a.id)&&!killed.has(a.id)&&distance(origin,a)<6).sort((a,b)=>distance(c,a)-distance(c,b));
  for(const a of prey){const p=stance(s,c,a,.65);if(p&&gatheringPathClear(s,p,a)&&gatheringPathClear(s,a,origin)){target={id:a.id,kind:a.kind,x:a.x,y:a.y};stand=p;break;}}
 }else if(b.type==='fishing'){
  const fish=nearbyFish(s,origin).filter(a=>!reserved.has(a.id)).sort((a,b)=>distance(c,a)-distance(c,b));
  for(const a of fish){
   if(!fishAvailable(s,a))continue;
   stand=fishingStand(s,origin,a,g.jobs);
   if(stand){target={id:a.id,kind:'fish',x:a.x,y:a.y};break;}
  }
 }
 if(!target||!stand)return null;
 const source=target.id.startsWith('deposit:')?{x:target.x,y:target.y}:null;
 const job={citizen:c.id,work:c.work,kind:b.type,target,stand,origin:{x:origin.x,y:origin.y},stage:b.type==='fishing'?'gear':'approach',progress:0,...source?{source}:{}};g.jobs.push(job);return job;
}
function move(s,c,to,dt,rate){const d=distance(c,to),step=Math.min(d,dt*motionRateFor(s)*.65*Math.max(.5,rate));if(d>1e-8){c.x+=(to.x-c.x)*step/d;c.y+=(to.y-c.y)*step/d;}return d-step<1e-6;}
/** Actual local work trip. A load can only be collected once its target was worked. */
export function workGathering(s,c,b,dt,rate,origin){
 const court=isExtractionCourt(b)&&extractableCourts.has(b.type);
 if(!court&&b.type==='quarry'&&stoneRemaining(s,b.x,b.y)<=1e-8)return false;
 if(!court&&b.type==='logging'&&!forestOpen(s,b)){
  const g=initializeGathering(s);
  g.jobs=g.jobs.filter(j=>j.citizen!==c.id);c.workElapsed=0;return false;
 }
 const g=initializeGathering(s);let j=g.jobs.find(j=>j.citizen===c.id);
 const stock=j?.source&&extractionStock(s,j.source,extractionKinds[b.type]);
 if(j&&(j.work!==c.work||j.kind==='fishing'&&!fishAvailable(s,j.target)||stock&&(stock.resting||stock.stock<=1e-8))){g.jobs=g.jobs.filter(v=>v!==j);j=null;c.workElapsed=0;}
 if(!j)j=newJob(s,c,b,origin||c);if(!j)return false;
 if(j.stage==='gear'){
  if(!move(s,c,j.origin,dt,rate))return false;
  j.progress=clamp(j.progress+dt*rate/.85);
  if(j.progress>=1){j.stage='approach';j.progress=0;}
  return false;
 }
 if(j.stage==='retrieve'){
  // A worker has to reach the fallen animal before its food and hide become cargo.
  const dx=j.stand.x-j.target.x,dy=j.stand.y-j.target.y,d=Math.hypot(dx,dy)||1;
  const pickup={x:j.target.x+dx/d*.065,y:j.target.y+dy/d*.065};
  if(!move(s,c,pickup,dt,rate))return false;
  j.progress=clamp(j.progress+dt*rate/.65);
  if(j.progress<1)return false;
  const kill=g.kills.find(k=>k.id===j.target.id&&!k.taken);
  g.jobs=g.jobs.filter(v=>v!==j);c.workElapsed=0;
  if(!kill)return false;
  return {...j.origin,prey:kill.id};
 }
 if(j.stage==='approach'){if(move(s,c,j.stand,dt,rate))j.stage='working';return false;}
 c.workElapsed=Math.min(BUILDINGS[b.type].workTime,c.workElapsed+dt*rate*toolWorkMultiplier(b));j.progress=clamp(c.workElapsed/BUILDINGS[b.type].workTime);
 if(j.progress<1)return false;
 if(b.type==='hunting'){
  // The same living actor falls; this ID cannot yield a second load until recovery.
  if(g.kills.some(k=>k.id===j.target.id&&s.simTime<k.respawnAt)){g.jobs=g.jobs.filter(v=>v!==j);c.workElapsed=0;return false;}
  g.kills.push({...j.target,time:s.simTime,respawnAt:s.simTime+180});
  j.stage='retrieve';j.progress=0;return false;
 }else if(kindFor[b.type]&&!j.source){
  const f=g.features.find(f=>f.id===j.target.id);if(!f||f.health<=0){g.jobs=g.jobs.filter(v=>v!==j);c.workElapsed=0;return false;}
  f.health=Math.max(0,f.health-(b.type==='logging'?1:.2));if(f.health<1e-7){f.health=0;f.felledAt=s.simTime;f.recoverAt=s.simTime+(b.type==='logging'?120:180);}
 }
 // Collect at the target, then carry the actual load back over the same dry leg.
 g.jobs=g.jobs.filter(v=>v!==j);c.workElapsed=0;return j.kind==='fishing'?{...j.origin,fishery:fisheryKey(s,j.target),bite:{x:j.target.x,y:j.target.y}}:j.source?{...j.origin,source:j.source}:j.origin;
}
export function advanceGathering(s){
 advanceReedBeds(s);
 const g=initializeGathering(s),active=new Set(s.buildings.filter(isOperational).filter(b=>GATHERING_TYPES.includes(b.type)||isExtractionCourt(b)&&extractableCourts.has(b.type)).map(buildingKey));
 const signature=s.buildings.map(b=>`${b.type}:${b.x},${b.y}`).join('|');let paths=localLegs.get(s);if(paths?.signature!==signature){paths={signature,legs:new WeakMap()};localLegs.set(s,paths);}
 g.jobs=g.jobs.filter(j=>{if(!active.has(j.work)||!s.citizens.some(c=>c.id===j.citizen&&c.work===j.work&&c.phase==='working'))return false;if(!paths.legs.has(j))paths.legs.set(j,clearGround(s,j.stand)&&gatheringPathClear(s,j.origin,j.stand));return paths.legs.get(j);});
 g.features=g.features.filter(f=>active.has(f.id.split(':')[1]));
 for(const f of g.features)if(f.recoverAt!==null&&s.simTime>=f.recoverAt){f.health=1;f.felledAt=null;f.recoverAt=null;}
 g.kills=g.kills.filter(k=>{
  if(k.hauler!==undefined&&!s.citizens.some(c=>c.id===k.hauler&&(c.phase==='toWorkshop'||c.phase==='blocked')&&c.cargo?.hides>0))delete k.hauler;
  return k.hauler!==undefined||s.simTime<k.respawnAt||g.jobs.some(j=>j.stage==='retrieve'&&j.target.id===k.id);
 });
}
/** Read-only renderer contract; no rewards, moves or writes occur in a view. */
export function actorWorkActivity(s,c,pettingPairs,workplaces){
 if(c.activity)return c.activity;
 if(c.hangingFishElapsed!==undefined&&c.phase==='working'){
  const b=workplaces?.get(c.work)||s.buildings.find(b=>buildingKey(b)===c.work);
  if(b?.fishRack?.batch){const mid=(footprintSize(b)-1)/2,a=harvestApron(b.x+mid,b.y+mid,c,c.id);
   return {kind:'fishing',task:'hang-fish',stage:'working',progress:clamp(c.hangingFishElapsed/1.5),stand:{x:a.middle.x+a.dx*.18/6,y:a.middle.y+a.dy*.18/6},target:{x:a.middle.x+a.dx*.69/6,y:a.middle.y+a.dy*.69/6}};
  }
 }
 const landing=c.fishingLanding;
 if(landing&&c.phase==='toWorkshop')return {kind:'fishing',task:'land-fish',stage:'working',target:landing.target,progress:clamp(landing.elapsed/fishingLandingSeconds(landing)),firstBlessed:landing.firstBlessed,blessed:landing.blessed};
 const catchLoad=dressingClaim(s,c);
 if(catchLoad){
  if(c.phase==='blocked'||c.routeIndex<c.route.length)return {kind:'gathering',task:'haul-game',stage:'carry',prey:catchLoad.id};
  const b=workplaces?.get(c.work)||s.buildings.find(b=>buildingKey(b)===c.work);
  if(b){const mid=(footprintSize(b)-1)/2,a=harvestApron(b.x+mid,b.y+mid,c,c.id);
   return {kind:'gathering',task:'dress-game',stage:'working',prey:catchLoad.id,stand:a.stand,target:a.surface,progress:clamp(c.workElapsed/dressingSeconds)};}
 }
 const manual=manualGatheringActivity(s,c);if(manual)return manual;
 const j=c.phase==='working'&&s.gathering?.jobs.find(j=>j.citizen===c.id&&j.work===c.work);
 const building=j&&(workplaces?.get(j.work)||s.buildings.find(b=>buildingKey(b)===j.work));
 if(j&&s.calendarDaysPerMonth===1&&GATHERING_TYPES.includes(j.kind)&&!isWorkplaceOpen(j.kind,s.simTime))return {kind:'gathering',task:j.kind,stage:'waiting'};
 if(j&&j.stage!=='approach'){
  const b=building;
  if(b?.workshopStock&&!productionOutputFits(s,b))return {kind:'gathering',task:b.type,stage:'waiting',target:b};
 }
 if(j?.stage==='gear'){
  const b=building,mid=(footprintSize(b)-1)/2;
  const a=harvestApron(b.x+mid,b.y+mid,j.origin,c.id);
  return {kind:'fishing',task:'take-rod',stage:'working',progress:j.progress,stand:a.stand,target:a.surface};
 }
 if(j?.stage==='retrieve')return {kind:'gathering',task:'lift-game',stage:'working',progress:j.progress,target:j.target};
 if(j)return {kind:j.source&&['clay','reed','garden'].includes(j.kind)?'gathering':j.kind,task:j.kind,target:j.target,progress:j.progress,stage:j.stage==='working'&&j.progress>.8?'strike':j.stage};
 const pair=(pettingPairs||catPettingPairs(s)).find(p=>p.citizenId===c.id);return pair?{kind:'petting',target:{x:pair.x,y:pair.y},progress:((s.simTime||0)%3)/3,stage:'working'}:null;
}
export function fishingLandingSeconds(landing){return landing.firstBlessed?8:1.8;}
export function validateGathering(s,{recoverFishingGear=false}={}){
 const g=s.gathering,finite=(n,min=0,max=1e9)=>Number.isFinite(n)&&n>=min&&n<=max,point=p=>p&&finite(p.x,-.5,worldWidth(s)-.5)&&finite(p.y,-.5,worldHeight(s)-.5),unique=a=>new Set(a).size===a.length;
 if(!g||!Array.isArray(s.citizens)||!Array.isArray(s.buildings)||!Array.isArray(g.features)||!Array.isArray(g.jobs)||!Array.isArray(g.kills)||g.features.length>worldWidth(s)*worldHeight(s)*4||g.jobs.length>s.population||g.kills.length>128)return false;
 for(const c of s.citizens){
  if(c.hangingFishElapsed!==undefined&&!finite(c.hangingFishElapsed,0,1.5))return false;
  const q=c.fishingLanding;if(q===undefined)continue;
  if(!q||!point(q.target)||typeof q.firstBlessed!=='boolean'||typeof q.blessed!=='boolean'||q.firstBlessed&&!q.blessed||!finite(q.elapsed,0,fishingLandingSeconds(q)))return false;
 }
 if(!unique(g.features.map(f=>f.id))||!unique(g.jobs.map(j=>j.citizen))||!unique(g.kills.map(k=>k.id)))return false;
 if(g.features.some(f=>typeof f.id!=='string'||!/^((tree)|(rock)):\d+,\d+:[0-3]$/.test(f.id)||!['tree','rock'].includes(f.kind)||!point(f)||!finite(f.health,0,1)||(f.felledAt!==null&&!finite(f.felledAt,0,s.simTime+.1))||(f.recoverAt!==null&&!finite(f.recoverAt))||((f.health===0)!==(f.recoverAt!==null))))return false;
 if(g.kills.some(k=>typeof k.id!=='string'||!/^gazelle-\d+$/.test(k.id)||k.kind!=='gazelle'||!point(k)||!finite(k.time,0,s.simTime+.1)||!finite(k.respawnAt,k.time, k.time+180.001)||k.taken!==undefined&&k.taken!==true||k.hauler!==undefined&&(!k.taken||!Number.isInteger(k.hauler)||!s.citizens.some(c=>c.id===k.hauler))))return false;
 const natural=new Map(naturalAnimalsFor(s).map(a=>[a.id,a]));
 if(!unique(g.jobs.map(j=>j.target?.id)))return false;
 const retryGear=new Set();
 const invalid=g.jobs.some(j=>{
  const building=s.buildings.find(b=>buildingKey(b)===j.work&&b.type===j.kind),court=isExtractionCourt(building)&&extractableCourts.has(j.kind);
  if(!Number.isInteger(j.citizen)||!s.citizens.some(c=>c.id===j.citizen&&c.work===j.work)||typeof j.work!=='string'||!building||!GATHERING_TYPES.includes(j.kind)&&!court||!point(j.target)||typeof j.target.id!=='string'||!point(j.stand)||!point(j.origin)||!(['approach','working','return'].includes(j.stage)||j.stage==='gear'&&j.kind==='fishing'||j.stage==='retrieve'&&j.kind==='hunting'&&g.kills.some(k=>k.id===j.target.id&&!k.taken))||!finite(j.progress,0,1))return true;
  if(!clearGround(s,j.stand))return true;
  if(!gatheringPathClear(s,j.origin,j.stand)){
   // Older crews sometimes chose a bank from their previous position before collecting the rod.
   // The next live gathering tick would cancel this unstarted trip through its own yard.
   if(!recoverFishingGear||j.kind!=='fishing'||j.stage!=='gear'||j.progress!==0||j.source!==undefined||
    distance(j.origin,building)>.71||!validFishingWaterTarget(s,j.target,j.origin,j.stand)||!gatheringPathClear(s,j.origin,j.stand,building))return true;
   retryGear.add(j);return false;
  }
  if(j.source!==undefined){
   if(!court||!j.source||Object.keys(j.source).length!==2||j.target.kind!==extractionKinds[j.kind])return true;
   const {x,y}=j.source,standIndex=Number(j.target.id.slice(-1));
   if(j.target.id!==`deposit:${x},${y}:${standIndex}`||!Number.isInteger(standIndex)||standIndex<0||standIndex>7)return true;
   return !extractionSources(s,building).some(p=>p.x===x&&p.y===y&&p.x===j.target.x&&p.y===j.target.y)||distance(j.stand,pointNear(s,j.target,.31,standIndex*Math.PI/4))>1e-7;
  }
  if(kindFor[j.kind])return !g.features.some(f=>f.id===j.target.id&&f.kind===kindFor[j.kind]&&f.health>0&&f.x===j.target.x&&f.y===j.target.y);
  if(j.kind==='fishing'&&j.target.id.startsWith('fish:water:'))return !validFishingWaterTarget(s,j.target,j.origin,j.stand);
  return natural.get(j.target.id)?.kind!==(j.kind==='hunting'?'gazelle':'fish')||j.target.kind!==(j.kind==='hunting'?'gazelle':'fish');
 });
 if(invalid)return false;
 if(retryGear.size)g.jobs=g.jobs.filter(j=>!retryGear.has(j));
 return true;
}
