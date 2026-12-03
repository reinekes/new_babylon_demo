import {forestFor,forestStock} from './forest-stock.js';
import {extractionSources} from './extraction-courts.js';
import {toolWorkMultiplier} from './axe-kit.js';
import {foodYieldMultiplier,richCatchBonus} from './rich-catch.js';
import {sickleBlunt} from './agriculture.js';
import {fieldCalendar} from './crop-calendar.js';
import {kilnNeedsRepair,KILN_RECIPE,FIRING_SECONDS,COOLING_SECONDS} from './kilns.js';
import {dairyRate,dairyRation} from './dairy.js';
import {calendarRateFor,motionRateFor} from './calendar.js';
import {fisheryStock} from './fishery-stock.js';
import {fisheryOptions} from './labor-life.js';
import {isStrictSumer} from './scenario-profiles.js';
import {workplaceHours} from './work-schedule.js';
import {knowsPresence} from './godhood.js';
import {isArtisan,artisanOutput,artisanRecipe} from './artisan.js';
import {seedReserve} from './food-planning.js';
import {weatherAt} from './environment.js';
import {orchardMaturity} from './orchard-layout.js';
import {MATERIALS,BUILDINGS,buildingKey,isOperational,outputMultiplier} from './definitions.js';
import {workRate,mealRation,beliefMultiplier} from './wellbeing.js';
import {networkFor,cachedWalkingRoute} from './workforce.js';
import {stockStores,storeCapacity} from './inventory.js';
import {craftBatch,craftResource,craftState,craftLoad,fleeceGrowth} from './textiles.js';
export const RESOURCE_GROUPS=[
 {id:'basic',name:'Добыча',keys:['food','clay','reed','wood','stone','hides','wool','flax','copper','timber']},
 {id:'processed',name:'Переработка',keys:['brick','firedBrick','cloth','clothing','pottery','beer','milk','basket','mat','axe','blade','chisel','joinery']},
 {id:'divine',name:'Влияние',keys:['faith','prestige']}
];
// Analytical estimate over a full current season, not a second simulation.
// Local stores and current workers constrain processing; trade, building and miracles are one-offs.
const fishingGroundsByNetwork=new WeakMap();
function fishingGrounds(s,network,port){
 let grounds=fishingGroundsByNetwork.get(network);
 if(!grounds){grounds=new Map();fishingGroundsByNetwork.set(network,grounds);}
 if(!grounds.has(port))grounds.set(port,fisheryOptions(s,port).map(({key})=>key));
 return grounds.get(port);
}
export function seasonBalance(s){
 const seasonSeconds=45/calendarRateFor(s),speed=1.05*motionRateFor(s)*(s.buffs?.haste?1.5:1),strict=isStrictSumer(s);
 const keys=RESOURCE_GROUPS.flatMap(g=>g.keys),r=Object.fromEntries(keys.map(k=>[k,{income:0,outgo:0,net:0}])),net=networkFor(s,{materializeRoads:false}),ports=new Map(net.ports.filter(p=>!p.building.siteKey).map(p=>[buildingKey(p.building),p])),buildings=new Map(s.buildings.map(b=>[buildingKey(b),b])),stocks=new Map(),capacities=new Map(),byComponent=new Map(),incomeByComponent=new Map(),townFuneral=s.funeral&&s.funeral.scope!=='family';
 const component=key=>net.components.get(ports.get(key)?.key),empty=()=>Object.fromEntries(MATERIALS.map(k=>[k,0]));
 for(const b of s.buildings)if(b.stock&&isOperational(b)){const id=component(buildingKey(b));if(id===undefined)continue;if(!stocks.has(id)){stocks.set(id,empty());capacities.set(id,empty());}for(const k of MATERIALS){stocks.get(id)[k]+=b.stock[k]||0;capacities.get(id)[k]+=storeCapacity(b);}}
 const production=new Map(),groups=new Map(),fishing=[],woodLeft=new Map();
 for(const c of s.citizens){if(c.age<16||!c.work||c.guardPost||c.site||c.clinic||c.school||c.tradeJob||c.saleJob||c.districtJob||townFuneral||s.funeral?.actors.some(a=>a.id===c.id))continue;const b=buildings.get(c.work),id=component(c.work);if(!b||!isOperational(b)||id===undefined||!stocks.has(id)||component(c.home)!==id)continue;if(!groups.has(c.work))groups.set(c.work,[]);groups.get(c.work).push(c);}
 const flow=(id,k,n)=>{if(!byComponent.has(id))byComponent.set(id,empty());byComponent.get(id)[k]+=n;};
 const credit=(id,k,n)=>{n=Math.max(0,n);r[k].income+=n;if(MATERIALS.includes(k)){flow(id,k,n);if(!incomeByComponent.has(id))incomeByComponent.set(id,empty());incomeByComponent.get(id)[k]+=n;}};
 const debit=(id,k,n)=>{n=Math.max(0,n);r[k].outgo+=n;if(MATERIALS.includes(k)&&id!==undefined)flow(id,k,-n);};
 for(const [key,people] of groups){const b=buildings.get(key),def=BUILDINGS[b.type],id=component(key);let trips=0;
  if(b.type==='musicHouse'){const musicians=people.filter(c=>c.workplace===key&&c.calling==='musician'&&c.role==='production');credit(id,'prestige',seasonSeconds*13/24*musicians.reduce((n,c)=>n+workRate(c,'musicHouse',buildings.get(c.home),s)*toolWorkMultiplier(b),0)/def.workTime*def.output.prestige*outputMultiplier(b));continue;}
  const fish=b.type==='fishing',hours=fish&&s.calendarDaysPerMonth===1?workplaceHours('fishing'):null,workHours=hours?hours.close-hours.open:13;
  const from=ports.get(key);
  for(const c of people){
   const to=ports.get(c.store);
   if(!to||component(c.store)!==id)continue;
   const route=cachedWalkingRoute(s,from.key,to.key);
   if(route===null)continue;
   const distance=route?route.length-1:Math.hypot(to.x-from.x,to.y-from.y);
   const baseRate=workRate(c,b.type,buildings.get(c.home)),rate=workRate(c,b.type,buildings.get(c.home),s)*toolWorkMultiplier(b),travel=2*distance/(speed*Math.max(.15,baseRate));
   const inputTravel=isArtisan(b)?travel*4:['weaver','tailor','kiln'].includes(b.type)?travel*(b.type==='kiln'?3:Math.ceil(craftBatch(b)/3)):0;
   const work=((def.workTime||4)+(fish?.85:0))/(rate*(isArtisan(b)?outputMultiplier(b):1));
   trips+=seasonSeconds*workHours/24/(work+travel+inputTravel);
  }
  production.set(key,trips);
  if(fish&&strict){
   const amount=def.output.food*outputMultiplier(b)*foodYieldMultiplier(s,b,{includeRichCatch:false})*(trips+richCatchBonus(s,b,trips));
   if(amount>0)fishing.push({id,amount,grounds:fishingGrounds(s,net,ports.get(key))});
   continue;
  }
  if(isArtisan(b)||['kiln','brickyard','waterpoint','weaver','tailor','healer','depot','cowshed'].includes(b.type))continue;
  if(b.type==='field'){
   const crop=b.crop||{},calendar=fieldCalendar(s,b),batch=7*outputMultiplier(b);
   const harvest=s.season===calendar.harvest?crop.remaining||0:0;
   const cuttingBatch=sickleBlunt(b)&&b.sickle.pottery<1-1e-8?batch/2:batch;
   const onFloor=Math.min(crop.sheaves||0,trips*batch);
   const future=Math.min(harvest,Math.max(0,trips-onFloor/batch)*cuttingBatch/2);
   credit(id,'food',onFloor+future);
   if(s.season===calendar.sow)debit(id,'food',Math.min(stocks.get(id).food,Math.max(0,4-(crop.seedUsed||0))));
   continue;
  }
  if(b.type==='logging'&&strict){
   let remaining=trips*def.output.wood*outputMultiplier(b);
   for(const source of extractionSources(s,b)){
    const key=forestFor(s,source.x,source.y);
    if(!key)continue;
    if(!woodLeft.has(key)){
     const {stock,resting}=forestStock(s,key);
     woodLeft.set(key,resting?0:stock);
    }
    const cut=Math.min(remaining,woodLeft.get(key));
    credit(id,'wood',cut);
    woodLeft.set(key,woodLeft.get(key)-cut);
    remaining-=cut;
    if(remaining<=1e-7)break;
   }
   continue;
  }
  if(b.type==='sheepfold'){credit(id,'wool',Math.min(trips*2*outputMultiplier(b),(b.flock?.fleece||0)+fleeceGrowth(b)*seasonSeconds));continue;}
  for(const [k,base]of Object.entries(def.output)){let mult=outputMultiplier(b);if(k==='food')mult*=foodYieldMultiplier(s,b,{includeRichCatch:false})*(b.type==='garden'?orchardMaturity(s,b).yield:1);if(['clay','reed'].includes(k))mult*=s.buffs?.inspiration?1.75:1;if(['faith','prestige'].includes(k))mult*=s.buffs?.sunlight?1.8:1;if(k==='faith')mult*=beliefMultiplier(s);credit(id,k,base*mult*(trips+(k==='food'?richCatchBonus(s,b,trips):0)));}
 }
 const fishLeft=new Map();
 for(const {id,amount,grounds} of fishing.sort((a,b)=>a.grounds.length-b.grounds.length)){
  let remaining=amount;
  for(const key of grounds){
   if(!fishLeft.has(key)){const {stock,resting}=fisheryStock(s,key);fishLeft.set(key,resting?0:stock);}
   const taken=Math.min(remaining,fishLeft.get(key));
   remaining-=taken;
   fishLeft.set(key,fishLeft.get(key)-taken);
   if(remaining<=1e-7)break;
  }
  credit(id,'food',amount-remaining);
 }
 for(const [key,people]of groups){const b=buildings.get(key);if(b.type!=='cowshed'||!b.dairy?.cows)continue;const id=component(key),d=b.dairy,ration=dairyRation(b),buffer=Math.max(0,d.reed-ration),feed=Math.max(0,stocks.get(id).reed+(byComponent.get(id)?.reed||0)-Math.max(0,ration-d.reed))+buffer,batches=Math.min(seasonSeconds*13/24*people.reduce((n,c)=>n+workRate(c,'cowshed',buildings.get(c.home),s)*toolWorkMultiplier(b),0)*outputMultiplier(b)*dairyRate(b)/8,feed,Math.max(0,d.water-ration)/4);debit(id,'reed',Math.max(0,batches-buffer));credit(id,'milk',batches*3);}
 // Finish each link before budgeting the next; never borrow from another bank.
 for(const type of ['weaver','tailor'])for(const [key]of groups){const b=buildings.get(key);if(b.type!==type)continue;const id=component(key),input=craftResource(b),output=type==='weaver'?'cloth':'clothing',ratio=type==='weaver'?3:2,buffer=craftState(b)?.[input]||0,incoming=s.citizens.filter(c=>c.craftSite===key).reduce((n,c)=>n+craftLoad(c),0),available=Math.max(0,stocks.get(id)[input]+(byComponent.get(id)?.[input]||0)),amount=Math.min((production.get(key)||0)*outputMultiplier(b),(available+buffer+incoming)/ratio),taken=Math.max(0,amount*ratio-buffer-incoming);debit(id,input,taken);credit(id,output,amount);}
 for(const [key] of groups){const b=buildings.get(key);if(b.type!=='brickyard')continue;const id=component(key),v=b.brickmaking||{},amounts={clay:4,reed:1},buffers={clay:v.clay||0,reed:v.reed||0};for(const c of s.citizens)if(c.craftSite===key&&c.craftMaterial)buffers[c.craftMaterial]+=c.craftAmount||0;const dryRate=s.rain>0?0:weatherAt(s).type==='rain'?0:weatherAt(s).type==='cloudy'?.6:weatherAt(s).type==='wind'?.85:1;const dryingCapacity=Math.max(0,seasonSeconds*dryRate-(v.wet?30-(v.drying||0):0))/30;const batches=Math.min((production.get(key)||0),dryingCapacity,...Object.entries(amounts).map(([k,n])=>(Math.max(0,stocks.get(id)[k]+(byComponent.get(id)?.[k]||0))+buffers[k])/n),(v.water||0)/2);for(const [k,n]of Object.entries(amounts))debit(id,k,Math.max(0,batches*n-buffers[k]));credit(id,'brick',(v.ready||0)+(v.wet&&seasonSeconds*dryRate>=30-(v.drying||0)?v.wet:0)+batches*4);}
 for(const [key]of groups){
  const b=buildings.get(key);if(b.type!=='kiln')continue;
  const id=component(key),v=b.firing||{},buffers={brick:v.brick||0,reed:v.reed||0};
  for(const c of s.citizens)if(c.craftSite===key&&c.craftMaterial)buffers[c.craftMaterial]+=c.craftAmount||0;
  const available=k=>Math.max(0,stocks.get(id)[k]+(byComponent.get(id)?.[k]||0));
  const heatTime=FIRING_SECONDS+COOLING_SECONDS,remaining=v.hot?(heatTime-(v.time||0))/outputMultiplier(b):0;
  credit(id,'firedBrick',(v.ready||0)+(v.hot&&remaining<=seasonSeconds?v.hot:0));
  const workTime=BUILDINGS.kiln.workTime;
  const repair=kilnNeedsRepair(b);
  if(repair){
   const fromStore=Math.max(0,1-buffers.brick);
   if(available('brick')<fromStore||!(production.get(key)>0))continue;
   debit(id,'brick',fromStore);buffers.brick=Math.max(0,buffers.brick-1);
  }
  const batches=Math.min(Math.max(0,(production.get(key)||0)-(repair?1:0)),Math.max(0,seasonSeconds-remaining-(repair?workTime:0))/(heatTime/outputMultiplier(b)+workTime),...Object.entries(KILN_RECIPE).map(([k,n])=>(available(k)+buffers[k])/n));
  for(const [k,n]of Object.entries(KILN_RECIPE))debit(id,k,Math.max(0,batches*n-buffers[k]));
  credit(id,'firedBrick',batches*4);
 }
 // Artisan batches use only water already at the workshop; this conservative
 // estimate never invents future water trips or borrows protected seed grain.
 const protectedByComponent=new Map();let reserve=seedReserve(s);
 for(const store of stockStores(s)){const n=Math.min(store.stock?.food||0,reserve),id=component(buildingKey(store));protectedByComponent.set(id,(protectedByComponent.get(id)||0)+n);reserve-=n;}
 for(const type of ['pottery','brewery','bakery','linenYard','dairyStore','basketry','matYard','coppersmith','joineryYard'])for(const [key]of groups){const b=buildings.get(key);if(b.type!==type)continue;
  const id=component(key),v=b.artisan,output=artisanOutput(b),pottery=type==='pottery',dryRate={sunny:1,cloudy:.6,wind:.85,rain:0}[weatherAt(s).type]||0;
  const buffers={clay:v.clay,reed:v.reed,food:v.food,pottery:v.pottery,flax:v.flax||0,milk:v.milk||0,copper:v.copper||0,timber:v.timber||0};for(const c of s.citizens)if(c.craftSite===key&&c.craftMaterial)buffers[c.craftMaterial]=(buffers[c.craftMaterial]||0)+(c.craftAmount||0);
  const available=k=>Math.max(0,(stocks.get(id)?.[k]||0)+(byComponent.get(id)?.[k]||0)-(k==='food'?(protectedByComponent.get(id)||0):0));
  // Stored progress is labor, not elapsed wall time. Match the forecast's
  // workday allowance and sum the actual rates of the workshop's staff.
  const laborRate=groups.get(key).reduce((n,c)=>n+workRate(c,b.type,buildings.get(c.home),s)*toolWorkMultiplier(b),0)*13/24*outputMultiplier(b);
  const laborTime=seconds=>laborRate>0?Math.max(0,seconds)/laborRate:Infinity;
  const duration=pottery?laborTime(5)+(dryRate?12/dryRate:Infinity)+18:laborTime(BUILDINGS[type].workTime);
  const activeRemaining={forming:laborTime(5-v.elapsed)+(dryRate?12/dryRate:Infinity)+18,drying:(dryRate?(12-v.elapsed)/dryRate:Infinity)+18,firing:12-v.elapsed+6,cooling:6-v.elapsed,brewing:laborTime(15-v.elapsed),milling:laborTime(15-v.elapsed),baking:laborTime(9-v.elapsed),preparingFiber:laborTime(18-v.elapsed),weavingLinen:laborTime(10-v.elapsed),preservingMilk:laborTime(12-v.elapsed),weavingBasket:laborTime(10-v.elapsed),weavingMat:laborTime(12-v.elapsed),castingAxe:laborTime(14-v.elapsed),cuttingJoinery:laborTime(12-v.elapsed),ready:0,idle:0}[v.stage];
  const active=v.stage!=='idle'&&activeRemaining<=seasonSeconds?1:0;
  const {water,...amounts}=artisanRecipe(b),vessel=type==='brewery';if(vessel)delete amounts.pottery;
  let batches=v.stage==='idle'?Math.floor(Math.max(0,Math.min(production.get(key)||0,seasonSeconds/duration,water?(v.water||0)/water:Infinity,...Object.entries(amounts).map(([k,n])=>(available(k)+buffers[k])/n),vessel?v.vesselUses+4*(available('pottery')+buffers.pottery):Infinity))):0;
  for(const [k,n]of Object.entries(amounts))debit(id,k,Math.max(0,batches*n-buffers[k]));
  if(vessel)debit(id,'pottery',Math.max(0,Math.ceil(Math.max(0,batches-v.vesselUses)/4)-buffers.pottery));
  credit(id,output,(batches+active)*BUILDINGS[b.type].output[output]);
 }
 for(const c of s.citizens){debit(component(c.home),'food',mealRation(c)*seasonSeconds/60);debit(component(c.home),'clothing',seasonSeconds/(540*.75));if(knowsPresence(s,c))r.faith.income+=(c.faith??60)/100*.15*seasonSeconds/60;}
 const sites=s.pests?.sites||[];for(const q of sites){const guard=s.citizens.some(c=>c.guardPost===q.key&&c.work===q.key&&c.phase==='working'&&!s.funeral?.actors.some(a=>a.id===c.id)),cat=s.pests.cats.some(c=>c.site===q.key);debit(component(q.key),'food',Math.min(buildings.get(q.key)?.stock?.food||0,.012*q.mice*seasonSeconds/Math.max(1,sites.length)*(guard?.15:cat?.4:1)*(s.buffs?.inannaProtection?.5:1)));}
 for(const [key,people]of groups){const b=buildings.get(key);if(b.type!=='healer')continue;const patients=s.citizens.filter(c=>c.clinic===key),need=patients.reduce((n,c)=>n+Math.max(0,(c.careGoal||85)-c.health),0),healing=Math.min(need,people.reduce((n,c)=>n+seasonSeconds*13/24*workRate(c,'healer',buildings.get(c.home)),0));debit(component(key),'food',healing*.04);debit(component(key),'reed',healing*.02);}
 // Local surpluses cannot grow a full warehouse; demand is still shown even if stock is empty.
 for(const [id,flow]of byComponent)for(const k of MATERIALS){const overflow=Math.max(0,flow[k]-((capacities.get(id)?.[k]||0)-(stocks.get(id)?.[k]||0)));if(overflow>0)r[k].income=Math.max(0,r[k].income-Math.min(overflow,incomeByComponent.get(id)?.[k]||0));}
 for(const k of keys)r[k].net=r[k].income-r[k].outgo;return r;
}
