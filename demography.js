import {immediateRelatives,householdInitiativeReserved,householdMovingFamily,householdMoveActivityReason,householdMoveSiteReason} from './household-initiative.js';
import {reservedArrivalBeds,shelterHome} from './arrival-hospitality.js';
import {prepareMemorialMove} from './life-analytics.js';
import {mealRation,mournResidents} from './wellbeing.js';
import {homeMealFood,supplyHome,totalFood} from './households.js';
import {networkFor,syncCitizens} from './workforce.js';
import {floodFootprint,floodPhase} from './river-flood.js';
import {buildingKey,capacityOf,citizenName} from './definitions.js';
export const lifeStage=c=>c.age<16?'child':c.age<55?'adult':'elder';
export const canWork=c=>c.age===undefined||c.age>=16;
export const foodDemand=s=>s.citizens.reduce((n,c)=>n+(c.age<16?.3:.6),0);
export const COURTYARD_BIRTH_FOOD='courtyard-v1';
export const usesCourtyardBirthFood=s=>s.demography?.birthFoodRule===COURTYARD_BIRTH_FOOD;
export function birthFoodStatus(s,home){
 if(home&&usesCourtyardBirthFood(s)){
  const key=buildingKey(home);
  const available=homeMealFood(home);
  const needed=s.citizens.reduce((total,c)=>supplyHome(c,{arrived:true})===key?total+mealRation(c):total,mealRation({age:0}));
  return {available,needed,enough:available+1e-7>=needed};
 }
 const available=totalFood(s),needed=foodDemand(s)*2+.6;
 return {available,needed,enough:available>=needed};
}
export function initializeDemography(s,{mixed=false}={}){
 s.demography??={nextId:Math.max(-1,...s.citizens.map(c=>c.id))+1,rngState:7919,births:0,naturalDeaths:0,lastBirth:{}};
 for(const c of s.citizens){c.age??=mixed&&c.id>=10?[6,12][c.id%2]:20+(c.id*7%29);c.parents??=[];c.generation??=1;c.partner??=null;c.sex??=c.id%2?'f':'m';if(mixed){if(c.id===8)c.age=38;if(c.id===9)c.age=34;if(c.id>=10){c.parents=[8,9];c.generation=2;}else c.partner=c.id%2?c.id-1:c.id+1;}}
}
function random(s){const d=s.demography;d.rngState=(Math.imul(d.rngState,1664525)+1013904223)>>>0;return d.rngState/4294967296;}
function news(s,title,text,kind='good'){s.news.unshift({title,text,kind,tick:s.tick,year:s.year,season:s.season});s.news=s.news.slice(0,80);}
function thrivingFamily(residents,mother,father){
 return residents.every(c=>{
  if((c.hunger??0)>=30||(c.health??100)<70||(c.lastMealQuality??1)<.95||c.clinic)return false;
  if(c===mother||c===father)return (c.mood??75)>=65;
  return c.partner==null&&(c.parents.includes(mother.id)||c.parents.includes(father.id)||mother.parents.includes(c.id)||father.parents.includes(c.id));
 });
}
export function advanceGenerations(s,recover=()=>{}){
 initializeDemography(s);const d=s.demography,deceased=[],grown=[];
 for(const c of s.citizens){const previous=c.age;c.age+=.5;if(previous<16&&c.age>=16){grown.push(c.id);news(s,'Новое поколение работников',`${citizenName(c.id)} исполнилось 16 лет. Теперь житель может работать.`);}if(!s.funeral&&c.age>=65&&(c.age>=85||random(s)<Math.min(.3,.008+(c.age-65)*.006)))deceased.push({id:c.id,name:citizenName(c.id),x:c.x,y:c.y,parents:c.parents,partner:c.partner});}
 for(let i=deceased.length-1;i>=0;i--)if(recover(deceased[i].id)===false){const c=s.citizens.find(c=>c.id===deceased[i].id);if(c)c.age-=.5;deceased.splice(i,1);}
 if(deceased.length)mournResidents(s,deceased.map(c=>c.id),true);
 const dead=new Set(deceased.map(c=>c.id));s.citizens=s.citizens.filter(c=>!dead.has(c.id));s.population=s.citizens.length;s.deaths+=deceased.length;d.naturalDeaths+=deceased.length;
 if(deceased.length&&!(s.godhood?.mode==='awakening'&&s.godhood.stage!=='recognized')){s.name='Хранитель памяти';if(!s.divinity.names.includes(s.name))s.divinity.names.push(s.name);}
 if(deceased.length)news(s,'Завершилась жизнь',`${deceased.map(c=>c.name).join(', ')} умерли от старости. Их дети и дела остаются в городе.`,'info');
 const living=new Map(s.citizens.map(c=>[c.id,c]));for(const c of s.citizens)if(c.partner!==null&&!living.has(c.partner))c.partner=null;
 const homes=new Map();for(const c of s.citizens){if(!homes.has(c.home))homes.set(c.home,[]);homes.get(c.home).push(c);}
 const courtyardRule=usesCourtyardBirthFood(s);
 let housingNetwork,housingPorts;
 const districtAt=home=>{
  if(!housingNetwork){housingNetwork=networkFor(s);housingPorts=new Map(housingNetwork.ports.map(p=>[buildingKey(p.building),p]));}
  return housingNetwork.components.get(housingPorts.get(home)?.key);
 };
 const canMeet=(a,b)=>{
  if(!courtyardRule||a.home===b.home)return true;
  const component=districtAt(a.home);
  return component!==undefined&&districtAt(b.home)===component;
 };
 // Young adults can form a household in a newly available house.
 const singles=s.citizens.filter(c=>c.age>=16&&c.age<45&&c.partner===null);
 for(const a of singles){
  if(a.partner!==null)continue;
  const partner=singles.find(c=>c!==a&&c.partner===null&&c.sex!==a.sex&&!a.parents.includes(c.id)&&!c.parents.includes(a.id)&&!a.parents.some(id=>c.parents.includes(id))&&canMeet(a,c));
  if(partner){a.partner=partner.id;partner.partner=a.id;}
 }
 const reservedHomes=new Map(),privateHomes=new Map();
 for(const b of s.buildings){
  if(b.type==='house'&&!b.reedCamp)privateHomes.set(buildingKey(b),b);
  const project=b.householdInitiative,first=project?.members[0];
  if(!reservedHomes.has(first)&&householdInitiativeReserved(project,living.get(first)))reservedHomes.set(first,b);
 }
 const awaiting=b=>householdInitiativeReserved(b.householdInitiative,living.get(b.householdInitiative?.members[0]));
 const flooded=floodPhase(s)==='active'?floodFootprint(s,s.riverFlood):null;
 const emptyHomes=new Map([...privateHomes].filter(([key,b])=>!(homes.get(key)||[]).length&&!awaiting(b)&&
  !b.floodDamage&&!flooded?.has(key)&&capacityOf(b)>0));
 const chooseVacancy=(family,component)=>{
  if(component===undefined)return null;
  let choice=null,distance=Infinity;
  const from=privateHomes.get(family[0].home)||housingPorts.get(family[0].home)?.building;
  for(const [key,b] of emptyHomes){
   if(capacityOf(b)-reservedArrivalBeds(s,key)<family.length||districtAt(key)!==component)continue;
   const gap=from?Math.hypot(b.x-from.x,b.y-from.y):0;
   if(gap<distance){choice=b;distance=gap;}
  }
  return choice;
 };
 const relocationOpen=!s.funeral||s.funeral.scope==='family';
 const mournerHomes=new Set(s.funeral?.scope==='family'?s.funeral.actors.map(a=>living.get(a.id)?.home).filter(Boolean):[]);
 const moveInto=(family,house)=>{
  const destination=buildingKey(house);
  // Relatives keep their original homes and return destinations throughout the rite.
  if(mournerHomes.has(destination)||family.some(c=>mournerHomes.has(c.home)))return false;
  if(householdMoveActivityReason(s,family,destination))return false;
  const origins=new Set(family.map(c=>c.home).filter(key=>key!==destination));
  for(const key of origins){
   const staying=homes.get(key).filter(c=>!family.includes(c));
   if(staying.length&&staying.every(c=>c.age<16))return false;
  }
  emptyHomes.delete(destination);
  for(const c of family){
   if(c.home===destination)continue;
   const old=c.home,source=housingPorts.get(old);
   if(source&&Math.hypot(c.x-source.x,c.y-source.y)<.05)prepareMemorialMove(s,c,house);
   const staying=homes.get(old).filter(person=>person!==c);
   homes.set(old,staying);
   const vacated=privateHomes.get(old);
   if(!staying.length&&vacated&&!vacated.floodDamage&&!flooded?.has(old)&&!awaiting(vacated)&&capacityOf(vacated)>0)emptyHomes.set(old,vacated);
   c.home=destination;c.rehousing=true;
   if(!homes.has(destination))homes.set(destination,[]);
   homes.get(destination).push(c);
  }
  return true;
 };
 if(relocationOpen)for(const a of s.citizens.filter(c=>c.sex==='f'&&c.partner!==null)){
  const partner=living.get(a.partner);if(!partner)continue;
  const current=homes.get(a.home)||[];
  const reserved=reservedHomes.get(a.id)||reservedHomes.get(partner.id);
  if(!reserved&&privateHomes.has(a.home)&&a.home===partner.home&&!current.some(c=>c.sex==='f'&&c.partner!==null&&c.id!==a.id))continue;
  const family=householdMovingFamily(s,a,partner);
  const component=districtAt(a.home);
  if(component===undefined||family.some(c=>districtAt(c.home)!==component))continue;
  if(reserved&&(reserved.floodDamage||flooded?.has(buildingKey(reserved))||householdMoveSiteReason(s,reserved,family,districtAt)))continue;
  let house=reserved||chooseVacancy(family,component);
  if(!house&&a.home!==partner.home){
   for(const key of [a.home,partner.home]){
    const dwelling=privateHomes.get(key),occupants=homes.get(key)||[];
    if(!dwelling||dwelling.floodDamage||flooded?.has(key)||awaiting(dwelling))continue;
    if(occupants.some(c=>!family.includes(c)&&living.get(c.partner)?.home===key))continue;
    const moving=family.filter(c=>c.home!==key);
    if(moving.some(c=>c.districtJob||c.saleJob||c.tradeJob||c.freightCart))continue;
    if(occupants.length+moving.length>capacityOf(dwelling)-reservedArrivalBeds(s,key))continue;
    house=dwelling;break;
   }
  }
  if(!house||!moveInto(family,house))continue;
  if(reserved)reserved.householdInitiative.settled=true;
  news(s,'Семья обрела дом',`${citizenName(a.id)} и ${citizenName(partner.id)} поселились в доме ${buildingKey(house)}.`);
 }
 const reviewed=new Set();
 if(relocationOpen&&emptyHomes.size)for(const adult of s.citizens){
  if(adult.age<16||adult.partner!==null||reviewed.has(adult.id))continue;
  const courtyard=homes.get(adult.home);
  const family=[adult];
  // Resident siblings, widowed parents and their children stay together.
  for(const relative of family){
   for(const c of courtyard)if(!family.includes(c)&&immediateRelatives(relative,c))family.push(c);
  }
  for(const relative of family)reviewed.add(relative.id);
  if(family.some(c=>c.partner!==null)||!courtyard.some(c=>c.age>=16&&!family.includes(c)))continue;
  const house=chooseVacancy(family,districtAt(adult.home));
  if(!house||!moveInto(family,house))continue;
  news(s,family.length>1?'Семья обрела дом':'Житель обрёл дом',`${citizenName(adult.id)}: новый двор ${buildingKey(house)}.`);
  if(!emptyHomes.size)break;
 }
 const newborns=[];
 for(const b of s.buildings.filter(b=>b.type==='house'&&!b.reedCamp&&b.construction?.kind!=='new')){
  const home=buildingKey(b),residents=homes.get(home)||[],adults=residents.filter(c=>c.age>=16&&c.age<50&&!shelterHome(c));
  for(const a of adults){if(a.partner!==null)continue;const partner=adults.find(c=>c!==a&&c.sex!==a.sex&&c.partner===null&&!a.parents.includes(c.id)&&!c.parents.includes(a.id)&&!a.parents.some(id=>c.parents.includes(id)));if(partner){a.partner=partner.id;partner.partner=a.id;}}
  const pair=adults.find(c=>{const partner=living.get(c.partner);return c.sex==='f'&&c.age<45&&partner?.home===home&&canWork(partner)&&!shelterHome(partner);});
  if(!pair||s.happiness<65)continue;
  const reserved=reservedArrivalBeds(s,home);
  if(residents.length>=capacityOf(b)-reserved||!birthFoodStatus(s,b).enough)continue;
  const father=living.get(pair.partner),thriving=!reserved&&!b.floodDamage&&thrivingFamily(residents,pair,father);
  // A missed meal elsewhere in town does not take a delivered dinner away
  // from a healthy private household. Legacy towns retain their city food gate.
  if(s.hungry&&!(thriving&&courtyardRule))continue;
  const cooldown=thriving?4:8,chance=thriving?.6:.25;
  if(s.tick-(d.lastBirth[home]??-8)<cooldown||random(s)>=chance)continue;
  const id=d.nextId++,baby={id,home,age:0,sex:id%2?'f':'m',parents:[pair.id,father.id],partner:null,generation:1+Math.max(pair.generation,father.generation)};
  newborns.push(baby);residents.push(baby);d.lastBirth[home]=s.tick;d.births++;news(s,'В семье родился ребёнок',`${citizenName(id)} · родители: ${citizenName(pair.id)} и ${citizenName(father.id)}. Поколение ${baby.generation}.`);
 }
 s.citizens.push(...newborns);s.population=s.citizens.length;
 if(newborns.length)syncCitizens(s);
 return {deceased,grown,newborns};
}
export function validateDemography(s){const d=s.demography,int=(n,max=1e9)=>Number.isSafeInteger(n)&&n>=0&&n<=max;if(!d||d.birthFoodRule!==undefined&&!usesCourtyardBirthFood(s)||!int(d.nextId,1e6)||!int(d.rngState,4294967295)||!int(d.births)||!int(d.naturalDeaths)||d.naturalDeaths>s.deaths||!d.lastBirth||typeof d.lastBirth!=='object'||Array.isArray(d.lastBirth)||Object.entries(d.lastBirth).some(([k,v])=>!/^\d+,\d+$/.test(k)||!int(v,s.tick)))return false;
 const ids=new Map(s.citizens.map(c=>[c.id,c]));return s.citizens.every(c=>int(c.id)&&c.id<d.nextId&&Number.isFinite(c.age)&&c.age>=0&&c.age<=100&&['m','f'].includes(c.sex)&&int(c.generation)&&c.generation>=1&&Array.isArray(c.parents)&&[0,2].includes(c.parents.length)&&new Set(c.parents).size===c.parents.length&&c.parents.every(id=>int(id)&&id<c.id)&& (c.partner===null||int(c.partner)&&c.partner!==c.id&&ids.get(c.partner)?.partner===c.id)&& (canWork(c)||!c.work&&!c.site&&!c.tradeJob&&!c.saleJob&&!Object.values(c.cargo).some(n=>n>0)&&!Object.values(c.buildCargo||{}).some(n=>n>0)));}
