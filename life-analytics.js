import {ensureHouseEntityId,recordHealingNameEvidence} from './causal-facts.js';
import {isStrictSumer} from './scenario-profiles.js';
import {isResidence,citizenName,BUILDINGS,buildingKey,isOperational} from './definitions.js';
import {mealCycle,mealRation,workRate,residentMood} from './wellbeing.js';
import {displayName,syncCitizenEpithets} from './citizen-epithets.js';
import {PROFESSION_NAMES,professionRole} from './professions.js';

// The simulation worker owns its city between commands. This transient stamp
// lets replication skip the archive when no simulation hook has written to it.
const archiveRevisions=new WeakMap();
export const lifeArchiveRevision=archive=>archiveRevisions.get(archive)||0;
const touchArchive=archive=>archiveRevisions.set(archive,lifeArchiveRevision(archive)+1);

export const LIFE_HISTORY_LIMIT=160;
export const LIFE_CAUSE_NAMES={oldAge:'Старость',starvation:'Голод',violence:'Гибель в столкновении',unknown:'Причина неизвестна'};
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const finite=(n,min=0,max=1e12)=>Number.isFinite(n)&&n>=min&&n<=max;
const tick=s=>s.tick||0;
const epithetRecord=c=>({...c.epithet?{epithet:{...c.epithet}}:{},...c.epithetHistory?{epithetHistory:c.epithetHistory.map(row=>({...row}))}:{}});
const identity=(c,s)=>({id:c.id,name:citizenName(c.id),age:c.age??null,sex:c.sex??null,parents:[...(c.parents||[])],partner:c.partner??null,generation:c.generation||1,home:c.home||null,firstSeenTick:tick(s),bornTick:null,diedTick:null,cause:null,...epithetRecord(c)});

export function personalMemory(s,id){
 const help=s.godhood?.firstWaterHelp;
 if(!help||!Number.isFinite(help.deliveredAt))return null;
 const {helperId,recipientId,home,amount,deliveredAt}=help;
 const fact={cause:'neighbor-water',helperId,recipientId,home,amount,deliveredAt};
 const role=id===helperId?'helper':id===recipientId?'recipient':null;
 if(role)return {fact,role,interpretation:help.interpretations?.[role]??null};
 const heard=s.lifeAnalytics?.people.find(p=>p.id===id)?.waterStory;
 return heard?{fact,role:'listener',interpretation:null,tellerId:heard.tellerId,heardAt:heard.time}:null;
}

function waterStoryKnownAt(help,person){
 if(!person)return Infinity;
 if(person.id===help.helperId||person.id===help.recipientId)return help.deliveredAt;
 return person.waterStory?.time??Infinity;
}
export function tellWaterStoryAtDinner(s,diners,archiveById){
 const help=s.godhood?.firstWaterHelp;
 if(!isStrictSumer(s)||!Number.isFinite(help?.deliveredAt)||diners.length<2)return;
 const records=new Map(diners.map(c=>[c.id,archiveById.get(c.id)])),day=mealCycle(s.simTime);
 for(const child of diners){
  if(child.age<4||child.id===help.helperId||child.id===help.recipientId)continue;
  const listener=records.get(child.id);
  if(!listener||listener.waterStory)continue;
  const teller=child.parents?.map(id=>records.get(id)).find(p=>waterStoryKnownAt(help,p)<s.simTime&&(!p.waterStory||p.waterStory.day<day));
  if(teller){touchArchive(s.lifeAnalytics);listener.waterStory={tellerId:teller.id,tick:tick(s),time:s.simTime,day};}
 }
}

/** Explicit simulation hooks only. Views below never initialise/mutate state.
 * Missing old-save ancestors stay unknown: an ID is not evidence of a life. */
