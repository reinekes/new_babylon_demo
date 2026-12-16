import {availableExtractionSources} from './extraction-stock.js';
import {isStrictSumer} from './scenario-profiles.js';
import {yardSource,yardRoom} from './threshing-yard.js';
import {kilnNeedsRepair} from './kilns.js';
import {sickleBlunt,sickleRepairReady} from './agriculture.js';
import {fieldCalendar} from './crop-calendar.js';
import {buildingDefinition} from './building-presentation.js';
import {PROFESSION_NAMES,professionRole,professionMatchesTask,hasWorkplace,workplaceCapacity} from './professions.js';
import {BUILDINGS,buildingKey,isResidence,isOperational,outputMultiplier,RESOURCE_NAMES} from './definitions.js';
import {generateStreets,DAY_SECONDS} from './city-life.js';
import {stockStores,storeCapacity} from './inventory.js';
import {seedReserve} from './food-planning.js';
import {fieldWater} from './irrigation.js';
import {artisanSummary} from './artisan.js';
import {mealRation,mealCycle,isDinnerTime} from './wellbeing.js';
import {buildingInventory} from './building-inventory.js';
import {homeMealFood,homeFoodCouriers,homeFoodInTransit} from './households.js';
import {musicPlaying} from './music.js';

const topologyCache=new WeakMap();
const sum=o=>Object.values(o||{}).reduce((n,v)=>n+(Number.isFinite(v)&&v>0?v:0),0);
const amount=n=>Number.isFinite(n)?Math.max(0,n):0;
const adult=c=>c.age===undefined||c.age>=16;
const hungry=(c,s)=>(c.hunger||0)>=30||((c.missedMeals||0)>0&&(c.lastMealQuality??1)<.95&&!(isDinnerTime(s.simTime||0)&&c.mealDay===mealCycle(s.simTime||0)&&c.mealEaten>=mealRation(c)*.95));
const ill=c=>(c.health??100)<60;
const reason=(code,label,detail='',target=null)=>({code,label,detail,target});
export const CITY_ROLE_NAMES=PROFESSION_NAMES;

