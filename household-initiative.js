import {reservedArrivalBeds,shelterHome} from './arrival-hospitality.js';
import {ensureHouseEntityId} from './causal-facts.js';
import {DAY_SECONDS} from './city-life.js';
import {MONTH_NAMES} from './calendar.js';
import {cityActivityReason,cityCommandReason} from './city-command-lock.js';
import {BUILDINGS,buildingKey,isResidence,capacityOf,isOperational} from './definitions.js';
import {build,canBuild} from './engine.js';
import {projectedStoreStock,stockStores} from './inventory.js';
import {floodFootprint,floodPhase} from './river-flood.js';
import {isStrictSumer} from './scenario-profiles.js';
import {networkFor} from './workforce.js';

const refuse=reason=>({ok:false,reason});
const homeKey=/^\d+,\d+$/;

function components(s,options){
 const network=networkFor(s,options);
 return new Map(network.ports.filter(p=>!p.building.siteKey).map(p=>[buildingKey(p.building),network.components.get(p.key)]));
}

export function householdInitiativeFrom(project,home){
 return !!project&&isResidence(home)&&project.source===buildingKey(home)&&
  (project.sourceId===undefined||project.sourceId===home.waterEntityId);
}

export const householdInitiativeReserved=(project,first)=>!!project&&!project.settled&&first?.partner===project.members[1];

export function householdAwaitingFamily(s,building){
 const project=building.householdInitiative;
 return !!project&&householdInitiativeReserved(project,s.citizens.find(c=>c.id===project.members[0]));
}

export function immediateRelatives(a,b){
 return a.parents.includes(b.id)||b.parents.includes(a.id)||a.parents.some(id=>b.parents.includes(id));
}

export function householdMovingFamily(s,first,partner){
 const dependents=s.citizens.filter(child=>{
  if(child.age>=16)return false;
  const ofFirst=child.parents.includes(first.id),ofPartner=child.parents.includes(partner.id);
  // Children of an earlier union move with their resident parent.
  return (ofFirst&&ofPartner)||(ofFirst&&child.home===first.home)||(ofPartner&&child.home===partner.home);
 });
 return [first,partner,...dependents];
}

export function householdMoveActivityReason(s,family,destination){
 for(const c of family){
  if(shelterHome(c))return 'Семья ещё не вернулась из укрытия';
  if(c.clinic)return 'Семья ждёт окончания лечения';
  if(c.school)return 'Семья ждёт окончания учёбы';
  if(c.phase==='toManualGathering'||c.phase==='manualGathering')return 'Семья ждёт окончания ручного сбора';
  if(c.phase==='festival')return 'Семья ждёт окончания работы на празднике';
  if(c.commonMealTarget||c.phase==='toEveningGame'||c.phase==='eveningGuest')return 'Семья ждёт окончания встречи';
  if(c.memorialMove)return 'Семья переносит семейную память';
  if(c.home!==destination&&(c.districtJob||c.saleJob||c.tradeJob||c.freightCart)||
   c.clothingTarget!==undefined||s.citizens.some(p=>p.clothingTarget===c.id)||c.waterTrip||c.craftSite||c.seedField||c.pantryTrip||
   Object.values(c.cargo||{}).some(n=>n>0)||Object.values(c.buildCargo||{}).some(n=>n>0))return 'Семья ждёт окончания работы или доставки';
 }
 return '';
}

export function householdMoveSiteReason(s,house,family,districtAt){
 const key=buildingKey(house);
 if(s.citizens.some(c=>c.home===key))return 'В доме пока есть жильцы';
 if(capacityOf(house)-reservedArrivalBeds(s,key)<family.length)return 'В доме пока недостаточно свободных мест для семьи';
 if(!districtAt){
  const districts=components(s,{materializeRoads:false});
  districtAt=home=>districts.get(home);
 }
 const district=districtAt(key);
 return district===undefined||family.some(c=>districtAt(c.home)!==district)?'До дома пока нет сухого пути для всей семьи':'';
}

export function householdMoveWaitingStatus(s,house,family){
 if(s.funeral)return 'Семья ждёт окончания похорон';
 const reason=householdMoveActivityReason(s,family)||householdMoveSiteReason(s,house,family);
 if(reason)return reason;
 const nextSeason=(s.season+1)%4,year=s.year+Number(nextSeason===0);
 return `Семья готова · проверка переезда: ${MONTH_NAMES[nextSeason*3]}, день 1, год ${year}`;
}