export function initializeLifeAnalytics(s){
 if(s.lifeAnalytics!==undefined)return s.lifeAnalytics;
 s.lifeAnalytics={version:1,startedTick:tick(s),baseline:{births:s.demography?.births||0,deaths:s.deaths||0},people:(s.citizens||[]).map(c=>identity(c,s)),history:[]};
 return s.lifeAnalytics;
}
export function syncLifeAnalytics(s){
 const a=initializeLifeAnalytics(s);touchArchive(a);const byId=new Map(a.people.map(p=>[p.id,p]));
 for(const c of s.citizens||[]){let p=byId.get(c.id);if(!p){p=identity(c,s);a.people.push(p);byId.set(c.id,p);}if(p.diedTick!==null)continue;Object.assign(p,{age:c.age??null,sex:c.sex??null,parents:[...(c.parents||[])],partner:c.partner??null,generation:c.generation||1,home:c.home||null,...epithetRecord(c)});}
 const living=new Set((s.citizens||[]).map(c=>c.id));for(const p of a.people)if(p.diedTick===null&&!living.has(p.id)){p.diedTick=tick(s);p.cause='unknown';}
 return a;
}
export function recordLifeBirth(s,c){const a=initializeLifeAnalytics(s);touchArchive(a);let p=a.people.find(p=>p.id===c.id);if(!p){p=identity(c,s);a.people.push(p);}if(p.diedTick===null)p.bornTick??=tick(s);return p;}
export function recordMedicalRecovery(s,healer,patient){
 if(!isStrictSumer(s)||healer.id===patient.id)return;
 const archive=initializeLifeAnalytics(s);touchArchive(archive);
 const findOrAdd=c=>{
  let person=archive.people.find(p=>p.id===c.id);
  if(!person){person=identity(c,s);archive.people.push(person);}
  return person;
 };
 const recipient=findOrAdd(patient);
 if(recipient.medicalRecovery?.tick===tick(s))return;
 recipient.medicalRecovery={id:healer.id,tick:tick(s)};
 findOrAdd(healer).medicalAid={id:patient.id,tick:tick(s)};
 recordHealingNameEvidence(s,healer,patient);
}

function recordFamilyMemorial(s,c,p){
 if(!isStrictSumer(s)||p.cause==='unknown')return;
 const home=s.buildings.find(b=>isResidence(b)&&isOperational(b)&&buildingKey(b)===c.home);
 if(!home)return;
 const skills=[];
 if(c.builderSkill?.projects>0)skills.push({kind:'builder',level:c.builderSkill.level});
 if(c.medicine?.practice>0)skills.push({kind:'healer',level:c.medicine.level});
 p.memorial={home:buildingKey(home),homeId:ensureHouseEntityId(s,home),built:home.built?{...home.built}:null,skills};
}

export function familyMemorialsAt(s,home){
 if(!isResidence(home))return [];
 const built=home.built??null;
 return (s.lifeAnalytics?.people||[]).filter(p=>{
  const m=p.memorial;
  return m?.home===buildingKey(home)&&(m.homeId!==undefined?m.homeId===home.waterEntityId:built===null?m.built===null:m.built&&['year','season','elapsed','order'].every(k=>built[k]===m.built[k]));
 });
}

const isMemorialRelative=(record,person)=>!!record&&(
 record.partner===person.id||record.parents.includes(person.id)||person.parents?.includes(record.id));

export function prepareMemorialMove(s,c,destination){
 if(!isStrictSumer(s)||c.phase!=='home'||c.age<16||c.memorialMove||c.commonMealTarget||c.clinic||c.school||c.floodShelter||c.districtJob||c.saleJob||c.tradeJob||c.waterTrip||c.pantryTrip||c.craftSite||c.seedField||c.clothingTarget!==undefined||Object.values(c.cargo||{}).some(n=>n>0)||Object.values(c.buildCargo||{}).some(n=>n>0))return false;
 const origin=s.buildings.find(b=>buildingKey(b)===c.home),target=buildingKey(destination);
 if(!origin||target===c.home||!isResidence(destination)||!isOperational(destination))return false;
 const record=familyMemorialsAt(s,origin).find(p=>isMemorialRelative(p,c)&&!s.citizens.some(other=>other.memorialMove?.id===p.id));
 if(!record)return false;
 const sourceId=ensureHouseEntityId(s,origin),targetId=ensureHouseEntityId(s,destination);
 touchArchive(s.lifeAnalytics);record.memorial.homeId=sourceId;
 c.memorialMove={id:record.id,source:c.home,sourceId,target,targetId};
 return true;
}

