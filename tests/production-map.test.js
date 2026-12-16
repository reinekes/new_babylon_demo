import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../engine.js';
import {initializeArtisans} from '../artisan.js';
import {productionReport,productionTrips,productionLineFor} from '../production-map.js';
import {connectedStock,workplaceInsight,workplaceLookup} from '../city-diagnostics.js';

function setup(type,extra={}){
 const s=createGame({start:'established'});
 const b={type,x:6,y:8,level:1,...extra};
 s.buildings.push(b);
 Object.assign(s.citizens[0],{work:'6,8',phase:'working',store:'9,8'});
 initializeArtisans(s);
 return {s,b};
}
test('diagnoses idle workshops from live buffers, preserving the city and the single-site result',()=>{
 for(const [type,extra,stage,pattern] of [
  ['pottery',{},1,/Глина/],['brickyard',{brickmaking:{clay:0,reed:0,water:0,wet:0,drying:0,ready:0}},1,/Глина/],
  ['weaver',{weaving:{wool:0}},1,/Шерсть/i],['tailor',{tailoring:{cloth:0}},2,/Ткань/i],
  ['brewery',{},1,/Вода/],['coppersmith',{},1,/Медь/i]
 ]){
  const {s,b}=setup(type,extra),before=JSON.stringify(s);
  const a=productionReport(s,productionLineFor(b))[stage];
  assert.equal(a.alerts,1,type);
  assert.match(a.rows[0].text,pattern);
  assert.deepEqual(workplaceLookup(s)(b),workplaceInsight(s,b));
  assert.equal(JSON.stringify(s),before);
 }
});
test('a vessel already at the field needs a repair cycle, not another delivery',()=>{
 const {s,b}=setup('field',{sickle:{edge:0,pottery:1}});
 const read=()=>productionReport(s,0)[2].rows.find(r=>r.b===b);
 assert.match(read().text,/на месте/);
 b.sickle.pottery=0;
 assert.match(read().text,/нужен 1/);
 b.sickle.edge=4;
 assert.equal(read().urgent,false);
 assert.ok(connectedStock(s,b,'pottery')>=0);
});
test('dry fish, reserve and consumer inventories are distinct from untagged food',()=>{
 const {s,b}=setup('fishing',{fishRack:{enabled:true,batch:{amount:2}},dryFishLots:[{amount:3}]});
 const store={type:'granary',x:6,y:9,level:1,fishReserveOpen:true,stock:{food:15}};
 s.buildings.push(store);
 let stages=productionReport(s,3);
 assert.match(stages[1].rows.find(r=>r.b===b).text,/3.*2/);
 assert.match(stages[2].rows.find(r=>r.b===store).text,/0/);
 const home=s.buildings.find(x=>x.type==='house');
 home.householdStock={beer:2,clothing:1};
 assert.ok(productionReport(s,4)[2].rows.some(r=>r.b===home));
 assert.ok(productionReport(s,2)[3].rows.some(r=>r.b===home));
});
test('loaded trips match actual jobs and exclude unrelated dinners and empty carriers',()=>{
 const c={districtJob:1,phase:'toDistrictStore',route:[{x:1,y:2}],routeIndex:0,cargo:{food:3}};
 const job={id:1,source:'1,1',target:'2,2',resource:'food'};
 const s={citizens:[c],district:{jobs:[job]},buildings:[{x:1,y:1,type:'field'},{x:2,y:2,type:'house'}]};
 const keys=new Set(['1,1','2,2']);
 assert.equal(productionTrips(s,4,keys).length,0);
 assert.equal(productionTrips(s,3,keys).length,0);
 s.buildings[1].type='brewery';
 assert.equal(productionTrips(s,4,keys).length,1);
 c.cargo.food=0;
 assert.equal(productionTrips(s,4,keys).length,0);
});
test('construction highlights missing deliveries only',()=>{
 const {s,b}=setup('house',{construction:{kind:'new',required:{brick:5},delivered:{brick:3}}});
 const read=()=>productionReport(s,1)[3].rows.find(r=>r.b===b);
 assert.equal(read().urgent,true);b.construction.delivered.brick=5;
 assert.equal(read().urgent,false);
});
