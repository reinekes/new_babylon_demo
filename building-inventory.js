import {availableExtractionSources,extractionStock} from './extraction-stock.js';
import {foodYieldMultiplier} from './rich-catch.js';
import {orchardMaturity} from './orchard-layout.js';
import {sickleRepairReady,shouldThresh} from './agriculture.js';
import {recordBuildingProduction} from './building-production-history.js';
import {initializeDairy,dairyNeeds,dairyInputCapacity} from './dairy.js';
import {isResidence,BUILDINGS,MATERIALS,buildingKey,isOperational,outputMultiplier} from './definitions.js';
import {isArtisan,artisanRecipe,artisanNeeds,artisanOutput,collectArtisan} from './artisan.js';
import {BRICK_RECIPE,brickNeeds,collectBricks} from './bricks.js';
import {KILN_RECIPE,kilnNeeds,collectFired} from './kilns.js';
import {craftBatch,flockCapacity,flockRation} from './textiles.js';
import {isStrictSumer} from './scenario-profiles.js';
import {toolResource,toolNeeds,workTool,putToolSupply,validateWorkTool} from './axe-kit.js';
import {ration,pantryStockTarget,supplyHome} from './households.js';
const eps=1e-7,n=value=>Number.isFinite(value)?Math.max(0,value):0;
const sum=(target,k,value)=>{if(value>0)target[k]=(target[k]||0)+value;};
export const isProductionStore=b=>Object.keys(BUILDINGS[b?.type]?.output||{}).some(k=>MATERIALS.includes(k));
export const isBuildingStore=b=>isResidence(b)||b?.type==='healer'||!!toolResource(b)||isProductionStore(b);
function processRecipe(b){
 if(isArtisan(b))return artisanRecipe(b);
 if(b?.type==='field'&&b.sickle)return {pottery:1};
 if(b?.type==='brickyard')return BRICK_RECIPE;if(b?.type==='kiln')return KILN_RECIPE;
 if(b?.type==='weaver')return {wool:craftBatch(b)};if(b?.type==='tailor')return {cloth:craftBatch(b)};
 if(b?.type==='cowshed')return dairyInputCapacity(b);
 if(b?.type==='sheepfold'&&b.flock?.adults!==undefined)return {reed:Math.ceil(flockCapacity(b)/2)};
 if(b?.type==='healer')return {food:4,reed:2};return {};
}
export function inputRecipe(b){const tool=toolResource(b);return tool?{...processRecipe(b),[tool]:1,copper:(processRecipe(b).copper||0)+1}:processRecipe(b);}
export function inputBuffer(b){return b?.type==='field'?b.sickle:isArtisan(b)?b.artisan:b?.type==='brickyard'?b.brickmaking:b?.type==='kiln'?b.firing:b?.type==='weaver'?b.weaving:b?.type==='tailor'?b.tailoring:b?.type==='healer'?b.workshopStock?.input:b?.type==='cowshed'?b.dairy:b?.type==='sheepfold'&&b.flock?.adults!==undefined?b.flock:null;}
function processNeeds(b){
 if(b?.type==='field'&&b.sickle)return {pottery:b.sickle.edge<=7*outputMultiplier(b)?Math.max(0,1-b.sickle.pottery):0};
 if(b?.type==='cowshed')return dairyNeeds(b);if(b?.type==='sheepfold'&&b.flock?.adults!==undefined)return {reed:Math.max(0,flockRation(b)-b.flock.reed)};if(isArtisan(b))return artisanNeeds(b);if(b?.type==='brickyard')return brickNeeds(b);if(b?.type==='kiln')return kilnNeeds(b);
 return Object.fromEntries(Object.entries(processRecipe(b)).map(([k,v])=>[k,Math.max(0,v-n(inputBuffer(b)?.[k]))]));
}
export function inputNeeds(b){const needs=processNeeds(b);if(toolResource(b))for(const [k,v] of Object.entries(toolNeeds(b)))needs[k]=(needs[k]||0)+v;return needs;}
export function initializeBuildingInventory(s){
 initializeDairy(s);
 for(const b of s.buildings||[]){
  if(isProductionStore(b)||b.type==='healer'){b.workshopStock??={output:{}};b.workshopStock.output??={};if(b.type==='healer')b.workshopStock.input??={food:0,reed:0};}
  if(isResidence(b))b.householdStock??={clothing:0,pottery:0,beer:0,milk:0};
 }
}
export function homeStockCapacity(s,b,k,households){
 if(k==='mat'&&(!isStrictSumer(s)||b.floodDamage))return 0;
 const key=buildingKey(b);
 const people=households?households.get(key)||[]:(s.citizens||[]).filter(c=>(k==='food'?supplyHome(c):c.home)===key);
 if(k==='mat')return people.length?2:0;
 if(!people.length)return 0;
 if(k==='food')return pantryStockTarget(s,people.reduce((a,c)=>a+ration(c)*4/3,0));
 if(k==='water')return people.reduce((a,c)=>a+(c.age<16?.5:1)*3,0);
 return k==='clothing'?Math.min(4,Math.max(1,Math.ceil(people.length/2))):k==='milk'?Math.max(0,people.length*2):['pottery','beer'].includes(k)&&people.length?2:0;
}
export const outputCapacity=b=>24*(b?.level||1);
export function outputRoom(b,k){return Math.max(0,outputCapacity(b)-n(b.workshopStock?.output?.[k]));}
// A worker only processes a batch that will fit in the on-site output store.
export function productionOutputFits(s,b){
 if(!isProductionStore(b))return true;
 if(b.type==='field'&&s.calendarDaysPerMonth===1){
  const room=outputRoom(b,'food');
  // A partial load may use the remaining space. Avoid grinding dust-sized lots.
  return sickleRepairReady(b,s)||room>=Math.min(b.crop?.sheaves||0,1)||!shouldThresh(s,b,room);
 }
 const artisan=isArtisan(b),selected=b.type==='coppersmith'?artisanOutput(b):null;
 for(const [key,amount] of Object.entries(BUILDINGS[b.type].output)){
  if(!MATERIALS.includes(key)||selected&&key!==selected)continue;
  let multiplier=artisan||b.type==='cowshed'?1:outputMultiplier(b);
  if(!artisan&&key==='food')multiplier*=foodYieldMultiplier(s,b);
  if(!artisan&&b.type==='garden')multiplier*=orchardMaturity(s,b).yield;
  if(!artisan&&['clay','reed'].includes(key)&&s.buffs?.inspiration)multiplier*=1.75;
  const room=outputRoom(b,key);
  if(room+eps<amount*multiplier){
   if(b.type!=='clay'||key!=='clay')return false;
   // The final partial load can fit even when an inspired full batch cannot.
   // Any active cell may be chosen at a multi-cell court.
   const sources=availableExtractionSources(s,b);
   if(!sources.length||sources.some(site=>extractionStock(s,site,'clay').stock>room+eps))return false;
  }
 }
 return true;
}
export function putProductionOutput(s,b,goods,{record=true}={}){
 if(!b.workshopStock||Object.entries(goods).some(([k,v])=>!MATERIALS.includes(k)||!Number.isFinite(v)||v<0||outputRoom(b,k)+eps<v))return false;
 for(const [k,v]of Object.entries(goods)){b.workshopStock.output[k]=n(b.workshopStock.output[k])+v;if(record)recordBuildingProduction(s,b,k,v);}return true;
}
// Completion is recorded by the producing stage itself. This is only a local
// transfer, including legacy ready batches whose completion date is unknown.
export function collectReadyOutputs(s){
 initializeBuildingInventory(s);
 for(const b of s.buildings||[]){if(!isOperational(b))continue;let k,ready,collect;
  if(isArtisan(b)){k=artisanOutput(b);ready=b.artisan?.ready;collect=()=>collectArtisan(b);}
  else if(b.type==='brickyard'){k='brick';ready=b.brickmaking?.ready;collect=()=>collectBricks(b);}
  else if(b.type==='kiln'){k='firedBrick';ready=b.firing?.ready;collect=()=>collectFired(b);}
  if(ready>0&&outputRoom(b,k)+eps>=ready)putProductionOutput(s,b,{[k]:collect()},{record:false});
 }
}
export function buildingInputStock(b,k){return isResidence(b)?k==='food'?n(b.pantry):k==='water'?n(b.water):n(b.householdStock?.[k]):n(inputBuffer(b)?.[k])+n(workTool(b)?.[k]);}
export function buildingInputRoom(s,b,k,households){
 if(!isOperational(b))return 0;
 if(toolResource(b)&&!isStrictSumer(s)&&!(k in processRecipe(b)))return 0;
 if(isResidence(b)){
  const capacity=homeStockCapacity(s,b,k,households);
  // During shortages limit reservations to three meals per household.
  const reservable=k==='food'&&s.calendarDaysPerMonth===1&&s.resources.food<1.6*s.population?capacity/4:capacity;
  return Math.max(0,reservable-buildingInputStock(b,k));
 }
 if(b.type==='cowshed'&&b.dairy?.shortage!==undefined&&k==='reed')return Math.max(0,dairyInputCapacity(b).reed-b.dairy.reed);
 if(b.type==='sheepfold'&&b.flock?.adults!==undefined&&k==='reed')return Math.max(0,inputRecipe(b).reed-b.flock.reed);
 return Math.max(0,(isStrictSumer(s)?inputNeeds(b):processNeeds(b))[k]||0);
}
export function putBuildingInput(s,b,k,amount){
 const actual=Math.min(n(amount),isResidence(b)&&k==='food'?Infinity:buildingInputRoom(s,b,k));if(actual<=0)return 0;
 if(isResidence(b)){if(k==='food'){b.pantry=n(b.pantry)+actual;b.pantryDelivered=n(b.pantryDelivered)+actual;}else if(k==='water'){b.water=n(b.water)+actual;b.waterDelivered=n(b.waterDelivered)+actual;}else b.householdStock[k]=n(b.householdStock[k])+actual;}
 else {
  // Feed may already be on the way when a herd's ration shrinks. The bin
  // accepts that delivery up to its physical capacity, independent of demand.
  const toolSupply=k===toolResource(b)||k==='copper';
  const process=toolSupply?Math.min(actual,processNeeds(b)[k]||0):actual;
  if(process){const buffer=inputBuffer(b);buffer[k]=n(buffer[k])+process;}
  if(actual>process)putToolSupply(b,k,actual-process);
 }return actual;
}
export function takeBuildingOutput(b,k,amount){const actual=Math.min(n(amount),n(b.workshopStock?.output?.[k]));if(actual)b.workshopStock.output[k]-=actual;return actual;}
// A trading yard holds paid purchases until pickup. Early homes and recovery
// sites may also hold public stock separately from supplies for their own use.
export function hasStoreSummary(b){
 return !!b&&isOperational(b)&&(!!b.stock||['granary','depot','shrine','market','harbor'].includes(b.type));
}

