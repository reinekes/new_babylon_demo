import {cityCommandReason} from './city-command-lock.js';
export const policies=['harvest','families','reserve','exports','sickles','building'];
export const ordered=(s,key)=>s?.council?.tick===s?.tick&&s?.council?.[key]===true;
export function validCouncil(s){
 const q=s.council;
 return q===undefined||!!q&&Number.isSafeInteger(q.tick)&&q.tick>=0&&q.tick<=s.tick&&
  Object.keys(q).every(k=>k==='tick'||districtKey(k)&&validWard(q[k])||policies.includes(k)&&typeof q[k]==='boolean');
}
export function setCouncilPolicy(s,key,value){
 const reason=cityCommandReason(s);
 if(reason||s.event||s.lost||s.funeral||!policies.includes(key)||typeof value!=='boolean')return {ok:false,reason:reason||'Распоряжение сейчас недоступно'};
 if(s.council?.tick!==s.tick)s.council={tick:s.tick};
 s.council[key]=value;
 return {ok:true};
}
export const optionalSite=b=>b.construction?.kind==='new'&&!b.humanWaterProject&&!b.householdInitiative&&!['house','communalHouse','field','waterpoint','canal','bridge','levee','granary'].includes(b.type);
// Only new sales are checked. Reserved and carried goods keep their owners.
export function councilSaleReason(s,resource,amount,grain,dinner){
 if(resource==='food'&&ordered(s,'reserve')&&grain-amount<dinner-1e-7)return 'Совет оставил зерно на один ужин';
 if(['food','milk'].includes(resource)&&ordered(s,'exports')&&grain+(s.resources.milk||0)*.5-amount*(resource==='milk'?.5:1)<2*dinner-1e-7)return 'Совет запретил продажу последних двух ужинов';
 return '';
}

// A seasonal order targets the addresses on the tablet at issue time.
// Opening a new store must not redirect an order to unrelated households.
const address=k=>typeof k==='string'&&/^\d{1,4},\d{1,4}$/.test(k);
const districtKey=k=>k==='foodWard'||k==='waterWard';
function validWard(q){
 return q&&address(q.focus)&&Array.isArray(q.homes)&&q.homes.length>0&&q.homes.every(address)&&new Set(q.homes).size===q.homes.length;
}
export function wardOrder(s,key){
 return s.council?.tick===s.tick?s.council?.[key]:undefined;
}
export function setWardOrder(s,key,ward){
 const reason=cityCommandReason(s);
 if(reason||s.event||s.lost||s.funeral||!districtKey(key)||ward!==null&&!validWard(ward))
  return {ok:false,reason:reason||'Распоряжение сейчас недоступно'};
 if(s.council?.tick!==s.tick)s.council={tick:s.tick};
 if(ward===null)delete s.council[key];
 else s.council[key]={focus:ward.focus,homes:[...ward.homes]};
 return {ok:true};
}