export function finishMemorialMove(s,c){
 const move=c.memorialMove;
 if(!move)return;
 const destination=s.buildings.find(b=>isResidence(b)&&isOperational(b)&&buildingKey(b)===move.target);
 const record=s.lifeAnalytics?.people.find(p=>p.id===move.id);
 const originMatches=move.sourceId===undefined||record?.memorial?.homeId===move.sourceId&&
  s.buildings.some(b=>isResidence(b)&&b.waterEntityId===move.sourceId&&buildingKey(b)===move.source);
 const targetMatches=move.targetId===undefined||destination?.waterEntityId===move.targetId;
 if(destination&&originMatches&&targetMatches&&isMemorialRelative(record,c)&&c.home===move.target&&record?.memorial?.home===move.source){
  touchArchive(s.lifeAnalytics);record.memorial.home=move.target;
  if(move.targetId!==undefined)record.memorial.homeId=move.targetId;
  record.memorial.built=destination.built?{...destination.built}:null;
 }
 delete c.memorialMove;
}

function validateMemorial(s,p){
 const m=p.memorial;
 if(m===undefined)return true;
 return isStrictSumer(s)&&p.diedTick!==null&&p.cause!=='unknown'&&m&&typeof m.home==='string'&&/^\d+,\d+$/.test(m.home)&&
  (m.built===null||m.built&&integer(m.built.year)&&m.built.year>=1&&integer(m.built.season)&&m.built.season<4&&finite(m.built.elapsed,0,45)&&integer(m.built.order)&&(m.built.year-1)*4+m.built.season<=tick(s))&&
  Array.isArray(m.skills)&&m.skills.length<=2&&new Set(m.skills.map(v=>v?.kind)).size===m.skills.length&&m.skills.every(v=>v&&['builder','healer'].includes(v.kind)&&integer(v.level)&&v.level>=1&&v.level<=(v.kind==='healer'?5:3));
}

