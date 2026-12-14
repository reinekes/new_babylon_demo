import {setThreshingYard,assignWorkplace} from '../management.js';
import {buildingKey} from '../definitions.js';
import {borderingFields} from '../threshing-yard.js';

// Only player commands. Leave occupied granaries and pinned workers alone.
export function openYards(s,count){
 const buildings=new Map(s.buildings.map(b=>[buildingKey(b),b]));
 const total=b=>borderingFields(b,buildings).reduce((n,f)=>n+(f.crop?.sheaves||0),0);
 const choices=s.buildings.filter(b=>b.type==='granary'&&!b.construction&&!s.citizens.some(c=>c.workplace===buildingKey(b))&&total(b)>0).sort((a,b)=>total(b)-total(a));
 const orders=[];
 for(const b of choices){
  if(orders.length===count)break;
  const key=buildingKey(b);
  const distance=c=>Math.hypot(buildings.get(c.home).x-b.x,buildings.get(c.home).y-b.y);
  const hands=s.citizens.filter(c=>!c.workplace&&!c.guardPost&&!c.selfCalling&&c.age>=16&&['auto','production'].includes(c.role)).sort((a,b)=>distance(a)-distance(b)||a.id-b.id);
  if(!setThreshingYard(s,key,true).ok)continue;
  const hand=hands.find(c=>assignWorkplace(s,c.id,key).ok);
  if(hand)orders.push({key,worker:hand.id});
  else setThreshingYard(s,key,false);
 }
 if(orders.length!==count)throw Error('Insufficient vacant granaries or workers');
 return orders;
}
