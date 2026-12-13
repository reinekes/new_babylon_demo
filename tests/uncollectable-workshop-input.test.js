import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,build,encode,decode,advanceTime} from '../engine.js';
import {strictScenario} from '../scenario-profiles.js';
import {useOneDayCalendar} from '../calendar.js';
import {initializeArtisans} from '../artisan.js';
import {initializeBuildingInventory} from '../building-inventory.js';
import {syncInventory,takeStock,putStock} from '../inventory.js';
import {syncDistrictJobs,districtPickup,validateDistricts} from '../district-logistics.js';
import {setCitizenRole} from '../management.js';
import {networkFor,rerouteCitizens} from '../workforce.js';

function workshop(){
 const s=useOneDayCalendar(createGame({start:'established',mode:'mature',scenario:strictScenario()}));
 // With no available porters the automatic promise remains untouched until pickup.
 for(const c of s.citizens)if(c.age>=16)assert.equal(setCitizenRole(s,c.id,'production').ok,true);
 s.buildings.push({type:'pottery',x:8,y:7,level:1},{type:'depot',x:5,y:8,level:1});
 initializeArtisans(s);initializeBuildingInventory(s);syncInventory(s);
 takeStock(s,'9,8','clay',1e6);putStock(s,'9,8','clay',12);putStock(s,'5,8','clay',4);
 syncDistrictJobs(s);
 const order=s.district.jobs.find(q=>q.target==='8,7'&&q.resource==='clay');
 assert.ok(order?.automatic);assert.equal(order.source,'9,8');assert.equal(order.remaining,4);
 return {s,order};
}
function spendSource(s){
 assert.equal(build(s,'house',10,9,0,{eligibleStores:new Set(['9,8'])}).ok,true);
 assert.equal(s.buildings.find(b=>b.x===9&&b.y===8).stock.clay,0);
 s.district.lastScan=-1;syncDistrictJobs(s);
}

test('native construction consumption releases an untouched material promise and uses a real alternate donor',()=>{
 const {s,order}=workshop(),ids=s.citizens.map(c=>c.id);
 spendSource(s);
 assert.equal(order.remaining,0);assert.equal(order.cancelled,4);assert.equal(order.delivered,0);
 const replacement=s.district.jobs.find(q=>q.target==='8,7'&&q.resource==='clay'&&q.remaining>0);
 assert.ok(replacement);assert.equal(replacement.source,'5,8');assert.equal(replacement.remaining,4);
 assert.notEqual(replacement.id,order.id);
 assert.equal(s.resources.clay,4,'cancelling an unfetched promise does not create physical clay');
 const c=s.citizens.find(c=>c.age>=16);
 Object.assign(c,{districtJob:replacement.id,store:replacement.source,work:null,site:null,sitePort:null,siteDuty:null,phase:'toDistrictSupply'});
 const port=networkFor(s).ports.find(p=>p.building.x===5&&p.building.y===8);c.x=port.x;c.y=port.y;
 assert.equal(districtPickup(s,c),4);c.phase='toDistrictStore';
 assert.deepEqual(c.cargo,{clay:4});assert.equal(s.resources.clay,0);
 assert.equal(s.buildings.find(b=>b.x===5&&b.y===8).stock.clay,0);
 assert.deepEqual(s.citizens.map(c=>c.id),ids);assert.ok(validateDistricts(s));
 const raw=encode(s);assert.ok(decode(raw));assert.equal(encode(decode(raw)),raw);
 rerouteCitizens(s);
 for(let i=0;i<200&&replacement.delivered<4;i++){s.event=null;advanceTime(s,.1);}
 assert.equal(replacement.delivered,4);assert.deepEqual(c.cargo,{});
 assert.equal(s.citizens.find(p=>p.id===c.id),c,'the same owner walks the batch to the workshop');
 assert.ok(decode(encode(s)));
});

for(const protection of ['manual','owned','civic'])test(`an uncollectable ${protection} input retains its ID and commitment`,()=>{
 const {s,order}=workshop();
 if(protection==='manual')order.automatic=false;
 if(protection==='civic')s.civicOrder={case:{aid:order.id},history:[]};
 if(protection==='owned'){
  const c=s.citizens.find(c=>c.age>=16);
  Object.assign(c,{districtJob:order.id,store:order.source,work:null,site:null,sitePort:null,siteDuty:null,phase:'toDistrictSupply'});
 }
 const before=structuredClone(order);
 spendSource(s);
 assert.deepEqual(order,before);
 assert.equal(s.district.jobs.filter(q=>q.target==='8,7'&&q.resource==='clay'&&q.remaining>0).length,1);
 assert.equal(s.resources.clay,4);
});

test('only the unfunded remainder is cancelled when construction leaves some original stock',()=>{
 const {s,order}=workshop();putStock(s,'9,8','clay',2);
 assert.equal(build(s,'house',10,9,0,{eligibleStores:new Set(['9,8'])}).ok,true);
 s.district.lastScan=-1;syncDistrictJobs(s);
 assert.equal(order.amount,4);assert.equal(order.remaining,2);assert.equal(order.cancelled,2);assert.equal(order.delivered,0);
 const alternate=s.district.jobs.find(q=>q.target==='8,7'&&q.resource==='clay'&&q.source==='5,8');
 assert.equal(alternate.remaining,2);assert.equal(s.resources.clay,6);assert.ok(validateDistricts(s));
});

test('a partly loaded owned material order preserves both cargo and its uncollected promise',()=>{
 const {s,order}=workshop();putStock(s,'9,8','clay',1);
 const c=s.citizens.find(c=>c.age>=16),load=takeStock(s,order.source,'clay',1);
 order.remaining-=load;
 Object.assign(c,{districtJob:order.id,store:order.target,work:null,site:null,sitePort:null,siteDuty:null,phase:'toDistrictStore',cargo:{clay:load}});
 const before=structuredClone(order);
 spendSource(s);
 assert.deepEqual(order,before);assert.deepEqual(c.cargo,{clay:1});assert.equal(c.districtJob,order.id);
 assert.equal(order.remaining,3);assert.equal(s.resources.clay,4);assert.ok(validateDistricts(s));
});

for(const [name,tag] of [['fish lot',{fishLot:{yard:'9,8',id:1}}],['shaping batch',{shapingBatch:1}],['camp salvage',{campSalvage:true}]])test(`material cleanup never rewrites an order tagged as ${name}`,()=>{
 const {s,order}=workshop();Object.assign(order,tag);const before=structuredClone(order);
 spendSource(s);assert.deepEqual(order,before);
});