// Only immutable derived navigation is cached. Do not use networkFor/syncInventory:
// those simulation helpers initialise roads, stores, and assignment state.
function topology(s){
 const signature=JSON.stringify([...(s.buildings||[]),...(s.roadAnchors||[])].map(b=>[buildingKey(b),b.type,b.x,b.y,b.construction?.kind||'']).concat([(s.roads||[]).map(r=>[r.a,r.b]),s.world?.lakes||[]]));
 const old=topologyCache.get(s);if(old?.signature===signature)return old;
 const network=generateStreets([...(s.buildings||[]),...(s.roadAnchors||[])],s);
 const components=new Map(network.ports.filter(p=>!p.building.siteKey).map(p=>[buildingKey(p.building),network.components.get(p.key)]));
 const result={signature,components};topologyCache.set(s,result);return result;
}
function cargoAmount(c){
 return sum(c.cargo)+sum(c.buildCargo)+amount(c.waterTrip?.load)+amount(c.pantryFood)+amount(c.seedFood)+amount(c.clothingLoad)+amount(c.craftAmount)+amount(c.craftWool)+amount(c.craftCloth);
}
function localFood(s,stores){
 let reserve=seedReserve({...s,resources:{...s.resources,food:amount(s.resources?.food)}});
 const food=new Map();for(const b of stores){const n=amount(b.stock?.food),protectedFood=Math.min(reserve,n);food.set(buildingKey(b),n-protectedFood+amount(b.stock?.milk)*.5);reserve-=protectedFood;}return food;
}
const homeDemand=(people,s)=>people.reduce((n,c)=>n+(isDinnerTime(s.simTime||0)?Math.max(0,mealRation(c)-(c.mealDay===mealCycle(s.simTime||0)?amount(c.mealEaten):0)):mealRation(c)),0);
const waterDemand=people=>people.reduce((n,c)=>n+(adult(c)?1:.5),0);
function productionReason(s,b,workers,connected,hasHomes,isDay,same){
 const key=buildingKey(b),def=BUILDINGS[b.type]||{},buffer=b.brickmaking||b.firing,artisan=artisanSummary(b);
 if(b.construction){
  const q=b.construction,missing=Object.keys(q.required||{}).filter(k=>amount(q.delivered?.[k])<amount(q.required[k])-1e-7);
  const builders=workers.filter(c=>c.site===key&&c.siteDuty==='builder'),carriers=workers.filter(c=>c.site===key&&c.siteDuty==='carrier'),active=builders.filter(c=>c.phase==='constructing');
  return reason('construction',missing.length?'Ждёт стройматериалы':active.length?'Строится':builders.length?'Строители идут / заняты':'Нужны строители',missing.length?missing.map(k=>`${RESOURCE_NAMES[k]||k}: ${Math.max(0,q.required[k]-amount(q.delivered?.[k])).toFixed(1)}`).join(' · ')+` · носильщиков: ${carriers.length}`:`Материалы доставлены · строителей: ${builders.length} · работают: ${active.length}`,key);
 }
 if(b.brickmaking?.wet)return reason('drying','Сушка на дворе','Дождь приостанавливает сушку',key);
 if(b.kilnFire)return reason('kilnFire','Очаг у печи','Останови обжиг или используй воду соседей',key);
 if(b.kilnBanked&&kilnNeedsRepair(b))return reason('kilnRepair','Печь требует ремонта','Печник использует один сырцовый кирпич',key);
 if(b.kilnBanked)return reason('kilnBanked','Обжиг остановлен','Возобнови обжиг в обзоре кварталов',key);
 if(b.firing?.hot)return reason('firing',b.firing.time<20?'Обжиг':'Остывание','Загруженная печь продолжает цикл ночью',key);
 if(artisan&&['drying','firing','cooling'].includes(artisan.stage))return reason(artisan.stage==='drying'?'drying':'firing',{drying:'Сушка керамики',firing:'Обжиг керамики',cooling:'Остывание керамики'}[artisan.stage],artisan.stage==='drying'?(b.coveredDryer?'Под навесом в дождь сушка идёт вдвое медленнее':'Дождь приостанавливает сушку'):'Загруженная партия продолжает цикл ночью',key);
 if((b.type==='clay'||b.type==='quarry')&&isStrictSumer(s)&&!availableExtractionSources(s,b).length)
  return reason('depleted','Залежи исчерпаны','Переведи работников на другой участок',key);
 if(!isDay)return reason('night','Ночной отдых','Рабочий день с 06:00 до 19:00',key);
 if(!connected.length||!hasHomes)return reason('path','Нет пути','Нужна общая дорожная сеть с населённым домом и складом',key);
 if(b.type==='field'){
  const crop=b.crop||{},calendar=fieldCalendar(s,b);
  if(s.season===calendar.grow&&crop.sown>0&&!fieldWater(s,b).canal&&!(s.rain>0)&&!(crop.legacyYear===s.year&&fieldWater(s,b).natural))return reason('water','Нужен полив','Соедини наполненный канал с полем',key);
  if(sickleRepairReady(b,s)&&!sickleBlunt(b)&&workers.length)return reason('input','Ранний ремонт серпа','Работник установит керамическую кромку.');
  if((sickleRepairReady(b)&&workers.length)||(s.season===calendar.harvest&&crop.remaining>0&&sickleBlunt(b)))return reason('input','Серп затупился',b.sickle.pottery>=1-1e-8?'Керамика доставлена. Земледелец готовит замену.':'Срезка вдвое меньше. Носильщики могут доставить одну керамику.',key);
  if(!sickleRepairReady(b)&&!(crop.sheaves>0)&&!(s.season===calendar.sow&&(crop.sown||0)<1)&&!(s.season===calendar.harvest&&crop.remaining>0))return reason('season','Сезонное ожидание',s.season===calendar.grow?'Ячмень растёт':'Сейчас нет посева, срезки или снопов для обмолота',key);
 }
 if(!workers.length)return reason('worker','Нет работника',b.threshingYard?'Закрепи работника за молотильным двором':b.type==='granary'?'Вдохнови писца и закрепи его за амбаром':b.type==='musicHouse'?'Нужен вдохновлённый музыкант, закреплённый за двором':b.type==='tailor'?'Нужен взрослый мастер одежды':b.type==='healer'?'Нужен обученный лекарь':b.type==='waterpoint'?'Нужен водонос':'Назначь взрослого или освободи рабочие руки',key);
 if(b.threshingYard){
  const field=yardSource(b,new Map(s.buildings.map(f=>[buildingKey(f),f])),f=>same(key,buildingKey(f)));
  if(!field)return reason('season','Нет снопов','Проверь поля с общей стороной и дорогу к амбару',key);
  if(yardRoom(s,b)<Math.min(1,field.crop.sheaves))return reason('storage','Амбар заполнен','Вместимость занята зерном и ожидаемыми поставками',key);
 }
 if(workers.some(c=>c.phase==='blocked'))return reason('path','Маршрут заблокирован','Проверь дорогу и пункт назначения груза',key);
 if(artisan?.stage==='idle'){
  const missing=Object.entries(artisan.needs).filter(([k,n])=>k!=='water'&&n>1e-7);
  if(missing.length)return reason('input',missing.some(([k])=>k==='pottery')?'Ждёт керамический сосуд':'Ждёт сырьё',missing.map(([k,n])=>`${RESOURCE_NAMES[k]||k}: ${n}`).join(' · ')+(b.type==='brewery'?' · еда без защищённых семян':''),key);
  if(artisan.needs.water>1e-7)return reason('water','Ждёт воду',`Нужно воды: ${artisan.needs.water}`,key);
 }
 if(b.brickmaking&&!buffer.wet&&!buffer.ready){
  if(buffer.clay<4||buffer.reed<1)return reason('input','Ждёт глину / тростник','Для партии: 4 глины + 1 тростник',key);
  if(buffer.water<2)return reason('water','Ждёт воду','В кирпичном дворе нужно 2 воды',key);
 }
 if(b.firing&&!buffer.hot&&!buffer.ready&&(buffer.brick<4||buffer.reed<3))return reason('input','Ждёт сырец / топливо','Для партии: 4 сырца + 3 тростника',key);
 if(b.type==='weaver'&&amount(b.weaving?.wool)<3*outputMultiplier(b))return reason('input','Ждёт шерсть','Работник приносит шерсть со склада',key);
 if(b.type==='tailor'&&amount(b.tailoring?.cloth)<2*outputMultiplier(b))return reason('input','Ждёт ткань','Мастер приносит ткань со склада',key);
 if(b.type==='sheepfold'&&amount(b.flock?.fleece)<1)return reason('input','Шерсть отрастает','Стадо восстанавливает руно',key);
 const output=Object.keys(def.output||{}).filter(k=>!['faith','prestige'].includes(k));
 if(output.some(k=>connected.every(st=>amount(st.stock?.[k])>=storeCapacity(st)-1e-7)))return reason('storage','Склад заполнен','Нет места для следующего груза; освободи местный склад',buildingKey(connected[0]));
 if(workers.some(c=>cargoAmount(c)>0||['toWorkshop','toStore','toCraftSupply','toWork','returnWork'].includes(c.phase)))return reason('delivery','Доставка / дорога','Работник несёт груз или идёт к месту работы',key);
 if(b.type==='musicHouse')return musicPlaying(s,b)?reason('working','Тихая музыка','Вдохновлённый музыкант играет на месте; соседи отдыхают',key):reason('away','Музыкант отсутствует','Музыка начинается только после прихода закреплённого музыканта',key);
 if(workers.some(c=>c.phase==='working'))return reason('working','Работа идёт','Работник находится на месте',key);
 return reason('away','Работник занят','Дом, вода, семейная еда, лечение или другой личный уход',key);
}

