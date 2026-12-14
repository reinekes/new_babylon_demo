import {supplyingWater} from './water.js';
import {isDryPoint,isShore} from './world.js';
import {stockStores,foodAvailability,projectedStoreStock} from './inventory.js';
import {availableFood,seedReserve} from './food-planning.js';
import {household,homeFoodCouriers,carriedMealFood} from './households.js';
import {isResidence,buildingKey} from './definitions.js';
import {networkFor,routeBetween} from './workforce.js';
export function supplyOverview(s){
 const stores=stockStores(s),food=foodAvailability(s,{reconcile:false,stores});
 const net=networkFor(s,{materializeRoads:false}),components=new Map(net.ports.filter(p=>!p.building.siteKey).map(p=>[buildingKey(p.building),net.components.get(p.key)]));
 const milk=projectedStoreStock(s,'milk',stores);
 const warehouseByComponent=new Map();
 for(const store of stores){
  const key=buildingKey(store),component=components.get(key);
  if(component===undefined)continue;
  const totals=warehouseByComponent.get(component)||{staples:0,milk:0};
  totals.staples+=food.get(key)||0;totals.milk+=milk.get(key)||0;
  warehouseByComponent.set(component,totals);
 }
 const houses=s.buildings.filter(b=>isResidence(b)&&b.construction?.kind!=='new').map(b=>{const key=buildingKey(b),h=household(s,b),demand=h.demand*4/3,trips=homeFoodCouriers(s,key),local=warehouseByComponent.get(components.get(key)),reachable=!!local;
 const localStaples=local?.staples||0,localMilk=local?.milk||0;
 const localFood=localStaples+localMilk*.5;
 let reason='Хватает на ближайший ужин';if(!h.residents.length)reason='Дом пуст';else if(h.food+1e-7<demand){if(trips.some(c=>c.phase==='blocked'))reason='Доставка еды не может пройти';else if(trips.length)reason=trips.some(c=>carriedMealFood(c)>0)?'Житель несёт еду домой':'Житель идёт за едой';else if(!reachable)reason='Нет пути к доступному складу';else if(localFood<=1e-7&&availableFood(s)+(s.resources.milk||0)*.5>1e-7)reason='Ближайшие доступные склады пусты. Проверь путь к складам с едой.';else if(availableFood(s)+(s.resources.milk||0)*.5<=0)reason=seedReserve(s)>0?'Еда осталась только в семенном резерве':'В общем запасе нет еды';else if(localStaples<=1e-7&&localMilk>1e-7)reason='На доступном складе есть молоко. Молоко доставляют носильщики. Проверь рейс в разделе «Склады и перевозки».';else if(!h.residents.some(c=>c.age>=16))reason='Нет взрослого дома: нужна помощь свободного соседа';else reason='Ждём свободного взрослого дома';}
 return {...h,localFood,reachable,key,homeId:b.waterEntityId,x:b.x,y:b.y,demand,dinners:demand?h.food/demand:0,shortfall:Math.max(0,demand-h.food),reason};});
 return {houses,demand:houses.reduce((n,h)=>n+h.demand,0),atHome:houses.reduce((n,h)=>n+h.food,0),inTransit:houses.reduce((n,h)=>n+h.inTransit,0),hungry:houses.reduce((n,h)=>n+h.hungry,0),short:houses.filter(h=>h.shortfall>1e-7).length};
}

