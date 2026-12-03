import {isResidence,buildingKey,capacityOf} from './definitions.js';
export function residentsByHome(citizens,homeOf=c=>c.home){
 const homes=new Map();
 for(const c of citizens){
  const key=homeOf(c);
  let residents=homes.get(key);
  if(!residents){residents=[];homes.set(key,residents);}
  residents.push(c);
 }
 return homes;
}
// Food values are meal equivalents: two units of actual milk replace one food.
export const homeMealFood=b=>(b?.pantry||0)+(b?.householdStock?.milk||0)*.5;
function homeFoodJobs(s,key){
 const jobs=new Set();
 for(const job of s.district?.jobs||[]){
  if(job.target===key&&job.targetKind==='input'&&(job.resource==='food'||job.resource==='milk'))jobs.add(job.id);
 }
 return jobs;
}
function suppliesHome(c,key,jobs){
 return c.pantryTrip&&(c.pantryTarget||c.home)===key||jobs.has(c.districtJob);
}
export function homeFoodCouriers(s,key){
 const jobs=homeFoodJobs(s,key);
 return (s.citizens||[]).filter(c=>suppliesHome(c,key,jobs));
}
export const carriedMealFood=c=>(c.pantryFood||0)+(c.districtJob?(c.cargo?.food||0)+(c.cargo?.milk||0)*.5:0);
export function homeFoodInTransit(s,key,{deliverable=false}={}){
 const jobs=homeFoodJobs(s,key);
 let total=0;
 for(const c of s.citizens||[]){
  if(suppliesHome(c,key,jobs)&&(!deliverable||c.phase!=='blocked'))total+=carriedMealFood(c);
 }
 return total;
}
export function supplyHome(c,{arrived=false}={}){
 if(c.fireShelter){
  if(c.fireShelter.returning)return arrived?null:c.home;
  return arrived&&(!c.route.length||c.routeIndex<c.route.length)?null:c.fireShelter.host;
 }
 return c.floodShelter?(arrived&&c.routeIndex<c.route.length?null:c.floodShelter):c.home;
}
export const ration=c=>c.age<16?.3:.6;
export const PANTRY_LOAD_LIMIT=30;
export const pantryStockTarget=(s,dinner)=>dinner*(s.calendarDaysPerMonth?15*s.calendarDaysPerMonth:3);
export function pantryRestockTarget(s,dinner){
 // Keep a first meal available to every household before stocking reserves.
 if(s.calendarDaysPerMonth===1&&s.resources.food<.8*s.population*2)return dinner;
 return pantryStockTarget(s,dinner);
}
export function household(s,b){const residents=s.citizens.filter(c=>c.home===buildingKey(b)),demand=residents.reduce((n,c)=>n+ration(c),0);return {residents,parents:residents.filter(c=>s.citizens.some(child=>child.parents?.includes(c.id))),children:residents.filter(c=>c.age<16),free:Math.max(0,capacityOf(b)-residents.length),capacity:capacityOf(b),demand,atHome:residents.filter(c=>['home','resting'].includes(c.phase)).length,hungry:residents.filter(c=>(c.hunger||0)>=30).length,dining:residents.filter(c=>['home','resting'].includes(c.phase)&&(c.diningUntil||0)>s.simTime).length,food:homeMealFood(b),pantry:b.pantry||0,milk:b.householdStock?.milk||0,delivered:b.pantryDelivered||0,inTransit:homeFoodInTransit(s,buildingKey(b))};}
export function totalFood(s){return s.resources.food+(s.resources.milk||0)*.5+s.buildings.reduce((n,b)=>n+homeMealFood(b),0)+s.citizens.reduce((n,c)=>n+(c.pantryFood||0)+(c.cargo?.food||0)+(c.cargo?.milk||0)*.5+(c.seedFood||0),0)+s.buildings.reduce((n,b)=>n+(b.workshopStock?.output?.food||0)+(b.workshopStock?.output?.milk||0)*.5+(b.fishRack?.batch?.amount||0)+(b.dryFishLots?.reduce((sum,lot)=>sum+lot.amount,0)||0),0);}
export function houseLightCount(b,residents){const n=Math.sin(b.x*127.1+b.y*311.7)*43758.5453,tall=n-Math.floor(n)>.64,total=tall?4:3;
 return residents<=0?0:Math.max(1,Math.floor(total*Math.min(1,residents/capacityOf(b))));}
export function recordHomeRation(s,home,c,amount,source=null,grain=[]){
 if(!isResidence(home)||amount<=1e-8)return;
 home.lastRation={time:s.simTime,carrier:c.id,amount,source};
 if(grain.length)home.lastRation.grain=grain;
 if(c.pantryOrigin===source&&c.pantryRemainder!==undefined)home.lastRation.remainder=c.pantryRemainder;
}
const validRemainder=n=>n===undefined||Number.isFinite(n)&&n>=0;
function validRation(s,b){
 const r=b.lastRation;
 return r===undefined||isResidence(b)&&r&&Number.isFinite(r.time)&&r.time>=0&&r.time<=s.simTime+1e-7&&Number.isSafeInteger(r.carrier)&&r.carrier>=0&&Number.isFinite(r.amount)&&r.amount>0&&r.amount<=1e9&&validRemainder(r.remainder)&&(r.remainder===undefined||r.source!==null)&&(r.source===null||typeof r.source==='string'&&/^\d+,\d+$/.test(r.source));
}
export function validateHouseholds(s){return s.buildings.every(b=>validRation(s,b)&&['pantry','pantryDelivered'].every(k=>b[k]===undefined||isResidence(b)&&Number.isFinite(b[k])&&b[k]>=0&&b[k]<=1e9)&&(!(b.pantry>0)||b.pantry<=(b.pantryDelivered||0)+1e-7))&&s.citizens.every(c=>(c.neighborPantry===undefined||c.pantryTrip===true&&typeof c.neighborPantry==='string'&&/^\d+,\d+$/.test(c.neighborPantry)&&!c.pantryTarget)&&validRemainder(c.pantryRemainder)&&(c.pantryRemainder===undefined||c.pantryOrigin!==undefined)&&(c.pantryOrigin===undefined||c.pantryTrip===true&&c.pantryFood>0&&typeof c.pantryOrigin==='string'&&/^\d+,\d+$/.test(c.pantryOrigin))&&(!['toPantrySupply','toPantryHome'].includes(c.phase)||c.pantryTrip===true)&&(c.pantryTrip===undefined?c.pantryFood===undefined&&c.pantryTarget===undefined:c.pantryTrip===true&&(c.pantryTarget===undefined||typeof c.pantryTarget==='string'&&s.buildings.some(b=>isResidence(b)&&buildingKey(b)===c.pantryTarget&&b.construction?.kind!=='new'))&&Number.isFinite(c.pantryFood)&&c.pantryFood>=0&&c.pantryFood<=PANTRY_LOAD_LIMIT&&c.age>=16&&['toPantrySupply','toPantryHome','blocked'].includes(c.phase)&&!c.saleJob&&!Object.values(c.buildCargo||{}).some(n=>n>0)));}
