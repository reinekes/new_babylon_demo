import {buildingKey,isOperational,levelOf} from './definitions.js';
import {innateProfession,professionForBuilding,canStaffBuilding,professionRole} from './professions.js';
import {inspirationReason,inspireCitizen} from './management.js';
import {isDinnerTime,hourOf} from './wellbeing.js';
import {motionRateFor} from './calendar.js';

export const advancedTemple=b=>!!b&&isOperational(b)&&(b.type==='ziggurat'||b.type==='shrine'&&levelOf(b)>=2);
export const mentorTrainee=(s,b)=>s.citizens.find(c=>c.calling==='priest'&&c.work===buildingKey(b)&&c.age>=16);
export function trainMentor(s,b){
 const priest=advancedTemple(b)&&s.buildings.includes(b)&&mentorTrainee(s,b);
 if(!priest||s.mentor||s.event||s.lost||s.funeral)return {ok:false,reason:'Нужен свободный жрец в развитом храме'};
 s.mentor={temple:buildingKey(b),priest:priest.id,training:4,stage:'training',declined:[]};
 return {ok:true};
}
export function mentorDecision(s,id,action){
 const m=s.mentor;
 if(!m||m.stage!=='ready'||m.candidate!==id)return {ok:false,reason:'Просьба уже закрыта'};
 if(action==='later'){m.later=true;return {ok:true};}
 const c=s.citizens.find(c=>c.id===id);
 if(!c||innateProfession(s,c)!==m.profession||c.calling||!['inspire','decline'].includes(action)||!s.citizens.some(p=>p.id===m.priest&&p.calling==='priest')||
    !s.buildings.some(b=>buildingKey(b)===m.temple&&advancedTemple(b)))return {ok:false,reason:'Встреча недоступна'};
 const result=action==='inspire'?inspireCitizen(s,id,m.profession):{ok:true};
 if(result.ok){
  if(!result.success)m.declined.push(id);
  m.stage='return';
 }
 return result;
}
export const freeForTemple=(c,minAge=16)=>c.age>=minAge&&c.health>=65&&c.hunger<30&&!c.guardPost&&!c.clinic&&!c.site&&!c.school&&!c.waterTrip&&
 !c.floodShelter&&!c.fireShelter&&!c.pantryTrip&&!c.freightCart&&!c.districtJob&&!c.saleJob&&!c.tradeJob&&
 !c.craftSite&&!c.seedField&&!c.commonMealTarget&&!c.manualGathering&&!c.clothingTarget&&!c.memorialMove&&
 !Object.values(c.cargo||{}).some(Boolean)&&!Object.values(c.buildCargo||{}).some(Boolean);
export function validMentor(s){
 const m=s.mentor;
 if(m===undefined)return !s.citizens.some(c=>c.phase==='templeVisit');
 if(!m||!Number.isSafeInteger(m.priest)||typeof m.temple!=='string'||!Number.isFinite(m.training)||m.training<0||m.training>4||
  !Array.isArray(m.declined)||!m.declined.every(Number.isSafeInteger)||!['training','search','meet','escort','ready','return'].includes(m.stage))return false;
 const paired=!['training','search'].includes(m.stage);
 if(!['next','until','waitUntil'].every(k=>m[k]===undefined||Number.isFinite(m[k])))return false;
 if(paired){
  if(!Number.isFinite(m.until))return false;
  const c=s.citizens.find(c=>c.id===m.candidate);
  if(!Number.isSafeInteger(m.candidate)||m.candidate===m.priest||!m.profession||c&&innateProfession(s,c)!==m.profession)return false;
 }
 return s.citizens.every(c=>c.phase!=='templeVisit'||(c.id===m.priest||paired&&c.id===m.candidate)&&Array.isArray(c.route)&&Number.isInteger(c.routeIndex)&&c.routeIndex>=0&&c.routeIndex<=c.route.length);
}

