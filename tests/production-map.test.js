import {strictScenario} from '../scenario-profiles.js';
import {availableExtractionSources} from '../extraction-stock.js';
import {takeClay,clayRemaining} from '../clay-stock.js';
import {weatherAt} from '../environment.js';

import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from '../engine.js';
import {initializeArtisans} from '../artisan.js';
import {clayForecast,productionReport,productionTrips,productionLineFor} from '../production-map.js';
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

test('pit forecast uses recorded extraction over lived calendar days, including quiet seasons',()=>{
 const s=createGame({start:'established',mode:'mature',scenario:strictScenario()});
 Object.assign(s,{year:2,season:0,seasonElapsed:15,calendarDaysPerMonth:1});
 const pit=s.buildings.find(b=>b.type==='clay');
 const [d]=availableExtractionSources(s,pit);
 takeClay(s,d.x,d.y,clayRemaining(s,d.x,d.y)-30);
 assert.equal(clayForecast(s).days,null);
 pit.productionHistory=[{year:1,season:2,resources:{clay:28}}];
 assert.deepEqual(clayForecast(s),{stock:30,rate:4,days:7.5});
 s.resources.clay=900;
 assert.equal(clayForecast(s).days,7.5);
 s.season=1;
 assert.deepEqual(clayForecast(s),{stock:30,rate:0,days:null});
 takeClay(s,d.x,d.y,30);
 assert.equal(clayForecast(s).days,0);
});

test('first partial day does not extrapolate a newly opened pit',()=>{
 const s=createGame({start:'established',mode:'mature',scenario:strictScenario()});
 Object.assign(s,{year:2,season:0,seasonElapsed:20,calendarDaysPerMonth:1});
 const b=s.buildings.find(b=>b.type==='clay');
 b.productionAnnual={started:{year:2,season:0,elapsed:15},rows:[]};
 b.productionHistory=[{year:2,season:0,resources:{clay:6}}];
 assert.equal(clayForecast(s).days,null);
 s.seasonElapsed=30;
 assert.equal(clayForecast(s).rate,6);
});

test('pottery distinguishes weather pauses, unattended firing, labor and pickup',()=>{
 const {s,b}=setup('pottery');
 const read=()=>productionReport(s,0)[1].rows[0];
 for(let i=0;i<5000&&weatherAt(s).type!=='rain';i++)s.simTime+=10;
 Object.assign(b.artisan,{stage:'drying',elapsed:6});
 assert.equal(read().issue,'rain');
 assert.equal(read().active,false);
 assert.match(read().text,/50%/);
 s.citizens[0].phase='home';
 b.artisan.stage='firing';
 assert.equal(read().active,true);
 Object.assign(b.artisan,{stage:'forming',elapsed:1});
 assert.equal(read().active,false);
 Object.assign(b.artisan,{stage:'ready',elapsed:0,ready:2});
 assert.equal(read().issue,'storage');
});
