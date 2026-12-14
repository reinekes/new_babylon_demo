import {buildingKey} from './definitions.js';
import {networkFor,routeBetween} from './workforce.js';
import {waterSummary} from './water.js';
import {canStaffBuilding} from './professions.js';

// A recommendation only. Never cancel a trip or replace an existing posting.
export function yardCandidates(s,b){
 const network=networkFor(s,{materializeRoads:false});
 const ports=new Map(network.ports.map(p=>[buildingKey(p.building),p]));
 const target=ports.get(buildingKey(b)),homes=new Map(),rows=[];
 if(!target)return rows;
 for(const c of s.citizens){
  if(c.workplace||c.guardPost||c.waterTrip||c.selfCalling||!canStaffBuilding(c,b))continue;
  const home=ports.get(c.home);
  if(!home||network.components.get(home.key)!==network.components.get(target.key))continue;
  if(!homes.has(c.home)){
   const water=waterSummary(s,home.building);
   const route=routeBetween(s,home.key,target.key,{network});
   homes.set(c.home,route&&{steps:Math.max(0,route.length-1),low:water.stock<water.demand*.5});
  }
  const info=homes.get(c.home);
  if(info)rows.push({worker:c,...info});
 }
 return rows.sort((a,b)=>a.low-b.low||a.steps-b.steps||Number(b.worker.calling==='farmer')-Number(a.worker.calling==='farmer')||a.worker.id-b.worker.id);
}