/** Read-only snapshot. Neighbourhoods group homes by nearest same-component store
 * (geometric distance for the overview, not a promise of actual carrier routing).
 * Shared stores are counted once; pantry, stock and in-transit are separate. */
export function workplaceInsight(s,b){
 return workplaceLookup(s)(b);
}

// One topology and workforce index per visible production map refresh.
export function workplaceLookup(s){
 const {components}=topology(s),stores=stockStores(s);
 const same=(a,k)=>components.get(a)!==undefined&&components.get(a)===components.get(k);
 const homes=new Set(),byWork=new Map(),assignments=new Map();
 for(const c of s.citizens){
  homes.add(c.home);
  if(!adult(c))continue;
  if(c.work){
   if(!byWork.has(c.work))byWork.set(c.work,[]);
   byWork.get(c.work).push(c);
  }
  const id=c.workplace||c.work;
  if(id)assignments.set(id,(assignments.get(id)||0)+1);
 }
 const occupied=new Set(s.buildings.filter(b=>isResidence(b)&&isOperational(b)&&homes.has(buildingKey(b))).map(b=>components.get(buildingKey(b))));
 const hour=((8+amount(s.simTime)*24/DAY_SECONDS)%24+24)%24;
 return b=>{
  if(!isOperational(b)||!hasWorkplace(b.type)||b.construction)return null;
  const key=buildingKey(b),crew=byWork.get(key)||[];
  const workers=b.type==='granary'?crew.filter(c=>(b.threshingYard||c.calling==='scribe')&&c.workplace===key):crew;
  const assigned=b.type==='granary'?s.citizens.filter(c=>adult(c)&&c.workplace===key).length:assignments.get(key)||0;
  const connected=stores.filter(st=>same(key,buildingKey(st)));
  const hasHomes=components.has(key)&&occupied.has(components.get(key));
  return {why:productionReason(s,b,workers,connected,hasHomes,hour>=6&&hour<19,same),working:workers.filter(c=>c.phase==='working').length,assigned};
 };
}

