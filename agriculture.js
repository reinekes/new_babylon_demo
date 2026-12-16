import {ordered} from './council-policies.js';
import {motionRateFor} from './calendar.js';
import {recordWaterCrisisHarvest} from './water-crisis.js';
import {recordStarHarvestDeadline} from './star-observations.js';
import {takeGiftFood} from './abundance-origin.js';
import {isStrictSumer,usesCatDiscovery} from './scenario-profiles.js';
import {AUTUMN_CROPS,fieldCalendar,nextSowingYear} from './crop-calendar.js';
import {fieldResting,saltYieldFactor,settleFieldSoil} from './field-soil.js';
import {SEED_COST,availableFood} from './food-planning.js';
import {buildingKey,isOperational,outputMultiplier} from './definitions.js';
import {fieldWater} from './irrigation.js';
export const SICKLE_EDGE=42;
export const sickleBlunt=b=>b.sickle?.edge===0;
export const sickleRepairReady=(b,s)=>(sickleBlunt(b)||ordered(s,'sickles')&&b.sickle?.edge<=7*outputMultiplier(b))&&b.sickle.pottery>=1-1e-8;
const FERTILITY_MULTIPLIER=1.6;
const empty=year=>({year,sown:0,growth:0,remaining:0,total:0,harvested:0,spoiled:0,seedStock:0,seedUsed:0,sheaves:0,threshed:0});
export function cropFor(s,b){const c=b.crop??=empty(s.year);c.seedStock??=0;c.seedUsed??=c.sown*SEED_COST;c.sheaves??=0;c.threshed??=0;return c;}
export function enableAutumnCrops(state){
 if(!isStrictSumer(state)||state.cropCalendar===AUTUMN_CROPS)return false;
 for(const field of state.buildings){
  if(field.type!=='field')continue;
  const crop=cropFor(state,field);
  if(state.season!==3&&crop.sown>0)crop.springCycle=true;
  else field.crop={...empty(state.year),seedStock:crop.seedStock,sheaves:crop.sheaves,threshed:crop.threshed,...crop.humanSheaves===undefined?{}:{humanSheaves:crop.humanSheaves}};
 }
 state.cropCalendar=AUTUMN_CROPS;
 return true;
}
export function initializeCrops(s,{legacy=false}={}){
 for(const b of s.buildings.filter(b=>b.type==='field')){if(b.crop)continue;const c=cropFor(s,b);if(legacy&&isOperational(b)&&s.season>0){c.sown=1;c.growth=s.season===1?s.seasonElapsed/45:1;c.legacyYear=s.year;if(s.season===2)c.total=c.remaining=84*outputMultiplier(b);}c.seedUsed=c.sown*SEED_COST;}
}
// Pre-sowing tillage is performed once by the actual field staff in the preceding season.
// Bare fields in old saves have no tilled key. Sowing resets it with the rest of the crop.
export function tillageSeason(s,b){
 const crop=b.crop;
 return !!crop&&(s.season+1)%4===fieldCalendar(s,b).sow&&isOperational(b)&&!fieldResting(s,b,nextSowingYear(s,b))&&
  !(crop.remaining>1e-8||crop.sheaves>1e-8);
}
export function canTillField(s,b){return tillageSeason(s,b)&&!(b.crop.tilled>=1-1e-8);}
export function fieldActive(s,b){const c=cropFor(s,b),calendar=fieldCalendar(s,b);return isOperational(b)&&(sickleRepairReady(b,s)||canTillField(s,b)||s.season===calendar.sow&&!fieldResting(s,b)&&c.sown<1-1e-8||s.season===calendar.harvest&&c.remaining>1e-8||c.sheaves>1e-8);}
// Uncut barley spoils at the season boundary. Sheaves survive it.
export function shouldThresh(s,b,grainRoom=Infinity,seedBudget){
 const crop=b.crop;
 if(!(crop?.sheaves>1e-8))return false;
 if(s.calendarDaysPerMonth!==1)return true;
 const calendar=fieldCalendar(s,b);
 if(s.season===calendar.sow&&crop.sown<1-1e-8&&crop.seedStock>1e-8&&!fieldResting(s,b))return false;
 if(s.season!==calendar.harvest||!(crop.remaining>1e-8)||!s.population)return true;
 // A full grain store can wait while the crew stacks sheaves on the threshing floor.
 if(grainRoom+1e-7<Math.min(crop.sheaves,7*outputMultiplier(b)))return false;
 const reserve=1.2*s.population;
 return s.resources.food<reserve||availableFood(s,seedBudget)<reserve;
}
export function standingYield(s,b,growth){
 return 84*outputMultiplier(b)*saltYieldFactor(s,b)*b.crop.sown*growth*(s.buffs?.fertility?FERTILITY_MULTIPLIER:1);
}
export function cutSize(b,edge){
 const batch=7*outputMultiplier(b);
 return edge==null?batch:edge>0?Math.min(batch,edge):batch/2;
}
export function threshSheaves(c,amount){
 c.sheaves=Math.max(0,c.sheaves-amount);
 c.threshed+=amount;
 if(c.humanSheaves!==undefined)c.humanSheaves=Math.max(0,c.humanSheaves-amount);
 return amount;
}
export function workField(s,b,seconds,worker,grainRoom=Infinity,seedBudget){
 const c=cropFor(s,b),calendar=fieldCalendar(s,b);if(!isOperational(b)||seconds<=0)return 0;
 // One field hand has three short workdays in a season. Leave time to walk
 // to the field even for the longer preparatory pass.
 if(canTillField(s,b)){c.tilled=Math.min(1,(c.tilled||0)+seconds*Math.max(1/3,motionRateFor(s))/24);return 0;}
 // Fitting the ceramic replacement takes one work cycle and no output space.
 // The continuous sowing path can also call this function with a fraction of a cycle.
 const sowing=s.season===calendar.sow&&!fieldResting(s,b)&&c.sown<1-1e-8&&c.seedStock>1e-8;
 if(sickleRepairReady(b,s)&&!sowing){b.sickle.pottery=0;b.sickle.edge=SICKLE_EDGE;return 0;}
 if(shouldThresh(s,b,grainRoom,seedBudget)){const amount=Math.min(c.sheaves,7*outputMultiplier(b),Math.max(0,grainRoom));return threshSheaves(c,amount);}
 if(s.season===calendar.sow&&!fieldResting(s,b)){const delta=Math.max(0,Math.min(1-c.sown,seconds*motionRateFor(s)/12,c.seedStock/SEED_COST));c.sown+=delta;if(c.sown>=1-1e-8)c.sown=1;if(b.giftSeedStock)takeGiftFood(b,'giftSeedStock',delta*SEED_COST,c.seedStock);c.seedStock=Math.max(0,c.seedStock-delta*SEED_COST);c.seedUsed=c.sown*SEED_COST;return 0;}
 if(s.season!==calendar.harvest||c.remaining<=0)return 0;
 const tool=b.sickle;
 const amount=Math.min(c.remaining,cutSize(b,tool?.edge));
 if(tool)tool.edge=Math.max(0,tool.edge-amount);
 c.remaining=Math.max(0,c.remaining-amount);c.harvested+=amount;c.sheaves+=amount;
 if(s.earthDiscovery)c.humanSheaves=(c.humanSheaves||0)+amount/(c.fertilityYield?FERTILITY_MULTIPLIER:1);
 if(amount>0&&usesCatDiscovery(s)&&!s.irrigatedHarvest&&c.legacyYear===undefined&&c.sown===1&&c.growth>=1-1e-8&&c.canalGrowth>0&&worker?.calling==='farmer'&&worker.age>=16){
  s.irrigatedHarvest={field:buildingKey(b),farmerId:worker.id,time:s.simTime};
  if(s.rainDiscovery){
   s.news.unshift({title:'Одна капля · Небесный дождь',text:'Земледелец собрал ячмень с поля, которое жители поливали из канала. Открыт бесплатный первый призыв дождя.',kind:'good',year:s.year,season:s.season,tick:s.tick});
   s.news=s.news.slice(0,80);
  }
 }
 return 0;
}
export function advanceCrops(s,dt){
 if(s.season!==1&&s.season!==3)return;const water=s.buildings.some(b=>b.type==='canal'&&isOperational(b));
 for(const b of s.buildings){if(b.type!=='field'||!isOperational(b)||s.season!==fieldCalendar(s,b).grow)continue;const c=cropFor(s,b);if(c.sown<=0)continue;
  const track=usesCatDiscovery(s)&&!s.irrigatedHarvest&&c.growth<1;
  const canal=water&&(track||s.rain<=0)&&fieldWater(s,b).canal;
  if(s.rain>0||canal||c.legacyYear===s.year&&fieldWater(s,b).natural){
   const before=c.growth;
   c.growth=Math.min(1,c.growth+dt/45);
   if(track&&canal&&c.growth>before)c.canalGrowth=(c.canalGrowth||0)+(c.growth-before);
  }
 }
}
export function changeCropSeason(s,previous){
 settleFieldSoil(s,previous);
 let lost=0,ready=0;
 for(const b of s.buildings){
  if(b.type!=='field')continue;
  const c=cropFor(s,b),calendar=fieldCalendar(s,b);
  const reset=()=>{b.crop={...empty(s.year),seedStock:c.seedStock,sheaves:c.sheaves,threshed:c.threshed,...c.humanSheaves===undefined?{}:{humanSheaves:c.humanSheaves}};};
  if(s.season===calendar.sow){reset();continue;}
  c.year=s.year;
  if(previous===calendar.grow){
   c.total=c.remaining=standingYield(s,b,c.growth);
   if(s.earthDiscovery&&s.buffs?.fertility)c.fertilityYield=true;
   c.harvested=0;ready+=c.remaining;
   if(s.waterCrises)recordWaterCrisisHarvest(s,b,c,'ready');
   recordStarHarvestDeadline(s,b);
  }
  if(previous===calendar.harvest){
   if(s.waterCrises)recordWaterCrisisHarvest(s,b,c,'closed');
   c.spoiled+=c.remaining;lost+=c.remaining;c.remaining=0;
   if(c.springCycle)reset();
  }
 }
 if(ready||lost){
  s.news.unshift({title:lost?'Несобранный ячмень испортился':'Ячмень созрел',text:lost?`На полях потеряно ${Math.round(lost)} еды. Закрепи работников на время жатвы.`:`На полях до ${Math.round(ready)} еды. Нужны работники и доставка до конца сезона.`,kind:lost?'bad':'good',year:s.year,season:s.season,tick:s.tick});
  s.news=s.news.slice(0,80);
 }
}
export function cropSummary(s,b){
 const c=cropFor(s,b),calendar=fieldCalendar(s,b);
 if(s.season===calendar.sow)return fieldResting(s,b)?'Поле отдыхает до следующего посева':`Посев ${Math.round(c.sown*100)}% · семена на поле ${c.seedStock.toFixed(1)} · использовано ${c.seedUsed.toFixed(1)}/4`;
 if(s.season===calendar.grow)return `Засеяно ${Math.round(c.sown*100)}% · рост ${Math.round(c.growth*100)}% · ${s.rain>0?`благодатный дождь · ${s.rain} сез.`:fieldWater(s,b).canal?'вода есть':c.legacyYear===s.year&&fieldWater(s,b).natural?'переходный полив старого поля':'нужен наполненный канал'}`;
 if(s.season===calendar.harvest)return `${c.remaining>1e-8?(shouldThresh(s,b)?'Обмолот для пополнения запасов':'Срезка спелого ячменя'):'Жатва окончена'} · в поле ${c.remaining.toFixed(1)} · снопы на току ${c.sheaves.toFixed(1)} · обмолочено ${c.threshed.toFixed(1)} еды`;
 if(canTillField(s,b)||c.tilled)return `Предпосевная пахота ${Math.round((c.tilled||0)*100)}%`;
 return `Обмолот: ${c.sheaves.toFixed(1)} снопов · испортилось в поле ${c.spoiled.toFixed(1)}`;
}
export function validateCrops(s){
 const harvest=s.irrigatedHarvest;
 if(harvest!==undefined&&(!usesCatDiscovery(s)||!harvest||Object.keys(harvest).length!==3||
  typeof harvest.field!=='string'||!/^\d+,\d+$/.test(harvest.field)||
  !Number.isSafeInteger(harvest.farmerId)||harvest.farmerId<0||harvest.farmerId>=s.demography.nextId||
  !Number.isFinite(harvest.time)||harvest.time<0||harvest.time>s.simTime))return false;
 return s.buildings.every(b=>{
 if(b.threshingYard!==undefined&&(b.type!=='granary'||!isOperational(b)||b.threshingYard!==true))return false;
 const tool=b.sickle;
 if(tool!==undefined&&(!isStrictSumer(s)||b.type!=='field'||!isOperational(b)||!tool||Object.keys(tool).length!==2||!Number.isFinite(tool.edge)||tool.edge<0||tool.edge>SICKLE_EDGE||!Number.isFinite(tool.pottery)||tool.pottery<0||tool.pottery>1+1e-7))return false;
 if(b.type!=='field')return b.crop===undefined;const c=b.crop;if(!c)return true;const finite=(n,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=max;return (c.springCycle===undefined||c.springCycle===true&&s.cropCalendar===AUTUMN_CROPS&&s.season!==3)&&Number.isInteger(c.year)&&c.year===s.year&&(c.tilled===undefined||finite(c.tilled,1))&&finite(c.sown,1)&&finite(c.growth,1)&&(c.humanSheaves===undefined||s.earthDiscovery&&finite(c.humanSheaves,c.sheaves+1e-8))&&(c.fertilityYield===undefined||s.earthDiscovery&&c.fertilityYield===true)&&(c.canalGrowth===undefined||usesCatDiscovery(s)&&finite(c.canalGrowth,c.growth+1e-8))&&['remaining','total','harvested','spoiled'].every(k=>finite(c[k],1e6))&&Math.abs(c.total-c.remaining-c.harvested-c.spoiled)<1e-6&&['seedStock','seedUsed','sheaves','threshed'].every(k=>Number.isFinite(c[k])&&c[k]>=-1e-8&&c[k]<=1e6)&&c.seedStock<=4.000001&&Math.abs(c.seedUsed-c.sown*SEED_COST)<1e-6&&(c.legacyYear===undefined||c.legacyYear===s.year);});}
