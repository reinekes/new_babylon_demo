import {cityCommandReason} from './city-command-lock.js';
import {isStrictSumer} from './scenario-profiles.js';
import {takeGiftFood} from './abundance-origin.js';
import {noteFirstBeer} from './festival.js';
import {recordBuildingProduction} from './building-production-history.js';
import {BUILDINGS,buildingKey,isOperational,outputMultiplier} from './definitions.js';
import {weatherAt} from './environment.js';

// These quantities and durations are game balance, not a historical recipe.
export const POTTERY_RECIPE=Object.freeze({clay:4,reed:2,water:2});
export const BEER_RECIPE=Object.freeze({food:4,water:3,pottery:1});
export const BREAD_RECIPE=Object.freeze({food:4,water:2,reed:2});
const DAIRY_STORE_RECIPE=Object.freeze({milk:6,pottery:1});
const JOINERY_RECIPE=Object.freeze({timber:2});
const AXE_RECIPE=Object.freeze({copper:2,reed:2});
const MAT_RECIPE=Object.freeze({reed:5});
const BASKET_RECIPE=Object.freeze({reed:4});
const LINEN_RECIPE=Object.freeze({flax:3,water:2});
export const isArtisan=b=>['pottery','brewery','bakery','linenYard','dairyStore','basketry','matYard','coppersmith','joineryYard'].includes(b?.type);
export const COPPER_PRODUCTS=['axe','blade','chisel'];
export const artisanOutput=b=>b?.type==='coppersmith'?b.toolProduct||'axe':Object.keys(BUILDINGS[b?.type]?.output||{})[0];
export function setCopperProduct(s,b,product){
 const reason=cityCommandReason(s);
 if(reason)return {ok:false,reason};
 if(!isStrictSumer(s)||!s.buildings.includes(b)||b.type!=='coppersmith'||!isOperational(b)||!COPPER_PRODUCTS.includes(product))return {ok:false,reason:'Выбери готовый медный двор и изделие'};
 if(b.artisan?.stage!=='idle')return {ok:false,reason:'Сначала закончи текущую партию'};
 if(product==='axe')delete b.toolProduct;else b.toolProduct=product;
 return {ok:true};
}
export const artisanRecipe=b=>b?.type==='pottery'?POTTERY_RECIPE:b?.type==='bakery'?BREAD_RECIPE:b?.type==='linenYard'?LINEN_RECIPE:b?.type==='dairyStore'?DAIRY_STORE_RECIPE:b?.type==='basketry'?BASKET_RECIPE:b?.type==='matYard'?MAT_RECIPE:b?.type==='coppersmith'?AXE_RECIPE:b?.type==='joineryYard'?JOINERY_RECIPE:BEER_RECIPE;
const fields=['clay','reed','water','food','pottery','vesselUses','stage','elapsed','ready'];
const extraInput={linenYard:'flax',dairyStore:'milk',coppersmith:'copper',joineryYard:'timber'};
const durations={forming:5,drying:12,firing:12,cooling:6,brewing:15,milling:6,baking:9,preparingFiber:8,weavingLinen:10,preservingMilk:12,weavingBasket:10,weavingMat:12,castingAxe:14,cuttingJoinery:12};
const empty=()=>({clay:0,reed:0,water:0,food:0,pottery:0,vesselUses:0,stage:'idle',elapsed:0,ready:0});
function valid(b){
 const extra=extraInput[b?.type],keys=extra?[...fields,extra]:fields;
 const v=b?.artisan;if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==keys.length||keys.some(k=>!Object.hasOwn(v,k)))return false;
 if(keys.filter(k=>k!=='stage').some(k=>!Number.isFinite(v[k])||v[k]<0))return false;
 const pottery=b.type==='pottery',recipe=artisanRecipe(b),stages=pottery?['idle','forming','drying','firing','cooling','ready']:b.type==='bakery'?['idle','milling','baking','ready']:b.type==='linenYard'?['idle','preparingFiber','weavingLinen','ready']:b.type==='dairyStore'?['idle','preservingMilk','ready']:b.type==='basketry'?['idle','weavingBasket','ready']:b.type==='matYard'?['idle','weavingMat','ready']:b.type==='coppersmith'?['idle','castingAxe','ready']:b.type==='joineryYard'?['idle','cuttingJoinery','ready']:['idle','brewing','ready'];
 if(!stages.includes(v.stage)||!Number.isInteger(v.vesselUses)||v.vesselUses>3||b.type!=='brewery'&&v.vesselUses!==0)return false;
 for(const k of ['clay','reed','water','food','pottery','flax','milk','copper','timber'])if(Object.hasOwn(v,k)&&(v[k]>(recipe[k]||0)||v.stage!=='idle'&&v[k]!==0))return false;
 if(v.pottery&&v.vesselUses)return false;
 if(v.stage==='ready')return v.ready===BUILDINGS[b.type].output[artisanOutput(b)]&&v.elapsed===0;
 if(v.ready!==0)return false;
 return v.stage==='idle'?v.elapsed===0:v.elapsed<durations[v.stage];
}
export function initializeArtisans(s){for(const b of s.buildings||[])if(isArtisan(b)&&b.artisan===undefined){b.artisan=empty();const input=extraInput[b.type];if(input)b.artisan[input]=0;}}
export function artisanNeeds(b){
 const recipe=artisanRecipe(b),v=b?.artisan;
 return Object.fromEntries(Object.entries(recipe).map(([k,n])=>[k,isArtisan(b)&&isOperational(b)&&valid(b)&&v.stage==='idle'?Math.max(0,n-(k==='pottery'&&v.vesselUses?1:v[k])):0]));
}
export function workArtisan(b,seconds,s=null){
 if(!isArtisan(b)||!isOperational(b)||!valid(b)||!Number.isFinite(seconds)||seconds<=0)return;
 const v=b.artisan;
 if(v.stage==='idle'){
  if(Object.values(artisanNeeds(b)).some(n=>n>1e-8))return;
  // Physical transfers can leave a rounding-size deficit. Accept the same
  // tolerance as the needs check while keeping the consumed buffers canonical.
  const consume=(k,n)=>{v[k]=Math.max(0,v[k]-n);};
  if(b.type==='pottery'){consume('clay',4);consume('reed',2);consume('water',2);v.stage='forming';}
  else if(b.type==='joineryYard'){consume('timber',JOINERY_RECIPE.timber);v.stage='cuttingJoinery';}
  else if(b.type==='coppersmith'){for(const [k,n]of Object.entries(AXE_RECIPE))consume(k,n);v.stage='castingAxe';}
  else if(b.type==='matYard'){consume('reed',MAT_RECIPE.reed);v.stage='weavingMat';}
  else if(b.type==='basketry'){consume('reed',BASKET_RECIPE.reed);v.stage='weavingBasket';}
  else if(b.type==='dairyStore'){for(const [k,n]of Object.entries(DAIRY_STORE_RECIPE))consume(k,n);v.stage='preservingMilk';}
  else if(b.type==='linenYard'){for(const [k,n]of Object.entries(LINEN_RECIPE))consume(k,n);v.stage='preparingFiber';}
  else if(b.type==='bakery'){if(b.giftInput)takeGiftFood(b,'giftInput',4,v.food);for(const [k,n]of Object.entries(BREAD_RECIPE))consume(k,n);v.stage='milling';}
  else{if(b.giftInput)takeGiftFood(b,'giftInput',4,v.food);consume('food',4);consume('water',3);if(!v.vesselUses){consume('pottery',1);v.vesselUses=4;}v.vesselUses--;v.stage='brewing';}
 }
 if(!['forming','brewing','milling','baking','preparingFiber','weavingLinen','preservingMilk','weavingBasket','weavingMat','castingAxe','cuttingJoinery'].includes(v.stage))return;
 v.elapsed+=seconds*outputMultiplier(b);
 if(v.stage==='milling'&&v.elapsed>=durations.milling){v.elapsed-=durations.milling;v.stage='baking';}
 if(v.stage==='preparingFiber'&&v.elapsed>=durations.preparingFiber){v.elapsed-=durations.preparingFiber;v.stage='weavingLinen';}
 if(v.elapsed>=durations[v.stage]){v.elapsed=0;if(v.stage==='forming')v.stage='drying';else{const output=artisanOutput(b);v.stage='ready';v.ready=BUILDINGS[b.type].output[output];if(s){recordBuildingProduction(s,b,output,v.ready);if(output==='beer')noteFirstBeer(s,b);}}}
}
export const potteryDryingRate=(b,weather)=>Math.max(b.coveredDryer ? .5 : 0,({sunny:1,cloudy:.6,wind:.85,rain:0})[weather]??0);
export function advanceArtisans(s,seconds){
 if(!Number.isFinite(seconds)||seconds<=0)return;
 const weather=weatherAt(s).type;
 for(const b of s.buildings||[]){if(b.type!=='pottery'||!isOperational(b)||!valid(b))continue;const v=b.artisan;let remaining=seconds;
  for(let i=0;i<3&&remaining>0&&['drying','firing','cooling'].includes(v.stage);i++){
   const speed=v.stage==='drying'?potteryDryingRate(b,weather):1;if(!speed)break;
   const used=Math.min(remaining,(durations[v.stage]-v.elapsed)/speed);v.elapsed+=used*speed;remaining-=used;
   if(v.elapsed+1e-8>=durations[v.stage]){v.elapsed=0;v.stage={drying:'firing',firing:'cooling',cooling:'ready'}[v.stage];if(v.stage==='ready'){v.ready=2;recordBuildingProduction(s,b,'pottery',2);}}
  }
 }
}
export function collectArtisan(b){if(!isArtisan(b)||!isOperational(b)||!valid(b)||b.artisan.stage!=='ready')return 0;const n=b.artisan.ready;b.artisan.ready=0;b.artisan.stage='idle';return n;}
export function validateArtisans(s){
 return Array.isArray(s.buildings)&&s.buildings.every(b=>{
  if(b.toolProduct!==undefined&&(b.type!=='coppersmith'||!COPPER_PRODUCTS.includes(b.toolProduct)))return false;
  if(!isArtisan(b))return !Object.hasOwn(b,'artisan');if(!valid(b))return false;
  const v=b.artisan,recipe=artisanRecipe(b),incoming={};
  for(const c of s.citizens||[])if(c.craftSite===buildingKey(b)&&c.craftMaterial&&(c.craftAmount||0)>0)incoming[c.craftMaterial]=(incoming[c.craftMaterial]||0)+c.craftAmount;
  if(v.stage!=='idle'&&Object.values(incoming).some(n=>n>0))return false;
  for(const [k,n]of Object.entries(incoming))if(!(k in recipe)||k==='water'||v[k]+n>recipe[k]+1e-7)return false;
  return isOperational(b)||v.stage==='idle'&&[...Object.keys(recipe),'vesselUses'].every(k=>v[k]===0);
 });
}
export function artisanSummary(b){const v=b?.artisan;if(!isArtisan(b)||!valid(b))return null;return {...v,output:artisanOutput(b),needs:artisanNeeds(b),laborMultiplier:outputMultiplier(b),duration:durations[v.stage]||0};}