// Physical stock only. Orders and loads on the road are shown separately.
export function connectedStock(s,b,resource){
 const {components}=topology(s),component=components.get(buildingKey(b));
 if(component===undefined)return 0;
 return stockStores(s).reduce((n,st)=>n+(components.get(buildingKey(st))===component?amount(st.stock?.[resource]):0),0);
}

function closestStore(h,stores,components){
 const component=components.get(h.key);
 if(component===undefined)return;
 let near,distance=Infinity;
 for(const st of stores)if(components.get(buildingKey(st))===component){
  const d=Math.hypot(st.x-h.x,st.y-h.y);
  if(d<distance){near=st;distance=d;}
 }
 return near;
}
export function neighborhoodLookup(s){
 const {components}=topology(s),stores=stockStores(s);
 return h=>closestStore(h,stores,components);
}
export function cityDiagnostics(s){
 const citizens=s.citizens||[],buildings=s.buildings||[],{components}=topology(s),stores=stockStores(s),food=localFood(s,stores),byHome=new Map(),byWork=new Map(),bySite=new Map(),byPantryTarget=new Map();
 const same=(a,b)=>components.has(a)&&components.get(a)!==undefined&&components.get(a)===components.get(b);
 for(const c of citizens){if(c.pantryTrip){const target=c.pantryTarget||c.home;if(!byPantryTarget.has(target))byPantryTarget.set(target,[]);byPantryTarget.get(target).push(c);}if(!byHome.has(c.home))byHome.set(c.home,[]);byHome.get(c.home).push(c);if(c.work&&adult(c)){if(!byWork.has(c.work))byWork.set(c.work,[]);byWork.get(c.work).push(c);}if(c.site&&adult(c)){if(!bySite.has(c.site))bySite.set(c.site,[]);bySite.get(c.site).push(c);}}
 const homes=buildings.filter(b=>isResidence(b)&&isOperational(b)).map(b=>{
  const key=buildingKey(b),residents=byHome.get(key)||[],couriers=homeFoodCouriers(s,key),connected=stores.filter(st=>same(key,buildingKey(st))),demand=homeDemand(residents,s),waterNeed=waterDemand(residents),pantry=homeMealFood(b),water=amount(b.water),foodInTransit=homeFoodInTransit(s,key),waterInTransit=citizens.reduce((n,c)=>n+(c.waterTrip?.target===key?amount(c.waterTrip.load):0),0),accessibleFood=connected.reduce((n,st)=>n+(food.get(buildingKey(st))||0),0),reasons=[];
  const h={key,x:b.x,y:b.y,residents:residents.map(c=>c.id),population:residents.length,adults:residents.filter(adult).length,workers:residents.filter(c=>adult(c)&&(c.workplace||c.work||c.site||c.guardPost||c.districtJob||c.tradeJob||c.saleJob||c.manualGathering)).length,hungry:residents.filter(c=>hungry(c,s)).length,ill:residents.filter(ill).length,food:pantry,demand,water,waterDemand:waterNeed,foodInTransit,waterInTransit,accessibleFood,reasons,inventory:buildingInventory(s,b)};
  if(residents.length&&!connected.length)reasons.push(reason('path','Нет пути к складу','Общий запас не доступен этому дому',key));
  const deliverable=homeFoodInTransit(s,key,{deliverable:true}),foodNeeded=pantry+1e-7<demand,canFetch=residents.some(c=>adult(c)&&!c.clinic&&!c.school)||couriers.some(c=>c.phase!=='blocked');
  h.foodStatus='ready';
  if(h.hungry)reasons.push(reason('food','Недоедание',accessibleFood>0?'Еда есть на доступном складе: нужна доставка домой':(connected.length?'На доступных складах нет свободной еды':'У двора нет пути к складу'),key));
  if(foodNeeded){
   if(pantry+deliverable+1e-7>=demand){h.foodStatus='delivery';reasons.push(reason('delivery','Еда в пути','Припасы ещё не доставлены домой',key));}
   else if(accessibleFood>1e-7){h.foodStatus=canFetch?'delivery':'helper';reasons.push(reason(canFetch?'delivery':'helper',canFetch?'Ждёт доставку еды':'Некому принести еду',canFetch?'На доступном складе есть еда; нужен рейс домой':'Нет взрослого без лечения или учёбы; нужна помощь семье',key));}
   else{h.foodStatus='shortage';if(!h.hungry)reasons.push(reason('food','Не хватает домашней еды',(connected.length?'На доступных складах нет свободной еды':'У двора нет пути к складу'),key));}
  }
  if(water+waterInTransit<waterNeed||residents.some(c=>c.thirst>30))reasons.push(reason('water','Нужна вода','Вода хранится в доме; нужен рейс к берегу',key));
  if(h.ill)reasons.push(reason('health','Нужно лечение',`Здоровье ниже 60%: ${h.ill}`,key));
  return h;
 });
 const hour=((8+amount(s.simTime)*24/DAY_SECONDS)%24+24)%24,isDay=hour>=6&&hour<19;
 const workshops=buildings.filter(b=>b.construction||hasWorkplace(b.type)).map(b=>{
  const key=buildingKey(b),workers=b.construction?(bySite.get(key)||[]):(byWork.get(key)||[]).filter(c=>b.type!=='granary'||(b.threshingYard||c.calling==='scribe')&&c.workplace===key),connected=stores.filter(st=>same(key,buildingKey(st))),hasHomes=homes.some(h=>h.population&&same(key,h.key));
  const why=productionReason(s,b,workers,connected,hasHomes,isDay,same);
  // Assigned places remain occupied while their worker eats, fetches water or
  // completes a previous load. Never count a worker pinned to another building.
  const assigned=b.construction?[]:citizens.filter(c=>adult(c)&&(c.workplace===key||c.work===key&&!c.workplace&&b.type!=='granary')),fixed=assigned.filter(c=>c.workplace===key),capacity=workplaceCapacity(b.type),matching=assigned.filter(c=>professionMatchesTask(c,b.threshingYard?'field':b.type)).length,count=assigned.length;
  const state=!count?'empty':count<capacity?'partial':matching>=count?'matched':'full';
  const staffing=b.construction?null:{count,capacity,matching,state,label:{empty:'Нет работников',partial:'Не все места заняты',full:'Все места заняты',matched:'Все места заняты по призванию'}[state]};
  return {key,x:b.x,y:b.y,type:b.type,...(b.threshingYard?{threshingYard:true}:{}),name:b.threshingYard?'Молотильный двор':buildingDefinition(s,b.type)?.name||b.type,workers:workers.map(c=>c.id),assigned:assigned.map(c=>c.id),fixed:fixed.map(c=>c.id),staffing,inventory:buildingInventory(s,b),builders:workers.filter(c=>c.site===key&&c.siteDuty==='builder').map(c=>c.id),carriers:workers.filter(c=>c.site===key&&c.siteDuty==='carrier').map(c=>c.id),working:workers.filter(c=>['working','constructing'].includes(c.phase)).length,reason:why,status:(why.code==='construction'&&workers.some(c=>c.phase==='constructing')||['drying','firing','working','delivery','season','night'].includes(why.code))?'process':'attention'};
 });
 const neighborhoods=new Map();
 const groupFor=(id,label,focus)=>{if(!neighborhoods.has(id))neighborhoods.set(id,{key:id,label,focus,homeKeys:[],storeKeys:[],population:0,workers:0,cargo:0,food:0,homeFood:0,foodInTransit:0,water:0,waterInTransit:0,waterDemand:0,troubled:0,reasons:[]});return neighborhoods.get(id);};
 for(const st of stores){const key=buildingKey(st),n=groupFor(`store:${key}`,`${buildingDefinition(s,st.type)?.name||'Склад'} · ${st.x}, ${st.y}`,key);n.type=st.type;n.storeKeys.push(key);n.food+=food.get(key)||0;}
 for(const h of homes){const near=closestStore(h,stores,components),component=components.get(h.key),n=near?neighborhoods.get(`store:${buildingKey(near)}`):groupFor(`isolated:${component??h.key}`,'Без местного склада',h.key);
  n.homeKeys.push(h.key);n.population+=h.population;n.workers+=h.workers;n.homeFood+=h.food;n.foodInTransit+=h.foodInTransit;n.water+=h.water;n.waterInTransit+=h.waterInTransit;n.waterDemand+=h.waterDemand;n.troubled+=Number(h.reasons.length>0);for(const r of h.reasons)if(!n.reasons.some(v=>v.code===r.code))n.reasons.push(r);
 }
 for(const c of citizens){const n=[...neighborhoods.values()].find(n=>n.homeKeys.includes(c.home));if(n&&cargoAmount(c)>0)n.cargo++;}
 return {hour,isDay,homes,workshops,neighborhoods:[...neighborhoods.values()].sort((a,b)=>b.troubled-a.troubled||b.population-a.population),totals:{population:citizens.length,adults:citizens.filter(adult).length,workers:citizens.filter(c=>adult(c)&&(c.workplace||c.work||c.site||c.guardPost||c.districtJob||c.tradeJob||c.saleJob||c.manualGathering)).length,carrying:citizens.filter(c=>cargoAmount(c)>0).length,hungry:citizens.filter(c=>hungry(c,s)).length,ill:citizens.filter(ill).length,storedFood:stores.reduce((n,b)=>n+amount(b.stock?.food),0),availableFood:[...food.values()].reduce((a,b)=>a+b,0),homeFood:homes.reduce((n,h)=>n+h.food,0),foodInTransit:homes.reduce((n,h)=>n+h.foodInTransit,0)}};
}

/** Combines filters; never edits or renumbers the returned resident objects. */
export function filterCitizens(s,{role='all',age='all',trouble='all',home=null}={}){
 const family=trouble==='family'?new Set(cityDiagnostics(s).homes.filter(h=>h.reasons.length).map(h=>h.key)):null;
 return (s.citizens||[]).filter(c=>(role==='all'||(c.role||'auto')===role||c.calling===role&&professionRole(c.calling)===c.role)&&(age==='all'||age==='adult'&&adult(c)||age==='child'&&!adult(c))&&(!home||c.home===home)&&(trouble==='all'||trouble==='hunger'&&hungry(c,s)||trouble==='health'&&ill(c)||trouble==='family'&&family.has(c.home)));
}