export function householdInitiative(s,source){
 if(!isStrictSumer(s)||!isResidence(source)||!isOperational(source)||!s.buildings.includes(source))return refuse('Нужен жилой двор Южного Шумера');
 const sourceKey=buildingKey(source),residents=s.citizens.filter(c=>c.home===sourceKey);
 if(!residents.length)return refuse('Во дворе пока никто не живёт');
 const occupied=new Set(s.citizens.map(c=>c.home)),byId=new Map(s.citizens.map(c=>[c.id,c]));
 const inProgress=new Set(s.buildings.flatMap(b=>householdInitiativeReserved(b.householdInitiative,byId.get(b.householdInitiative?.members[0]))?b.householdInitiative.members:[]));
 const families=residents.flatMap(c=>{
  const partner=byId.get(c.partner);
  if(c.age<16||!partner||partner.age<16)return [];
  const split=c.home!==partner.home;
  const crowded=source.type==='communalHouse'||residents.some(other=>other!==c&&other!==partner&&(
   other.partner!==null&&byId.get(other.partner)?.home===sourceKey||
   other.age>=16&&!immediateRelatives(c,other)&&!immediateRelatives(partner,other)
  ));
  if(!split&&(!crowded||c.id>partner.id))return [];
  return [householdMovingFamily(s,c,partner)];
 });
 if(!families.length)return refuse('Новый двор нужен паре, которая живёт порознь или делит дом с другими жильцами');
 const fitting=families.filter(family=>family.length<=4);
 if(!fitting.length)return refuse('В малом дворе четыре места, а семье нужно больше');
 const unreserved=fitting.filter(family=>family.every(member=>!inProgress.has(member.id)));
 if(!unreserved.length)return refuse('У семьи уже есть проект малого двора');
 const available=unreserved.filter(family=>family.every(member=>!member.floodShelter&&!member.fireShelter));
 if(!available.length)return refuse('Семья ещё не вернулась из укрытия');
 const current=components({...s,roads:[...s.roads]}),district=current.get(sourceKey);
 const connectedFamilies=available.filter(group=>district!==undefined&&group.every(c=>current.get(c.home)===district));
 if(!connectedFamilies.length)return refuse('Между домами семьи нет сухого пути');
 const canMoveInto=(b,family)=>{
  const key=buildingKey(b);
  const project=b.householdInitiative;
  return b.type==='house'&&!b.reedCamp&&current.get(key)===district&&!occupied.has(key)&&
   !householdInitiativeReserved(project,byId.get(project?.members[0]))&&
   capacityOf(b)-reservedArrivalBeds(s,key)>=family.length;
 };
 const family=connectedFamilies.find(group=>!s.buildings.some(b=>canMoveInto(b,group)));
 if(!family)return refuse('Семья может занять свободный дом в этом квартале');
 const flooded=floodPhase(s)==='active'?floodFootprint(s,s.riverFlood):null;
 const allStores=stockStores(s),materials=['clay','reed'];
 const stock=Object.fromEntries(materials.map(k=>[k,projectedStoreStock(s,k,allStores)]));
 let reason='Рядом нет свободного участка с проходом к семье и складу';
 for(let ring=1;ring<=3;ring++)for(let dx=-ring;dx<=ring;dx++){
  const dy=ring-Math.abs(dx);
  for(const offset of dy?[-dy,dy]:[0]){
   const x=source.x+dx,y=source.y+offset,key=buildingKey({x,y});
   if(flooded?.has(key)||s.roads.some(r=>[r.a,r.b].some(p=>p.x===x&&p.y===y)))continue;
   const blocked=canBuild(s,'house',x,y,true,0,{householdInitiative:true});
   if(blocked)continue;
   const site={type:'house',x,y,level:1,starterHut:true};
   const preview=components({...s,buildings:[...s.buildings,site],roads:[...s.roads]}),group=preview.get(key);
   if(group===undefined||family.some(c=>preview.get(c.home)!==group))continue;
   const stores=allStores.filter(b=>preview.get(buildingKey(b))===group);
   if(!stores.length)continue;
   if(materials.some(k=>stores.reduce((sum,b)=>sum+stock[k].get(buildingKey(b)),0)<BUILDINGS.house[k])){
    reason='На доступных складах мало глины или тростника';
    continue;
   }
   return {ok:true,x,y,members:family.map(c=>c.id),source:sourceKey,sourceRef:source,eligibleStores:new Set(stores.map(buildingKey)),cost:BUILDINGS.house};
  }
 }
 return refuse(reason);
}