export function neighborFoodActivity(c){
 if(!c?.neighborPantry)return null;
 if(c.phase==='toPantrySupply')return 'Идёт к соседям за едой';
 if(c.phase==='toPantryHome')return 'Несёт еду от соседей домой';
 return null;
}
export function householdSupplyRoute(s,key,resource){
 const home=s.buildings.find(b=>isResidence(b)&&buildingKey(b)===key&&b.construction?.kind!=='new');
 if(!home)return null;
 const points=(courier,route,index)=>[{x:courier.x,y:courier.y},...route.slice(index)];
 const water=resource==='water';
 const courier=water?s.citizens.find(c=>supplyingWater(c)&&c.waterTrip.target===key):homeFoodCouriers(s,key).find(c=>c.phase!=='blocked');
 if(courier){
  const trip=water?courier.waterTrip:null,job=!water&&s.district?.jobs.find(q=>q.id===courier.districtJob);
  const source=water?trip.station:job?.source||courier.pantryOrigin||courier.store;
  const loaded=water?trip.load:carriedMealFood(courier);
  return {home,source,courier:courier.id,amount:loaded,grain:water?undefined:job?courier.grainCargo:courier.grainPantry,remainder:water||job?undefined:courier.pantryRemainder,points:points(courier,trip?.route||courier.route||[],trip?.index??courier.routeIndex??0),
   status:(!water&&neighborFoodActivity(courier))||(loaded>0?(water?'Несёт воду во двор':'Несёт еду во двор'):(water?'Идёт за водой':'Идёт за едой'))};
 }
 const net=networkFor(s,{materializeRoads:false}),ctx={network:net};
 const ports=new Map(net.ports.filter(p=>!p.building.siteKey).map(p=>[buildingKey(p.building),p.key])),target=ports.get(key);
 const food=water?null:foodAvailability(s,{reconcile:false});
 const stores=water?[]:stockStores(s);
 const milk=water?null:projectedStoreStock(s,'milk',stores);
 const candidates=water?s.buildings.filter(b=>b.type==='waterpoint'&&b.construction?.kind!=='new'):
  stores.filter(b=>(food.get(buildingKey(b))||0)>1e-7||(milk.get(buildingKey(b))||0)>1e-7);
 let best=null, bestMilk=null;
 for(const source of candidates){
  const id=buildingKey(source),from=ports.get(id);
  if(!from||!target||from===target)continue;
  const route=routeBetween(s,from,target,ctx);
  if(!route)continue;
  if(!water&&(food.get(id)||0)<=1e-7){
   if(!bestMilk||route.length<bestMilk.points.length)bestMilk={home,source:id,points:route,
    status:'Есть путь от склада с молоком. Молоко доставляют носильщики. Проверь рейс в разделе «Склады и перевозки».'};
  }else if(!best||route.length<best.points.length)best={home,source:id,points:route,
   status:water?'Доступный путь от водозабора. Рейса сейчас нет.':'Доступный путь от склада с едой. Рейса сейчас нет.'};
 }
 if(best||bestMilk)return best||bestMilk;
 const reason=water?(candidates.length?'Пути от готовых водозаборов нет. Жители могут идти к доступному берегу.':'Готового водозабора нет. Жители могут идти к доступному берегу.'):
  supplyOverview(s).houses.find(h=>h.key===key)?.reason||'Рейс не назначен';
 return {home,source:null,points:[],status:reason};
}

export function districtSupplyRoute(s,job){
 const home=s.buildings.find(b=>buildingKey(b)===job.target);
 const source=s.buildings.find(b=>buildingKey(b)===job.source);
 if(!home||!source)return null;
 const carriers=s.citizens.filter(c=>c.districtJob===job.id&&c.phase!=='blocked');
 const courier=carriers.find(c=>(c.cargo?.[job.resource]||0)>0)||carriers[0];
 if(courier)return {home,source,points:[{x:courier.x,y:courier.y},...courier.route.slice(courier.routeIndex)]};
 const net=networkFor(s,{materializeRoads:false});
 const from=net.ports.find(p=>p.building===source),to=net.ports.find(p=>p.building===home);
 return {home,source,points:from&&to?routeBetween(s,from.key,to.key,{network:net})||[]:[]};
}


// A quarter route follows existing alleys and public ways from the house port.
export function householdShoreRoute(s,home){
 const network=networkFor(s,{materializeRoads:false});
 const from=network.ports.find(p=>p.building===home);
 if(!from)return null;
 const component=network.components.get(from.key);
 const nearby=[...network.nodes].filter(([key,p])=>network.components.get(key)===component&&
  isDryPoint(s,p.x,p.y)&&isShore(s,Math.round(p.x),Math.round(p.y)));
 nearby.sort(([,a],[,b])=>Math.hypot(a.x-from.x,a.y-from.y)-Math.hypot(b.x-from.x,b.y-from.y));
 for(const [key] of nearby.slice(0,6)){
  const path=routeBetween(s,from.key,key,{network});
  if(path?.length)return {home,points:[{x:home.x,y:home.y},...path],status:'Двор → переулок → сухой выход к берегу'};
 }
 return null;
}