export function recordLifeDeath(s,c,cause='unknown'){
 const a=initializeLifeAnalytics(s);touchArchive(a);let p=a.people.find(p=>p.id===c.id);if(!p){p=identity(c,s);a.people.push(p);}if(p.diedTick!==null)return p;
 // Call before deletion, while age, home and kinship are still available.
 if(c.age!==undefined)p.age=c.age;if(c.parents)p.parents=[...c.parents];if(c.partner!==undefined)p.partner=c.partner;
 const home=s.buildings.find(b=>isResidence(b)&&buildingKey(b)===c.home);
 Object.assign(p,epithetRecord(c));p.diedTick=tick(s);p.cause=Object.hasOwn(LIFE_CAUSE_NAMES,cause)?cause:'unknown';p.home=c.home||p.home;
 p.deathEvidence={time:Number.isFinite(s.simTime)?s.simTime:0,phase:typeof c.phase==='string'?c.phase.slice(0,80):null,home:c.home||null,workplace:typeof(c.workplace||c.work)==='string'?(c.workplace||c.work).slice(0,80):null,x:Number.isFinite(c.x)?c.x:null,y:Number.isFinite(c.y)?c.y:null,health:c.health??null,hunger:c.hunger??null,thirst:c.thirst??null,missedMeals:c.missedMeals??null,mealEaten:c.mealEaten??null,mealRequired:mealRation(c),lastMealQuality:c.lastMealQuality??null,homeFood:home?(home.pantry||0):null,homeMilk:home?(home.householdStock?.milk||0):null,homeWater:home?(home.water||0):null,cityFood:Number.isFinite(s.resources?.food)?s.resources.food:null,cityWater:Number.isFinite(s.resources?.water)?s.resources.water:null};
 recordFamilyMemorial(s,c,p);return p;
}
function validateDeathEvidence(e,p,s){
 if(e===undefined)return true;
 const validKey=value=>value===null||typeof value==='string'&&/^\d+,\d+$/.test(value);
 const validStock=value=>value===null||finite(value,0,1e12);
 return !!e&&finite(e.time,0,s.simTime)&&
  (e.phase===null||typeof e.phase==='string'&&e.phase.length<=80)&&validKey(e.home)&&
  (e.workplace===null||typeof e.workplace==='string'&&e.workplace.length<=80)&&
  (e.x===null||Number.isFinite(e.x)&&Math.abs(e.x)<=1e6)&&(e.y===null||Number.isFinite(e.y)&&Math.abs(e.y)<=1e6)&&
  ['health','hunger','thirst'].every(k=>e[k]===null||finite(e[k],0,100))&&
  (e.missedMeals===null||integer(e.missedMeals)&&e.missedMeals<=1e6)&&
  (e.mealEaten===null||finite(e.mealEaten,0,100))&&finite(e.mealRequired,0,100)&&
  (e.lastMealQuality===null||finite(e.lastMealQuality,0,1))&&
  ['homeFood','homeMilk','homeWater','cityFood','cityWater'].every(k=>validStock(e[k]))&&
  (e.home===null||e.home===p.home);
}
export function snapshotLifeAnalytics(s){
 syncCitizenEpithets(s);
 const a=syncLifeAnalytics(s),m=lifeAnalytics(s),row={tick:tick(s),population:m.population,children:m.ages.children,adults:m.ages.adults,elders:m.ages.elders,births:m.births,deaths:m.deaths,causes:{...m.causes},health:m.average.health,mood:m.average.mood,hunger:m.average.hunger,thirst:m.average.thirst,faith:m.average.faith};
 if(a.history.at(-1)?.tick===row.tick)a.history[a.history.length-1]=row;else a.history.push(row);
 if(a.history.length>LIFE_HISTORY_LIMIT)a.history.splice(0,a.history.length-LIFE_HISTORY_LIMIT);return row;
}
export function validateLifeAnalytics(s){
 const a=s.lifeAnalytics;if(!a||a.version!==1||!integer(a.startedTick)||a.startedTick>tick(s)||!a.baseline||!integer(a.baseline.births)||!integer(a.baseline.deaths)||!Array.isArray(a.people)||a.people.length>100000||!Array.isArray(a.history)||a.history.length>LIFE_HISTORY_LIMIT)return false;
 const ids=new Map(),living=new Set((s.citizens||[]).map(c=>c.id));
 for(const p of a.people){if(!p||!integer(p.id)||(integer(s.demography?.nextId)&&p.id>=s.demography.nextId)||ids.has(p.id)||typeof p.name!=='string'||p.name.length>160||!(p.age===null||finite(p.age,0,100))||![null,'m','f'].includes(p.sex)||!Array.isArray(p.parents)||![0,2].includes(p.parents.length)||new Set(p.parents).size!==p.parents.length||p.parents.some(id=>!integer(id)||id>=p.id)||!(p.partner===null||integer(p.partner)&&p.partner!==p.id)||!integer(p.generation)||p.generation<1||!(p.home===null||typeof p.home==='string'&&/^\d+,\d+$/.test(p.home))||!integer(p.firstSeenTick)||p.firstSeenTick<a.startedTick||p.firstSeenTick>tick(s)||!(p.bornTick===null||integer(p.bornTick)&&p.bornTick>=a.startedTick&&p.bornTick<=p.firstSeenTick)||!(p.diedTick===null||integer(p.diedTick)&&p.diedTick>=p.firstSeenTick&&p.diedTick<=tick(s))||!(p.diedTick===null?p.cause===null:Object.hasOwn(LIFE_CAUSE_NAMES,p.cause))||living.has(p.id)!==(p.diedTick===null)||!validateDeathEvidence(p.deathEvidence,p,s)||!validateMemorial(s,p))return false;ids.set(p.id,p);}
 if([...living].some(id=>!ids.has(id)))return false;
 for(const p of a.people)for(const evidence of [p.medicalRecovery,p.medicalAid]){
  if(evidence===undefined)continue;
  if(!isStrictSumer(s)||!evidence||!integer(evidence.id)||evidence.id===p.id||!ids.has(evidence.id)||!integer(evidence.tick)||evidence.tick<p.firstSeenTick||evidence.tick>(p.diedTick??tick(s)))return false;
 }
 const help=s.godhood?.firstWaterHelp;
 for(const p of a.people){
  const story=p.waterStory;
  if(story===undefined)continue;
  if(!isStrictSumer(s)||!Number.isFinite(help?.deliveredAt)||!story||p.id===help.helperId||p.id===help.recipientId||
   !p.parents.includes(story.tellerId)||!integer(story.tick)||story.tick<p.firstSeenTick||
   story.tick>(p.diedTick??tick(s))||!finite(story.time,help.deliveredAt,s.simTime)||story.day!==mealCycle(story.time))return false;
  const teller=ids.get(story.tellerId);
  if(!teller||story.tick<teller.firstSeenTick||story.tick>(teller.diedTick??tick(s))||waterStoryKnownAt(help,teller)>=story.time||teller.waterStory&&teller.waterStory.day>=story.day)return false;
 }
 const carried=new Set();
 for(const c of s.citizens||[]){
  const m=c.memorialMove;if(m===undefined)continue;
  const record=ids.get(m?.id);
  // Older family rites could release a memorial courier into a household water
  // trip. Keep both physical loads until that trip actually returns home.
  const ownWater=c.phase==='waterTrip'&&c.waterTrip?.station===null&&c.waterTrip.origin===c.home&&c.waterTrip.target===c.home;
  if(!m||!record?.memorial||!isStrictSumer(s)||c.age<16||!integer(m.id)||carried.has(m.id)||!isMemorialRelative(record,c)||record.memorial.home!==m.source||m.target!==c.home||m.target===m.source||!['toHome','blocked'].includes(c.phase)&&!ownWater)return false;
  const linked=m.sourceId!==undefined||m.targetId!==undefined;
  if(linked&&(!integer(m.sourceId)||m.sourceId===0||!integer(m.targetId)||m.targetId===0||m.sourceId===m.targetId||
   record.memorial.homeId!==m.sourceId||
   !s.buildings.some(b=>isResidence(b)&&b.waterEntityId===m.sourceId&&buildingKey(b)===m.source)||
   !s.buildings.some(b=>isResidence(b)&&b.waterEntityId===m.targetId&&buildingKey(b)===m.target)))return false;
  if(!linked&&record.memorial.homeId!==undefined)return false;
  carried.add(m.id);
 }
 let previous=-1,previousRow=null;for(const h of a.history){if(!h||!integer(h.tick)||h.tick<a.startedTick||h.tick>tick(s)||h.tick<=previous||!['population','children','adults','elders','births','deaths'].every(k=>integer(h[k]))||h.children+h.adults+h.elders!==h.population||!h.causes||!Object.keys(LIFE_CAUSE_NAMES).every(k=>integer(k==='violence'?h.causes[k]??0:h.causes[k]))||Object.values(h.causes).reduce((a,b)=>a+b,0)!==h.deaths||!['health','mood','hunger','thirst','faith'].every(k=>h[k]===null||finite(h[k],0,100)))return false;if(previousRow&&(h.births<previousRow.births||h.deaths<previousRow.deaths||Object.keys(LIFE_CAUSE_NAMES).some(k=>(h.causes[k]??0)<(previousRow.causes[k]??0))))return false;previous=h.tick;previousRow=h;}
 return true;
}