export function approveHouseholdInitiative(s,source,offer){
 const reason=cityCommandReason(s);
 if(reason)return refuse(reason);
 const now=householdInitiative(s,source);
 if(!now.ok)return now;
 if(!offer?.ok||offer.sourceRef!==source||offer.source!==now.source||offer.x!==now.x||offer.y!==now.y||
  !Array.isArray(offer.members)||offer.members.length!==now.members.length||
  now.members.some((id,i)=>offer.members[i]!==id))return refuse('Условия изменились. Открой предложение заново');
 return startHouseholdInitiative(s,source,now);
}

function startHouseholdInitiative(s,source,offer,autonomous=false){
 const project={source:offer.source,members:offer.members,startedAt:s.simTime,...autonomous?{autonomous:true}:{}};
 const result=build(s,'house',offer.x,offer.y,0,{eligibleStores:offer.eligibleStores,householdInitiative:project});
 if(!result.ok)return result;
 project.sourceId=ensureHouseEntityId(s,source);
 if(autonomous){
  s.news.unshift({title:'Семья начала строить малый двор',text:`Семья из двора ${offer.source} зарезервировала материалы для участка ${offer.x}, ${offer.y}.`,kind:'build',year:s.year,season:s.season,tick:s.tick});
  s.news=s.news.slice(0,80);
 }
 return {ok:true,key:buildingKey(offer)};
}

export function setAutonomousHousing(s,enabled){
 if(!isStrictSumer(s)||typeof enabled!=='boolean')return refuse('Настройка доступна в Южном Шумере');
 const reason=cityCommandReason(s);
 if(reason)return refuse(reason);
 if(!enabled&&!s.householdBuildingPolicy)return {ok:true};
 s.householdBuildingPolicy??={enabled:false,lastDay:-1};
 s.householdBuildingPolicy.enabled=enabled;
 return {ok:true};
}

const housingDay=s=>Math.floor((s.simTime+1e-8)/DAY_SECONDS);
export function autonomousHousingBoundary(s){
 return s.householdBuildingPolicy?.enabled?(housingDay(s)+1)*DAY_SECONDS-s.simTime:Infinity;
}

export function advanceAutonomousHousing(s){
 const policy=s.householdBuildingPolicy;
 if(!policy?.enabled||!isStrictSumer(s)||s.event||s.funeral||s.lost||cityActivityReason(s))return;
 const day=housingDay(s);
 if(policy.lastDay===day)return;
 policy.lastDay=day;
 if(s.buildings.some(b=>b.householdInitiative&&b.construction?.kind==='new')||
  s.resources.clay<BUILDINGS.house.clay||s.resources.reed<BUILDINGS.house.reed)return;
 for(const home of s.buildings){
  if(!isResidence(home)||!isOperational(home))continue;
  const offer=householdInitiative(s,home);
  if(offer.ok&&startHouseholdInitiative(s,home,offer,true).ok)return;
 }
}

export function validateHouseholdInitiatives(s){
 const policy=s.householdBuildingPolicy;
 if(policy!==undefined&&(!isStrictSumer(s)||!policy||Object.keys(policy).length!==2||typeof policy.enabled!=='boolean'||
  !Number.isSafeInteger(policy.lastDay)||policy.lastDay< -1||policy.lastDay>housingDay(s)))return false;
 return s.buildings.every(b=>{
  const p=b.householdInitiative;
  if(p===undefined)return true;
  return isStrictSumer(s)&&b.type==='house'&&b.starterHut===true&&p&&typeof p.source==='string'&&homeKey.test(p.source)&&p.source!==buildingKey(b)&&
   Array.isArray(p.members)&&p.members.length>=2&&p.members.length<=4&&new Set(p.members).size===p.members.length&&
   (p.autonomous===undefined||p.autonomous===true&&policy!==undefined)&&(p.settled===undefined||p.settled===true&&isOperational(b))&&p.members.every(id=>Number.isSafeInteger(id)&&id>=0&&id<s.demography.nextId)&&Number.isFinite(p.startedAt)&&p.startedAt>=0&&p.startedAt<=s.simTime;
 });
}
