import {BUILDINGS} from './definitions.js';
import {availableExtractionSources,extractionStock} from './extraction-stock.js';
import {isStrictSumer} from './scenario-profiles.js';

export const CLAY_WARNING=60;
export function clayPolicy(s){
 if(s.calendarDaysPerMonth!==1||!isStrictSumer(s))return null;
 let pit,remaining=0,planned=false;
 const seen=new Set();
 for(const b of s.buildings){
  if(b.type!=='clay')continue;
  if(b.construction?.kind==='new'){planned=true;continue;}
  pit??=b;
  for(const d of availableExtractionSources(s,b)){
   const key=d.x+','+d.y;
   if(seen.has(key))continue;
   seen.add(key);
   remaining+=extractionStock(s,d,'clay').stock;
   pit=b;
  }
 }
 if(!pit||planned||remaining>CLAY_WARNING)return null;
 // Do not lock the last workshop materials after all deposits run out.
 const spare=s.world?.deposits.some(d=>d.kind==='clay'&&!seen.has(d.x+','+d.y)&&extractionStock(s,d,'clay').stock>1e-8);
 return {pit,remaining,reserve:spare?BUILDINGS.clay.clay:0};
}
export function workshopClay(s){
 return Math.max(0,s.resources.clay-(clayPolicy(s)?.reserve||0));
}