export function lifeAnalytics(s){
 const live=s.citizens||[],stored=s.lifeAnalytics?.people||live.map(c=>identity(c,s)),byId=new Map(live.map(c=>[c.id,c])),homes=new Map((s.buildings||[]).filter(b=>isResidence(b)).map(b=>[`${b.x},${b.y}`,b])),buildings=new Map((s.buildings||[]).map(b=>[`${b.x},${b.y}`,b]));
 const people=stored.map(p=>{const c=byId.get(p.id),home=c&&homes.get(c.home),work=c&&buildings.get(c.workplace||c.work),naming={...p,...c,name:p.name};return {...p,...epithetRecord(c||p),baseName:p.name,name:displayName(s,naming),...(c?{age:c.age,parents:[...(c.parents||[])],partner:c.partner??null,home:c.home}:{}),alive:!!c,role:c?.role||null,calling:c?.calling||null,professionLabel:c?PROFESSION_NAMES[c.calling&&professionRole(c.calling)===c.role?c.calling:c.role||'auto']||c.role:null,workplace:c?.workplace||c?.work||null,workLabel:work?BUILDINGS[work.type]?.name||work.type:null,phase:c?.phase||null,hunger:c?.hunger??null,health:c?.health??null,mood:c?residentMood(c,home):null,faith:c?.faith??null,thirst:c?.thirst??null,mealEaten:c?.mealEaten??null,mealRequired:c?mealRation(c):null,homeFood:home?(home.pantry||0):null,homeWater:home?.water??null,workRate:c&&c.age>=16?workRate(c,c.siteDuty||buildings.get(c.work)?.type||c.role,home,s):null,missedMeals:c?.missedMeals??null};});
 const ages={children:0,adults:0,elders:0},buckets=Array.from({length:9},(_,i)=>({label:i===8?'80+':`${i*10}–${i*10+9}`,count:0})),causes={oldAge:0,starvation:0,unknown:0};
 for(const c of live){ages[c.age<16?'children':c.age<55?'adults':'elders']++;buckets[Math.min(8,Math.floor((c.age||0)/10))].count++;}
 for(const p of people)if(p.diedTick!==null&&Object.hasOwn(LIFE_CAUSE_NAMES,p.cause))causes[p.cause]=(causes[p.cause]||0)+1;
 const average=Object.fromEntries(['age','health','mood','hunger','thirst','faith'].map(k=>{const values=live.map(c=>k==='mood'?residentMood(c,homes.get(c.home)):c[k]).filter(Number.isFinite);return[k,values.length?values.reduce((a,b)=>a+b,0)/values.length:null];}));
 const distribution=(key,limits,labels)=>labels.map((label,i)=>({label,count:live.filter(c=>Number.isFinite(c[key])&&c[key]>=(limits[i-1]??-Infinity)&&c[key]<(limits[i]??Infinity)).length}));
 const distributions={health:distribution('health',[60,85],['Ниже 60%','60–84%','85–100%']),hunger:distribution('hunger',[10,30],['Меньше 10%','10–29%','30% и выше']),thirst:distribution('thirst',[10,30],['Меньше 10%','10–29%','30% и выше']),faith:distribution('faith',[25,50,75],['Меньше 25%','25–49%','50–74%','75–100%'])};
 for(const [key,rows] of Object.entries(distributions)){const missing=live.filter(c=>!Number.isFinite(c[key])).length;if(missing)rows.push({label:'Нет данных',count:missing});}
 const activity=[['working','Работают'],['carrying','С грузом'],['travel','В пути'],['care','Лечатся / учатся'],['rest','Дома / отдыхают'],['blocked','Путь закрыт'],['child','Дети'],['other','Другие занятия']].map(([key,label])=>({key,label,count:0}));
 const load=c=>Object.values(c.cargo||{}).some(n=>n>0)||Object.values(c.buildCargo||{}).some(n=>n>0)||(c.waterTrip?.load||0)>0||['pantryFood','seedFood','clothingLoad','craftAmount','craftWool','craftCloth'].some(k=>c[k]>0);
 for(const c of live){const key=c.age<16?'child':['working','manualGathering','constructing'].includes(c.phase)?'working':load(c)?'carrying':c.phase==='blocked'?'blocked':c.clinic||c.school||['treatment','studying'].includes(c.phase)?'care':['home','resting'].includes(c.phase)?'rest':/^(to|return)/.test(c.phase||'')?'travel':'other';activity.find(r=>r.key===key).count++;}
 const roles=new Map();for(const c of live.filter(c=>c.age>=16)){const role=c.calling&&professionRole(c.calling)===c.role?c.calling:c.role||'auto',label=PROFESSION_NAMES[role]||role;roles.set(role,{key:role,label,count:(roles.get(role)?.count||0)+1});}
 const households=[...new Set(live.map(c=>c.home).filter(Boolean))],inspired=live.filter(c=>c.calling&&c.calling!=='auto').length;
 return {people,population:live.length,ages,buckets,average,distributions,activity,professions:[...roles.values()].sort((a,b)=>b.count-a.count||a.label.localeCompare(b.label,'ru')),inspired,uninspired:live.length-inspired,households:households.length,partnered:live.filter(c=>c.partner!==null&&c.partner!==undefined&&byId.has(c.partner)).length,births:people.filter(p=>p.bornTick!==null).length,deaths:people.filter(p=>p.diedTick!==null).length,causes,workers:live.filter(c=>c.age>=16).length,working:live.filter(c=>['working','manualGathering','constructing'].includes(c.phase)).length,hungry:live.filter(c=>(c.hunger||0)>=30).length,thirsty:live.filter(c=>(c.thirst||0)>=30).length,ill:live.filter(c=>(c.health??100)<60).length,history:(s.lifeAnalytics?.history||[]).map(h=>({...h,causes:{...h.causes}})),startedTick:s.lifeAnalytics?.startedTick??tick(s),baseline:{...(s.lifeAnalytics?.baseline||{births:0,deaths:0})}};
}
/** Flat generation rows carry parent links for connecting branches. Limits protect
 * UI against damaged saves and very large pedigrees; the persistent registry stays whole. */
