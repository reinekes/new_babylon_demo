import {advancedTemple,freeForTemple} from './temple-mentor.js';
import {innateProfession,professionMatchesTask,PROFESSIONS} from './professions.js';
import {motionRateFor} from './calendar.js';
import {hourOf,isDinnerTime} from './wellbeing.js';

export const lessonDuration=4;
const craft=id=>!!PROFESSIONS[id]?.buildings?.length&&!['priest','healer','carrier','watercarrier'].includes(id);
export function toggleSchool(s){
 const m=s.mentor;
 if(!m||m.training||m.stop||s.event||s.lost||s.funeral)return {ok:false,reason:'Нужен обученный наставник'};
 m.schoolOpen=!m.schoolOpen;
 return {ok:true};
}
export function validSchool(s){
 const l=s.templeLesson;
 if(s.mentor?.nextLesson!==undefined&&!Number.isFinite(s.mentor.nextLesson))return false;
 if(s.mentor?.graduate!==undefined&&!Number.isSafeInteger(s.mentor.graduate))return false;
 if(s.mentor?.schoolOpen!==undefined&&typeof s.mentor.schoolOpen!=='boolean')return false;
 if(l!==undefined&&(!l||!s.mentor||!craft(l.craft)||!Number.isSafeInteger(l.teacher)||!Number.isSafeInteger(l.pupil)||
  l.teacher===l.pupil||![l.teacher,l.pupil].every(id=>id!==s.mentor.priest&&id!==s.mentor.candidate)||
  !Number.isFinite(l.progress)||l.progress<0||l.progress>=lessonDuration))return false;
 if(l){
  const pupil=s.citizens.find(c=>c.id===l.pupil);
  if(pupil&&(pupil.age<10||pupil.apprenticeship||innateProfession(s,pupil)!==l.craft))return false;
 }
 return s.citizens.every(c=>(c.phase!=='templeLesson'||l&&(l.teacher===c.id||l.pupil===c.id)&&
  Array.isArray(c.route)&&Number.isInteger(c.routeIndex)&&c.routeIndex>=0&&c.routeIndex<=c.route.length)&&
  (c.apprenticeship===undefined||craft(c.apprenticeship?.craft)&&c.apprenticeship.craft===innateProfession(s,c)&&
   Number.isSafeInteger(c.apprenticeship.teacher)&&c.apprenticeship.teacher!==c.id&&Number.isFinite(c.apprenticeship.at)&&c.apprenticeship.at>=0&&c.apprenticeship.at<=s.simTime));
}

export function advanceSchool(s,dt,ctx,busy,trip,step){
 const m=s.mentor,l=s.templeLesson;
 if(!m?.schoolOpen&&!l)return;
 const open=m?.schoolOpen&&!m.stop&&!m.training&&advancedTemple(ctx.buildings.get(m.temple))&&
  !isDinnerTime(s.simTime)&&!s.funeral&&!s.event&&!s.festival;
 const available=c=>c&&freeForTemple(c,10)&&!busy(c.id)&&!(c.diningUntil>s.simTime)&&c.id!==m?.candidate&&c.id!==m?.priest;
 if(l){
  const teacher=s.citizens.find(c=>c.id===l.teacher),pupil=s.citizens.find(c=>c.id===l.pupil);
  const pair=[teacher,pupil];
  if(open&&pair.every(c=>available(c)&&c.phase==='templeLesson')&&teacher.calling===l.craft&&
    (!pupil.calling||pupil.calling===l.craft)&&innateProfession(s,pupil)===l.craft){
   const arrived=pair.map(c=>step(s,c,dt,ctx));
   if(!arrived.includes(false)){
    if(!arrived.every(Boolean))return;
    l.progress+=dt;
    if(l.progress<lessonDuration)return;
    pupil.apprenticeship={craft:l.craft,teacher:teacher.id,at:s.simTime};
    m.graduate=pupil.id;
   }
  }
  for(const c of pair)if(c?.phase==='templeLesson')trip(s,c,c.home,'toHome',ctx);
  delete s.templeLesson;
  return;
 }
 if(!open||s.simTime<m.nextLesson)return;
 m.nextLesson=s.simTime+1;
 const timeLeft=(20-hourOf(s.simTime))*2.5-lessonDuration;
 if(timeLeft<=0)return;
 const port=ctx.ports.get(m.temple);
 if(!port)return;
 const budget=timeLeft*motionRateFor(s),teachers=new Map(),pupils=[];
 // First keep the closest reachable teacher for each discipline. Preview
 // journeys on detached records so rejected pairs keep their assignments.
 for(const c of s.citizens){
  if(c.age<10||c.age>=25&&c.age<30||c.age>=30&&!c.calling)continue;
  if(!['home','resting','working','toWork'].includes(c.phase)||Math.hypot(c.x-port.x,c.y-port.y)>budget||!available(c))continue;
  const master=c.age>=30;
  const role=master?c.calling:innateProfession(s,c);
  if(!craft(role))continue;
  if(master){
   const job=ctx.buildings.get(c.work||c.workplace);
   if(!job||!professionMatchesTask(c,job.type))continue;
  }else if(c.apprenticeship||c.calling&&c.calling!==role)continue;
  const actor={...c};
  trip(s,actor,m.temple,'templeLesson',ctx);
  if(actor.phase!=='templeLesson')continue;
  const distance=actor.route.reduce((n,v,i,r)=>i?n+Math.hypot(v.x-r[i-1].x,v.y-r[i-1].y):0,0);
  if(distance>budget)continue;
  const entry={c,actor,distance,role};
  if(!master)pupils.push(entry);
  else if(!teachers.has(role)||teachers.get(role).distance>distance)teachers.set(role,entry);
 }
 const pupil=pupils.filter(p=>teachers.has(p.role)).sort((a,b)=>a.distance-b.distance||a.c.id-b.c.id)[0];
 if(!pupil)return;
 const teacher=teachers.get(pupil.role);
 for(const {c,actor} of [teacher,pupil]){
  c.phase='templeLesson';c.route=actor.route;c.routeIndex=actor.routeIndex;
 }
 s.templeLesson={teacher:teacher.c.id,pupil:pupil.c.id,craft:pupil.role,progress:0};
}
