import {BUILDINGS,buildingKey,isOperational,outputMultiplier} from './definitions.js';
import {putStock,storeCapacity} from './inventory.js';
import {appendGrain} from './grain-origin.js';
import {recordBuildingProduction} from './building-production-history.js';
import {recordCitizenHarvest} from './citizen-epithets.js';
import {recordFieldGrain} from './field-grain.js';
import {threshSheaves} from './agriculture.js';

// The threshing floor sits on the shared field / granary boundary.
// No distant field can supply this workplace without a transport system.
export function borderingFields(b,buildings){
 const {x,y}=b;
 return [`${x-1},${y}`,`${x+1},${y}`,`${x},${y-1}`,`${x},${y+1}`]
  .map(k=>buildings.get(k)).filter(f=>f?.type==='field'&&isOperational(f));
}
export const yardBatch=b=>BUILDINGS.field.output.food*outputMultiplier(b);
export function yardSource(b,buildings,connected){
 return borderingFields(b,buildings).filter(f=>f.crop?.sheaves>1e-8&&connected(f))
  .sort((a,b)=>b.crop.sheaves-a.crop.sheaves)[0];
}
export function yardRoom(s,b){
 const key=buildingKey(b);
 let free=storeCapacity(b)-(b.stock?.food||0);
 const jobs=new Set();
 for(const q of s.district?.jobs||[]){
  if(q.target!==key||q.resource!=='food'||q.targetKind||q.fishLot)continue;
  free-=q.remaining;jobs.add(q.id);
 }
 for(const c of s.citizens)if(jobs.has(c.districtJob))free-=c.cargo?.food||0;
 return Math.max(0,free);
}
export function activeYardField(b,ctx){
 const component=ctx.network.components.get(ctx.ports.get(buildingKey(b))?.key);
 if(component===undefined)return null;
 return yardSource(b,ctx.buildings,f=>ctx.network.components.get(ctx.ports.get(buildingKey(f))?.key)===component);
}
export function workThreshingYard(s,b,c,labor,ctx){
 if(!b.threshingYard||c.workplace!==buildingKey(b)||c.work!==c.workplace||!isOperational(b)||!(labor>0))return 0;
 const {workTime}=BUILDINGS.field;
 c.workElapsed+=labor;
 if(c.workElapsed<workTime)return 0;
 c.workElapsed-=workTime;
 const field=activeYardField(b,ctx);
 if(!field)return 0;
 const amount=Math.min(field.crop.sheaves,yardBatch(b),yardRoom(s,b));
 if(amount<Math.min(1,field.crop.sheaves))return 0;
 const accepted=putStock(s,c.work,'food',amount);
 if(accepted<=1e-8)return 0;
 const human=Math.min(accepted,field.crop.humanSheaves||0);
 threshSheaves(field.crop,accepted);
 appendGrain(b,'grainStock',[{field:buildingKey(field),amount:accepted,end:accepted}],b.stock.food-accepted);
 recordFieldGrain(s,field,c,human,0,true);
 recordBuildingProduction(s,b,'food',accepted);
 recordCitizenHarvest(s,c,{food:accepted});
 s.delivered.food=(s.delivered.food||0)+accepted;
 return accepted;
}