export function familyTree(s,id,{maxDepth=8,maxNodes=250,model=null}={}){
 const m=model||lifeAnalytics(s),byId=new Map(m.people.map(p=>[p.id,p])),children=new Map();for(const p of m.people)for(const parent of p.parents){if(!children.has(parent))children.set(parent,[]);children.get(parent).push(p.id);}
 const person=n=>byId.get(n)||{id:n,name:`Житель #${n}`,unknown:true,parents:[],alive:false},selected=byId.get(id);if(!selected)return {selected:null,ancestors:[],descendants:[],partner:null,siblings:[],truncated:false};
 let truncated=false;const walk=direction=>{const seen=new Set([id]),queue=[{id,depth:0}],out=[];for(let i=0;i<queue.length;i++){const at=queue[i],next=direction==='up'?person(at.id).parents:children.get(at.id)||[];for(const n of next){if(seen.has(n))continue;if(at.depth>=maxDepth||out.length>=maxNodes){truncated=true;continue;}seen.add(n);const node={...person(n),depth:at.depth+1,via:at.id};out.push(node);queue.push(node);}}return out;};
 return {selected,ancestors:walk('up'),descendants:walk('down'),partner:selected.partner===null?null:person(selected.partner),siblings:m.people.filter(p=>p.id!==id&&p.parents.some(n=>selected.parents.includes(n))),truncated};
}
