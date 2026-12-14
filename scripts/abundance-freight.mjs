// Run the regular settlement comparison with a Node-only pickup observer.
// No counters are stored in the save or shipped to the browser worker.
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';

const moduleURL=new URL('../district-logistics.js',import.meta.url).href;
const observer=String.raw`
const loads=new Map();
export function districtPickup(s,c){
 const q=districtJobById(s,c.districtJob);
 const amount=pickupWithoutStats(s,c);
 if(amount>0&&q?.resource==='food'&&!q.targetKind&&s.buildings.some(b=>b.type==='field'&&buildingKey(b)===q.source)){
  const mode=c.freightCart?'cart':'porter';
  const stats=loads.get(mode)??{trips:0,grain:0,belowFour:0};
  stats.trips++;
  stats.grain+=amount;
  if(amount<4)stats.belowFour++;
  loads.set(mode,stats);
 }
 return amount;
}
export function freightStats(){return Object.fromEntries(loads);}
`;
const hooks=registerHooks({
 load(url,context,next){
  const result=next(url,context);
  if(url!==moduleURL)return result;
  const text=Buffer.from(result.source).toString();
  const marker='export function districtPickup(s,c)';
  assert.equal(text.split(marker).length,2);
  return {...result,source:text.replace(marker,'function pickupWithoutStats(s,c)')+observer};
 }
});
try{
 await import('./abundance-check.mjs');
 const {freightStats}=await import(moduleURL);
 console.log(JSON.stringify({fieldPickups:freightStats()}));
}finally{hooks.deregister();}
