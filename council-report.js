import {buildingKey,capacityOf,housingOf,isOperational,outputMultiplier} from './definitions.js';
import {foodWarnings} from './food-planning.js';
import {mealRation} from './wellbeing.js';
import {waterDemand} from './water.js';
import {harvestForecast} from './harvest-forecast.js';
import {laborCandidates,harvestDemand} from './city-labor.js';
import {constructionEntities} from './construction.js';
import {optionalSite} from './council-policies.js';

export function councilReport(s,food=foodWarnings(s)){
 const sites=new Map(s.buildings.map(b=>[buildingKey(b),b]));
 const {forecast:f,houses,dinner}=food;
 const daily=s.citizens.reduce((n,c)=>n+mealRation(c),0);
 const home=houses.find(h=>h.shortfall>1e-7)||houses[0];
 let wet=0,water,score=-Infinity;
 for(const h of houses){
  const need=h.residents.reduce((n,c)=>n+waterDemand(c),0);
  const stock=sites.get(h.key)?.water||0,days=need?stock/need:0;
  if(days>=1)wet++;
  const thirst=Math.max(0,...h.residents.map(c=>c.thirst||0));
  if(thirst*10-days>score){water={key:h.key,stock,need,thirst};score=thirst*10-days;}
 }
 const workers=new Map();
 for(const c of s.citizens)if(c.work){
  if(!workers.has(c.work))workers.set(c.work,[]);
  workers.get(c.work).push(c);
 }
 let crop=0,risk=0,field,blunt=0,worn=0,tool,free=0,house,empty=0;
 const occupants=new Map(houses.map(h=>[h.key,h.residents.length]));
 for(const b of s.buildings){
  if(!isOperational(b))continue;
  const slots=capacityOf(b)-(occupants.get(buildingKey(b))||0);
  if(slots>empty&&!b.reedCamp){empty=slots;house=b;}
  if(b.type!=='field')continue;
  const g=harvestForecast(s,b,{workers,sites});
  if(g){
   crop+=g.crop;risk+=g.risk;
   if(!field||field.risk<g.risk)field={...g,key:buildingKey(b)};
  }
  if(b.sickle){
   if(b.sickle.edge===0)blunt++;
   else if(b.sickle.edge<=7*outputMultiplier(b))worn++;
   if(!tool||tool.sickle.edge>b.sickle.edge||tool.sickle.edge===b.sickle.edge&&tool.sickle.pottery>b.sickle.pottery)tool=b;
  }
 }
 const jobs=(s.district?.jobs||[]).filter(q=>q.amount-q.delivered-(q.cancelled||0)>1e-7);
 const waiting=jobs.filter(q=>q.remaining>1e-7);
 const freight=waiting[0]||jobs[0];
 const demand=harvestDemand(s);
 free=laborCandidates(s.citizens,sites).filter(c=>['home','resting','working'].includes(c.phase)).length;
 const staff=s.citizens.filter(c=>demand.keys.has(c.work)).length;
 return {daily,days:f.daysOfFood,ready:f.ready,seeds:f.reserve,foodKey:home?.key,short:dinner.short,covered:dinner.covered,
  missing:home?.shortfall||0,local:f.localStock.get(home?.key)||0,foodLoad:home?.inTransit||0,
  wet,total:houses.length,water,thirsty:s.citizens.filter(c=>c.thirst>=30).length,
  crop,risk,field,blunt,worn,tool,waiting:waiting.length,jobs:jobs.length,freight,
  beds:housingOf(s),vacancies:Math.max(0,housingOf(s)-s.population),house,empty,
  helpers:Math.min(free,Math.max(0,demand.slots-staff)),sites:constructionEntities(s).filter(optionalSite).length,
  missed:houses.filter(h=>h.shortfall>0&&h.residents.some(c=>c.missedMeals>0)).length};
}