export function buildingInventory(s,b){
 const input={},output={...b.workshopStock?.output},storage={...b.stock},inProcess={},incoming={},outgoing={},capacities={input:{},output:{},storage:{}};
 if(isResidence(b))for(const k of ['food','water','clothing','pottery','beer','milk',...isStrictSumer(s)?['mat']:[]]){input[k]=buildingInputStock(b,k);capacities.input[k]=homeStockCapacity(s,b,k);}
 else for(const [k,v]of Object.entries(isStrictSumer(s)?inputRecipe(b):processRecipe(b))){input[k]=buildingInputStock(b,k);capacities.input[k]=v;}
 for(const [k,v]of Object.entries(BUILDINGS[b.type]?.output||{}))if(MATERIALS.includes(k)){output[k]??=0;capacities.output[k]=outputCapacity(b);}
 if(b.artisan?.ready)sum(output,artisanOutput(b),b.artisan.ready);
 if(b.brickmaking?.ready)sum(output,'brick',b.brickmaking.ready);if(b.firing?.ready)sum(output,'firedBrick',b.firing.ready);
 if(b.brickmaking?.wet)inProcess.brick=b.brickmaking.wet;if(b.firing?.hot)inProcess.firedBrick=b.firing.hot;
 if(b.artisan&&!['idle','ready'].includes(b.artisan.stage))inProcess[artisanOutput(b)]=BUILDINGS[b.type].output[artisanOutput(b)];
 if(b.crop){input.food=n(b.crop.seedStock);inProcess.sheaves=n(b.crop.sheaves);inProcess.crop=n(b.crop.remaining);}
 if(b.flock)inProcess.wool=n(b.flock.fleece);
 const key=buildingKey(b);
 // Only paid, uncollected purchases belong to this port. Merchant stock is
 // still the merchant's property and is deliberately absent from this view.
 if(['market','harbor'].includes(b.type))for(const q of s.trade?.deliveries||[]){if(q.market!==key||!MATERIALS.includes(q.resource))continue;sum(storage,q.resource,n(q.remaining));for(const c of s.citizens||[])if(c.tradeJob===q.id)sum(outgoing,q.resource,n(c.cargo?.[q.resource]));}
 for(const c of s.citizens||[]){if(c.pantryTrip&&(c.pantryTarget||c.home)===key)sum(incoming,'food',n(c.pantryFood));if(c.waterTrip?.target===key)sum(incoming,'water',n(c.waterTrip.load));if(c.craftSite===key)sum(incoming,c.craftMaterial||(c.craftCloth!==undefined?'cloth':'wool'),n(c.craftAmount)+n(c.craftCloth)+n(c.craftWool));if(c.seedField===key)sum(incoming,'food',n(c.seedFood));}
 for(const q of s.district?.jobs||[]){const carried=(s.citizens||[]).filter(c=>c.districtJob===q.id).reduce((a,c)=>a+n(c.cargo?.[q.resource]),0);if(q.target===key)sum(incoming,q.resource,n(q.remaining)+carried);if(q.source===key)sum(outgoing,q.resource,n(q.remaining)+carried);}
 return {storage,input,output,inProcess,inTransit:{input:incoming,output:outgoing},capacities};
}
export function validateBuildingInventory(s){
 // Preserve citizen order and the existence check even for duplicate job IDs.
 const inputJobs=new Map();
 for(const job of s.district?.jobs||[]){
  if(job.targetKind!=='input'||Number.isNaN(job.id))continue;
  if(!inputJobs.has(job.id))inputJobs.set(job.id,[]);
  inputJobs.get(job.id).push(job);
 }
 const deliveries=new Map();
 for(const c of s.citizens||[]){
  const targets=new Set();
  if(c.craftSite!=null)targets.add(c.craftSite);
  for(const job of inputJobs.get(c.districtJob)||[])targets.add(job.target);
  for(const target of targets){
   if(!deliveries.has(target))deliveries.set(target,[]);
   deliveries.get(target).push(c);
  }
 }
 const validMap=(v,keys,max=1e9)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.entries(v).every(([k,n])=>keys.includes(k)&&Number.isFinite(n)&&n>=0&&n<=max);
 for(const b of s.buildings||[]){
  if(!validateWorkTool(s,b))return false;
  if(isProductionStore(b)||b.type==='healer'){if(!b.workshopStock||Object.keys(b.workshopStock).some(k=>!['input','output'].includes(k))||!validMap(b.workshopStock.output,Object.keys(BUILDINGS[b.type]?.output||{}).filter(k=>MATERIALS.includes(k)),outputCapacity(b)+eps))return false;if(b.type==='healer'?!validMap(b.workshopStock.input,['food','reed'],4):b.workshopStock.input!==undefined)return false;}
  if(!isResidence(b))for(const [k,capacity]of Object.entries(inputRecipe(b))){if(k==='water')continue;const key=buildingKey(b),incoming=(deliveries.get(key)||[]).reduce((n,c)=>n+(c.craftSite===key&&(c.craftMaterial===k||!c.craftMaterial&&(k==='wool'&&c.craftWool!==undefined||k==='cloth'&&c.craftCloth!==undefined))?(c.craftAmount||0)+(c.craftWool||0)+(c.craftCloth||0):0)+(inputJobs.get(c.districtJob)?.some(q=>q.target===key&&q.resource===k)?c.cargo?.[k]||0:0),0);if(n(inputBuffer(b)?.[k])+incoming>capacity+eps||isArtisan(b)&&b.artisan?.stage!=='idle'&&incoming>eps&&k!==toolResource(b)&&k!=='copper')return false;}
  if(!isProductionStore(b)&&b.type!=='healer'&&b.workshopStock!==undefined)return false;
  if(isResidence(b)){if(!validMap(b.householdStock,['clothing','pottery','beer','milk','mat'])||b.householdStock.mat!==undefined&&(!isStrictSumer(s)||b.householdStock.mat>2))return false;}else if(b.householdStock!==undefined)return false;
 }
 return true;
}
