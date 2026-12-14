import {yardCandidates} from '../yard-staffing.js';
import {setThreshingYard,assignWorkplace} from '../management.js';
import {buildingKey} from '../definitions.js';
import {borderingFields,yardBatch,yardRoom} from '../threshing-yard.js';

// Only player commands. Leave occupied granaries and pinned workers alone.
export function openYards(s,count,local=false){
 const buildings=new Map(s.buildings.map(b=>[buildingKey(b),b]));
 const total=b=>borderingFields(b,buildings).reduce((n,f)=>n+(f.crop?.sheaves||0),0);
 const choices=s.buildings.filter(b=>b.type==='granary'&&!b.construction&&!s.citizens.some(c=>c.workplace===buildingKey(b))&&total(b)>0).sort((a,b)=>total(b)-total(a));
 const orders=[];
 while(choices.length&&orders.length<count){
  if(local==='near'||local==='ready'){
   const steps=new Map(choices.map(b=>{
    const row=yardCandidates(s,{...b,threshingYard:true})[0];
    return [b,row&&!row.low&&(local!=='ready'||yardRoom(s,b)>=yardBatch(b))&&total(b)>=yardBatch(b)?row.steps:Infinity];
   }));
   choices.sort((a,b)=>steps.get(a)-steps.get(b)||total(b)-total(a));
  }
  const b=choices.shift();
  const key=buildingKey(b);
  const distance=c=>Math.hypot(buildings.get(c.home).x-b.x,buildings.get(c.home).y-b.y);
  const hands=s.citizens.filter(c=>!c.workplace&&!c.guardPost&&!c.selfCalling&&c.age>=16&&['auto','production'].includes(c.role)).sort((a,b)=>distance(a)-distance(b)||a.id-b.id);
  if(!setThreshingYard(s,key,true).ok)continue;
  const hand=(local?yardCandidates(s,b).map(r=>r.worker):hands).find(c=>assignWorkplace(s,c.id,key).ok);
  if(hand)orders.push({key,worker:hand.id});
  else setThreshingYard(s,key,false);
 }
 if(orders.length!==count)throw Error('Insufficient vacant granaries or workers');
 return orders;
}
