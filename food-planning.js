import {AUTUMN_CROPS,fieldCalendar,nextSowingYear} from './crop-calendar.js';
import {fieldResting,nextSaltYieldFactor} from './field-soil.js';
import {calendarRateFor} from './calendar.js';
import {cityCommandReason as relicCommandReason} from './city-command-lock.js';
import {homeMealFood,carriedMealFood,supplyHome,totalFood} from './households.js';
import {isResidence,buildingKey,isOperational,outputMultiplier} from './definitions.js';
import {mealRation,mealCycle,isDinnerTime,hourOf} from './wellbeing.js';
import {fieldWater,lowWaterYear} from './irrigation.js';
import {foodAvailability,projectedStoreStock,stockStores} from './inventory.js';
import {networkFor} from './workforce.js';
export const SEED_COST=4;
export function initializeFoodPlan(s){s.foodPlan??={protectSeeds:true};for(const b of s.buildings||[])if(b.type==='field'&&b.crop){b.crop.seedStock??=0;b.crop.seedUsed??=b.crop.sown*SEED_COST;b.crop.sheaves??=0;b.crop.threshed??=0;}}
export function seedTarget(s){
 let target=0;const resting=new Set();
 for(const b of s.buildings||[])if(b.type==='field'&&isOperational(b)){
  const {sow}=fieldCalendar(s,b);
  if(fieldResting(s,b,nextSowingYear(s,b)))resting.add(buildingKey(b));
  else target+=Math.max(0,SEED_COST-(b.crop?.seedStock||0)-(s.season===sow?(b.crop?.sown||0)*SEED_COST:0));
 }
 return Math.max(0,target-(s.citizens||[]).reduce((n,c)=>n+(resting.has(c.seedField)?0:c.seedFood||0),0));
}
export function seedReserve(s,pass){
 if(s.foodPlan?.protectSeeds===false)return 0;
 // A worker pass invalidates this target on seed pickup, delivery and sowing.
 // Warehouse food can also change between workers, so always read it live.
 const required=pass?(pass.mealSeedTarget??=seedTarget(s)):seedTarget(s);
 return Math.min(s.resources.food,required);
}
export const availableFood=(s,pass)=>Math.max(0,s.resources.food-seedReserve(s,pass));
export function setSeedProtection(s,value){const lock=relicCommandReason(s);if(lock)return {ok:false,reason:lock};if(typeof value!=='boolean')return {ok:false,reason:'Неверное правило'};if(s.event||s.lost)return {ok:false,reason:'Сначала заверши событие'};initializeFoodPlan(s);s.foodPlan.protectSeeds=value;s.news.unshift({title:value?'Семена защищены':'Семенной резерв открыт',text:value?'Часть складской еды снова сохраняется для посева.':'Семена разрешено съесть или продать. Следующему посеву может не хватить зерна.',kind:value?'good':'bad',year:s.year,season:s.season,tick:s.tick});s.news=s.news.slice(0,80);return {ok:true};}
function foodStoreAccess(s,occupied){
 const stores=stockStores(s),food=foodAvailability(s,{reconcile:false,stores}),milk=projectedStoreStock(s,'milk',stores);
 const net=networkFor(s,{materializeRoads:false}),components=new Map();
 for(const p of net.ports)if(!p.building.siteKey)components.set(buildingKey(p.building),net.components.get(p.key));
 const served=new Set([...occupied].map(key=>components.get(key)));
 served.delete(undefined);
 const byComponent=new Map();
 let accessible=0,isolated=0;
 for(const b of stores){
  const key=buildingKey(b),component=components.get(key),amount=(food.get(key)||0)+(milk.get(key)||0)*.5;
  if(served.has(component)){
   accessible+=amount;
   byComponent.set(component,(byComponent.get(component)||0)+amount);
  }else isolated+=amount;
 }
 const localStock=new Map([...occupied].map(key=>[key,byComponent.get(components.get(key))||0]));
 return {accessible,isolated,localStock};
}
export function foodForecast(s,{includeCrops=true}={}){
 const time=s.simTime||0;let harvestAt=Math.floor(time/180)*180+90;if(harvestAt<=time+1e-7)harvestAt+=180;if(calendarRateFor(s)!==1)harvestAt=time+((s.season<2?2-s.season:6-s.season)*45-s.seasonElapsed)/calendarRateFor(s);if(s.cropCalendar===AUTUMN_CROPS){
  const seasons=new Set(s.buildings.filter(b=>b.type==='field'&&isOperational(b)).map(b=>fieldCalendar(s,b).harvest));
  if(!seasons.size)seasons.add(0);
  const steps=Math.min(...[...seasons].map(season=>(season-s.season+4)%4||4));
  harvestAt=time+(steps*45-s.seasonElapsed)/calendarRateFor(s);
 }
 const secondsToHarvest=harvestAt-time;
 const daily=s.citizens.reduce((n,c)=>n+mealRation(c),0);let meals=0;for(let at=30+Math.floor((time-30)/60+1)*60;at<=harvestAt+1e-7;at+=60)meals++;
 const outstanding=isDinnerTime(time)?s.citizens.reduce((n,c)=>n+Math.max(0,mealRation(c)-(c.mealDay===mealCycle(time)?c.mealEaten:0)),0):0;
 const occupied=new Set(s.citizens.map(c=>supplyHome(c))),access=foodStoreAccess(s,occupied);
 const homes=s.buildings.reduce((n,b)=>n+(occupied.has(buildingKey(b))&&isResidence(b)&&isOperational(b)?homeMealFood(b):0),0);
 const inTransit=s.citizens.reduce((n,c)=>n+(c.pantryFood||0)+(!c.saleJob?(c.cargo?.food||0)+(c.cargo?.milk||0)*.5:0),0);
 const workshop=s.buildings.reduce((n,b)=>n+(b.workshopStock?.output?.food||0)+(b.workshopStock?.output?.milk||0)*.5,0);
 const target=seedTarget(s),reserve=s.foodPlan?.protectSeeds===false?0:Math.min(s.resources.food,target),ready=access.accessible+homes;
 let unthreshed=0,standing=0,cropPotential=0,seedAtFields=0;for(const b of s.buildings){if(b.type!=='field'||!isOperational(b))continue;const c=b.crop||{},calendar=fieldCalendar(s,b),water=includeCrops?fieldWater(s,b,{lowRiver:calendar.grow===1&&lowWaterYear(s)}):null;unthreshed+=c.sheaves||0;standing+=c.remaining||0;seedAtFields+=c.seedStock||0;
  if(includeCrops&&(s.season===calendar.sow||s.season===calendar.grow)){const wet=water.canal||s.rain>0||c.legacyYear===s.year&&water.natural,growth=s.season===calendar.sow?(wet?1:0):Math.min(1,(c.growth||0)+(wet?(45-s.seasonElapsed)/45:0));cropPotential+=84*outputMultiplier(b)*nextSaltYieldFactor(s,b,water)*(c.sown||0)*growth*(s.buffs?.fertility?1.6:1);}
 }
 const sites=s.pests?.sites||[],rate=sites.length?.036:0,pestRisk=Math.min(s.resources.food,access.accessible,rate*secondsToHarvest),demand=daily*meals+outstanding;
 return {...access,ready,daysOfFood:daily>0?ready/daily:null,reserve,target,homes,inTransit,workshop,seedAtFields,unthreshed,standing,cropPotential,secondsToHarvest,meals,demand,pestRisk,balance:ready-demand-pestRisk,protected:s.foodPlan?.protectSeeds!==false};
}
export function validateFoodPlan(s){return !!s.foodPlan&&typeof s.foodPlan.protectSeeds==='boolean';}