// Use the workforce router for both participants. Never reserve a resident
// while they still have an errand, a load, or a family obligation.
export function advanceMentor(s,dt,ctx,busy,trip,step){
 const m=s.mentor;
 if(!m)return;
 const p=s.citizens.find(c=>c.id===m.priest),b=ctx.buildings.get(m.temple);
 const c=m.candidate===undefined?null:s.citizens.find(c=>c.id===m.candidate);
 const available=a=>a&&freeForTemple(a)&&!busy(a.id)&&!(a.diningUntil>s.simTime);
 function release(){
  for(const a of [p,c])if(a?.phase==='templeVisit')trip(s,a,a.home,'toHome',ctx);
 }
 if(!advancedTemple(b)||p?.calling!=='priest'||m.stop){release();delete s.mentor;return;}
 const interrupted=isDinnerTime(s.simTime)||s.funeral||s.event||s.festival;
 if(m.stage==='training'){
  if(interrupted||!available(p)){release();return;}
  if(['home','working','resting'].includes(p.phase)||p.phase==='toWork'&&p.work===m.temple)trip(s,p,m.temple,'templeVisit',ctx);
  if(p.phase!=='templeVisit')return;
  const arrived=step(s,p,dt,ctx);
  if(arrived===false){release();return;}
  if(arrived){
   m.training=Math.max(0,m.training-dt);
   if(!m.training)m.stage='search';
  }
  return;
 }
 if(m.stage==='search'){
  if(interrupted||!available(p)){release();return;}
  if(s.simTime<m.next||!['templeVisit','working','home','resting'].includes(p.phase))return;
  m.next=s.simTime+1;
  const port=ctx.ports.get(m.temple),component=ctx.network.components.get(port?.key);
  if(component===undefined){release();return;}
  const budget=Math.min(32,(20-hourOf(s.simTime))*2.5)*motionRateFor(s);
  const options=[];
  const length=route=>route.reduce((n,v,i)=>i?n+Math.hypot(v.x-route[i-1].x,v.y-route[i-1].y):0,0);
  for(const a of s.citizens){
   if(a===p||a.calling||a.pendingRole||m.declined.includes(a.id)||!['home','resting','working'].includes(a.phase)||!available(a))continue;
   const profession=innateProfession(s,a);
   if(!profession||a.workplace&&!canStaffBuilding({...a,calling:profession,role:professionRole(profession)},ctx.buildings.get(a.workplace))||inspirationReason(s,a.id,profession))continue;
   const key=a.phase==='working'?a.work:a.home;
   if(ctx.network.components.get(ctx.ports.get(key)?.key)!==component)continue;
   const travel=Math.hypot(a.x-p.x,a.y-p.y)+Math.hypot(a.x-port.x,a.y-port.y);
   if(travel>budget)continue;
   const rank=travel-(professionForBuilding(ctx.buildings.get(a.work)?.type)===profession?2:0);
   options.push({a,key,profession,rank});
  }
  for(const {a,key,profession} of options.sort((x,y)=>x.rank-y.rank)){
   // Preview both approaches and the shared return on the real road network.
   const priest={...p},guest={...a};
   trip(s,priest,key,'templeVisit',ctx);
   trip(s,guest,key,'templeVisit',ctx);
   if(priest.phase!=='templeVisit'||guest.phase!=='templeVisit')continue;
   const back={...priest,...priest.route.at(-1)};
   trip(s,back,m.temple,'templeVisit',ctx);
   if(back.phase!=='templeVisit'||Math.max(length(priest.route),length(guest.route))+length(back.route)>budget)continue;
   for(const [actor,path] of [[p,priest],[a,guest]]){
    actor.route=path.route;actor.routeIndex=path.routeIndex;actor.phase='templeVisit';
   }
   Object.assign(m,{candidate:a.id,profession,stage:'meet',until:s.simTime+32});
   return;
  }
  if(p.phase==='templeVisit'&&s.simTime>=(m.waitUntil??=s.simTime+6))release();
  return;
 }
 const together=p.phase==='templeVisit'&&c?.phase==='templeVisit';
 if(m.stage==='ready'&&c&&!c.calling){
  if(interrupted||!together||!available(c)||!available(p)||s.simTime>=m.until)release();
  return;
 }
 if(!together||interrupted||!available(p)||!available(c)||c.calling||m.stage==='return'||s.simTime>=m.until){
  release();
  delete m.candidate;delete m.profession;delete m.later;delete m.until;delete m.waitUntil;
  m.stage='search';m.next=s.simTime+3;
  return;
 }
 const first=step(s,p,dt,ctx),second=step(s,c,dt,ctx);
 if(first===false||second===false){m.stage='return';return;}
 if(!first||!second)return;
 if(m.stage==='meet'){
  trip(s,p,m.temple,'templeVisit',ctx);
  c.route=p.route.map(point=>({...point}));c.routeIndex=p.routeIndex;
  m.stage='escort';
 }else{m.stage='ready';m.until=s.simTime+5;}
}