// Even the most favorable redistribution cannot cover this citywide deficit.
export function dinnerFoodBalance(s,houses){
 const demand=houses.reduce((sum,home)=>sum+home.need,0);
 const missingAtHomes=houses.reduce((sum,home)=>sum+Math.max(0,home.need-home.food),0);
 const seedCargo=s.citizens.reduce((sum,c)=>sum+(c.seedFood||0),0);
 const stillDrying=s.buildings.reduce((sum,b)=>sum+(b.fishRack?.batch?.amount||0),0);
 const ready=totalFood(s)-seedReserve(s)-seedCargo-stillDrying;
 return {missingAtHomes,missingInCity:Math.max(0,demand-ready)};
}
// Read-only diagnostics: no news, save fields, route searches or simulation mutations.
export function foodWarnings(s,forecast=foodForecast(s,{includeCrops:false})){
 const night=isDinnerTime(s.simTime),day=mealCycle(s.simTime),nearDinner=hourOf(s.simTime)>=16||night,byHome=new Map(),byTarget=new Map();
 const deliveries=new Map((s.district?.jobs||[]).filter(q=>q.targetKind==='input'&&['food','milk'].includes(q.resource)).map(q=>[q.id,q.target]));
 for(const c of s.citizens){
  const key=c.pantryTrip?(c.pantryTarget||c.home):deliveries.get(c.districtJob);
  if(key){if(!byTarget.has(key))byTarget.set(key,[]);byTarget.get(key).push(c);}
  const address=supplyHome(c);
  if(!byHome.has(address))byHome.set(address,[]);byHome.get(address).push(c);
 }
 const houses=[];
 for(const b of s.buildings){if(!isResidence(b)||!isOperational(b))continue;const key=buildingKey(b),residents=byHome.get(key)||[],couriers=byTarget.get(key)||[];if(!residents.length)continue;
  const hungryResidents=residents.filter(c=>(c.hunger||0)>=30||((c.missedMeals||0)>0&&(c.lastMealQuality??1)<.95&&!(night&&c.mealDay===day&&c.mealEaten>=mealRation(c)*.95)));
  const need=residents.reduce((n,c)=>n+(night?Math.max(0,mealRation(c)-(c.mealDay===day?c.mealEaten:0)):mealRation(c)),0),food=homeMealFood(b);
  let inTransit=0,deliverable=0,blockedDelivery=false;
  for(const c of couriers){const load=carriedMealFood(c);inTransit+=load;if(c.phase==='blocked')blockedDelivery=true;else deliverable+=load;}
  const shortfall=Math.max(0,need-food-deliverable),atRisk=shortfall>1e-7&&(nearDinner||(forecast.localStock.get(key)||0)<=1e-7);
  houses.push({key,x:b.x,y:b.y,residents,hungryResidents,hungry:hungryResidents.length,hungryChildren:hungryResidents.filter(c=>c.age<16).length,severe:hungryResidents.some(c=>(c.hunger||0)>=70),need,food,inTransit,shortfall,atRisk,blockedDelivery,awaitingDelivery:need>food+1e-7&&deliverable>0});
 }
 houses.sort((a,b)=>Number(b.severe)-Number(a.severe)||b.hungry-a.hungry||Number(b.atRisk)-Number(a.atRisk)||b.shortfall-a.shortfall||a.y-b.y||a.x-b.x);
 const hungry=houses.reduce((n,h)=>n+h.hungry,0),riskFamilies=houses.filter(h=>h.hungry||h.atRisk),target=forecast.target,seeds={target,protected:forecast.protected,missing:Math.max(0,target-Math.min(s.resources.food,target)),unprotected:target>1e-7&&!forecast.protected},alerts=[];
 const dinnerRisks=houses.filter(h=>h.atRisk);
 const covered=houses.filter(h=>h.food+1e-7>=h.need).length,short=houses.filter(h=>h.shortfall>1e-7).length;
 const dinner={total:houses.length,covered,inTransit:houses.length-covered-short,short,houseCount:dinnerRisks.length,status:'covered'};
 if(!houses.length)dinner.status='empty';
 else if(dinnerRisks.length)dinner.status='risk';
 else if(houses.some(h=>h.shortfall>1e-7))dinner.status='pending';
 else if(houses.some(h=>h.awaitingDelivery))dinner.status='inTransit';
 if(!s.lost&&s.citizens.length){
  if(forecast.balance < -1e-7)alerts.push({id:'food',severity:'warning',title:'До жатвы нужны поставки',text:`Без новых поставок до жатвы не хватит около ${Math.ceil(-forecast.balance)} ед. еды. ${forecast.unthreshed>0?'Обмолоти снопы и доставь еду на склад.':'Пополняй запасы уловом, другим промыслом или торговлей.'}`});
  if(seeds.missing>1e-7||seeds.unprotected)alerts.push({id:'seeds',severity:seeds.missing>1e-7&&s.buildings.some(b=>b.type==='field'&&s.season===fieldCalendar(s,b).sow)?'danger':'warning',title:seeds.missing>1e-7?'Не хватает семян':'Семена не защищены',text:seeds.missing>1e-7?`Для посева не хватает ${Math.ceil(seeds.missing*10)/10} еды на семена. Пополни общий запас.`:'Резерв открыт для еды и продажи. Защити семена перед следующим посевом.'});
  if(riskFamilies.length){
   const lastDinner=day-Number(night);
   let slight=0,partial=0,missed=0;
   for(const home of riskFamilies)for(const c of home.hungryResidents){
    if(lastDinner<0||c.mealEvaluated!==lastDinner||!(c.missedMeals>0))continue;
    if(c.lastMealQuality<=1e-7)missed++;
    else if(c.lastMealQuality>=.9&&c.lastMealQuality<.95)slight++;
    else if(c.lastMealQuality<.9)partial++;
   }
   const messages=[];
   if(missed)messages.push(`Пропустили ужин: ${missed}`);
   if(partial)messages.push(`Неполная порция: ${partial}`);
   if(slight)messages.push(`Небольшой недобор: ${slight}`);
   const other=hungry-missed-partial-slight;
   if(other)messages.push(`Недоедают жители: ${other}`);
   const title=messages.join(' · ')||`Без ужина рискуют остаться семьи: ${riskFamilies.length}`;
   const text=hungry
    ?'Итоги прошлого ужина и запасы на следующий видны во вкладке «Еда» двора.'
    :'Домашней еды и груза в пути недостаточно. Проверь путь к складу и взрослых поставщиков.';
   alerts.push({id:'families',homeKey:riskFamilies.length===1?riskFamilies[0].key:null,
    severity:missed||houses.some(h=>h.severe)?'danger':'warning',title,text});
  }
 }
 return {forecast,seeds,houses,hungry,riskFamilies,dinner,alerts};
}
